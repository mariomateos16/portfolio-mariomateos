import { useEffect, type RefObject } from 'react'
import { contactItems } from '../data/contact'
import { navLinks } from '../data/navLinks'
import { projects } from '../data/projects'
import { skills } from '../data/skills'
import { socials } from '../data/socials'
import type { SectionId } from '../data/types'
import About from './About'
import AmbientBackground from './AmbientBackground'
import Contact from './Contact'
import Footer from './Footer'
import Projects from './Projects'
import Skills from './Skills'

/*
 * Todo lo que va debajo del hero vive en este módulo, que App carga con React.lazy: el primer
 * render solo necesita cabecera + hero y el resto llega en un chunk aparte.
 * Exporta dos piezas (mismo chunk): las secciones, que van dentro del <main> de App, y el final
 * de página (footer + capa de ambiente), que va fuera.
 */

interface SectionsProps {
  sectionRefs: Record<SectionId, RefObject<HTMLElement | null>>
  /** Se llama una vez montadas: App vuelve a enganchar observadores y recalcula ScrollTrigger. */
  onReady: () => void
}

export function BelowFoldSections({ sectionRefs, onReady }: SectionsProps) {
  useEffect(() => {
    onReady()
  }, [onReady])

  return (
    <>
      <About ref={sectionRefs.about} />
      <Skills ref={sectionRefs.skills} skills={skills} />
      <Projects ref={sectionRefs.projects} projects={projects} />
      <Contact ref={sectionRefs.contact} items={contactItems} socials={socials} />
    </>
  )
}

interface PageEndProps {
  onNavigate: (id: SectionId) => void
}

export function PageEnd({ onNavigate }: PageEndProps) {
  return (
    <>
      <Footer links={navLinks} socials={socials} onNavigate={onNavigate} />
      {/* Al final: sus ScrollTrigger se crean después de los pines de las secciones. */}
      <AmbientBackground />
    </>
  )
}
