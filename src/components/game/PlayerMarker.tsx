import type { CSSProperties } from 'react'
import GameIcon from './GameIcon'

interface PlayerMarkerProps {
  /** Hacia dónde mira la flecha (grados, 0 = norte), p. ej. hacia el destino. */
  heading: number
  /** Dónde está (texto accesible). */
  where: string
  style?: CSSProperties
  onClick: () => void
  wasDrag: () => boolean
}

/** Jugador (referencia 05): círculo oscuro con flecha y anillo discontinuo blanco. */
function PlayerMarker({ heading, where, style, onClick, wasDrag }: PlayerMarkerProps) {
  return (
    <button
      type="button"
      className="city-player"
      style={{ ...style, '--heading': `${heading}deg` } as CSSProperties}
      aria-label={`Estás aquí: ${where}. Volver a ver el prólogo.`}
      onClick={(event) => {
        event.stopPropagation()
        if (event.detail !== 0 && wasDrag()) return
        onClick()
      }}
    >
      <span className="city-player__ring" aria-hidden="true" />
      <span className="city-player__dot" aria-hidden="true">
        <GameIcon name="navigation" className="city-player__arrow" />
      </span>
    </button>
  )
}

export default PlayerMarker
