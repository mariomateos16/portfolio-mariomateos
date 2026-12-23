// node scripts/park-shots.mjs <carpeta> — Fotografía cada parque del mapa con MapLibre
// (map-preview.html) en tres zooms (general, medio y cercano, este último inclinado) y en las dos
// calidades. Sirve para las capturas antes/después de docs/capturas-parques/.
// Con --plazoleta, solo un primer plano de la plazoleta de cada parque (bancos y farolas).
// Requisitos: Google Chrome instalado (playwright-core lo usa con channel: 'chrome').
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outArg = process.argv[2]
if (!outArg) throw new Error('Uso: node scripts/park-shots.mjs <carpeta de salida>')
const out = resolve(root, outArg)

// Centros de los parques en unidades de mundo (los mismos antes y después: los parques no se mueven de barrio)
const PARKS = [
  { id: 'parque-cache', x: 1465, y: 150 },
  { id: 'parque-central', x: 712, y: 652 },
  { id: 'parque-suroeste', x: 120, y: 850 },
]
const ZOOMS = [
  { id: 'general', zoom: 15.2, pitch: 0, bearing: 0 },
  { id: 'medio', zoom: 16.3, pitch: 0, bearing: 0 },
  { id: 'cercano', zoom: 17.3, pitch: 50, bearing: -18 },
]
const QUALITIES = process.argv.includes('--solo-alta') ? ['alta'] : ['alta', 'ligera']
// --plazoleta: solo una vista muy cercana de la plazoleta de cada parque (bancos y farolas), en alta
const PLAZA_ONLY = process.argv.includes('--plazoleta')

const server = await createServer({ root, logLevel: 'error', server: { port: 0, strictPort: false } })
await server.listen()
if (PLAZA_ONLY) {
  // Centro de la plazoleta más cercana a cada parque, sacado de los datos generados
  const { lngLatToWorld } = await server.ssrLoadModule('/src/map/projection.ts')
  const baseData = JSON.parse(await readFile(resolve(root, 'src/map/data/base.geojson'), 'utf8'))
  const plazas = baseData.features
    .filter((f) => f.properties.k === 'park-plaza')
    .map((f) => {
      const ring = f.geometry.coordinates[0].map(([lng, lat]) => lngLatToWorld(lng, lat))
      return { x: ring.reduce((s, p) => s + p.x, 0) / ring.length, y: ring.reduce((s, p) => s + p.y, 0) / ring.length }
    })
  for (const park of PARKS) {
    const near = plazas.reduce((a, b) => (Math.hypot(a.x - park.x, a.y - park.y) <= Math.hypot(b.x - park.x, b.y - park.y) ? a : b))
    park.x = Math.round(near.x * 10) / 10
    park.y = Math.round(near.y * 10) / 10
  }
  ZOOMS.splice(0, ZOOMS.length, { id: 'plazoleta', zoom: 19.2, pitch: 55, bearing: -18, lift: 5 })
  QUALITIES.splice(0, QUALITIES.length, 'alta')
}
const base = server.resolvedUrls?.local[0]
if (!base) throw new Error('Vite no devolvió ninguna URL local')
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] })
try {
  await mkdir(out, { recursive: true })
  for (const quality of QUALITIES) {
    for (const park of PARKS) {
      for (const z of ZOOMS) {
        const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
        const query = new URLSearchParams({ x: String(park.x), y: String(park.y + (z.lift ?? (z.pitch ? 40 : 0))), zoom: String(z.zoom), pitch: String(z.pitch), bearing: String(z.bearing), pr: '1', q: quality === 'ligera' ? 'lite' : 'high' })
        await page.goto(`${base}map-preview.html?${query}`)
        await page.waitForFunction(() => window.mapPreview?.ready, null, { timeout: 120000 })
        const dataUrl = await page.evaluate(() => window.mapPreview.capture('image/jpeg', 0.82))
        const file = `${park.id}-${z.id}${quality === 'ligera' ? '-ligera' : ''}.jpg`
        await writeFile(resolve(out, file), Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'))
        console.log(file)
        await page.close()
      }
    }
  }
} finally {
  await browser.close()
  await server.close()
}
