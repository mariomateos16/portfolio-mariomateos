import { findCollectible } from '../../game/actions'
import { useGame } from '../../game/store'
import { useCurrentSave } from '../../hooks/useGameHooks'

interface HiddenCubeProps {
  id: string
  className?: string
}

/**
 * Coleccionable escondido: un mini cubo con M, discreto pero accesible con ratón, táctil
 * (área de 44 px) y teclado (es un botón con aria-label).
 */
function HiddenCube({ id, className }: HiddenCubeProps) {
  const save = useCurrentSave()
  const inPocket = useGame((state) => state.pocket.includes(id))
  const found = save ? save.collectibles.includes(id) : inPocket
  return (
    <button
      type="button"
      className={['hidden-cube', found && 'is-found', className].filter(Boolean).join(' ')}
      aria-label={found ? 'Coleccionable ya encontrado: cubo M' : 'Objeto escondido: cubo M'}
      aria-disabled={found || undefined}
      onClick={() => {
        if (!found) findCollectible(id)
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path className="hidden-cube__body" d="M12 2.5 20.5 7.3v9.4L12 21.5l-8.5-4.8V7.3z" />
        <path className="hidden-cube__m" d="M8.2 15.5V9l3.8 3 3.8-3v6.5" />
      </svg>
    </button>
  )
}

export default HiddenCube
