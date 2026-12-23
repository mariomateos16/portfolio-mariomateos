import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import ExternalLinkText from '../../components/ExternalLinkText'
import { ShowcaseGallery, ShowcaseVideo } from '../../components/ProjectShowcase'
import GameIcon from '../../components/game/GameIcon'
import { completeSideMission } from '../../game/actions'
import { sideMissionById, sideMissions } from '../../game/missions'
import NotFoundScreen from '../NotFoundScreen'
import MissionLayout from './MissionLayout'

/** Misión secundaria: detalle de un proyecto. Se completa al abrirla. */
function ProjectDetailMission() {
  const { slug = '' } = useParams()
  const side = sideMissionById(slug)

  useEffect(() => {
    if (side) completeSideMission(side.id)
  }, [side])

  if (!side) return <NotFoundScreen />

  const { project } = side
  const index = sideMissions.indexOf(side)
  const prev = sideMissions[(index - 1 + sideMissions.length) % sideMissions.length]
  const next = sideMissions[(index + 1) % sideMissions.length]

  return (
    <MissionLayout
      key={side.id}
      mission="proyectos"
      crumbs={[project.title]}
      title={project.title}
      path={side.route}
      description={project.description}
      backTo="/mision/proyectos"
      backLabel="Volver a proyectos"
    >
      <article className="g-panel project-detail" data-stagger>
        <div className="project-detail__media">
          {/* Sin demo pública: el vídeo ocupa el sitio de la captura */}
          {project.showcase ? (
            <ShowcaseVideo title={project.title} showcase={project.showcase} />
          ) : (
            <img
              src={project.image.src}
              srcSet={project.image.srcSet}
              sizes="(min-width: 1100px) 1000px, 100vw"
              width={project.image.width}
              height={project.image.height}
              alt={`Captura del proyecto ${project.title}`}
              decoding="async"
            />
          )}
        </div>
        <div className="project-detail__body">
          <ul className="quest__tags" aria-label="Tecnologías">
            {project.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
          <p className="project-detail__desc">{project.description}</p>
          {project.showcase && (
            <>
              <p className="showcase__note">{project.showcase.note}</p>
              <ShowcaseGallery title={project.title} showcase={project.showcase} />
            </>
          )}
          {(project.demoUrl || project.repoUrl) && (
            <div className="quest__actions">
              {project.demoUrl && (
                <a className="g-btn g-btn--accent" href={project.demoUrl} target="_blank" rel="noopener noreferrer">
                  Ver demo
                  <ExternalLinkText context={project.title} />
                  <GameIcon name="external" />
                </a>
              )}
              {project.repoUrl && (
                <a className="g-btn g-btn--ghost" href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                  <GameIcon name="github" />
                  Código
                  <ExternalLinkText context={project.title} />
                </a>
              )}
            </div>
          )}
        </div>
      </article>

      <nav className="project-nav" aria-label="Otros proyectos" data-stagger>
        <Link to={prev.route} className="project-nav__link">
          <GameIcon name="arrowLeft" />
          <span>
            <small>Anterior</small>
            {prev.title}
          </span>
        </Link>
        <Link to={next.route} className="project-nav__link project-nav__link--next">
          <span>
            <small>Siguiente</small>
            {next.title}
          </span>
          <GameIcon name="arrowRight" />
        </Link>
      </nav>
    </MissionLayout>
  )
}

export default ProjectDetailMission
