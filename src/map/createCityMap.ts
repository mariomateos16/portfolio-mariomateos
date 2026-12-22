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
import { WORLD_H, WORLD_W, worldBounds, worldToLngLat } from './projection'
import { buildCityStyle, readMapColors } from './style'

// MapLibre 6 busca su worker junto a su propio archivo; empaquetado, hay que darle la URL.
setWorkerUrl(workerUrl)

export { MapLibreMap }
export type CityMap = MapLibreMap

/** Margen de mar alrededor de la ciudad que se puede ver (unidades de mundo). En vertical es mayor:
 *  en un móvil en vertical se ve casi todo el alto del mundo y, sin margen, el mapa no podría
 *  moverse arriba y abajo (la chincheta seleccionada quedaría bajo la hoja de la tarjeta). */
const MARGIN = 160
const MARGIN_Y = 480

/** Inclinación por defecto: deja ver los laterales como en las referencias (a 0° solo se ven techos). */
export const DEFAULT_PITCH = 20

export const CITY_BOUNDS = worldBounds(-MARGIN, -MARGIN_Y, WORLD_W + MARGIN, WORLD_H + MARGIN_Y)

export interface CreateCityMapOptions extends Partial<Omit<MapOptions, 'container' | 'style'>> {
  /** Para capturas (city:preview): conserva el búfer para poder leer el lienzo. */
  capture?: boolean
}

export function createCityMap(container: HTMLElement, options: CreateCityMapOptions = {}): MapLibreMap {
  const { capture = false, ...rest } = options
  const touch = window.matchMedia('(pointer: coarse)').matches
  return new MapLibreMap({
    container,
    style: buildCityStyle({ base: baseUrl, roads: roadsUrl, buildings: buildingsUrl, trees: treesUrl }, readMapColors(container)),
    center: worldToLngLat(WORLD_W / 2, WORLD_H / 2),
    zoom: 15,
    pitch: DEFAULT_PITCH,
    bearing: 0,
    minZoom: 13.4,
    maxZoom: 19.4,
    maxPitch: touch ? 55 : 65,
    maxBounds: CITY_BOUNDS,
    attributionControl: false,
    // El spike midió 22–27 fps a ×3 y 57–58 fps a ×1,5 en un móvil emulado: se limita la densidad.
    pixelRatio: Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 2),
    // Sin MSAA: en una GPU integrada (Intel UHD) la vista general pasa de ~37 a >60 fps a 1440 px
    // y, con formas rectas y colores planos, la diferencia apenas se ve (docs/decisiones.md).
    canvasContextAttributes: { antialias: false, preserveDrawingBuffer: capture, failIfMajorPerformanceCaveat: false },
    fadeDuration: 0,
    ...rest,
  })
}
