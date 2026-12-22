import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { play } from '../audio/sfx'
import BrandLogo from '../components/BrandLogo'
import GameIcon from '../components/game/GameIcon'
import HiddenCube from '../components/game/HiddenCube'
import HintBar from '../components/game/HintBar'
import MapPin from '../components/game/MapPin'
import MissionCard from '../components/game/MissionCard'
import MuteButton from '../components/game/MuteButton'
import ProgressBar from '../components/game/ProgressBar'
import Screen from '../components/game/Screen'
import { distanceLabel, homePoint, mainMissions, sideMissions, type MapPoint } from '../game/missions'
import { percentPerObjective } from '../game/progress'
import { useGame } from '../game/store'
import { useUi } from '../game/ui'
import { useCurrentSave, useDocumentMeta, useEscape, useProgress, useTrackLocation } from '../hooks/useGameHooks'
import { isMotionReduced } from '../hooks/useReducedMotion'
import CityMap, { MAP_H, MAP_W } from '../map/CityMap'
import { usePanZoom } from '../map/usePanZoom'
import MissionListDialog from './map/MissionListDialog'
import PauseMenu from './map/PauseMenu'
import '../styles/map.css'

/** Dónde está escondido el coleccionable del mapa (parque del suroeste). */
const MAP_CUBE: MapPoint = { x: 70, y: 860 }
const CARD_ID = 'map-mission-card'

interface Target {
  id: string
  kind: 'main' | 'side'
  title: string
  initial: string
  summary: string
  place: string
  route: string
  pin: MapPoint
}

const targets: Target[] = [
  ...mainMissions.map((mission) => ({
    id: mission.id,
    kind: 'main' as const,
    title: mission.title,
    initial: mission.initial,
    summary: mission.summary,
    place: mission.place,
    route: mission.route,
    pin: mission.pin,
  })),
  ...sideMissions.map((mission) => ({
    id: mission.id,
    kind: 'side' as const,
    title: mission.title,
    initial: mission.title.charAt(0),
    summary: mission.summary,
    place: `${mainMissions[2].place} · ${mission.project.tags.join(', ')}`,
    route: mission.route,
    pin: mission.pin,
  })),
]

function MapScreen() {
  const navigate = useNavigate()
  const save = useCurrentSave()
  const progress = useProgress()
  const isGuest = useGame((state) => state.playingAsGuest)
  const viewportRef = useRef<HTMLDivElement>(null)
  const { view, zoomBy, reset, panTo, ensureVisible, wasDrag, onKeyDown, size } = usePanZoom(viewportRef, {
    width: MAP_W,
    height: MAP_H,
    focus: homePoint,
  })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [paused, setPaused] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)

  useDocumentMeta('Mapa', 'Mapa de misiones del portafolio de Mario Mateos: sobre mí, habilidades, proyectos y contacto.')
  useTrackLocation('/mapa')
  useEscape(() => {
    play('open')
    setPaused(true)
  }, !paused && !listOpen)

  // Logros pendientes (misiones completadas en su pantalla): avisos + barra desde el valor previo.
  const [celebration] = useState(() => ({ ...useUi.getState() }))
  const announced = useRef(false)
  useEffect(() => {
    if (announced.current) return
    announced.current = true
    const { items } = useUi.getState().takePending()
    for (const item of items) {
      useUi.getState().pushToast({ title: item.title, text: item.text, icon: item.icon, sound: item.sound, tone: 'mission' })
    }
  }, [])

  // Final: al completar las 4 principales (una vez por partida) y al llegar al 100 %.
  const goEnding = Boolean(save && ((progress.mainsDone && !save.endingSeen) || (progress.complete && !save.trophySeen)))
  useEffect(() => {
    if (!goEnding) return
    const timer = window.setTimeout(() => navigate('/completado'), celebration.pending.length ? 2600 : 900)
    return () => window.clearTimeout(timer)
  }, [goEnding, navigate, celebration.pending.length])

  const isDone = (target: Target) =>
    target.kind === 'main' ? (save?.completedMissions.includes(target.id) ?? false) : (save?.completedSide.includes(target.id) ?? false)

  const launch = (target: Target) => {
    if (leaving) return
    play('select')
    setLeaving(true)
    setSelectedId(target.id)
    // "Zoom a la chincheta" y, al terminar, la misión entra con un iris.
    if (isMotionReduced()) navigate(target.route)
    else panTo(target.pin, Math.min(2.6, view.k * 2.2), 0.55, () => navigate(target.route))
  }

  const select = (target: Target) => {
    if (selectedId === target.id) return
    setSelectedId(target.id)
    play('move')
    ensureVisible(target.pin)
  }

  const toScreen = (point: MapPoint) => ({ x: view.x + point.x * view.k, y: view.y + point.y * view.k })
  const place = (point: MapPoint): CSSProperties => {
    const at = toScreen(point)
    return { left: `${at.x}px`, top: `${at.y}px` }
  }
  const selected = targets.find((target) => target.id === selectedId) ?? null
  const ready = view.k > 0

  // Tarjeta junto a la chincheta (a la izquierda si la chincheta está en la mitad derecha).
  let cardStyle: CSSProperties | undefined
  if (selected) {
    const at = toScreen(selected.pin)
    const flip = at.x > size.current.w * 0.55
    cardStyle = {
      left: `${at.x}px`,
      top: `${Math.min(Math.max(at.y, 150), size.current.h - 140)}px`,
      '--card-shift': flip ? 'calc(-100% - 44px)' : '44px',
    } as CSSProperties
  }

  return (
    <Screen className="map-screen" transition="iris" stagger={false} label="Mapa de misiones">
      <h1 className="sr-only">Mapa de misiones</h1>

      <div
        ref={viewportRef}
        className="map-viewport"
        tabIndex={0}
        role="application"
        aria-roledescription="mapa"
        aria-label="Mapa de la ciudad. Flechas para desplazarte, + y − para el zoom, 0 para recentrar. Tab recorre las misiones."
        onKeyDown={onKeyDown}
        onScroll={(event) => {
          // El foco de una chincheta no debe desplazar el contenedor: el mapa se mueve con la vista.
          event.currentTarget.scrollLeft = 0
          event.currentTarget.scrollTop = 0
        }}
        onPointerDown={(event) => {
          if (event.target === event.currentTarget || (event.target as Element).closest('.map-layer')) setSelectedId(null)
        }}
      >
        <div
          className="map-layer"
          style={{ width: MAP_W, height: MAP_H, transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.k || 0.0001})` }}
        >
          <CityMap className="city-map" />
        </div>

        {ready && (
          <div className="map-overlay">
            {/* Tu posición: la plaza central. Abre de nuevo el prólogo. */}
            <button
              type="button"
              className="map-home"
              style={place(homePoint)}
              aria-label="Estás aquí: plaza central. Volver a ver el prólogo."
              onClick={() => !wasDrag() && navigate('/prologo')}
            >
              <BrandLogo className="map-home__logo" />
              <span className="map-home__label">Estás aquí</span>
            </button>

            {targets.map((target) => {
              const at = toScreen(target.pin)
              return (
                <MapPin
                  key={target.id}
                  kind={target.kind}
                  label={target.title}
                  icon={target.kind === 'main' ? mainMissions.find((m) => m.id === target.id)?.icon : undefined}
                  letter={target.initial}
                  done={isDone(target)}
                  selected={selectedId === target.id}
                  distance={distanceLabel(target.pin)}
                  x={at.x}
                  y={at.y}
                  cardId={CARD_ID}
                  wasDrag={wasDrag}
                  onSelect={() => select(target)}
                  onActivate={() => launch(target)}
                />
              )
            })}

            <div className="map-cube" style={place(MAP_CUBE)}>
              <HiddenCube id="mapa" />
            </div>
          </div>
        )}

        {selected && (
          <MissionCard
            id={CARD_ID}
            className="map-card"
            style={cardStyle}
            initial={selected.initial}
            title={selected.title}
            reward={`+${percentPerObjective} % de progreso`}
            summary={selected.summary}
            place={selected.place}
            distance={distanceLabel(selected.pin)}
            done={isDone(selected)}
            secondary={selected.kind === 'side'}
            onStart={() => launch(selected)}
            onClose={() => setSelectedId(null)}
          />
        )}
      </div>

      {/* HUD */}
      <header className="hud" data-no-pan>
        <div className="hud__progress">
          <ProgressBar value={progress.percent} from={celebration.progressFrom} delay={0.5} label="Progreso de la partida" />
          <p className="hud__counters">
            <span>
              <GameIcon name="flag" /> Misiones {progress.mains}/{progress.mainsTotal}
            </span>
            <span>
              <GameIcon name="code" /> Secundarias {progress.sides}/{progress.sidesTotal}
            </span>
            <span>
              <GameIcon name="cube" /> Coleccionables {progress.collectibles}/{progress.collectiblesTotal}
            </span>
          </p>
          {isGuest && <p className="hud__guest">Invitado: esta partida no se guarda</p>}
        </div>
        <div className="hud__actions">
          <MuteButton />
          <button type="button" className="g-icon-btn" aria-label="Lista de misiones" title="Lista de misiones" onClick={() => setListOpen(true)}>
            <GameIcon name="list" />
          </button>
          <button
            type="button"
            className="g-icon-btn"
            aria-label="Pausa"
            title="Pausa (Esc)"
            onClick={() => {
              play('open')
              setPaused(true)
            }}
          >
            <GameIcon name="pause" />
          </button>
          <button type="button" className="g-btn g-btn--light g-btn--sm hud__quick" onClick={() => navigate('/rapido')}>
            <GameIcon name="bolt" />
            <span>Saltar al portafolio completo</span>
          </button>
        </div>
      </header>

      <div className="map-zoom" data-no-pan>
        <button type="button" className="g-icon-btn" aria-label="Acercar" onClick={() => zoomBy(1.35)}>
          <GameIcon name="plus" />
        </button>
        <button type="button" className="g-icon-btn" aria-label="Alejar" onClick={() => zoomBy(1 / 1.35)}>
          <GameIcon name="minus" />
        </button>
        <button type="button" className="g-icon-btn" aria-label="Recentrar el mapa" onClick={reset}>
          <GameIcon name="recenter" />
        </button>
      </div>

      <HintBar
        className="map-hints"
        hints={[
          { keys: 'Tab', label: 'Misiones' },
          { keys: 'Enter', label: 'Iniciar' },
          { keys: '+ −', label: 'Zoom' },
          { keys: 'Esc', label: 'Pausa' },
        ]}
      />

      <PauseMenu
        open={paused}
        onClose={() => setPaused(false)}
        onQuick={() => navigate('/rapido')}
        onQuit={() => {
          play('close')
          navigate('/')
        }}
      />
      <MissionListDialog
        open={listOpen}
        onClose={() => setListOpen(false)}
        onStart={(route) => {
          play('select')
          navigate(route)
        }}
      />
    </Screen>
  )
}

export default MapScreen
