import { useSyncExternalStore } from 'react'
import { useGame } from '../game/store'

const QUERY = '(prefers-reduced-motion: reduce)'

const subscribe = (callback: () => void) => {
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

const getSnapshot = () => window.matchMedia(QUERY).matches

/**
 * true si hay que reducir el movimiento: lo pide el sistema (prefers-reduced-motion) o el ajuste
 * "Reducir movimiento" del juego. Se actualiza en vivo.
 */
export function useReducedMotion() {
  const system = useSyncExternalStore(subscribe, getSnapshot, () => false)
  const setting = useGame((state) => state.settings.reduceMotion)
  return system || setting
}

/** Lo mismo, fuera de React (en manejadores de eventos). */
export function isMotionReduced() {
  return window.matchMedia(QUERY).matches || useGame.getState().settings.reduceMotion
}

/** Solo la preferencia del sistema (para avisarlo en Ajustes). */
export function useSystemReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}
