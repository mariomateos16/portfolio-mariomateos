/**
 * Encuadre inicial del mapa 3D. Va aparte de MapView3D para que MapScreen pueda usarlo (la
 * miniatura que se ve mientras llega MapLibre) sin arrastrar el chunk de MapLibre.
 */

/** Unidades de mundo que se ven a lo ancho al empezar (escritorio / móvil). */
const VIEW_UNITS_WIDE = 1550
const VIEW_UNITS_NARROW = 680

/** Metros por píxel a zoom 0 en un mundo de 512 px (MapLibre). */
const METERS_PER_PX_Z0 = 78271.5

export function initialZoom(width: number) {
  const units = width < 700 ? VIEW_UNITS_NARROW : VIEW_UNITS_WIDE
  // ancho visible (m) = ancho (px) · 78 271,5 / 2^z  ⇒  z = log2(px · 78 271,5 / m)
  const z = Math.log2((width * METERS_PER_PX_Z0) / (units * 2))
  return Math.min(16.5, Math.max(13.8, z))
}

/** Píxeles por unidad de mundo (1 u = 2 m) a un zoom dado. */
export const pxPerUnit = (zoom: number) => (2 * 2 ** zoom) / METERS_PER_PX_Z0

/**
 * Lo más lejos que se puede ver (unidades de mundo): margen de mar alrededor de la ciudad, mayor
 * en vertical (en un móvil en vertical se ve casi todo el alto del mundo y, sin margen, el mapa no
 * podría subir la chincheta seleccionada por encima de la hoja de la tarjeta). Es el `maxBounds`
 * del 3D y el límite de la miniatura.
 */
export const VIEW_LIMITS = { x0: -160, y0: -480, x1: 1760, y1: 1480 }

/** Zoom mínimo y máximo del mapa (los mismos en el 3D y en la miniatura). */
export const MIN_ZOOM = 13.4
export const MAX_ZOOM = 19.4

/**
 * Zoom más alejado que de verdad se alcanza en una vista de `width × height` px: el de MIN_ZOOM o,
 * si a ese zoom la vista es más grande que el límite, el que lo llena (MapLibre acerca hasta que
 * `maxBounds` cubre la vista en los dos ejes).
 */
export function minViewZoom(width: number, height: number) {
  const fit = (px: number, units: number) => Math.log2((px * METERS_PER_PX_Z0) / (units * 2))
  return Math.max(MIN_ZOOM, fit(width, VIEW_LIMITS.x1 - VIEW_LIMITS.x0), fit(height, VIEW_LIMITS.y1 - VIEW_LIMITS.y0))
}

/** Margen para dar por alcanzado un límite (las animaciones no siempre lo clavan). */
const LIMIT_EPS = 0.02

/** Si aún se puede acercar o alejar a ese zoom. */
export function zoomLimits(zoom: number, min: number, max: number): ZoomLimits {
  return { canIn: zoom < max - LIMIT_EPS, canOut: zoom > min + LIMIT_EPS }
}

export interface ZoomLimits {
  canIn: boolean
  canOut: boolean
}

/**
 * Centro permitido para una vista de `width × height` px a ese zoom, como hace MapLibre con
 * `maxBounds` en planta: el borde de la vista no pasa del límite y, si la vista es más grande que
 * el límite en un eje, se centra en ese eje.
 */
export function clampCenter(center: { x: number; y: number }, zoom: number, width: number, height: number) {
  const s = pxPerUnit(zoom)
  const axis = (c: number, half: number, lo: number, hi: number) => (hi - lo <= 2 * half ? (lo + hi) / 2 : Math.min(hi - half, Math.max(lo + half, c)))
  return {
    x: axis(center.x, width / 2 / s, VIEW_LIMITS.x0, VIEW_LIMITS.x1),
    y: axis(center.y, height / 2 / s, VIEW_LIMITS.y0, VIEW_LIMITS.y1),
  }
}
