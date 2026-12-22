// npm run city:preview — Fotografía la ciudad generada con MapLibre (map-preview.html) y guarda
// las miniaturas en public/map/:
//   preview-city.webp      vista cenital de todo el mundo (1600 × 1000 unidades, sin recortes):
//                          vista previa de las ranuras, con las misiones encima en % (x/1600, y/1000)
//   preview-backdrop.webp  vista inclinada del centro: fondo de la pantalla de partidas
// y src/map/data/preview-meta.json: el encuadre de preview-city (cámara y proyección medida con
// MapLibre) para colocar las chinchetas sobre la miniatura mientras carga el mapa 3D.
// Requisitos: Google Chrome instalado (playwright-core lo usa con channel: 'chrome').
// Hay que repetirlo después de `npm run city` o de cambiar los colores --map-* de tokens.css.
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const out = resolve(root, 'public/map')

/** Zoom de MapLibre con el que `units` de mundo (1 u = 2 m) ocupan `px` píxeles. */
const zoomFor = (px, units) => Math.log2((px * 78271.5) / (units * 2))

const shots = [
  // Cenital y sin margen: la imagen es exactamente el mundo, así los puntos en % caen en su sitio.
  { file: 'preview-city.webp', width: 1280, height: 800, query: { x: 800, y: 500, zoom: zoomFor(1280, 1600), pitch: 0, bearing: 0 }, quality: 0.78, meta: 'src/map/data/preview-meta.json' },
  { file: 'preview-backdrop.webp', width: 1600, height: 900, query: { x: 820, y: 470, zoom: 15.35, pitch: 58, bearing: -24 }, quality: 0.72 },
]

const server = await createServer({ root, logLevel: 'error', server: { port: 0, strictPort: false } })
await server.listen()
const base = server.resolvedUrls?.local[0]
if (!base) throw new Error('Vite no devolvió ninguna URL local')

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] })
try {
  await mkdir(out, { recursive: true })
  for (const shot of shots) {
    const page = await browser.newPage({ viewport: { width: shot.width, height: shot.height } })
    const query = new URLSearchParams({ ...Object.fromEntries(Object.entries(shot.query).map(([k, v]) => [k, String(v)])), pr: '1' })
    await page.goto(`${base}map-preview.html?${query}`)
    await page.waitForFunction(() => window.mapPreview?.ready, null, { timeout: 120000 })
    const dataUrl = await page.evaluate((q) => window.mapPreview.capture('image/webp', q), shot.quality)
    const bytes = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64')
    await writeFile(resolve(out, shot.file), bytes)
    if (shot.meta) {
      // Proyección medida: con inclinación y rumbo 0 es lineal, píxel = origen + mundo · escala.
      const [a, b] = await page.evaluate(() => [window.mapPreview.project(0, 0), window.mapPreview.project(1600, 1000)])
      const round = (n) => Math.round(n * 1e4) / 1e4
      const meta = {
        image: { file: shot.file, width: shot.width, height: shot.height },
        camera: { center: { x: shot.query.x, y: shot.query.y }, zoom: round(shot.query.zoom), pitch: shot.query.pitch, bearing: shot.query.bearing },
        projection: { originX: round(a.x), originY: round(a.y), scaleX: round((b.x - a.x) / 1600), scaleY: round((b.y - a.y) / 1000) },
      }
      await writeFile(resolve(root, shot.meta), `${JSON.stringify(meta, null, 2)}\n`)
      console.log(`${shot.meta}:`, JSON.stringify(meta.projection))
    }
    console.log(`${shot.file}: ${shot.width}×${shot.height}, ${(bytes.length / 1024).toFixed(0)} KB`)
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
