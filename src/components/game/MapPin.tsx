import { useRef, type CSSProperties, type MouseEvent } from 'react'
import GameIcon from './GameIcon'
import type { GameIconName } from './gameIcons'

interface MapPinProps {
  /** Id de la misión: data-pin-id, para pasar el foco de la miniatura al mapa 3D. */
  pinId: string
  kind: 'main' | 'side'
  label: string
  icon?: GameIconName
  /** Letra para las secundarias. */
  letter?: string
  done: boolean
  selected: boolean
  /** "120 m" desde el jugador (se muestra bajo la chincheta seleccionada). */
  distance?: string
  /** Solo en el mapa plano: posición absoluta en el visor. En el 3D la coloca MapLibre. */
  style?: CSSProperties
  cardId?: string
  onSelect: () => void
  onActivate: () => void
  /** El gesto fue un arrastre del mapa: no cuenta como clic. */
  wasDrag: () => boolean
}

/**
 * Chincheta del mapa (referencias 05–07): gota blanca con icono oscuro; las principales, rosas y
 * más grandes. Seleccionada: anillo discontinuo animado y distancia debajo. Completada: marca de
 * verificación y color atenuado.
 * Ratón: pasar por encima selecciona y el clic inicia. Táctil: el primer toque selecciona y el
 * segundo inicia. Teclado: el foco selecciona y Enter inicia.
 */
function MapPin({ pinId, kind, label, icon, letter, done, selected, distance, style, cardId, onSelect, onActivate, wasDrag }: MapPinProps) {
  // ¿Estaba seleccionada al empezar el gesto? (el foco del toque la selecciona antes del clic)
  const selectedAtDown = useRef(false)

  return (
    <button
      type="button"
      className={`city-pin city-pin--${kind}`}
      data-pin-id={pinId}
      data-done={done || undefined}
      data-selected={selected || undefined}
      style={style}
      aria-label={`${label}. ${done ? 'Completada' : kind === 'main' ? 'Misión principal' : 'Misión secundaria'}${distance ? `, a ${distance}` : ''}. Enter para iniciar.`}
      aria-describedby={selected ? cardId : undefined}
      onPointerEnter={(event) => event.pointerType === 'mouse' && onSelect()}
      onPointerDown={() => {
        selectedAtDown.current = selected
      }}
      onFocus={onSelect}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation()
        if (event.detail === 0) {
          onActivate() // teclado
          return
        }
        if (wasDrag()) return
        if (selectedAtDown.current) onActivate()
        else onSelect()
      }}
    >
      <span className="city-pin__ring" aria-hidden="true" />
      <span className="city-pin__body" aria-hidden="true">
        {icon ? <GameIcon name={icon} className="city-pin__icon" /> : <span className="city-pin__letter">{letter}</span>}
        {done && (
          <span className="city-pin__done">
            <GameIcon name="check" />
          </span>
        )}
      </span>
      {selected && distance && (
        <span className="city-pin__distance" aria-hidden="true">
          {distance}
        </span>
      )}
    </button>
  )
}

export default MapPin
