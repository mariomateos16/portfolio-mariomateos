import { useEffect, useRef } from 'react'
import yo from '../../assets/img/opt/yo-400.webp'
import { projects } from '../../data/projects'
import { useReducedMotion } from '../../hooks/useReducedMotion'

/**
 * Fondo de los menús: mi foto y capturas de mis proyectos, muy desenfocadas y con velo
 * (como el fondo desenfocado de la referencia, pero con material propio).
 * Parallax mínimo con el ratón, desactivado con movimiento reducido.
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
        <svg className="backdrop__skyline" viewBox="0 0 800 300" preserveAspectRatio="xMaxYMax meet" focusable="false">
          {/* Siluetas propias: skyline y cubos */}
          <path d="M0 300V190h40v-40h30v60h25V120h50v180zM160 300V160h35V90h45v210zM260 300V140l40-30 40 30v160zM360 300V60h60v240zM440 300V170h30v-30h40v160zM530 300V110h55v190zM600 300V180h40v120zM660 300V80l35-25 35 25v220zM745 300V150h55v150z" />
          <path d="M520 70 545 56l25 14v28l-25 14-25-14z M610 30l18-10 18 10v20l-18 10-18-10z" />
        </svg>
      </div>
    )
  }

  return (
    <div className="backdrop" aria-hidden="true">
      <div ref={artRef} className="backdrop__art">
        <img src={yo} alt="" className="backdrop__img backdrop__img--a" width={400} height={400} decoding="async" />
        <img src={projects[1]?.image.src} alt="" className="backdrop__img backdrop__img--b" decoding="async" loading="lazy" />
        <img src={projects[4]?.image.src} alt="" className="backdrop__img backdrop__img--c" decoding="async" loading="lazy" />
      </div>
      <div className="backdrop__veil" />
    </div>
  )
}

export default MenuBackdrop
