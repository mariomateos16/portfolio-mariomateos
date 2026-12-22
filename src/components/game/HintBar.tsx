export interface Hint {
  /** Tecla que se muestra en escritorio (p. ej. "Enter", "Esc", "↑↓"). */
  keys: string
  label: string
  /** Si tiene acción, es un botón (y en táctil se ve como botón). Si no, solo informa. */
  onClick?: () => void
  /** Solo informativa en teclado: se oculta en pantallas táctiles. */
  keyboardOnly?: boolean
}

interface HintBarProps {
  hints: Hint[]
  className?: string
}

/**
 * Indicaciones de controles (abajo a la derecha, como en las referencias).
 * En táctil desaparecen las teclas y quedan solo los botones con acción.
 */
function HintBar({ hints, className }: HintBarProps) {
  return (
    <div className={['hintbar', className].filter(Boolean).join(' ')} role="group" aria-label="Controles">
      {hints.map((hint) =>
        hint.onClick ? (
          <button key={hint.label} type="button" className="hint hint--action" onClick={hint.onClick}>
            <span className="hint__label">{hint.label}</span>
            <kbd className="hint__key">{hint.keys}</kbd>
          </button>
        ) : (
          <span key={hint.label} className={`hint${hint.keyboardOnly === false ? '' : ' hint--keyboard'}`}>
            <span className="hint__label">{hint.label}</span>
            <kbd className="hint__key">{hint.keys}</kbd>
          </span>
        ),
      )}
    </div>
  )
}

export default HintBar
