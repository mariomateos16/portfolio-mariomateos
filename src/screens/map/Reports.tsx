/**
 * Secciones compartidas por la pausa, la lista de misiones y las pestañas INFORME y PROGRESO
 * del mapa. Todo el texto sale de src/data (a través de missions.ts y collectibles.ts).
 */
import GameIcon from '../../components/game/GameIcon'
import ProgressBar from '../../components/game/ProgressBar'
import TodoText from '../../components/game/TodoText'
import { collectibles } from '../../game/collectibles'
import { mainMissions, sideMissions } from '../../game/missions'
import { useCurrentSave, useProgress } from '../../hooks/useGameHooks'

export function ProgressSection() {
  const save = useCurrentSave()
  const progress = useProgress()
  return (
    <div className="pause__section">
      <ProgressBar value={progress.percent} label="Progreso total" />
      <h3 className="pause__subtitle">
        Misiones principales {progress.mains}/{progress.mainsTotal}
      </h3>
      <ul className="check-list">
        {mainMissions.map((mission) => (
          <li key={mission.id} data-done={save?.completedMissions.includes(mission.id) || undefined}>
            <GameIcon name={save?.completedMissions.includes(mission.id) ? 'check' : 'flag'} />
            {mission.title}
          </li>
        ))}
      </ul>
      <h3 className="pause__subtitle">
        Secundarias {progress.sides}/{progress.sidesTotal}
      </h3>
      <ul className="check-list">
        {sideMissions.map((mission) => (
          <li key={mission.id} data-done={save?.completedSide.includes(mission.id) || undefined}>
            <GameIcon name={save?.completedSide.includes(mission.id) ? 'check' : 'code'} />
            {mission.title}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function CollectiblesSection() {
  const save = useCurrentSave()
  const progress = useProgress()
  return (
    <div className="pause__section">
      <p className="pause__status">
        Encontrados {progress.collectibles}/{progress.collectiblesTotal}
      </p>
      <ul className="collectible-list">
        {collectibles.map((item) => {
          const found = save?.collectibles.includes(item.id) ?? false
          return (
            <li key={item.id} data-found={found || undefined}>
              <GameIcon name="cube" />
              <div>
                <strong>{found ? item.name : '???'}</strong>
                <p>{found ? (item.memory ?? <TodoText label={`recuerdo de "${item.name}"`} fallback="Un recuerdo por escribir." />) : item.hint}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

interface MissionListProps {
  onStart: (route: string, id: string) => void
  /** Distancia desde el jugador, si se conoce. */
  distanceOf?: (point: { x: number; y: number }) => string
}

export function MissionList({ onStart, distanceOf }: MissionListProps) {
  const save = useCurrentSave()
  return (
    <>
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
                    {mission.place}
                    {distanceOf ? ` · ${distanceOf(mission.pin)}` : ''}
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
    </>
  )
}
