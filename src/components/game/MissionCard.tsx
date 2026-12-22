import type { CSSProperties } from 'react'
import GameIcon from './GameIcon'

interface MissionCardProps {
  id: string
  initial: string
  title: string
  reward: string
  summary: string
  place: string
  distance?: string
  done: boolean
  secondary?: boolean
  style?: CSSProperties
  className?: string
  onStart: () => void
  onClose?: () => void
}

/**
 * Tarjeta de misión (captura 04): panel azul marino con borde superior rosa, cuadrado con
 * inicial, título condensado, recompensa, descripción, etiqueta y lugar.
 */
function MissionCard({ id, initial, title, reward, summary, place, distance, done, secondary, style, className, onStart, onClose }: MissionCardProps) {
  return (
    <section id={id} className={['mission-card', className].filter(Boolean).join(' ')} style={style} aria-label={`Misión: ${title}`} data-no-pan>
      <span className={`mission-card__tag${done ? ' is-done' : ''}`}>
        {done ? 'Completada' : secondary ? 'Secundaria' : 'Nueva misión'}
      </span>
      <div className="mission-card__head">
        <span className="mission-card__initial" aria-hidden="true">
          {initial}
        </span>
        <h2 className="mission-card__title">{title}</h2>
      </div>
      <p className="mission-card__reward">
        <GameIcon name="heart" className="mission-card__heart" />
        {reward}
      </p>
      <p className="mission-card__summary">{summary}</p>
      <div className="mission-card__foot">
        <span className="mission-card__place">
          <GameIcon name="pin" />
          {place}
          {distance && <span className="mission-card__distance">· {distance}</span>}
        </span>
        <button type="button" className="g-btn g-btn--accent g-btn--sm" onClick={onStart}>
          {done ? 'Repetir' : 'Iniciar'}
          <GameIcon name="arrowRight" />
        </button>
      </div>
      {onClose && (
        <button type="button" className="mission-card__close" aria-label="Cerrar tarjeta" onClick={onClose}>
          <GameIcon name="close" />
        </button>
      )}
    </section>
  )
}

export default MissionCard
