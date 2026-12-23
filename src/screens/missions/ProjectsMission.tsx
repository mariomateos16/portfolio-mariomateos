import { Link } from 'react-router-dom'
import ExternalLinkText from '../../components/ExternalLinkText'
import GameIcon from '../../components/game/GameIcon'
import HiddenCube from '../../components/game/HiddenCube'
import { site } from '../../data/site'
import { completeSideMission } from '../../game/actions'
import { sideMissions } from '../../game/missions'
import { useCurrentSave } from '../../hooks/useGameHooks'
import MissionLayout from './MissionLayout'

/** Misión "Mis proyectos": cada proyecto es una misión secundaria. */
function ProjectsMission() {
  const save = useCurrentSave()
  const doneCount = sideMissions.filter((side) => save?.completedSide.includes(side.id)).length

  return (
    <MissionLayout
      mission="proyectos"
      title={site.sections.projects.title}
      path="/mision/proyectos"
      description="Proyectos de Mario Mateos: webs y aplicaciones con Next.js, React, Angular, Ionic y JavaScript, con demo, código o vídeo."
    >
      <div className="g-panel g-panel--flat projects-head" data-stagger>
        <p className="g-panel__lead">{site.sections.projects.subtitle}</p>
        <p className="g-panel__meta">
          Secundarias completadas {doneCount}/{sideMissions.length}
        </p>
        <HiddenCube id="proyectos" className="projects-head__cube" />
      </div>

      <ul className="quest-grid">
        {sideMissions.map((side) => {
          const { project } = side
          const done = save?.completedSide.includes(side.id) ?? false
          return (
            <li key={side.id} className="quest" data-done={done || undefined} data-stagger>
              <Link to={side.route} className="quest__media" tabIndex={-1} aria-hidden="true">
                <img
                  src={project.image.src}
                  srcSet={project.image.srcSet}
                  sizes="(min-width: 1100px) 520px, (min-width: 700px) 50vw, 100vw"
                  width={project.image.width}
                  height={project.image.height}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </Link>
              <div className="quest__body">
                <p className={`quest__status${done ? ' is-done' : ''}`}>
                  <GameIcon name={done ? 'check' : 'flag'} />
                  {done ? 'Completada' : 'Misión secundaria'}
                </p>
                <h2 className="quest__title">
                  <Link to={side.route}>{project.title}</Link>
                </h2>
                <ul className="quest__tags" aria-label="Tecnologías">
                  {project.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
                <p className="quest__desc">{project.description}</p>
                {project.showcase && <p className="quest__note">{project.showcase.note}</p>}
                <div className="quest__actions">
                  <Link to={side.route} className="g-btn g-btn--accent g-btn--sm">
                    <GameIcon name="eye" />
                    Ver detalle
                  </Link>
                  {project.demoUrl && (
                    <a className="g-btn g-btn--light g-btn--sm" href={project.demoUrl} target="_blank" rel="noopener noreferrer" onClick={() => completeSideMission(side.id)}>
                      Ver demo
                      <ExternalLinkText context={project.title} />
                      <GameIcon name="external" />
                    </a>
                  )}
                  {project.showcase && (
                    <Link to={side.route} className="g-btn g-btn--light g-btn--sm">
                      <GameIcon name="play" />
                      Vídeo y capturas
                    </Link>
                  )}
                  {project.repoUrl && (
                    <a className="g-btn g-btn--ghost g-btn--sm" href={project.repoUrl} target="_blank" rel="noopener noreferrer" onClick={() => completeSideMission(side.id)}>
                      <GameIcon name="github" />
                      Código
                      <ExternalLinkText context={project.title} />
                    </a>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </MissionLayout>
  )
}

export default ProjectsMission
