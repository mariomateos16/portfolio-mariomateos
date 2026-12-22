import type { CSSProperties } from 'react'
import GameIcon from './GameIcon'

export interface MissionCardRow {
  label: string
  value: string
}

interface MissionCardProps {
  id: string
  title: string
  summary: string
  /** Filas de datos ("ESTADO · Pendiente"). Solo con datos existentes: nada inventado. */
  rows: MissionCardRow[]
  done: boolean
  secondary?: boolean
  /** Ya hay ruta fijada a esta misión. */
  routed?: boolean
  style?: CSSProperties
  className?: string
  onStart: () => void
  onRoute?: () => void
  onClose?: () => void
}

/**
 * Tarjeta de misión (referencias 06–07): panel oscuro translúcido, título en mayúsculas
 * condensadas, descripción corta y filas de datos separadas por una línea fina.
 */
function MissionCard({ id, title, summary, rows, done, secondary, routed, style, className, onStart, onRoute, onClose }: MissionCardProps) {
  return (
    <section id={id} className={['mission-card', className].filter(Boolean).join(' ')} style={style} aria-label={`Misión: ${title}`} data-no-pan>
      <p className={`mission-card__tag${done ? ' is-done' : ''}`}>{done ? 'Completada' : secondary ? 'Misión secundaria' : 'Misión principal'}</p>
      <h2 className="mission-card__title">{title}</h2>
      <p className="mission-card__summary">{summary}</p>
      {rows.length > 0 && (
        <dl className="mission-card__rows">
          {rows.map((row) => (
            <div key={row.label} className="mission-card__row">
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mission-card__foot">
        {onRoute && (
          <button type="button" className="g-btn g-btn--ghost g-btn--sm" aria-pressed={routed} onClick={onRoute}>
            <GameIcon name="route" />
            {routed ? 'Destino fijado' : 'Fijar destino'}
          </button>
        )}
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
