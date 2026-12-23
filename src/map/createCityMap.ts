/**
 * Crea el mapa MapLibre de la ciudad. Módulo pesado: solo se importa con import() dinámico
 * (desde MapView3D y desde la página de vistas previas), nunca desde el chunk principal.
 */
import { Map as MapLibreMap, setWorkerUrl, type MapOptions } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import baseUrl from './data/base.geojson?url'
import buildingsUrl from './data/buildings.geojson?url'
import roadsUrl from './data/roads.geojson?url'
import treesUrl from './data/trees.geojson?url'
import highwayUrl from './data/highway.geojson?url'
import liteHighwayUrl from './data/lite/highway.json?url'
import liteBaseUrl from './data/lite/base.json?url'
import liteBuildingsUrl from './data/lite/buildings.json?url'
import liteRoadsUrl from './data/lite/roads.json?url'
import { MAX_ZOOM, MIN_ZOOM, VIEW_LIMITS } from './camera'
import type { ResolvedQuality } from './quality'
import { WORLD_H, WORLD_W, worldBounds, worldToLngLat } from './projection'
import { buildCityStyle, readMapColors } from './style'

// MapLibre 6 busca su worker junto a su propio archivo; empaquetado, hay que darle la URL.
setWorkerUrl(workerUrl)

export { MapLibreMap }
export type CityMap = MapLibreMap

/** Inclinación por defecto: deja ver los laterales como en las referencias (a 0° solo se ven techos). */
export const DEFAULT_PITCH = 20

// Los mismos límites que respeta la miniatura (camera.ts): el relevo no salta.
export const CITY_BOUNDS = worldBounds(VIEW_LIMITS.x0, VIEW_LIMITS.y0, VIEW_LIMITS.x1, VIEW_LIMITS.y1)

export interface CreateCityMapOptions extends Partial<Omit<MapOptions, 'container' | 'style'>> {
  /** Para capturas (city:preview): conserva el búfer para poder leer el lienzo. */
  capture?: boolean
  /** «lite»: solo descarga los datos de data/lite/ y usa el estilo ligero (quality.ts). */
  quality?: ResolvedQuality
}

export function createCityMap(container: HTMLElement, options: CreateCityMapOptions = {}): MapLibreMap {
  const { capture = false, quality = 'high', ...rest } = options
  const sources =
    quality === 'lite'
      ? { base: liteBaseUrl, roads: liteRoadsUrl, buildings: liteBuildingsUrl, highway: liteHighwayUrl }
      : { base: baseUrl, roads: roadsUrl, buildings: buildingsUrl, highway: highwayUrl, trees: treesUrl }
  const touch = window.matchMedia('(pointer: coarse)').matches
  return new MapLibreMap({
    container,
    style: buildCityStyle(sources, readMapColors(container), quality === 'lite'),
    center: worldToLngLat(WORLD_W / 2, WORLD_H / 2),
    zoom: 15,
    pitch: DEFAULT_PITCH,
    bearing: 0,
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    maxPitch: touch ? 55 : 65,
    maxBounds: CITY_BOUNDS,
    attributionControl: false,
    // El spike midió 22–27 fps a ×3 y 57–58 fps a ×1,5 en un móvil emulado: se limita la densidad.
    pixelRatio: Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 2),
    // Sin MSAA: en una GPU integrada (Intel UHD) la vista general pasa de ~37 a >60 fps a 1440 px
    // y, con formas rectas y colores planos, la diferencia apenas se ve (docs/decisiones.md).
    // Las miniaturas (capture) sí lo usan: se hacen una vez y pesan menos con bordes suaves.
    canvasContextAttributes: { antialias: capture, preserveDrawingBuffer: capture, failIfMajorPerformanceCaveat: false },
    fadeDuration: 0,
    ...rest,
  })
}
