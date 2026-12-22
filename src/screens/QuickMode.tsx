import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import GameIcon from '../components/game/GameIcon'
import Header from '../components/Header'
import Hero from '../components/Hero'
import { navLinks } from '../data/navLinks'
import { socials } from '../data/socials'
import { useActiveSection } from '../hooks/useActiveSection'
import { useDocumentMeta } from '../hooks/useGameHooks'
import { useInView } from '../hooks/useInView'
import { useSmoothScroll } from '../hooks/useSmoothScroll'
import { ScrollTrigger } from '../lib/gsap'
// Estilos del portafolio de una página (solo se cargan en este modo).
import '../styles/header.css'
import '../styles/sections.css'
import '../styles/projects.css'
import '../styles/about.css'
import '../styles/footer.css'
import '../styles/quick.css'

const BelowFoldSections = lazy(() => import('../components/BelowFold').then((m) => ({ default: m.BelowFoldSections })))
const PageEnd = lazy(() => import('../components/BelowFold').then((m) => ({ default: m.PageEnd })))

/**
 * MODO RÁPIDO: el portafolio completo en una sola página con scroll (es el portafolio de
 * portfolio-react, con los mismos componentes). Sin juego: no cuenta ni borra progreso.
 */
function QuickMode() {
  useDocumentMeta(
    'Portafolio completo',
    'Portafolio de Mario Mateos en una sola página: sobre mí, habilidades, proyectos, experiencia, certificados y contacto.',
  )

  const [sectionsReady, setSectionsReady] = useState(false)
  const onSectionsReady = useCallback(() => setSectionsReady(true), [])

  const { sectionRefs, scrollToSection } = useSmoothScroll()
  const active = useActiveSection(sectionRefs, sectionsReady)

  const heroCtaRef = useRef<HTMLAnchorElement>(null)
  const heroCtaVisible = useInView(heroCtaRef)
  const contactVisible = useInView(sectionRefs.contact, false, sectionsReady)

  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh()
    document.fonts?.ready.then(refresh)
    window.addEventListener('load', refresh)
    return () => window.removeEventListener('load', refresh)
  }, [])

  useEffect(() => {
    if (sectionsReady) ScrollTrigger.refresh()
  }, [sectionsReady])

  return (
    <div className="layout quick-mode">
      <a
        className="skip-link"
        href="#home"
        onClick={(event) => {
          event.preventDefault()
          scrollToSection('home')
        }}
      >
        Saltar al contenido
      </a>
      <Header
        links={navLinks}
        socials={socials}
        active={active}
        showCta={!heroCtaVisible && !contactVisible}
        onNavigate={scrollToSection}
      />
      <main>
        <Hero ref={sectionRefs.home} socials={socials} introDone ctaRef={heroCtaRef} onNavigate={scrollToSection} />
        <Suspense fallback={<div className="below-fold-placeholder" />}>
          <BelowFoldSections sectionRefs={sectionRefs} onReady={onSectionsReady} />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <PageEnd onNavigate={scrollToSection} />
      </Suspense>
      <Link to="/" className="quick-back">
        <GameIcon name="cube" />
        Volver al juego
      </Link>
    </div>
  )
}

export default QuickMode
