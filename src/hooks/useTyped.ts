import { useEffect, type RefObject } from 'react'
import Typed, { type TypedOptions } from 'typed.js'

/**
 * Inicia Typed.js sobre el elemento cuando `enabled` es true y lo destruye al desmontar.
 * Con movimiento reducido muestra la primera frase fija, sin teclear.
 */
export function useTyped(ref: RefObject<HTMLElement | null>, options: TypedOptions, enabled = true, reduced = false) {
  useEffect(() => {
    const element = ref.current
    if (!element || !enabled) return

    if (reduced) {
      element.textContent = options.strings?.[0] ?? ''
      return () => {
        element.textContent = ''
      }
    }

    const typed = new Typed(element, options)
    return () => typed.destroy()
  }, [ref, options, enabled, reduced])
}
