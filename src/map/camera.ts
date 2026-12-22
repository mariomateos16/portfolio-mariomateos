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
