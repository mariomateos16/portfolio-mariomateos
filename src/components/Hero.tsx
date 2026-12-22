import { useEffect, useRef, type MouseEvent, type Ref } from 'react'
import yo from '../assets/img/opt/yo-400.webp'
import { tiltOptions, typedOptions } from '../config/effects'
import { site } from '../data/site'
import { typedStrings } from '../data/typedStrings'
import type { SectionId, SocialLink } from '../data/types'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { useTilt } from '../hooks/useTilt'
import { useTyped } from '../hooks/useTyped'
import { EASE, MOTION_OK, gsap, useGSAP } from '../lib/gsap'
import Icon from './Icon'
import SocialIcons from './SocialIcons'

interface HeroAction {
  label: string
  onClick: () => void
}

interface HeroProps {
  ref?: Ref<HTMLElement>
  socials: SocialLink[]
  /** La intro ha terminado: arranca la entrada secuenciada. */
  introDone: boolean
  /** Referencia al CTA principal, para saber cuándo sale de pantalla. */
  ctaRef?: Ref<HTMLAnchorElement>
  onNavigate?: (id: SectionId) => void
  /**
   * Prólogo del juego: el CTA pasa a ser `primaryAction` ("Comenzar"), el indicador de scroll
   * pasa a `skipAction` ("Saltar prólogo") y no hay salida fijada por scroll.
   * Sin estas props, el hero se comporta como en el portafolio de una página.
   */
  primaryAction?: HeroAction
  skipAction?: HeroAction
}

/**
 * Hero: MISMO reparto que el original (texto a la izquierda, foto a la derecha; apilado en móvil).
 */
function Hero({ ref, socials, introDone, ctaRef, onNavigate, primaryAction, skipAction }: HeroProps) {
  const isPrologue = Boolean(primaryAction)
  const scopeRef = useRef<HTMLDivElement>(null)
  const typingRef = useRef<HTMLSpanElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const entranceRef = useRef<gsap.core.Timeline | null>(null)
  const reduced = useReducedMotion()

  useTyped(typingRef, typedOptions, introDone, reduced)
  useTilt(frameRef, tiltOptions, !reduced)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        // Ajuste "Reducir movimiento" del juego: sin entrada ni salida animadas.
        if (reduced) return
        const q = gsap.utils.selector(scopeRef)

        // ---- Entrada secuenciada (se reproduce al terminar la intro) ----
        // Siempre fromTo con valores finales explícitos: con StrictMode el efecto se monta dos
        // veces y un .from() leería como destino un valor a medias (p. ej. la transición CSS
        // de transform de .btn), dejando el botón desplazado. clearProps devuelve el control
        // al CSS (hover de los botones) al terminar.
        const entrance = gsap.timeline({ paused: true, defaults: { ease: EASE.expo } })
        entrance
          .fromTo(q('.hero__line > span'), { yPercent: 115 }, { yPercent: 0, duration: 1.2, stagger: 0.12, clearProps: 'transform' })
          .fromTo(
            q('.hero__typed'),
            { opacity: 0, y: 16 },
            { opacity: 1, y: 0, duration: 0.8, ease: EASE.out, clearProps: 'transform,opacity' },
            '-=0.7',
          )
          .fromTo(
            q('.hero__frame'),
            { clipPath: 'inset(100% 0% 0% 0% round 25px)' },
            { clipPath: 'inset(0% 0% 0% 0% round 25px)', duration: 1.4, ease: EASE.out, clearProps: 'clipPath' },
            0.15,
          )
          .fromTo(q('.hero__photo'), { scale: 1.25 }, { scale: 1, duration: 1.8, ease: EASE.out, clearProps: 'transform' }, 0.15)
          .fromTo(q('.hero__sun'), { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 2, ease: EASE.out }, 0)
          .fromTo(
            q('.hero__reveal'),
            { opacity: 0, y: 30 },
            { opacity: 1, y: 0, duration: 0.9, ease: EASE.out, stagger: 0.1, clearProps: 'transform,opacity' },
            '-=1.3',
          )
          .fromTo(q('.hero__scroll'), { opacity: 0 }, { opacity: 1, duration: 0.8, clearProps: 'opacity' }, '-=0.4')
        entranceRef.current = entrance

        // ---- Salida ligada al scroll: el hero se fija, se reduce y se oscurece ----
        const section = scopeRef.current?.closest('section')
        if (!section || isPrologue) return
        const exit = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: section,
            start: 'bottom bottom',
            end: '+=100%',
            scrub: true,
            pin: true,
            pinSpacing: false,
            invalidateOnRefresh: true,
          },
        })
        exit
          .to(q('.hero__inner'), { scale: 0.9, transformOrigin: '50% 30%' }, 0)
          .to(q('.hero__content'), { yPercent: -18 }, 0) // el texto se va más rápido…
          .to(q('.hero__media'), { yPercent: -6 }, 0) // …que la foto (parallax)
          .to(q('.hero__sun'), { yPercent: 25 }, 0)
          .to(q('.hero__sky'), { yPercent: 8 }, 0)
          .to(q('.hero__dim'), { opacity: 0.85 }, 0)

        return () => {
          entranceRef.current = null
        }
      })
      return () => mm.revert()
    },
    { scope: scopeRef, dependencies: [reduced, isPrologue] },
  )

  useEffect(() => {
    if (introDone) entranceRef.current?.play()
  }, [introDone, reduced])

  // "Sobre Mí" es también la sección siguiente: el CTA y el indicador de scroll llevan a ella.
  const goToAbout = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    onNavigate?.('about')
  }

  return (
    <section ref={ref} id="home" className="layout__home hero" tabIndex={-1}>
      <div ref={scopeRef} className="hero__scope">
        <div className="hero__bg" aria-hidden="true">
          <div className="hero__sky" />
          <div className="hero__sun" />
          <div className="hero__haze" />
          <div className="hero__veil" />
          <div className="hero__dim" />
        </div>

        <div className="hero__inner">
          <div className="home__content hero__content">
            <h1 className="home__h1 hero__title">
              <span className="mask-line hero__line">
                <span className="hero__greeting">{site.greeting}</span>
              </span>
              <span className="mask-line hero__line">
                <span className="home__span hero__name">{site.name}</span>
              </span>
              <span className="hero__typed">
                <span className="typing-text" ref={typingRef} aria-hidden="true"></span>
                <span className="sr-only">{typedStrings.join(', ')}</span>
              </span>
            </h1>

            <div className="hero__actions">
              {primaryAction ? (
                <button type="button" className="btn btn--primary hero__cta hero__reveal" onClick={primaryAction.onClick}>
                  {primaryAction.label}
                  <Icon name="arrowRight" className="btn__icon btn__icon--move" />
                </button>
              ) : (
                <a ref={ctaRef} href="#about" className="btn btn--primary hero__cta hero__reveal" onClick={goToAbout}>
                  Sobre Mí
                  <Icon name="arrowDown" className="btn__icon btn__icon--down" />
                </a>
              )}
              <SocialIcons links={socials} className="hero__socials hero__reveal" />
            </div>
          </div>

          <div className="home__logo hero__media">
            <div ref={frameRef} className="hero__frame">
              <img
                className="hero__photo"
                src={yo}
                alt="Fotografía de Mario Mateos"
                width={400}
                height={400}
                fetchPriority="high"
                decoding="async"
              />
            </div>
          </div>
        </div>

        {skipAction ? (
          <button type="button" className="hero__scroll hero__skip" onClick={skipAction.onClick}>
            <span>{skipAction.label}</span>
            <Icon name="arrowRight" className="hero__scroll-icon hero__skip-icon" />
          </button>
        ) : (
          !isPrologue && (
            <a href="#about" className="hero__scroll" onClick={goToAbout}>
              <span>Desliza para ver más</span>
              <Icon name="chevronDown" className="hero__scroll-icon" />
            </a>
          )
        )}
      </div>
    </section>
  )
}

export default Hero
