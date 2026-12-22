import { useEffect, useRef } from 'react'
import { play } from '../../audio/sfx'
import { useUi, type ToastItem } from '../../game/ui'
import { isMotionReduced } from '../../hooks/useReducedMotion'
import { gsap } from '../../lib/gsap'
import GameIcon from './GameIcon'

const VISIBLE_MS = 3600

function Toast({ toast }: { toast: ToastItem }) {
  const ref = useRef<HTMLDivElement>(null)
  const dismiss = useUi((state) => state.dismissToast)

  useEffect(() => {
    if (toast.sound) play(toast.sound)
  }, [toast])

  useEffect(() => {
    const node = ref.current
    const reduced = isMotionReduced()
    const done = () => dismiss(toast.id)
    if (node && !reduced) {
      gsap.fromTo(
        node,
        { y: -24, opacity: 0, clipPath: 'inset(0% 50% 0% 50%)' },
        { y: 0, opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 0.5, ease: 'expo.out' },
      )
    }
    const timer = window.setTimeout(() => {
      if (node && !reduced) gsap.to(node, { opacity: 0, y: -12, duration: 0.3, onComplete: done })
      else done()
    }, VISIBLE_MS)
    return () => {
      window.clearTimeout(timer)
      if (node) gsap.killTweensOf(node)
    }
  }, [toast, dismiss])

  return (
    <div ref={ref} className={`toast toast--${toast.tone ?? 'info'}`}>
      <span className="toast__badge">
        <GameIcon name={toast.icon} />
      </span>
      <span className="toast__text">
        <strong className="toast__title">{toast.title}</strong>
        {toast.text && <span className="toast__sub">{toast.text}</span>}
      </span>
      <button type="button" className="toast__close" aria-label="Cerrar aviso" onClick={() => dismiss(toast.id)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </div>
  )
}

/** Avisos de logro: uno cada vez (cola), anunciados con aria-live. */
function ToastHost() {
  const current = useUi((state) => state.toasts[0])
  return (
    <div className="toast-host" role="status" aria-live="polite" aria-atomic="true">
      {current && <Toast key={current.id} toast={current} />}
    </div>
  )
}

export default ToastHost
