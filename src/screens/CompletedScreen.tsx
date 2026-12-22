import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { play } from '../audio/sfx'
import BrandLogo from '../components/BrandLogo'
import GameIcon from '../components/game/GameIcon'
import MuteButton from '../components/game/MuteButton'
import ProgressBar from '../components/game/ProgressBar'
import Screen from '../components/game/Screen'
import Trophy from '../components/game/Trophy'
import { contactItems } from '../data/contact'
import { site } from '../data/site'
import { useGame } from '../game/store'
import { useCurrentSave, useDocumentMeta, useEscape, useProgress, useTrackLocation } from '../hooks/useGameHooks'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { gsap, useGSAP } from '../lib/gsap'
import '../styles/completed.css'

/**
 * Final: "JUEGO COMPLETADO" al hacer las 4 principales (resumen + llamada a contactar).
 * Al 100 %: trofeo y créditos. Se puede seguir explorando el mapa.
 */
function CompletedScreen() {
  const navigate = useNavigate()
  const save = useCurrentSave()
  const progress = useProgress()
  const markEnding = useGame((state) => state.markEnding)
  const markTrophy = useGame((state) => state.markTrophy)
  const reduced = useReducedMotion()
  const scope = useRef<HTMLDivElement>(null)
  const email = contactItems.find((item) => item.kind === 'email')
  const full = progress.complete

  useDocumentMeta(full ? '100 % completado' : 'Juego completado', 'Has completado el portafolio-juego de Mario Mateos. ¿Hablamos?')
  useTrackLocation('/completado')
  useEscape(() => navigate('/mapa'))

  // Se marca como visto para no volver a saltar a esta pantalla en la misma partida.
  useEffect(() => {
    if (progress.mainsDone) markEnding()
    if (full) markTrophy()
  }, [progress.mainsDone, full, markEnding, markTrophy])

  useEffect(() => {
    if (progress.mainsDone) play('complete')
  }, [progress.mainsDone])

  // "Misión cumplida": el titular entra con un golpe de escala y se reparte el resto.
  useGSAP(
    () => {
      if (reduced || !scope.current) return
      const q = gsap.utils.selector(scope)
      gsap
        .timeline({ defaults: { ease: 'expo.out' } })
        .fromTo(q('.done__flash'), { opacity: 0.9 }, { opacity: 0, duration: 0.9, ease: 'power2.out' }, 0)
        .fromTo(q('.done__title'), { scale: 1.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.9, clearProps: 'transform,opacity' }, 0.05)
        .fromTo(q('.done__band'), { scaleX: 0 }, { scaleX: 1, duration: 0.8, clearProps: 'transform' }, 0.2)
        .fromTo(q('[data-rise]'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity' }, 0.45)
    },
    { scope, dependencies: [reduced, full] },
  )

  if (!progress.mainsDone) {
    return (
      <Screen className="done-screen" label="Juego sin completar">
        <div className="done">
          <h1 className="done__title done__title--small">Aún no has terminado</h1>
          <p className="done__lead">
            Te faltan {progress.mainsTotal - progress.mains} misiones principales para completar el juego.
          </p>
          <Link to="/mapa" className="g-btn g-btn--accent">
            <GameIcon name="map" />
            Volver al mapa
          </Link>
        </div>
      </Screen>
    )
  }

  return (
    <Screen className="done-screen" transition="none" label={full ? '100 % completado' : 'Juego completado'}>
      <div ref={scope} className="done">
        <div className="done__flash" aria-hidden="true" />
        <div className="screen-corner">
          <MuteButton />
        </div>

        {full && <Trophy className="done__trophy" />}
        <div className="done__band" aria-hidden="true" />
        <h1 className="done__title">{full ? '100 % completado' : 'Juego completado'}</h1>
        <p className="done__lead" data-rise>
          {full
            ? 'Misiones, secundarias y coleccionables: lo has visto todo.'
            : 'Has completado las 4 misiones principales. Aún quedan secundarias y coleccionables para el 100 %.'}
        </p>

        <dl className="done__stats" data-rise>
          <div>
            <dt>Misiones</dt>
            <dd>
              {progress.mains}/{progress.mainsTotal}
            </dd>
          </div>
          <div>
            <dt>Secundarias</dt>
            <dd>
              {progress.sides}/{progress.sidesTotal}
            </dd>
          </div>
          <div>
            <dt>Coleccionables</dt>
            <dd>
              {progress.collectibles}/{progress.collectiblesTotal}
            </dd>
          </div>
        </dl>
        <div data-rise className="done__progress">
          <ProgressBar value={progress.percent} label="Progreso total" />
        </div>

        <section className="done__cta" data-rise aria-labelledby="done-cta-title">
          <h2 id="done-cta-title" className="done__cta-title">
            ¿Hablamos?
          </h2>
          <p>{site.sections.contact.subtitle}</p>
          <div className="done__cta-actions">
            {email && (
              <a className="g-btn g-btn--accent g-btn--lg" href={email.href}>
                <GameIcon name="mail" />
                Contacta conmigo
              </a>
            )}
            <Link to="/mision/contacto" className="g-btn g-btn--ghost g-btn--lg">
              <GameIcon name="phone" />
              Ver todos los contactos
            </Link>
          </div>
        </section>

        <div className="done__more" data-rise>
          <Link to="/mapa" className="g-btn g-btn--light">
            <GameIcon name="map" />
            {full ? 'Volver al mapa' : 'Seguir explorando para el 100 %'}
          </Link>
          <Link to="/rapido" className="g-btn g-btn--ghost">
            <GameIcon name="bolt" />
            Ver el portafolio completo
          </Link>
        </div>

        {full && (
          <section className="credits" data-rise aria-labelledby="credits-title">
            <h2 id="credits-title" className="credits__title">
              Créditos
            </h2>
            <BrandLogo className="credits__logo" />
            <dl>
              <div>
                <dt>Diseño y desarrollo</dt>
                <dd>{site.name}</dd>
              </div>
              <div>
                <dt>Hecho con</dt>
                <dd>React, TypeScript, Vite, GSAP y Zustand</dd>
              </div>
              <div>
                <dt>Sonido</dt>
                <dd>Sintetizado en el navegador (Web Audio)</dd>
              </div>
              <div>
                <dt>Jugador</dt>
                <dd>Tú{save && save.id > 0 ? ` · Partida ${save.id}` : ''}</dd>
              </div>
            </dl>
            <p className="credits__thanks">Gracias por jugar</p>
          </section>
        )}
      </div>
    </Screen>
  )
}

export default CompletedScreen
