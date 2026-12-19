import { useRef } from 'react'
import { MOTION_OK, ScrollTrigger, gsap, useGSAP } from '../lib/gsap'

const TONES = ['blue', 'plum', 'pink'] as const

/**
 * Resplandor fijo detrás del contenido que cambia de color entre secciones
 * (equivale a la capa de ambiente fija de la referencia, animada solo por opacidad).
 * Cada sección elige su tono con data-ambient="blue | plum | pink".
 */
function AmbientBackground() {
  const rootRef = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add(MOTION_OK, () => {
      const glows = Object.fromEntries(
        TONES.map((tone) => [tone, rootRef.current?.querySelector(`.ambient__glow--${tone}`)]),
      )
      const show = (tone: string | undefined) => {
        for (const key of TONES) {
          gsap.to(glows[key] ?? [], { opacity: key === tone ? 1 : 0, duration: 1, ease: 'power1.out', overwrite: true })
        }
      }

      gsap.utils.toArray<HTMLElement>('[data-ambient]').forEach((section) => {
        ScrollTrigger.create({
          trigger: section,
          start: 'top 55%',
          end: 'bottom 45%',
          onToggle: (self) => self.isActive && show(section.dataset.ambient),
        })
      })
    })
    return () => mm.revert()
  })

  return (
    <div ref={rootRef} className="ambient" aria-hidden="true">
      {TONES.map((tone) => (
        <div key={tone} className={`ambient__glow ambient__glow--${tone}`} />
      ))}
    </div>
  )
}

export default AmbientBackground
