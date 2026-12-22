import { useRef, type ReactNode } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { gsap, useGSAP } from '../../lib/gsap'

export type ScreenTransition = 'fade' | 'iris' | 'wipe' | 'none'

interface ScreenProps {
  children: ReactNode
  className?: string
  transition?: ScreenTransition
  /** Elementos con [data-stagger] entran escalonados. */
  stagger?: boolean
  label?: string
}

/**
 * ¿Es la primera pantalla de la visita (enlace directo o recarga)? Entonces no hay transición:
 * el contenido se pinta a la primera (mejor LCP) y las transiciones quedan para la navegación.
 */
function isFirstEntry() {
  const state: unknown = window.history.state
  const idx = state && typeof state === 'object' && 'idx' in state ? Number(state.idx) : 0
  return idx === 0
}

/**
 * Contenedor de pantalla con transición de entrada (solo transform, opacity y clip-path).
 * fromTo + clearProps: compatible con el doble montaje de StrictMode.
 */
function Screen({ children, className, transition = 'fade', stagger = true, label }: ScreenProps) {
  const ref = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const root = ref.current
      if (!root || reduced || transition === 'none' || isFirstEntry()) return
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
      if (transition === 'iris') {
        tl.fromTo(
          root,
          { clipPath: 'circle(0% at 50% 50%)' },
          { clipPath: 'circle(75% at 50% 50%)', duration: 0.9, ease: 'power3.inOut', clearProps: 'clipPath' },
        )
      } else if (transition === 'wipe') {
        tl.fromTo(
          root,
          { clipPath: 'inset(0% 100% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'power3.inOut', clearProps: 'clipPath' },
        )
      } else {
        tl.fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power1.out', clearProps: 'opacity' })
      }
      const items = gsap.utils.toArray<HTMLElement>('[data-stagger]', root)
      if (stagger && items.length) {
        tl.fromTo(
          items,
          { opacity: 0, x: -24 },
          { opacity: 1, x: 0, duration: 0.6, stagger: 0.06, clearProps: 'opacity,transform' },
          transition === 'fade' ? 0.05 : 0.35,
        )
      }
    },
    { scope: ref, dependencies: [] },
  )

  return (
    <main ref={ref} className={['screen', className].filter(Boolean).join(' ')} aria-label={label}>
      {children}
    </main>
  )
}

export default Screen
