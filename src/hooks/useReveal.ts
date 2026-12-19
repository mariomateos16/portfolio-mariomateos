import type { RefObject } from 'react'
import { EASE, MOTION_OK, ScrollTrigger, gsap, useGSAP } from '../lib/gsap'

/**
 * Animaciones de entrada y parallax declarativas dentro de `scope`:
 *
 *  data-reveal="mask"   revelado por máscara: clip-path inset(100% 0 0 0) → inset(0), imagen 1.15 → 1
 *  data-reveal="up"     sube 40px con fundido
 *  data-reveal="line"   línea enmascarada: el hijo sube desde overflow:hidden
 *  data-reveal-img      (dentro de un "mask") imagen que se desescala al revelar
 *  data-parallax="12"   desplazamiento vertical ±12 % mientras cruza el viewport
 *
 * Solo actúa con prefers-reduced-motion: no-preference. Si no, el contenido ya está visible.
 * useGSAP revierte todo al desmontar (compatible con StrictMode).
 */
export function useReveal(scope: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add(MOTION_OK, () => {
        const root = scope.current
        if (!root) return
        const all = <T extends Element>(selector: string) => gsap.utils.toArray<T>(selector, root)

        // Revelado por máscara, escalonado entre elementos que entran a la vez.
        const masks = all<HTMLElement>('[data-reveal="mask"]')
        if (masks.length) {
          gsap.set(masks, { clipPath: 'inset(100% 0% 0% 0%)' })
          masks.forEach((mask) => {
            const image = mask.querySelector('[data-reveal-img]')
            if (image) gsap.set(image, { scale: 1.15 })
          })
          ScrollTrigger.batch(masks, {
            start: 'top 88%',
            once: true,
            onEnter: (batch) => {
              gsap.to(batch, {
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: 1.1,
                ease: EASE.out,
                stagger: 0.12,
                clearProps: 'clipPath',
              })
              const images = batch.flatMap((mask) => [...mask.querySelectorAll('[data-reveal-img]')])
              // clearProps: el zoom del hover (CSS) vuelve a mandar al terminar.
              if (images.length)
                gsap.to(images, { scale: 1, duration: 1.4, ease: EASE.out, stagger: 0.12, clearProps: 'transform' })
            },
          })
        }

        // Subida con fundido.
        const ups = all<HTMLElement>('[data-reveal="up"]')
        if (ups.length) {
          gsap.set(ups, { y: 40, opacity: 0 })
          ScrollTrigger.batch(ups, {
            start: 'top 90%',
            once: true,
            onEnter: (batch) =>
              gsap.to(batch, { y: 0, opacity: 1, duration: 0.9, ease: EASE.out, stagger: 0.08, clearProps: 'transform' }),
          })
        }

        // Líneas enmascaradas (titulares).
        all<HTMLElement>('[data-reveal="line"]').forEach((line) => {
          const inner = line.firstElementChild
          if (!inner) return
          gsap.fromTo(
            inner,
            { yPercent: 110 },
            {
              yPercent: 0,
              duration: 1,
              ease: EASE.expo,
              clearProps: 'transform',
              scrollTrigger: { trigger: line, start: 'top 90%', once: true },
            },
          )
        })

        // Parallax interior (imágenes dentro de su marco).
        all<HTMLElement>('[data-parallax]').forEach((element) => {
          const amount = Number(element.dataset.parallax) || 10
          gsap.fromTo(
            element,
            { yPercent: -amount },
            {
              yPercent: amount,
              ease: 'none',
              scrollTrigger: {
                trigger: element.parentElement ?? element,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            },
          )
        })
      })

      return () => mm.revert()
    },
    { scope },
  )
}
