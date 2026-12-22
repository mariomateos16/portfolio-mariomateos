import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { play } from '../../audio/sfx'
import GameIcon from '../../components/game/GameIcon'
import HintBar from '../../components/game/HintBar'
import MuteButton from '../../components/game/MuteButton'
import Screen from '../../components/game/Screen'
import { completeMainMission } from '../../game/actions'
import { mainMissionById, type MainMissionId } from '../../game/missions'
import { useCurrentSave, useDocumentMeta, useEscape, useTrackLocation } from '../../hooks/useGameHooks'
import '../../styles/mission.css'

/** Regla anti-trampa: la misión cuenta tras ≥ 3 s en pantalla o al hacer scroll. */
const MIN_MS = 3000
const MIN_SCROLL = 60

interface MissionLayoutProps {
  mission: MainMissionId
  /** Migas extra tras el título (p. ej. el proyecto). */
  crumbs?: string[]
  title: string
  description: string
  path: string
  backTo?: string
  backLabel?: string
  children: ReactNode
}

/**
 * "Pantalla de juego" de una misión: cabecera con migas (MISIÓN / …), objetivo, silencio y
 * "Volver al mapa (Esc)" siempre visible.
 */
function MissionLayout({
  mission,
  crumbs = [],
  title,
  description,
  path,
  backTo = '/mapa',
  backLabel = 'Volver al mapa',
  children,
}: MissionLayoutProps) {
  const navigate = useNavigate()
  const save = useCurrentSave()
  const info = mainMissionById(mission)
  const done = save?.completedMissions.includes(mission) ?? false
  const [justDone, setJustDone] = useState(false)
  const doneRef = useRef(done)

  useDocumentMeta(title, description)
  useTrackLocation(path)

  useEffect(() => {
    doneRef.current = done
  }, [done])

  useEffect(() => {
    const complete = () => {
      if (doneRef.current) return
      if (completeMainMission(mission)) {
        doneRef.current = true
        setJustDone(true)
        play('select')
      }
    }
    const timer = window.setTimeout(complete, MIN_MS)
    const onScroll = () => window.scrollY > MIN_SCROLL && complete()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [mission])

  const back = () => {
    play('back')
    navigate(backTo)
  }
  useEscape(back)

  return (
    <Screen className="mission-screen" transition="iris" label={`Misión: ${info?.title ?? title}`}>
      <header className="mission-bar">
        <div className="mission-bar__crumbs">
          <p className="ui-crumb">
            Misión / {crumbs.length > 0 && <span className="mission-bar__crumb-sub">{info?.title} / </span>}
          </p>
          <h1 className="ui-heading mission-bar__title">{crumbs.length > 0 ? crumbs[crumbs.length - 1] : (info?.title ?? title)}</h1>
        </div>
        <div className="mission-bar__actions">
          <p className={`objective${done ? ' is-done' : ''}`} aria-live="polite">
            <GameIcon name={done ? 'check' : 'flag'} />
            {done ? (justDone ? '¡Misión completada!' : 'Misión completada') : 'Objetivo: explora la sección'}
          </p>
          <MuteButton />
          <button type="button" className="g-btn g-btn--light g-btn--sm mission-bar__back" onClick={back}>
            <GameIcon name="arrowLeft" />
            {backLabel}
            <kbd className="mission-bar__kbd">Esc</kbd>
          </button>
        </div>
      </header>

      <div className="mission-body">{children}</div>

      <HintBar className="mission-hints" hints={[{ keys: 'Esc', label: backLabel, onClick: back }]} />
    </Screen>
  )
}

export default MissionLayout
