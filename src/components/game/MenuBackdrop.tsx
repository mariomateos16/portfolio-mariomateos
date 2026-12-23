import { useEffect, useRef } from 'react'
import yo from '../../assets/img/opt/yo-400.webp'
import { projects } from '../../data/projects'
import { useReducedMotion } from '../../hooks/useReducedMotion'

const CITY_BACKDROP = `${import.meta.env.BASE_URL}map/preview-backdrop.webp`

/**
 * Fondo de los menús: mi foto y capturas de mis proyectos, muy desenfocadas y con velo
 * (como el fondo desenfocado de la referencia, pero con material propio).
 * Parallax mínimo con el ratón, desactivado con movimiento reducido. La variante `save` usa la
 * miniatura inclinada de la ciudad del mapa.
 */
function MenuBackdrop({ variant = 'dark' }: { variant?: 'dark' | 'save' }) {
  const artRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const art = artRef.current
    if (!art || reduced || !window.matchMedia('(hover: hover)').matches) return
    let frame = 0
    let tx = 0
    let ty = 0
    const onMove = (event: PointerEvent) => {
      tx = (event.clientX / window.innerWidth - 0.5) * -24
      ty = (event.clientY / window.innerHeight - 0.5) * -16
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0
          art.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(1.08)`
        })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(frame)
      art.style.transform = ''
    }
  }, [reduced])

  if (variant === 'save') {
    return (
      <div className="backdrop backdrop--save" aria-hidden="true">
        {/* La ciudad del mapa (npm run city:preview), teñida con el degradado de la pantalla */}
        <img className="backdrop__city" src={CITY_BACKDROP} alt="" width={1600} height={900} decoding="async" />
      </div>
    )
  }

  return (
    <div className="backdrop" aria-hidden="true">
      <div ref={artRef} className="backdrop__art">
        <img src={yo} alt="" className="backdrop__img backdrop__img--a" width={400} height={400} decoding="async" />
        <img src={projects[1]?.image.src} alt="" className="backdrop__img backdrop__img--b" decoding="async" loading="lazy" />
        <img src={projects[3]?.image.src} alt="" className="backdrop__img backdrop__img--c" decoding="async" loading="lazy" />
      </div>
      <div className="backdrop__veil" />
    </div>
  )
}

export default MenuBackdrop
