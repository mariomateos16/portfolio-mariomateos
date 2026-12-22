import { useRef, type CSSProperties, type MouseEvent } from 'react'
import GameIcon from './GameIcon'
import type { GameIconName } from './gameIcons'

interface MapPinProps {
  kind: 'main' | 'side'
  label: string
  icon?: GameIconName
  /** Letra para las secundarias. */
  letter?: string
  done: boolean
  selected: boolean
  distance?: string
  x: number
  y: number
  cardId?: string
  onSelect: () => void
  onActivate: () => void
  /** El gesto fue un arrastre del mapa: no cuenta como clic. */
  wasDrag: () => boolean
}

/**
 * Chincheta (captura 04): círculo oscuro con icono y anillo; insignia rosa de recompensa.
 * No completada: anillo animado. Completada: marca de verificación.
 * Ratón: pasar por encima muestra la tarjeta y el clic inicia. Táctil: el primer toque muestra
 * la tarjeta y el segundo inicia. Teclado: el foco muestra la tarjeta y Enter inicia.
 */
function MapPin({ kind, label, icon, letter, done, selected, distance, x, y, cardId, onSelect, onActivate, wasDrag }: MapPinProps) {
  // ¿Estaba seleccionada al empezar el gesto? (el foco del toque la selecciona antes del clic)
  const selectedAtDown = useRef(false)
  const style = { left: `${x}px`, top: `${y}px` } as CSSProperties

  return (
    <button
      type="button"
      className={`map-pin map-pin--${kind}`}
      data-done={done || undefined}
      data-selected={selected || undefined}
      style={style}
      aria-label={`${label}. ${done ? 'Completada' : kind === 'main' ? 'Nueva misión' : 'Misión secundaria'}${distance ? `, a ${distance}` : ''}. Enter para iniciar.`}
      aria-describedby={selected ? cardId : undefined}
      onPointerEnter={(event) => event.pointerType === 'mouse' && onSelect()}
      onPointerDown={() => {
        selectedAtDown.current = selected
      }}
      onFocus={onSelect}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        if (event.detail === 0) {
          onActivate() // teclado
          return
        }
        if (wasDrag()) return
        if (selectedAtDown.current) onActivate()
        else onSelect()
      }}
    >
      <span className="map-pin__head">
        <span className="map-pin__ring" aria-hidden="true" />
        {icon ? <GameIcon name={icon} className="map-pin__icon" /> : <span className="map-pin__letter">{letter}</span>}
        <span className="map-pin__badge" aria-hidden="true">
          <GameIcon name={done ? 'check' : 'heart'} />
        </span>
      </span>
      {distance && kind === 'main' && <span className="map-pin__distance">{distance}</span>}
    </button>
  )
}

export default MapPin
