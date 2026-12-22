import { useEffect, useRef, useState } from 'react'
import { isMotionReduced } from '../../hooks/useReducedMotion'
import { gsap } from '../../lib/gsap'

interface ProgressBarProps {
  /** 0..100 (ya redondeado) */
  value: number
  /** Valor desde el que se anima al montar (p. ej. el % antes de completar una misión). */
  from?: number | null
  label?: string
  className?: string
  /** Retraso de la animación (s). */
  delay?: number
}

/**
 * Barra de progreso con contador animado. Anima transform y el número (nada de layout).
 * El DOM lo escribe la animación: React solo pinta el valor inicial, que no cambia.
 */
function ProgressBar({ value, from, label = 'Progreso', className, delay = 0 }: ProgressBarProps) {
  const fillRef = useRef<HTMLSpanElement>(null)
  const numberRef = useRef<HTMLSpanElement>(null)
  const [initial] = useState(() => from ?? value)
  const shown = useRef(initial)

  useEffect(() => {
    const fill = fillRef.current
    const number = numberRef.current
    if (!fill || !number) return
    const render = (v: number) => {
      shown.current = v
      fill.style.transform = `scaleX(${v / 100})`
      number.textContent = `${Math.round(v)} %`
    }
    if (isMotionReduced() || shown.current === value) {
      render(value)
      return
    }
    const state = { v: shown.current }
    const tween = gsap.to(state, {
      v: value,
      duration: 1.2,
      delay,
      ease: 'power2.out',
      onUpdate: () => render(state.v),
    })
    // Al limpiar (StrictMode o nuevo valor) se para donde iba: la siguiente sigue desde ahí.
    return () => {
      tween.kill()
    }
  }, [value, delay])

  return (
    <div
      className={['progress', className].filter(Boolean).join(' ')}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={`${value} %`}
    >
      <span className="progress__track">
        <span ref={fillRef} className="progress__fill" style={{ transform: `scaleX(${initial / 100})` }} />
      </span>
      <span ref={numberRef} className="progress__value" aria-hidden="true">
        {Math.round(initial)} %
      </span>
    </div>
  )
}

export default ProgressBar
