/**
 * Calidad del mapa 3D. «Alta» es el 3D completo; «Ligera» es la misma ciudad en 3D con los datos
 * de src/map/data/lite/ (sin árboles ni detalles de tejado, casas fusionadas y menos extrusiones
 * de lejos). No es el mapa plano: ese solo se usa si falla WebGL o el usuario lo elige.
 *
 * En «Automática» se elige la ligera si se cumple CUALQUIERA de estas condiciones:
 * - pantalla de 768 px de ancho o menos (móviles y tabletas en vertical),
 * - puntero táctil (`pointer: coarse`),
 * - `navigator.deviceMemory` ≤ 4 GB (Chrome/Edge; Safari y Firefox no lo exponen),
 * - `navigator.hardwareConcurrency` ≤ 4 núcleos,
 * - ahorro de datos activado (`navigator.connection.saveData`).
 * Son umbrales conservadores: es mejor ver la ligera en un equipo que podría con la alta que
 * ver la alta a tirones en un móvil (docs/decisiones.md).
 */
export type MapQuality = 'auto' | 'high' | 'lite'
export type ResolvedQuality = 'high' | 'lite'

export const MAP_QUALITIES: readonly MapQuality[] = ['auto', 'high', 'lite']

export const LITE_MAX_WIDTH = 768
export const LITE_MAX_MEMORY_GB = 4
export const LITE_MAX_CORES = 4

interface NavigatorHints {
  deviceMemory?: number
  connection?: { saveData?: boolean }
}

/** Motivos por los que «Automática» elige la ligera (vacío = alta). */
export function liteReasons(): string[] {
  if (typeof window === 'undefined') return []
  const reasons: string[] = []
  const nav = navigator as Navigator & NavigatorHints
  if (window.matchMedia(`(max-width: ${LITE_MAX_WIDTH}px)`).matches) reasons.push('pantalla pequeña')
  if (window.matchMedia('(pointer: coarse)').matches) reasons.push('pantalla táctil')
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= LITE_MAX_MEMORY_GB) reasons.push('poca memoria')
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= LITE_MAX_CORES) reasons.push('pocos núcleos')
  if (nav.connection?.saveData === true) reasons.push('ahorro de datos')
  return reasons
}

/**
 * Calidad efectiva. `?calidad=alta|ligera` en la URL la fuerza (para medir y comparar);
 * si no, manda el ajuste y, en «Automática», la detección.
 */
export function resolveQuality(setting: MapQuality): ResolvedQuality {
  if (typeof window !== 'undefined') {
    const forced = new URLSearchParams(window.location.search).get('calidad')
    if (forced === 'alta') return 'high'
    if (forced === 'ligera') return 'lite'
  }
  if (setting !== 'auto') return setting
  return liteReasons().length > 0 ? 'lite' : 'high'
}
