import { useRef, type Ref } from 'react'
import { site } from '../data/site'
import type { Project } from '../data/types'
import { useCardFocus } from '../hooks/useCardFocus'
import { useReveal } from '../hooks/useReveal'
import ProjectCard from './ProjectCard'

/** Cuántos proyectos se muestran como tarjeta grande horizontal (el resto, en rejilla 2×2). */
const WIDE_COUNT = 2

interface ProjectsProps {
  ref?: Ref<HTMLElement>
  projects: Project[]
}

/**
 * Proyectos: dos tarjetas grandes horizontales (con la imagen a lados alternos) y el resto en
 * rejilla. Equivale a las tarjetas de vídeo/promo de la referencia.
 */
function Projects({ ref, projects }: ProjectsProps) {
  const scopeRef = useRef<HTMLDivElement>(null)
  useReveal(scopeRef)
  useCardFocus(scopeRef)

  return (
    <section ref={ref} id="projects" className="section projects" tabIndex={-1} aria-labelledby="projects-title" data-ambient="plum">
      <div ref={scopeRef}>
        <header className="container section-head">
          <h2 id="projects-title" className="title-lg">
            <span className="mask-line" data-reveal="line">
              <span>{site.sections.projects.title}</span>
            </span>
          </h2>
          <p className="lead" data-reveal="up">
            {site.sections.projects.subtitle}
          </p>
        </header>

        <div className="container projects__grid">
          {projects.map((project, index) => (
            <ProjectCard
              key={project.title}
              project={project}
              wide={index < WIDE_COUNT}
              reverse={index < WIDE_COUNT && index % 2 === 1}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

export default Projects
