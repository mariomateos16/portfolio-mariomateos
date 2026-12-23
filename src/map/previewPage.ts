/**
 * Entrada de map-preview.html (solo desarrollo): dibuja la ciudad sin interfaz con la cámara de la
 * URL (?x=&y=&zoom=&pitch=&bearing=, x/y en unidades de mundo) para `npm run city:preview` y para
 * las capturas de la comparativa.
 */
import '../styles/tokens.css'
import { createCityMap } from './createCityMap'
import { worldToLngLat } from './projection'

declare global {
  interface Window {
    mapPreview?: {
      ready: boolean
      capture: (type: string, quality: number) => string
      /** Píxel del lienzo (CSS) de un punto de mundo: lo usa city:preview para preview-meta.json. */
      project: (x: number, y: number) => { x: number; y: number }
    }
  }
}

const params = new URLSearchParams(location.search)
const num = (key: string, fallback: number) => {
  const value = Number(params.get(key))
  return params.has(key) && Number.isFinite(value) ? value : fallback
}
const container = document.getElementById('map') as HTMLElement
const map = createCityMap(container, {
  capture: true,
  center: worldToLngLat(num('x', 800), num('y', 500)),
  zoom: num('zoom', 15),
  pitch: num('pitch', 28),
  bearing: num('bearing', 0),
  interactive: false,
  minZoom: 10,
  maxBounds: undefined,
  pixelRatio: num('pr', 1),
  // ?q=lite: la ciudad ligera (capturas de comparación de la calidad baja)
  quality: params.get('q') === 'lite' ? 'lite' : 'high',
})
window.mapPreview = {
  ready: false,
  capture: (type, quality) => map.getCanvas().toDataURL(type, quality),
  project: (x, y) => {
    const p = map.project(worldToLngLat(x, y))
    return { x: p.x, y: p.y }
  },
}
map.once('idle', () => {
  if (window.mapPreview) window.mapPreview.ready = true
})
