import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import GameIcon from '../components/game/GameIcon'
import Icon from '../components/Icon'
import MuteButton from '../components/game/MuteButton'
import { site } from '../data/site'
import { mainMissions } from '../game/missions'
import { isCoarsePointer } from '../hooks/useGameHooks'
import '../styles/manual.css'

const copy = site.manual

/**
 * Manual del juego: entre «Pulsa para empezar» (y la intro del logo) y el menú. Avisa de que el
 * portafolio es un juego para conocerme, qué cuenta cada misión principal y cómo se juega.
 * «Jugar» lleva al menú (nueva partida, cargar…). Sale una vez por sesión (lib/intro.ts).
 */
function GameManual({ onPlay }: { onPlay: () => void }) {
  const playRef = useRef<HTMLButtonElement>(null)
  const [coarse] = useState(() => typeof window !== 'undefined' && isCoarsePointer())

  // El foco empieza en «Jugar»: con el teclado basta Enter para seguir
  useEffect(() => {
    playRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <main className="manual" aria-labelledby="manual-title">
      <div className="screen-corner">
        <MuteButton />
      </div>

      <div className="manual__inner">
        <header className="manual__head">
          <p className="ui-crumb">{copy.eyebrow}</p>
          <h1 id="manual-title" className="manual__title">
            {copy.title}
          </h1>
          <p className="manual__lead">{copy.lead}</p>
        </header>

        <section className="manual__section" aria-labelledby="manual-missions">
          <h2 id="manual-missions" className="manual__subtitle">
            {copy.missionsTitle}
          </h2>
          <ul className="manual__missions">
            {mainMissions.map((mission) => (
              <li key={mission.id} className="manual__mission">
                <span className="manual__badge" aria-hidden="true">
                  <GameIcon name={mission.icon} />
                </span>
                <div>
                  <h3 className="manual__mission-title">{mission.title}</h3>
                  <p className="manual__mission-text">{copy.missions[mission.id]}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="manual__section" aria-labelledby="manual-how">
          <h2 id="manual-how" className="manual__subtitle">
            {copy.howTitle}
          </h2>
          <ol className="manual__steps">
            {copy.steps.map((step) => (
              <li key={step.text}>{coarse && step.touch ? step.touch : step.text}</li>
            ))}
          </ol>
          <p className="manual__note">
            <GameIcon name="save" />
            {copy.saveNote}
          </p>
        </section>

        {/* Mismo botón que «Sobre Mí» del portafolio completo (.btn--primary, base.css) */}
        <button ref={playRef} type="button" className="btn btn--primary manual__play" onClick={onPlay}>
          {copy.play}
          <Icon name="arrowRight" className="btn__icon btn__icon--move" />
        </button>

        <Link to="/rapido" className="manual__quick">
          {copy.quick}
        </Link>
      </div>
    </main>
  )
}

export default GameManual
