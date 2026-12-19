import { useEffect, useState, type RefObject } from 'react'

/**
 * true mientras el elemento esté (aunque sea en parte) dentro del viewport.
 * `ready` permite volver a enganchar el observador si el elemento se monta más tarde.
 */
export function useInView(ref: RefObject<Element | null>, initial = true, ready = true) {
  const [inView, setInView] = useState(initial)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, ready])

  return inView
}
