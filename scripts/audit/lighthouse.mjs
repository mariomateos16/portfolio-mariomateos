// npm run audit:perf — Lighthouse (móvil y escritorio, N pasadas, mediana) de cada ruta del juego
// contra un build de producción ya servido, y comprobación del presupuesto (budget.json).
//
//   node scripts/audit/lighthouse.mjs [--base http://localhost:4173] [--runs 3] [--out carpeta]
//                                     [--rutas inicio,mapa] [--url-suelta https://…] [--sin-presupuesto]
//
// Sin --base arranca `vite preview` sobre dist/ (hay que haber hecho `npm run build`).
// Guarda cada informe JSON en --out y un resumen.json / resumen.md con las medianas.
// Sale con código 1 si alguna mediana incumple el presupuesto.
import { spawn } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROUTES } from './routes.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const args = process.argv.slice(2)
const opt = (name, fallback) => {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}
const runs = Number(opt('--runs', '3'))
const out = resolve(root, opt('--out', 'test-results/lighthouse'))
const only = opt('--rutas', '')
const single = opt('--url-suelta', '')
const checkBudget = !args.includes('--sin-presupuesto')
const lhCli = resolve(root, 'node_modules/lighthouse/cli/index.js')

let base = opt('--base', '')
let server = null
if (!base && !single) {
  const port = 4173
  server = spawn(process.execPath, [resolve(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: root, stdio: 'ignore' })
  base = `http://localhost:${port}`
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(base)).ok) break
    } catch {
      await new Promise((r) => setTimeout(r, 200))
    }
  }
}

const targets = single
  ? [{ id: 'url', url: single }]
  : ROUTES
      // La 404 responde HTTP 404 (Netlify y `vite preview` con dist/_redirects) y Lighthouse no
      // audita páginas con error; la cubren las pruebas e2e y axe.
      .filter((r) => r.id !== 'no-existe')
      .filter((r) => !only || only.split(',').includes(r.id))
      .map((r) => ({ id: r.id, url: base + r.path }))

function runLighthouse(url, file, preset) {
  const flags = [
    lhCli,
    url,
    '--quiet',
    '--chrome-flags=--headless=new',
    '--only-categories=performance,accessibility,best-practices,seo',
    '--output=json',
    `--output-path=${file}`,
  ]
  if (preset === 'desktop') flags.push('--preset=desktop')
  return new Promise((ok, fail) => {
    const child = spawn(process.execPath, flags, { stdio: 'ignore' })
    child.on('exit', (code) => (code === 0 ? ok() : fail(new Error(`Lighthouse salió con ${code} en ${url}`))))
  })
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

await mkdir(out, { recursive: true })
const summary = []
try {
  for (const target of targets) {
    for (const preset of ['mobile', 'desktop']) {
      const samples = []
      for (let i = 1; i <= runs; i++) {
        const file = resolve(out, `${target.id}-${preset}-${i}.json`)
        await runLighthouse(target.url, file, preset)
        const report = JSON.parse(await readFile(file, 'utf8'))
        const a = report.audits
        samples.push({
          perf: Math.round(report.categories.performance.score * 100),
          a11y: Math.round(report.categories.accessibility.score * 100),
          bp: Math.round(report.categories['best-practices'].score * 100),
          seo: Math.round(report.categories.seo.score * 100),
          fcp: a['first-contentful-paint'].numericValue,
          lcp: a['largest-contentful-paint'].numericValue,
          tbt: a['total-blocking-time'].numericValue,
          cls: a['cumulative-layout-shift'].numericValue,
          si: a['speed-index'].numericValue,
        })
      }
      const row = { route: target.id, preset, runs: samples.map((s) => s.perf) }
      for (const key of ['perf', 'a11y', 'bp', 'seo', 'fcp', 'lcp', 'tbt', 'cls', 'si']) row[key] = median(samples.map((s) => s[key]))
      summary.push(row)
      console.log(
        `${target.id.padEnd(12)} ${preset.padEnd(7)} rend. ${row.perf} (${row.runs.join(', ')}) · acc. ${row.a11y} · BP ${row.bp} · SEO ${row.seo} · LCP ${(row.lcp / 1000).toFixed(2)} s · TBT ${Math.round(row.tbt)} ms · CLS ${row.cls.toFixed(3)}`,
      )
    }
  }
} finally {
  server?.kill()
}

await writeFile(resolve(out, 'resumen.json'), JSON.stringify(summary, null, 2))
const md = [
  '| Ruta | Dispositivo | Rendimiento (pasadas) | Acc. | BP | SEO | FCP | LCP | TBT | CLS | SI |',
  '|---|---|---|---|---|---|---|---|---|---|---|',
  ...summary.map(
    (r) =>
      `| ${r.route} | ${r.preset === 'mobile' ? 'móvil' : 'escritorio'} | **${r.perf}** (${r.runs.join(', ')}) | ${r.a11y} | ${r.bp} | ${r.seo} | ${(r.fcp / 1000).toFixed(2)} s | ${(r.lcp / 1000).toFixed(2)} s | ${Math.round(r.tbt)} ms | ${r.cls.toFixed(3)} | ${(r.si / 1000).toFixed(2)} s |`,
  ),
]
await writeFile(resolve(out, 'resumen.md'), md.join('\n') + '\n')

if (checkBudget && !single) {
  const budget = JSON.parse(await readFile(resolve(root, 'scripts/audit/budget.json'), 'utf8'))
  const problems = []
  for (const r of summary) {
    const b = { ...budget.default[r.preset], ...(budget.routes[r.route]?.[r.preset] ?? {}) }
    if (b.perf !== undefined && r.perf < b.perf) problems.push(`${r.route} ${r.preset}: rendimiento ${r.perf} < ${b.perf}`)
    if (b.a11y !== undefined && r.a11y < b.a11y) problems.push(`${r.route} ${r.preset}: accesibilidad ${r.a11y} < ${b.a11y}`)
    if (b.seo !== undefined && r.seo < b.seo) problems.push(`${r.route} ${r.preset}: SEO ${r.seo} < ${b.seo}`)
    if (b.bp !== undefined && r.bp < b.bp) problems.push(`${r.route} ${r.preset}: buenas prácticas ${r.bp} < ${b.bp}`)
    if (b.lcpMs !== undefined && r.lcp > b.lcpMs) problems.push(`${r.route} ${r.preset}: LCP ${Math.round(r.lcp)} ms > ${b.lcpMs}`)
    if (b.tbtMs !== undefined && r.tbt > b.tbtMs) problems.push(`${r.route} ${r.preset}: TBT ${Math.round(r.tbt)} ms > ${b.tbtMs}`)
    if (b.cls !== undefined && r.cls > b.cls) problems.push(`${r.route} ${r.preset}: CLS ${r.cls.toFixed(3)} > ${b.cls}`)
  }
  if (problems.length) {
    console.error(`\n✗ Fuera de presupuesto:\n  - ${problems.join('\n  - ')}`)
    process.exit(1)
  }
  console.log('\n✓ Dentro del presupuesto.')
}
