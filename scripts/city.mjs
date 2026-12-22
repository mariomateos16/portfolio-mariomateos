/**
 * npm run city            → genera la ciudad en src/map/data/ (comprobando el determinismo)
 * npm run city -- --check → no escribe: falla si los archivos versionados no coinciden
 * npm run city -- --seed=123 → otra ciudad (cambia también DEFAULT_SEED para que sea la oficial)
 *
 * El generador está en TypeScript e importa las misiones de src/ (que a su vez importan imágenes),
 * así que se carga con Vite en modo SSR: sin dependencias nuevas.
 */
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'src', 'map', 'data')
const check = process.argv.includes('--check')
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
  const first = generateCity(seed)
  const elapsed = ((performance.now() - started) / 1000).toFixed(1)
  const second = generateCity(seed)
  const hash = hashOf(first.files)
  if (hash !== hashOf(second.files)) {
    console.error('✗ No determinista: dos ejecuciones con la misma semilla dan resultados distintos.')
    process.exit(1)
  }
  console.log(`Semilla ${seed} · ${elapsed} s · sha256 ${hash.slice(0, 16)}… (determinista: 2 ejecuciones iguales)`)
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
    await mkdir(outDir, { recursive: true })
    for (const [name, text] of Object.entries(first.files)) {
      await writeFile(join(outDir, name), text)
      console.log(`  ${name.padEnd(20)} ${(Buffer.byteLength(text) / 1024).toFixed(0).padStart(6)} KB`)
    }
  }
} finally {
  await server.close()
}
