// npm run audit:seo — SEO técnico del build de producción (hay que haber hecho `npm run build`).
//
//   node scripts/audit/seo.mjs [--base http://localhost:4173] [--externos] [--out docs/auditoria/seo.md]
//
// 1. Sin JavaScript (lo que ve un rastreador simple): lang, charset en los primeros 1024 bytes,
//    viewport, theme-color, descripción, Open Graph y Twitter completos, manifest e iconos,
//    JSON-LD válido, <noscript> con el contenido esencial, robots.txt, sitemap.xml (si hay
//    SITE_URL) y _headers con CSP y caché.
// 2. Con JavaScript, en cada ruta: título y descripción únicos, un solo <h1>, encabezados sin
//    saltos, imágenes con alt, enlaces internos que llevan a una ruta real y URLs en minúsculas.
// 3. Con --externos, además, que los enlaces externos respondan (solo GET de páginas públicas).
// Sale con código 1 si hay algún fallo (los avisos no cuentan).
import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { ROUTES } from './routes.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const args = process.argv.slice(2)
const opt = (name, fallback) => {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}
const out = resolve(root, opt('--out', 'docs/auditoria/seo.md'))
const checkExternal = args.includes('--externos')
const siteUrl = (process.env.SITE_URL ?? '').replace(/\/+$/, '')

let base = opt('--base', '')
let server = null
if (!base) {
  server = spawn(process.execPath, [resolve(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', '4174', '--strictPort', '--bypass-lock'], { cwd: root, stdio: 'ignore' })
  base = 'http://localhost:4174'
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(base)).ok) break
    } catch {
      await new Promise((r) => setTimeout(r, 200))
    }
  }
}

const failures = []
const warnings = []
const passed = []
const check = (ok, text, level = 'fallo') => {
  if (ok) passed.push(text)
  else (level === 'aviso' ? warnings : failures).push(text)
}

// Rutas reales del juego (para validar enlaces internos): las de src/screens/screens.ts
const screensSource = readFileSync(resolve(root, 'src/screens/screens.ts'), 'utf8')
const routePatterns = [...screensSource.matchAll(/\[\/(\^[^\n]*?\$)\/, \w+\]/g)].map((m) => new RegExp(m[1]))
const isRoute = (path) => routePatterns.some((re) => re.test(path.length > 1 ? path.replace(/\/$/, '') : path))

try {
  /* ---------- 1. Sin JavaScript ---------- */
  const htmlResponse = await fetch(`${base}/`)
  const html = await htmlResponse.text()
  const head = html.slice(0, html.indexOf('</head>'))
  const meta = (attr, name) => head.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`))?.[1] ?? null
  check(/<html lang="es">/.test(html), 'lang="es" en <html>')
  check(html.indexOf('<meta charset') >= 0 && html.indexOf('<meta charset') < 1024, '<meta charset> en los primeros 1024 bytes')
  check(!!meta('name', 'viewport'), 'meta viewport')
  check(!!meta('name', 'theme-color'), 'meta theme-color')
  check((meta('name', 'description') ?? '').length >= 50, 'meta description (≥ 50 caracteres)')
  for (const name of ['og:type', 'og:title', 'og:description', 'og:image', 'og:image:width', 'og:image:height', 'og:image:alt', 'og:locale', 'og:site_name'])
    check(!!meta('property', name), `Open Graph: ${name}`)
  check(meta('property', 'og:image:width') === '1200' && meta('property', 'og:image:height') === '630', 'imagen social de 1200×630')
  for (const name of ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) check(!!meta('name', name), `Twitter Card: ${name}`)
  const ogImage = meta('property', 'og:image') ?? ''
  check(existsSync(resolve(root, 'dist', new URL(ogImage, base).pathname.slice(1))), 'la imagen social existe en el build (og-image.jpg)')
  if (siteUrl) {
    check(head.includes(`<link rel="canonical" href="${siteUrl}/">`), `canonical con el dominio propio (${siteUrl})`)
    check(meta('property', 'og:url') === `${siteUrl}/`, 'og:url con el dominio propio')
    check(ogImage.startsWith(siteUrl), 'og:image en el dominio propio')
  } else {
    warnings.push('SITE_URL sin definir: el build no lleva canonical, og:url ni sitemap.xml (pendiente: dominio propio)')
  }
  const manifestHref = head.match(/<link rel="manifest" href="([^"]+)"/)?.[1]
  check(!!manifestHref, '<link rel="manifest">')
  if (manifestHref) {
    const manifest = await (await fetch(new URL(manifestHref, base))).json().catch(() => null)
    check(!!manifest?.name && !!manifest?.icons?.length, 'manifest válido con nombre e iconos')
    for (const icon of manifest?.icons ?? []) check((await fetch(new URL(icon.src, base))).ok, `icono del manifest: ${icon.src}`)
  }
  for (const href of [...head.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)].map((m) => m[1])) check((await fetch(new URL(href, base))).ok, `favicon/icono: ${href}`)
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => {
    try {
      return JSON.parse(m[1])
    } catch {
      return null
    }
  })
  check(ld.length > 0 && ld.every(Boolean), 'JSON-LD presente y válido')
  const graph = ld.flatMap((item) => item?.['@graph'] ?? [item])
  check(graph.some((n) => n?.['@type'] === 'Person' && n.name), 'JSON-LD: Person con nombre')
  check(graph.some((n) => n?.['@type'] === 'WebSite'), 'JSON-LD: WebSite')
  check(graph.some((n) => n?.['@type'] === 'ItemList' && n.itemListElement?.length > 0), 'JSON-LD: lista de proyectos')
  const noscript = html.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1] ?? ''
  check(/<h1>/.test(noscript) && /Proyectos/.test(noscript) && /Contacto/.test(noscript) && /Experiencia/.test(noscript), '<noscript> con sobre mí, proyectos, experiencia y contacto')
  const robots = await fetch(`${base}/robots.txt`)
  const robotsText = await robots.text()
  check(robots.ok && /User-agent: \*/.test(robotsText) && !/Disallow: \/\s*$/m.test(robotsText), 'robots.txt permite rastrear')
  if (siteUrl) {
    check(robotsText.includes(`Sitemap: ${siteUrl}/sitemap.xml`), 'robots.txt enlaza el sitemap')
    const sitemap = await fetch(`${base}/sitemap.xml`)
    const sitemapText = await sitemap.text()
    check(sitemap.ok && /<urlset/.test(sitemapText), 'sitemap.xml')
    for (const loc of [...sitemapText.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)) check(isRoute(loc), `sitemap: ${loc} es una ruta real`)
  }
  const headersFile = resolve(root, 'dist/_headers')
  check(existsSync(headersFile), 'dist/_headers (cabeceras de Netlify)')
  if (existsSync(headersFile)) {
    const headers = readFileSync(headersFile, 'utf8')
    for (const name of ['Content-Security-Policy', 'X-Content-Type-Options: nosniff', 'Referrer-Policy', 'immutable']) check(headers.includes(name), `_headers: ${name}`)
  }
  const redirects = resolve(root, 'dist/_redirects')
  check(existsSync(redirects) && /\/\*\s+\/index\.html\s+404/.test(readFileSync(redirects, 'utf8')), '_redirects: rutas desconocidas con estado 404')

  /* ---------- 2. Con JavaScript ---------- */
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage()
  const titles = new Map()
  const descriptions = new Map()
  const internal = new Set()
  const external = new Set()
  for (const route of ROUTES) {
    await page.goto(base + route.path, { waitUntil: 'networkidle' })
    await page.waitForTimeout(400)
    const info = await page.evaluate(() => ({
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
      ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute('content') ?? '',
      h1: document.querySelectorAll('h1').length,
      headings: Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).map((h) => Number(h.tagName[1])),
      imgsWithoutAlt: Array.from(document.images).filter((img) => !img.hasAttribute('alt')).map((img) => img.src.split('/').pop()),
      links: Array.from(document.querySelectorAll('a[href]')).map((a) => a.getAttribute('href') ?? ''),
      noindex: !!document.querySelector('meta[name="robots"][content*="noindex"]'),
    }))
    const label = `${route.path}`
    check(!titles.has(info.title), `${label}: título propio («${info.title}»)${titles.has(info.title) ? ` repetido en ${titles.get(info.title)}` : ''}`)
    titles.set(info.title, label)
    check(!descriptions.has(info.description), `${label}: descripción propia${descriptions.has(info.description) ? ` (repetida en ${descriptions.get(info.description)})` : ''}`)
    descriptions.set(info.description, label)
    check(info.ogTitle === info.title, `${label}: og:title al día`)
    check(info.h1 === 1, `${label}: un solo <h1> (hay ${info.h1})`)
    const jumps = info.headings.filter((level, i) => i > 0 && level > info.headings[i - 1] + 1)
    check(jumps.length === 0, `${label}: encabezados sin saltar niveles (${info.headings.join('→')})`, 'aviso')
    check(info.imgsWithoutAlt.length === 0, `${label}: imágenes con alt${info.imgsWithoutAlt.length ? ` (faltan: ${info.imgsWithoutAlt.join(', ')})` : ''}`)
    if (route.id === 'no-existe') check(info.noindex, `${label}: la 404 lleva noindex`)
    for (const href of info.links) {
      if (/^(mailto|tel):/.test(href)) continue
      const url = new URL(href, base + route.path)
      if (url.origin === new URL(base).origin) internal.add(url.pathname)
      else external.add(url.href)
    }
  }
  await browser.close()
  for (const path of internal) {
    check(isRoute(path) || existsSync(resolve(root, 'dist', path.slice(1))), `enlace interno ${path} lleva a una ruta real`)
    // Solo las páginas: los archivos de /assets llevan el hash de Vite, con mayúsculas
    if (!path.startsWith('/assets/')) check(path === path.toLowerCase(), `URL en minúsculas: ${path}`)
  }

  /* ---------- 3. Enlaces externos ---------- */
  if (checkExternal) {
    for (const href of external) {
      let status = 0
      try {
        const response = await fetch(href, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Mozilla/5.0 (auditoria de enlaces)' } })
        status = response.status
      } catch {
        status = 0
      }
      // LinkedIn responde 999 a los robots aunque el perfil exista: aviso, no fallo
      const blocked = status === 999 || status === 429
      check(status >= 200 && status < 400, `enlace externo ${href} (${status || 'sin respuesta'})`, blocked ? 'aviso' : 'fallo')
      check(href.startsWith('https://'), `enlace externo con HTTPS: ${href}`)
    }
  }
} finally {
  server?.kill()
}

const report = [
  '# Auditoría SEO (npm run audit:seo)',
  '',
  `Servidor: ${base} · ${new Date().toISOString().slice(0, 10)} · SITE_URL: ${siteUrl || '(sin definir)'}`,
  '',
  `**${failures.length} fallos · ${warnings.length} avisos · ${passed.length} comprobaciones correctas**`,
  '',
  '## Fallos',
  ...(failures.length ? failures.map((f) => `- ✗ ${f}`) : ['- Ninguno.']),
  '',
  '## Avisos',
  ...(warnings.length ? warnings.map((w) => `- ⚠ ${w}`) : ['- Ninguno.']),
  '',
  '## Correcto',
  ...passed.map((p) => `- ✓ ${p}`),
  '',
]
await mkdir(dirname(out), { recursive: true })
await writeFile(out, report.join('\n'))
console.log(`${failures.length} fallos · ${warnings.length} avisos · ${passed.length} correctas → ${out}`)
for (const f of failures) console.log(`  ✗ ${f}`)
for (const w of warnings) console.log(`  ⚠ ${w}`)
process.exit(failures.length ? 1 : 0)
