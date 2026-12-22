import { useEffect, useRef } from 'react'
import { useGame, selectCurrentSave } from '../game/store'
import { progressOf } from '../game/progress'

/** document.title + meta description por pantalla. */
export function useDocumentMeta(title: string, description?: string) {
  useEffect(() => {
    document.title = `${title} | Mario Mateos`
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description)
  }, [title, description])
}

/**
 * Tecla Escape para la pantalla. Los diálogos la capturan antes (fase de captura) y paran la
 * propagación, así que la pantalla no la recibe mientras hay un diálogo abierto.
 */
export function useEscape(handler: () => void, enabled = true) {
  const saved = useRef(handler)
  useEffect(() => {
    saved.current = handler
  })
  useEffect(() => {
    if (!enabled) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      saved.current()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [enabled])
}

/** Partida en curso (ranura o invitado). */
export function useCurrentSave() {
  return useGame(selectCurrentSave)
}

export function useProgress() {
  return progressOf(useCurrentSave())
}

/** Guarda la ruta actual como "última visita" de la partida. */
export function useTrackLocation(path: string) {
  const setLocation = useGame((state) => state.setLocation)
  const hasSave = useGame((state) => selectCurrentSave(state) !== null)
  useEffect(() => {
    if (hasSave) setLocation(path)
  }, [path, hasSave, setLocation])
}

/** Puntero principal táctil (sin hover): se ocultan las teclas y se muestran botones. */
export function isCoarsePointer() {
  return window.matchMedia('(hover: none) and (pointer: coarse)').matches
}
