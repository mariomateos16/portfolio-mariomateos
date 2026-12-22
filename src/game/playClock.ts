/**
 * Reloj de "tiempo jugado". Corre mientras hay una pantalla de juego montada (RequireSession) y la
 * pestaña está visible. Cada cierto tiempo, al ocultar la pestaña y al salir, vuelca lo acumulado
 * en la partida (Save.playTimeMs).
 */
import { selectCurrentSave, useGame } from './store'

const FLUSH_EVERY = 15_000

let running = 0
let since: number | null = null
let timer: number | undefined

function flush() {
  if (since === null) return
  const now = performance.now()
  useGame.getState().addPlayTime(now - since)
  since = now
}

function onVisibility() {
  if (document.visibilityState === 'hidden') {
    flush()
    since = null
  } else if (running > 0) {
    since = performance.now()
  }
}

/** Arranca el reloj; devuelve la función que lo para (para usar en un efecto). */
export function startPlayClock() {
  running++
  if (running === 1) {
    since = document.visibilityState === 'hidden' ? null : performance.now()
    timer = window.setInterval(flush, FLUSH_EVERY)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', flush)
  }
  return () => {
    running--
    if (running > 0) return
    flush()
    since = null
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pagehide', flush)
  }
}

/** Tiempo jugado ahora mismo: lo guardado + lo que aún no se ha volcado. */
export function currentPlayTime() {
  const save = selectCurrentSave(useGame.getState())
  const pending = since === null ? 0 : performance.now() - since
  return (save?.playTimeMs ?? 0) + pending
}

/** 754 000 ms → "12:34"; con horas, "1:02:03". */
export function formatPlayTime(ms: number) {
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const two = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`
}
