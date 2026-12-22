/**
 * Proyección del mundo del juego (unidades del mapa, 1600 × 1000) a longitud/latitud.
 *
 * Es el ÚNICO punto que conoce la relación entre ambos sistemas: misiones, guardado y rutas siguen
 * en unidades de mundo. Transformación lineal fija sobre una zona pequeña y ficticia junto a
 * (0°, 0°), donde Mercator es prácticamente uniforme: 1 unidad = 2 m (igual que distanceLabel).
 * La usan el generador de la ciudad (scripts/generate-city.ts) y el mapa en tiempo de ejecución.
 */
export const WORLD_W = 1600
export const WORLD_H = 1000
/** Metros por unidad de mundo. */
export const METERS_PER_UNIT = 2
/** Grados por unidad (1° de latitud ≈ 111 319,49 m en el ecuador). */
const DEG_PER_UNIT = METERS_PER_UNIT / 111319.49
const CX = WORLD_W / 2
const CY = WORLD_H / 2

export type LngLatTuple = [number, number]

export interface WorldPoint {
  x: number
  y: number
}

export function worldToLngLat(x: number, y: number): LngLatTuple {
  return [(x - CX) * DEG_PER_UNIT, (CY - y) * DEG_PER_UNIT]
}

export function lngLatToWorld(lng: number, lat: number): WorldPoint {
  return { x: lng / DEG_PER_UNIT + CX, y: CY - lat / DEG_PER_UNIT }
}

/** Distancia en metros entre dos puntos de mundo. */
export function worldMeters(a: WorldPoint, b: WorldPoint) {
  return Math.hypot(a.x - b.x, a.y - b.y) * METERS_PER_UNIT
}

/** Esquinas [oeste, sur, este, norte] de un rectángulo de mundo, en lon/lat. */
export function worldBounds(x0: number, y0: number, x1: number, y1: number): [number, number, number, number] {
  const [w, n] = worldToLngLat(x0, y0)
  const [e, s] = worldToLngLat(x1, y1)
  return [w, s, e, n]
}
