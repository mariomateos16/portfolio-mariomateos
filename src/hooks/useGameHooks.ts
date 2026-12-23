import { useEffect, useRef } from 'react'
import { useGame, selectCurrentSave } from '../game/store'
import { progressOf } from '../game/progress'

const setMeta = (selector: string, value: string) => document.querySelector(selector)?.setAttribute('content', value)

/**
 * Metadatos por pantalla: document.title, meta description, sus copias de Open Graph y Twitter y,
 * si el build puso canonical/og:url (dominio propio, vite/seo.ts), la URL de esta ruta.
 * `noindex`: pantallas que no deben salir en buscadores (la 404).
 * `exact`: el título va tal cual, sin « | Mario Mateos» (la pantalla de inicio).
 */
export function useDocumentMeta(title: string, description?: string, options: { noindex?: boolean; exact?: boolean } = {}) {
  const { noindex = false, exact = false } = options
  useEffect(() => {
    const full = exact ? title : `${title} | Mario Mateos`
    document.title = full
    setMeta('meta[property="og:title"]', full)
    setMeta('meta[name="twitter:title"]', full)
    if (description) {
      setMeta('meta[name="description"]', description)
      setMeta('meta[property="og:description"]', description)
      setMeta('meta[name="twitter:description"]', description)
    }
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (canonical) {
      const url = new URL(window.location.pathname, canonical.href).href
      canonical.href = url
      setMeta('meta[property="og:url"]', url)
    }
    if (!noindex) return
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex'
    document.head.appendChild(robots)
    return () => robots.remove()
  }, [title, description, noindex, exact])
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
