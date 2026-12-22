import Dialog from '../../components/game/Dialog'
import GameIcon from '../../components/game/GameIcon'
import { distanceLabel, mainMissions, sideMissions } from '../../game/missions'
import { useCurrentSave } from '../../hooks/useGameHooks'

interface MissionListDialogProps {
  open: boolean
  onClose: () => void
  onStart: (route: string, id: string) => void
}

/** Alternativa accesible al mapa: todas las misiones en una lista navegable. */
function MissionListDialog({ open, onClose, onStart }: MissionListDialogProps) {
  const save = useCurrentSave()
  return (
    <Dialog open={open} bare title="Misiones" onClose={onClose} className="mission-list-dialog">
      <h3 className="pause__subtitle">Principales</h3>
      <ul className="mission-list">
        {mainMissions.map((mission) => {
          const done = save?.completedMissions.includes(mission.id) ?? false
          return (
            <li key={mission.id}>
              <button type="button" className="mission-list__item" data-done={done || undefined} onClick={() => onStart(mission.route, mission.id)}>
                <span className="mission-list__initial" aria-hidden="true">
                  {mission.initial}
                </span>
                <span className="mission-list__text">
                  <strong>{mission.title}</strong>
                  <span>
                    {mission.place} · {distanceLabel(mission.pin)}
                  </span>
                </span>
                <span className="mission-list__status">
                  <GameIcon name={done ? 'check' : 'arrowRight'} />
                  {done ? 'Completada' : 'Iniciar'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <h3 className="pause__subtitle">Secundarias (proyectos)</h3>
      <ul className="mission-list">
        {sideMissions.map((mission) => {
          const done = save?.completedSide.includes(mission.id) ?? false
          return (
            <li key={mission.id}>
              <button type="button" className="mission-list__item" data-done={done || undefined} onClick={() => onStart(mission.route, mission.id)}>
                <span className="mission-list__initial mission-list__initial--side" aria-hidden="true">
                  {mission.title.charAt(0)}
                </span>
                <span className="mission-list__text">
                  <strong>{mission.title}</strong>
                  <span>{mission.project.tags.join(' · ')}</span>
                </span>
                <span className="mission-list__status">
                  <GameIcon name={done ? 'check' : 'arrowRight'} />
                  {done ? 'Completada' : 'Iniciar'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <button type="button" className="g-btn g-btn--ghost pause__back" onClick={onClose}>
        <GameIcon name="close" />
        Cerrar (Esc)
      </button>
    </Dialog>
  )
}

export default MissionListDialog
