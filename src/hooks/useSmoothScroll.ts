import { useCallback, useMemo, useRef } from 'react'
import type { SectionId } from '../data/types'

/**
 * Refs a las secciones y scroll suave hasta ellas.
 * Con movimiento reducido, el salto es instantáneo.
 */
export function useSmoothScroll() {
  const home = useRef<HTMLElement>(null)
  const skills = useRef<HTMLElement>(null)
  const projects = useRef<HTMLElement>(null)
  const about = useRef<HTMLElement>(null)
  const contact = useRef<HTMLElement>(null)

  const sectionRefs = useMemo(() => ({ home, skills, projects, about, contact }), [])

  const scrollToSection = useCallback(
    (id: SectionId) => {
      const section = sectionRefs[id].current
      if (!section) return

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const top = id === 'home' ? 0 : section.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' })

      // Mueve el foco a la sección para lectores de pantalla y teclado, sin volver a desplazar.
      section.focus({ preventScroll: true })
    },
    [sectionRefs],
  )

  return { sectionRefs, scrollToSection }
}
