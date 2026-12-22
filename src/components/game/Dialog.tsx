import { useEffect, useId, useRef, type ReactNode } from 'react'
import { play } from '../../audio/sfx'

interface DialogProps {
  open: boolean
  title: string
  children?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  /** Acción destructiva: el botón de confirmar va en rojo. */
  danger?: boolean
  onConfirm?: () => void
  onClose: () => void
  /** Diálogo de contenido (pausa): sin botones de confirmar/cancelar. */
  bare?: boolean
  className?: string
}

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Diálogo modal: atrapa el foco, Esc cierra (y no llega a la pantalla de debajo), devuelve el
 * foco al elemento que lo abrió. role="alertdialog" para confirmaciones.
 */
function Dialog({
  open,
  title,
  children,
  confirmLabel = 'Aceptar',
  cancelLabel = 'Cancelar',
  danger = false,
  onConfirm,
  onClose,
  bare = false,
  className,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    const returnTo = document.activeElement as HTMLElement | null
    const first = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel?.querySelector<HTMLElement>(FOCUSABLE)
    first?.focus({ preventScroll: true })

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        play('back')
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab' || !panel) return
      const focusable = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (!focusable.length) return
      const firstEl = focusable[0]
      const lastEl = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === firstEl) {
        event.preventDefault()
        lastEl.focus()
      } else if (!event.shiftKey && document.activeElement === lastEl) {
        event.preventDefault()
        firstEl.focus()
      }
    }
    // Fase de captura en window: llega antes que los atajos de la pantalla.
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      if (returnTo && document.contains(returnTo)) returnTo.focus({ preventScroll: true })
    }
  }, [open])

  if (!open) return null

  return (
    <div className="dialog-scrim" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        ref={panelRef}
        className={['dialog', className].filter(Boolean).join(' ')}
        role={bare ? 'dialog' : 'alertdialog'}
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 id={titleId} className="dialog__title">
          {title}
        </h2>
        {children && <div className="dialog__body">{children}</div>}
        {!bare && (
          <div className="dialog__actions">
            <button
              type="button"
              className="g-btn g-btn--ghost"
              data-autofocus={danger || undefined}
              onClick={() => {
                play('back')
                onClose()
              }}
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              data-autofocus={danger ? undefined : true}
              className={`g-btn ${danger ? 'g-btn--danger' : 'g-btn--primary'}`}
              onClick={() => {
                play('select')
                onConfirm?.()
              }}
            >
              {confirmLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default Dialog
