/**
 * npm run city:check â€” Comprueba la ciudad versionada (src/map/data/) sin escribir nada:
 *  1. determinismo: dos ejecuciones con la misma semilla dan el mismo sha256 (completa y ligera);
 *  2. los archivos versionados son los que da la semilla (completa y ligera);
 *  3. parques (scripts/city/check.ts): sin edificios encima ni pegados, sin calles que los crucen,
 *     Ã¡rboles dentro del parque retraÃ­do y senderos que nacen en entradas o en otros senderos;
 *  4. presupuesto: peso gzip de la ligera y nÃºmero de elementos que dibuja el mapa.
 * Sale con cÃ³digo 1 si algo falla. Con --json escribe el informe en la salida estÃ¡ndar.
 */
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

// Presupuesto (docs/decisiones-parques.md): la ligera era de 79,0 KB gzip y la completa dibujaba
// 1 959 Ã¡rboles; ninguna de las dos puede crecer mÃ¡s de un 10 %.
const LITE_GZIP_BUDGET_KB = 79.0 * 1.1
const TREES_BUDGET = Math.round(863 * 1.1)

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dataDir = join(root, 'src', 'map', 'data')
const asJson = process.argv.includes('--json')

const server = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
const problems = []
const log = (...args) => {
  if (!asJson) console.log(...args)
}
try {
  const { generateCity, DEFAULT_SEED } = await server.ssrLoadModule('/scripts/city/generate.ts')
  const { liteFiles } = await server.ssrLoadModule('/scripts/city/lite.ts')
  const { checkParks, BUILDING_MARGIN, TREE_INSET } = await server.ssrLoadModule('/scripts/city/check.ts')
  const hashOf = (files) =>
    createHash('sha256')
      .update(Object.entries(files).map(([name, text]) => `${name}\n${text}`).join('\n'))
      .digest('hex')

  // 1 y 2. Determinismo y archivos versionados
  const full = generateCity(DEFAULT_SEED).files
  const fullAgain = generateCity(DEFAULT_SEED).files
  const lite = liteFiles(full).files
  const liteAgain = liteFiles(fullAgain).files
  const fullHash = hashOf(full)
  const liteHash = hashOf(lite)
  if (fullHash !== hashOf(fullAgain)) problems.push('la ciudad completa no es determinista')
  if (liteHash !== hashOf(liteAgain)) problems.push('la ciudad ligera no es determinista')
  log(`Semilla ${DEFAULT_SEED} Â· completa sha256 ${fullHash.slice(0, 16)}â€¦ Â· ligera ${liteHash.slice(0, 16)}â€¦ (2 ejecuciones iguales)`)
  const disk = {}
  for (const [name, text] of Object.entries({ ...full, ...lite })) {
    disk[name] = await readFile(join(dataDir, name), 'utf8').catch(() => '')
    if (disk[name] !== text) problems.push(`${name} no coincide con lo generado (falta npm run city y npm run city -- --lite)`)
  }

  // 3. Parques, en las dos calidades
  const reports = {
    alta: checkParks({ base: disk['base.geojson'], roads: disk['roads.geojson'], buildings: disk['buildings.geojson'], trees: disk['trees.geojson'] }),
    ligera: checkParks({ base: disk['lite/base.json'], roads: disk['lite/roads.json'], buildings: disk['lite/buildings.json'] }),
  }
  log(`\nParques (margen de edificios ${BUILDING_MARGIN} u, Ã¡rboles a ${TREE_INSET} u del borde; 1 u = 2 m)`)
  for (const [quality, list] of Object.entries(reports)) {
    for (const r of list) {
      const status = r.failures.length ? `âœ— ${r.failures.join(' Â· ')}` : 'âœ“'
      log(
        `  ${quality.padEnd(6)} ${r.id.padEnd(16)} ${String(r.areaM2).padStart(6)} mÂ² Â· ${r.pieces} trozo(s) Â· ${r.buildings} edif. Â· calles: ${r.streets.join(', ') || 'â€”'} Â· ${r.trees} Ã¡rboles Â· ${r.paths} senderos  ${status}`,
      )
      for (const f of r.failures) problems.push(`${quality} Â· ${r.id}: ${f}`)
    }
  }

  // 4. Presupuesto
  let liteGzip = 0
  for (const text of Object.values(lite)) liteGzip += gzipSync(text, { level: 9 }).length
  const liteKb = liteGzip / 1024
  const trees = JSON.parse(full['trees.geojson']).features.length
  log(`\nPresupuesto: ligera ${liteKb.toFixed(1)} KB gzip (mÃ¡x. ${LITE_GZIP_BUDGET_KB.toFixed(1)}) Â· ${trees} Ã¡rboles (mÃ¡x. ${TREES_BUDGET})`)
  if (liteKb > LITE_GZIP_BUDGET_KB) problems.push(`la ligera pesa ${liteKb.toFixed(1)} KB gzip (mÃ¡x. ${LITE_GZIP_BUDGET_KB.toFixed(1)})`)
  if (trees > TREES_BUDGET) problems.push(`${trees} Ã¡rboles (mÃ¡x. ${TREES_BUDGET})`)

  if (asJson) console.log(JSON.stringify({ fullHash, liteHash, liteKb, trees, reports, problems }, null, 2))
  else if (problems.length) console.error(`\nâœ— ${problems.length} problema(s):\n  - ${problems.join('\n  - ')}`)
  else console.log('\nâœ“ Todo en orden.')
} finally {
  await server.close()
}
process.exit(problems.length ? 1 : 0)
