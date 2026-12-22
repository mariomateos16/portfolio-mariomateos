import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import Header from './components/Header'
import Hero from './components/Hero'
import SplashIntro from './components/SplashIntro'
import { navLinks } from './data/navLinks'
import { socials } from './data/socials'
import { useActiveSection } from './hooks/useActiveSection'
import { useInView } from './hooks/useInView'
import { useSmoothScroll } from './hooks/useSmoothScroll'
import { ScrollTrigger } from './lib/gsap'
import { shouldShowIntro } from './lib/intro'

// Lo que queda bajo el hero se carga en un chunk aparte (mismo módulo para ambas piezas).
const BelowFoldSections = lazy(() => import('./components/BelowFold').then((m) => ({ default: m.BelowFoldSections })))
const PageEnd = lazy(() => import('./components/BelowFold').then((m) => ({ default: m.PageEnd })))

function App() {
  const [showIntro] = useState(shouldShowIntro)
  const [introDone, setIntroDone] = useState(!showIntro)
  const onIntroDone = useCallback(() => setIntroDone(true), [])

  // true cuando las secciones diferidas ya están en el DOM.
  const [sectionsReady, setSectionsReady] = useState(false)
  const onSectionsReady = useCallback(() => setSectionsReady(true), [])

  const { sectionRefs, scrollToSection } = useSmoothScroll()
  const active = useActiveSection(sectionRefs, sectionsReady)

  // Un solo botón primario por vista: el CTA de la cabecera aparece cuando el del hero
  // sale de pantalla y se oculta en Contacto, que tiene su propio primario.
  const heroCtaRef = useRef<HTMLAnchorElement>(null)
  const heroCtaVisible = useInView(heroCtaRef)
  const contactVisible = useInView(sectionRefs.contact, false, sectionsReady)

  // Recalcula los ScrollTrigger cuando cargan las fuentes, las imágenes y las secciones diferidas.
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
    <div className="layout">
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
      {showIntro && <SplashIntro onDone={onIntroDone} />}
      <Header
        links={navLinks}
        socials={socials}
        active={active}
        showCta={!heroCtaVisible && !contactVisible}
        onNavigate={scrollToSection}
      />
      <main>
        <Hero ref={sectionRefs.home} socials={socials} introDone={introDone} ctaRef={heroCtaRef} onNavigate={scrollToSection} />
        {/* El hueco reservado evita que el pie suba pegado al hero mientras llega el chunk. */}
        <Suspense fallback={<div className="below-fold-placeholder" />}>
          <BelowFoldSections sectionRefs={sectionRefs} onReady={onSectionsReady} />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <PageEnd onNavigate={scrollToSection} />
      </Suspense>
    </div>
  )
}

export default App
