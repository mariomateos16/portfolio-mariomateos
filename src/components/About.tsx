import { useRef, type Ref } from 'react'
import { languages, timeline } from '../data/derived'
import { site, synopsis } from '../data/site'
import { useReveal } from '../hooks/useReveal'
import { DESKTOP, MOTION_OK, gsap, useGSAP } from '../lib/gsap'
import Icon from './Icon'
import LineBreaks from './LineBreaks'

interface AboutProps {
  ref?: Ref<HTMLElement>
}

/** Interpola entre dos colores hex (de rosa a melocotón, como el degradado medido). */
function mix(from: string, to: string, t: number) {
  const channel = (hex: string, index: number) => parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16)
  const value = [0, 1, 2].map((index) => Math.round(channel(from, index) + (channel(to, index) - channel(from, index)) * t))
  return `rgb(${value.join(' ')})`
}

const words = synopsis.split(' ')
const wordColors = words.map((_, index) => mix('#e9639b', '#fec497', index / Math.max(1, words.length - 1)))

/**
 * Sobre mí: escena fijada a pantalla completa con la sinopsis (titular + párrafo que se ilumina
 * palabra a palabra) y, debajo, la trayectoria (experiencia y formación) e idiomas.
 * Equivale a la escena "Tráiler" + sinopsis + "Featured News" de la referencia.
 */
function About({ ref }: AboutProps) {
  const scopeRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  useReveal(scopeRef)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add({ motion: MOTION_OK, desktop: DESKTOP }, (context) => {
        const { motion, desktop } = context.conditions as { motion: boolean; desktop: boolean }
        if (!motion) return
        const q = gsap.utils.selector(scopeRef)

        // Escena fijada: el fondo hace zoom inverso, las palabras se encienden y, al final,
        // la escena se reduce con esquinas redondeadas (clip-path) mientras sale.
        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: sceneRef.current,
              start: 'top top',
              end: desktop ? '+=160%' : '+=110%',
              scrub: true,
              pin: true,
              invalidateOnRefresh: true,
            },
          })
          .fromTo(q('.scene__art'), { scale: 1.14 }, { scale: 1, duration: 1 }, 0)
          .fromTo(q('.synopsis__word'), { opacity: 0.16 }, { opacity: 1, duration: 0.3, stagger: { amount: 0.4 } }, 0.04) // termina en 0.74, antes de la salida
          .fromTo(
            q('.scene__frame'),
            { scale: 1, clipPath: 'inset(0% 0% 0% 0% round 0px)' },
            { scale: 0.9, clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 0.22 },
            0.78,
          )
          .fromTo(q('.scene__veil'), { opacity: 0.85 }, { opacity: 1, duration: 0.22 }, 0.78)

        // La línea vertical de la trayectoria se dibuja.
        gsap.fromTo(
          q('.timeline__line'),
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: { trigger: q('.timeline__track')[0], start: 'top 70%', end: 'bottom 60%', scrub: true },
          },
        )
      })
      return () => mm.revert()
    },
    { scope: scopeRef },
  )

  return (
    <section ref={ref} id="about" className="section section--over about" tabIndex={-1} aria-labelledby="about-title" data-ambient="plum">
      <div ref={scopeRef}>
        <div ref={sceneRef} className="scene">
          <div className="scene__frame">
            <div className="scene__art" aria-hidden="true">
              <div className="scene__sky" />
              <div className="scene__sun" />
            </div>
            <div className="scene__veil" aria-hidden="true" />
            <div className="scene__content synopsis">
              <h2 id="about-title" className="title-wide synopsis__title">
                <span className="mask-line" data-reveal="line">
                  <span className="text-gradient">{site.sections.about.title}</span>
                </span>
              </h2>
              <p className="synopsis__text">
                {words.map((word, index) => (
                  <span key={index}>
                    <span className="synopsis__word" style={{ color: wordColors[index] }}>
                      {word}
                    </span>{' '}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>

        <div className="container about__grid">
          <div className="timeline">
            <h3 className="eyebrow timeline__heading" data-reveal="up">
              {site.sections.about.experience} y {site.sections.about.certificates.toLowerCase()}
            </h3>
            <div className="timeline__track">
            <span className="timeline__line" aria-hidden="true" />
            <ol className="timeline__list">
              {timeline.map((item) => (
                <li key={item.title} className="timeline__item" data-reveal="up">
                  <p className="timeline__date">{item.date}</p>
                  <span className="timeline__dot" aria-hidden="true">
                    <Icon name={item.kind === 'experience' ? 'briefcase' : 'graduationCap'} />
                  </span>
                  <div className="timeline__body">
                    <span className="tag">
                      {item.kind === 'experience' ? site.sections.about.experience : site.sections.about.certificates}
                    </span>
                    <h4 className="timeline__title">{item.title}</h4>
                    {item.subtitle && <p className="timeline__subtitle">{item.subtitle}</p>}
                    {item.lines.length > 0 && (
                      <p className="timeline__text">
                        <LineBreaks lines={item.lines} />
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
            </div>
          </div>

          <aside className="card languages" data-reveal="up" aria-labelledby="languages-title">
            <h3 id="languages-title" className="title-md languages__title">
              {site.sections.about.languages}
            </h3>
            <ul className="languages__list">
              {languages.map((language) => (
                <li key={language.lines.join(' ')} className="languages__item">
                  <span className="languages__name">{language.lines[0]}</span>
                  <span className="languages__level">{language.lines.slice(1).join(' ')}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  )
}

export default About
