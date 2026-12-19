import { useRef, type Ref } from 'react'
import { site } from '../data/site'
import type { Skill } from '../data/types'
import { useMarquee } from '../hooks/useMarquee'
import { useReveal } from '../hooks/useReveal'

interface SkillsProps {
  ref?: Ref<HTMLElement>
  skills: Skill[]
}

/** Copias por mitad de pista: la mitad debe ser más ancha que la pantalla más grande (1920 px). */
const COPIES_PER_HALF = 2

/**
 * Habilidades: titular y marquesina infinita de tecnologías.
 * Equivale a la tira "Scroll for more content" de la referencia.
 */
function Skills({ ref, skills }: SkillsProps) {
  const scopeRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLUListElement>(null)

  useReveal(scopeRef)
  useMarquee(trackRef)

  const copies = Array.from({ length: COPIES_PER_HALF * 2 }, (_, copy) => copy)

  return (
    <section ref={ref} id="skills" className="section skills" tabIndex={-1} aria-labelledby="skills-title" data-ambient="blue">
      <div ref={scopeRef}>
        <header className="container section-head">
          <h2 id="skills-title" className="title-lg">
            <span className="mask-line" data-reveal="line">
              <span>{site.sections.skills.title}</span>
            </span>
          </h2>
          <p className="lead" data-reveal="up">
            {site.sections.skills.subtitle}
          </p>
        </header>

        <div className="marquee">
          <ul ref={trackRef} className="marquee__track">
            {copies.map((copy) =>
              skills.map((skill) => (
                // Solo la primera copia es accesible; el resto es decorado del bucle.
                <li key={`${copy}-${skill.name}`} className="marquee__item" aria-hidden={copy > 0 ? true : undefined}>
                  <img
                    className="marquee__img"
                    src={skill.image}
                    alt={copy > 0 ? '' : skill.name}
                    width={96}
                    height={96}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="marquee__name">{skill.name}</span>
                </li>
              )),
            )}
          </ul>
        </div>
      </div>
    </section>
  )
}

export default Skills
