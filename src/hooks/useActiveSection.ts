import { useEffect, useState, type RefObject } from 'react'
import type { SectionId } from '../data/types'

/**
 * Sección visible en la franja central del viewport (para resaltar el enlace activo).
 * `ready` cambia cuando llegan secciones montadas más tarde (carga diferida): el observador se
 * vuelve a crear para incluirlas.
 */
export function useActiveSection(refs: Record<SectionId, RefObject<HTMLElement | null>>, ready = true) {
  const [active, setActive] = useState<SectionId>('home')

  useEffect(() => {
    const entries = Object.entries(refs) as [SectionId, RefObject<HTMLElement | null>][]
    const observer = new IntersectionObserver(
      (observed) => {
        for (const entry of observed) {
          if (!entry.isIntersecting) continue
          const match = entries.find(([, ref]) => ref.current === entry.target)
          if (match) setActive(match[0])
        }
      },
      // Línea de detección a ~40 % de la altura de la ventana.
      { rootMargin: '-40% 0px -59% 0px' },
    )

    for (const [, ref] of entries) if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [refs, ready])

  return active
}
