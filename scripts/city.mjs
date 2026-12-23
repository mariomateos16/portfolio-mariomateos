/**
 * npm run city            → genera la ciudad en src/map/data/ (comprobando el determinismo)
 * npm run city -- --check → no escribe: falla si los archivos versionados no coinciden
 * npm run city -- --seed=123 → otra ciudad (cambia también DEFAULT_SEED para que sea la oficial)
 * npm run city -- --lite  → genera la ciudad ligera en src/map/data/lite/ (admite también --check)
 *
 * El generador está en TypeScript e importa las misiones de src/ (que a su vez importan imágenes),
 * así que se carga con Vite en modo SSR: sin dependencias nuevas.
 */
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'src', 'map', 'data')
const check = process.argv.includes('--check')
const lite = process.argv.includes('--lite')
const seedArg = process.argv.find((arg) => arg.startsWith('--seed='))

const server = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const { generateCity, DEFAULT_SEED } = await server.ssrLoadModule('/scripts/city/generate.ts')
  const seed = seedArg ? Number(seedArg.split('=')[1]) : DEFAULT_SEED
  const hashOf = (files) =>
    createHash('sha256')
      .update(Object.entries(files).map(([name, text]) => `${name}\n${text}`).join('\n'))
      .digest('hex')

  const started = performance.now()
  const full = generateCity(seed)
  const { liteFiles } = lite ? await server.ssrLoadModule('/scripts/city/lite.ts') : {}
  const first = lite ? liteFiles(full.files) : full
  const elapsed = ((performance.now() - started) / 1000).toFixed(1)
  const second = lite ? liteFiles(generateCity(seed).files) : generateCity(seed)
  const hash = hashOf(first.files)
  if (hash !== hashOf(second.files)) {
    console.error('✗ No determinista: dos ejecuciones con la misma semilla dan resultados distintos.')
    process.exit(1)
  }
  console.log(`${lite ? 'Ciudad ligera · ' : ''}Semilla ${seed} · ${elapsed} s · sha256 ${hash.slice(0, 16)}… (determinista: 2 ejecuciones iguales)`)
  console.log(JSON.stringify(first.stats))

  if (check) {
    let ok = true
    for (const [name, text] of Object.entries(first.files)) {
      const current = await readFile(join(outDir, name), 'utf8').catch(() => '')
      if (current !== text) {
        console.error(`✗ ${name} no coincide con lo generado`)
        ok = false
      }
    }
    if (!ok) process.exit(1)
    console.log('✓ Los archivos versionados coinciden con la semilla.')
  } else {
    let gzipTotal = 0
    for (const [name, text] of Object.entries(first.files)) {
      await mkdir(dirname(join(outDir, name)), { recursive: true })
      await writeFile(join(outDir, name), text)
      const gz = gzipSync(text, { level: 9 }).length
      gzipTotal += gz
      console.log(`  ${name.padEnd(20)} ${(Buffer.byteLength(text) / 1024).toFixed(0).padStart(6)} KB · gzip ${(gz / 1024).toFixed(1)} KB`)
    }
    // Presupuesto de la ligera: 79 KB antes de los parques + 10 % (lo comprueba npm run city:check)
    console.log(`  Total gzip: ${(gzipTotal / 1024).toFixed(1)} KB${lite ? ' (presupuesto de la ligera: 86,9 KB)' : ''}`)
  }
} finally {
  await server.close()
}
