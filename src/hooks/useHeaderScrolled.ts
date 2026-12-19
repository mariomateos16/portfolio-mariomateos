import { useEffect, useState } from 'react'

const SCROLLED_AT = 24

/**
 * Indica si se ha bajado lo suficiente para dar fondo a la cabecera.
 * La cabecera se queda fija siempre: no se oculta al bajar.
 */
export function useHeaderScrolled(): boolean {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      setScrolled(window.scrollY > SCROLLED_AT)
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return scrolled
}
