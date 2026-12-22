import { isMotionReduced } from '../hooks/useReducedMotion'

export type MapEngine = '3d' | 'flat'

/**
 * ¿Puede usarse el mapa 3D?
 * - `?mapa=plano` o `?mapa=3d` en la URL lo fuerzan (pruebas).
 * - Sin WebGL: mapa plano.
 * - Movimiento reducido en un equipo modesto (≤ 2 núcleos o ≤ 2 GB): mapa plano.
 */
export function chooseMapEngine(): MapEngine {
  const forced = new URLSearchParams(window.location.search).get('mapa')
  if (forced === 'plano') return 'flat'
  if (forced === '3d') return '3d'
  if (!hasWebGL()) return 'flat'
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  const slow = (navigator.hardwareConcurrency || 4) <= 2 || (memory !== undefined && memory <= 2)
  if (isMotionReduced() && slow) return 'flat'
  return '3d'
}

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    if (!gl) return false
    // Libera el contexto de prueba enseguida (los navegadores limitan cuántos hay a la vez).
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}
