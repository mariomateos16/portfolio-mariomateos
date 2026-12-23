import type { Project } from '../data/types'
import ExternalLinkText from './ExternalLinkText'
import Icon from './Icon'
import { ShowcaseDialogButton } from './ProjectShowcase'

interface ProjectCardProps {
  project: Project
  /** Tarjeta grande horizontal (como la primera tarjeta de vídeo de la referencia). */
  wide?: boolean
  /** En la tarjeta grande, imagen a la izquierda y texto a la derecha. */
  reverse?: boolean
}

/** Equivale a las tarjetas de vídeo de la referencia: imagen grande, título, texto y acciones. */
function ProjectCard({ project, wide = false, reverse = false }: ProjectCardProps) {
  const classes = ['card', 'project-card', wide && 'project-card--wide', reverse && 'project-card--reverse']
    .filter(Boolean)
    .join(' ')
  return (
    <article className={classes} data-card-focus>
      <div className="media project-card__media" data-reveal="mask">
        <div className="media__inner" data-parallax="5">
          <img
            data-reveal-img
            src={project.image.src}
            srcSet={project.image.srcSet}
            sizes={wide ? '(min-width: 1024px) 640px, 100vw' : '(min-width: 768px) 520px, 100vw'}
            width={project.image.width}
            height={project.image.height}
            style={project.imagePosition ? { objectPosition: project.imagePosition } : undefined}
            alt={`Captura del proyecto ${project.title}`}
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>

      <div className="project-card__body">
        {project.tags.length > 0 && (
          <ul className="project-card__tags" aria-label="Tecnologías">
            {project.tags.map((tag) => (
              <li key={tag} className="tag">
                {tag}
              </li>
            ))}
          </ul>
        )}
        <h3 className="title-md project-card__title">{project.title}</h3>
        <p className="project-card__desc">{project.description}</p>
        {project.showcase && <p className="showcase__note">{project.showcase.note}</p>}
        <div className="project-card__actions">
          {project.demoUrl && (
            <a className="btn btn--light btn--sm" href={project.demoUrl} target="_blank" rel="noopener noreferrer">
              Ver demo
              <ExternalLinkText context={project.title} />
              <Icon name="externalLink" className="btn__icon" />
            </a>
          )}
          {project.showcase && (
            <ShowcaseDialogButton title={project.title} showcase={project.showcase} className="btn btn--light btn--sm">
              <Icon name="play" className="btn__icon" />
              Ver vídeo y capturas
            </ShowcaseDialogButton>
          )}
          {project.repoUrl && (
            <a className="btn btn--secondary btn--sm" href={project.repoUrl} target="_blank" rel="noopener noreferrer">
              <Icon name="github" className="btn__icon" />
              Código
              <ExternalLinkText context={project.title} />
            </a>
          )}
        </div>
      </div>
    </article>
  )
}

export default ProjectCard
