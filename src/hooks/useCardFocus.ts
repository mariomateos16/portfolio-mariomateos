import type { RefObject } from 'react'
import { MOTION_OK, ScrollTrigger, gsap, useGSAP } from '../lib/gsap'

/**
 * "Foco" de tarjeta, como en la referencia: la tarjeta que cruza el centro del viewport
 * gana un brillo de color (clase .is-focus) y lo pierde al salir.
 */
export function useCardFocus(scope: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>('[data-card-focus]', scope.current).forEach((card) => {
          ScrollTrigger.create({
            trigger: card,
            start: 'top 62%',
            end: 'bottom 38%',
            toggleClass: 'is-focus',
          })
        })
      })
      return () => mm.revert()
    },
    { scope },
  )
}
