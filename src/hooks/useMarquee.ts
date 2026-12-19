import type { RefObject } from 'react'
import { MOTION_OK, ScrollTrigger, gsap, useGSAP } from '../lib/gsap'

/**
 * Marquesina infinita: la pista (con el contenido duplicado) se desplaza un 50 % en bucle.
 * La velocidad del scroll la acelera y el sentido del scroll la invierte; luego vuelve a la base.
 */
export function useMarquee(trackRef: RefObject<HTMLElement | null>, secondsPerLoop = 40) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const track = trackRef.current
        if (!track) return

        const loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: secondsPerLoop, repeat: -1 })
        // Margen para poder ir hacia atrás sin llegar al inicio del bucle.
        loop.totalTime(secondsPerLoop * 1000)

        ScrollTrigger.create({
          trigger: track,
          start: 'top bottom',
          end: 'bottom top',
          onUpdate: (self) => {
            const direction = self.direction
            const boost = gsap.utils.clamp(1, 7, 1 + Math.abs(self.getVelocity()) / 350)
            gsap.to(loop, {
              timeScale: direction * boost,
              duration: 0.2,
              overwrite: true,
              onComplete: () => {
                gsap.to(loop, { timeScale: direction, duration: 1.2, ease: 'power2.out', overwrite: true })
              },
            })
          },
        })
      })
      return () => mm.revert()
    },
    { dependencies: [secondsPerLoop] },
  )
}
