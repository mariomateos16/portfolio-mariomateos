import { useEffect, type RefObject } from 'react'
import VanillaTilt, { type HTMLVanillaTiltElement, type TiltOptions } from 'vanilla-tilt'

/** Aplica VanillaTilt al elemento (si `enabled`) y elimina sus listeners al desmontar. */
export function useTilt(ref: RefObject<HTMLElement | null>, options: TiltOptions, enabled = true) {
  useEffect(() => {
    const element = ref.current
    if (!element || !enabled) return

    VanillaTilt.init(element, options)
    return () => {
      ;(element as HTMLVanillaTiltElement).vanillaTilt?.destroy()
      // destroy() deja un transform "neutro"; se quita para volver al estado inicial.
      element.style.transform = ''
    }
  }, [ref, options, enabled])
}
