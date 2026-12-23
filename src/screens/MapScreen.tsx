import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { play } from '../audio/sfx'
import GameIcon from '../components/game/GameIcon'
import type { GameIconName } from '../components/game/gameIcons'
import HintBar, { type Hint } from '../components/game/HintBar'
import MissionCard, { type MissionCardRow } from '../components/game/MissionCard'
import MuteButton from '../components/game/MuteButton'
import Screen from '../components/game/Screen'
import { homePoint, mainMissions, sideMissions, type MapPoint } from '../game/missions'
import { percentPerObjective } from '../game/progress'
import { useGame } from '../game/store'
import { useUi } from '../game/ui'
import { isCoarsePointer, useCurrentSave, useDocumentMeta, useEscape, useProgress, useTrackLocation } from '../hooks/useGameHooks'
import { isMotionReduced } from '../hooks/useReducedMotion'
import { afterPaint } from '../lib/afterPaint'
import MapViewFlat from '../map/MapViewFlat'
import MapViewPreview from '../map/MapViewPreview'
import { worldMeters } from '../map/projection'
import { findRoute } from '../map/routing'
import { chooseMapEngine, type MapEngine } from '../map/support'
import type { ZoomLimits } from '../map/camera'
import type { MapFilter, MapTarget, MapViewHandle, ScreenPoint } from '../map/types'
import MissionListDialog from './map/MissionListDialog'
import PauseMenu from './map/PauseMenu'
import { CollectiblesSection, MissionList, ProgressSection } from './map/Reports'
import '../styles/map.css'

// MapLibre (y su CSS) solo se descargan aquí.
const MapView3D = lazy(() => import('../map/MapView3D'))

const CARD_ID = 'map-mission-card'
const PANEL_ID = 'map-tabpanel'

type Tab = 'map' | 'report' | 'progress'
const TABS: { id: Tab; label: string }[] = [
  { id: 'map', label: 'Mapa' },
  { id: 'report', label: 'Informe' },
  { id: 'progress', label: 'Progreso' },
]

interface Target extends MapTarget {
  summary: string
  place: string
  route: string
  tags?: string[]
}

/** 37,4 u → "75 m"; 1 340 m → "1,3 km". */
function formatMeters(meters: number) {
  if (meters < 1000) return `${Math.max(5, Math.round(meters / 5) * 5)} m`
  return `${(meters / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} km`
}

/** Si el chunk de MapLibre no carga (sin red, error…), se pasa al mapa plano. */
class MapBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

const timeFormat = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })
const pad = (n: number) => String(n).padStart(2, '0')

/** Hora actual (arriba a la izquierda), como el reloj de la consola. Se pone al día cada minuto. */
function WallClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer = 0
    const tick = () => {
      const date = new Date()
      setNow(date)
      // Al empezar el minuto siguiente (con un margen pequeño)
      timer = window.setTimeout(tick, (60 - date.getSeconds()) * 1000 - date.getMilliseconds() + 50)
    }
    tick()
    return () => window.clearTimeout(timer)
  }, [])
  return (
    <p className="hud-clock">
      <GameIcon name="clock" />
      <span className="sr-only">Hora: </span>
      <time dateTime={`${pad(now.getHours())}:${pad(now.getMinutes())}`}>{timeFormat.format(now)}</time>
    </p>
  )
}

/** La vista que no manda no coloca la tarjeta. */
const ignoreScreen = () => {}

function MapScreen() {
  const navigate = useNavigate()
  const save = useCurrentSave()
  const progress = useProgress()
  const isGuest = useGame((state) => state.playingAsGuest)
  const setPlayerAt = useGame((state) => state.setPlayerAt)
  // Tres vistas con la misma interfaz: miniatura (mientras llega MapLibre), 3D y plano (respaldo).
  const previewRef = useRef<MapViewHandle>(null)
  const map3dRef = useRef<MapViewHandle>(null)
  const flatRef = useRef<MapViewHandle>(null)
  const [choice] = useState(chooseMapEngine)
  const [engine, setEngine] = useState<MapEngine>(choice.engine)
  const [engineNote, setEngineNote] = useState(choice.note)
  const [tab, setTab] = useState<Tab>('map')
  const [filter, setFilter] = useState<MapFilter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [waypointId, setWaypointId] = useState<string | null>(null)
  const [tilted, setTilted] = useState(false)
  const [cardAt, setCardAt] = useState<ScreenPoint | null>(null)
  // Topes del zoom: + o − se ven desactivados cuando ya no se puede acercar o alejar más
  const [zoomLimits, setZoomLimits] = useState<ZoomLimits>({ canIn: true, canOut: true })
  const onZoomLimits = useCallback((next: ZoomLimits) => {
    // El 3D avisa en cada fotograma del zoom: solo se repinta si cambia algo
    setZoomLimits((prev) => (prev.canIn === next.canIn && prev.canOut === next.canOut ? prev : next))
  }, [])
  const [paused, setPaused] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  // MapLibre (~1 MB) se pide cuando ya se ve la miniatura de la ciudad (o, como mucho, a los 2,5 s):
  // así no compite con ella y la pantalla aparece completa antes.
  const [load3d, setLoad3d] = useState(false)
  const [shown3d, setShown3d] = useState(false)
  const [previewGone, setPreviewGone] = useState(false)
  // Y nunca en el mismo fotograma: se espera a que la miniatura esté pintada y el hilo, libre;
  // si no, evaluar MapLibre (segundos con CPU lenta) retrasa el pintado de la propia miniatura (LCP).
  const cancelLoad3d = useRef<(() => void) | null>(null)
  const requestLoad3d = useCallback(() => {
    if (cancelLoad3d.current) return
    cancelLoad3d.current = afterPaint(() => setLoad3d(true))
  }, [])
  useEffect(() => {
    if (engine !== '3d') return
    const timer = window.setTimeout(requestLoad3d, 2500)
    return () => {
      window.clearTimeout(timer)
      cancelLoad3d.current?.()
      cancelLoad3d.current = null
    }
  }, [engine, requestLoad3d])
  /** La vista que manda ahora (teclado, botones del HUD, vuelo al iniciar). */
  const view = (): MapViewHandle | null => (engine === 'flat' ? flatRef.current : shown3d ? map3dRef.current : previewRef.current)

  // Relevo miniatura → 3D: misma cámara, misma selección y el foco en la misma chincheta.
  const handoverFocus = useRef<string | null>(null)
  const onMap3dReady = () => {
    const camera = previewRef.current?.getCamera?.()
    if (camera) map3dRef.current?.setCamera?.(camera)
    const active = document.activeElement
    handoverFocus.current = active instanceof HTMLElement && active.closest('.city-preview') ? (active.closest<HTMLElement>('[data-pin-id]')?.dataset.pinId ?? null) : null
    setShown3d(true)
  }
  useEffect(() => {
    if (!shown3d) return
    const id = handoverFocus.current
    handoverFocus.current = null
    if (id) document.querySelector<HTMLElement>(`.city-map3d [data-pin-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true })
    // La miniatura se desvanece (0,4 s) y después se desmonta
    const timer = window.setTimeout(() => setPreviewGone(true), 450)
    return () => window.clearTimeout(timer)
  }, [shown3d])

  useDocumentMeta('Mapa', 'Mapa de misiones del portafolio de Mario Mateos: sobre mí, habilidades, proyectos y contacto.')
  useTrackLocation('/mapa')
  useEscape(() => {
    if (tab !== 'map') {
      setTab('map')
      return
    }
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

  // ---------- Misiones como objetivos del mapa ----------
  const completedMain = save?.completedMissions.join('|') ?? ''
  const completedSide = save?.completedSide.join('|') ?? ''
  const targets = useMemo<Target[]>(() => {
    const doneMain = completedMain.split('|')
    const doneSide = completedSide.split('|')
    return [
      ...mainMissions.map((mission) => ({
        id: mission.id,
        kind: 'main' as const,
        title: mission.title,
        icon: mission.icon,
        letter: mission.initial,
        done: doneMain.includes(mission.id),
        pin: mission.pin,
        summary: mission.summary,
        place: mission.place,
        route: mission.route,
      })),
      ...sideMissions.map((mission) => ({
        id: mission.id,
        kind: 'side' as const,
        title: mission.title,
        icon: 'code' as GameIconName,
        letter: mission.title.charAt(0),
        done: doneSide.includes(mission.id),
        pin: mission.pin,
        summary: mission.summary,
        place: mainMissions[2].place,
        route: mission.route,
        tags: mission.project.tags,
      })),
    ]
  }, [completedMain, completedSide])

  const visibleTargets = useMemo(
    () => targets.filter((target) => filter === 'all' || (filter === 'main' && target.kind === 'main') || (filter === 'side' && target.kind === 'side')),
    [targets, filter],
  )

  // ---------- Jugador, selección y ruta ----------
  const px = save?.playerAt?.x ?? homePoint.x
  const py = save?.playerAt?.y ?? homePoint.y
  const player = useMemo<MapPoint>(() => ({ x: px, y: py }), [px, py])
  const selected = targets.find((target) => target.id === selectedId) ?? null
  const goal = selected ?? targets.find((target) => target.id === waypointId) ?? null
  const goalId = goal?.id
  // findRoute devuelve el mismo objeto mientras no cambien los extremos
  const route = goal ? findRoute(player, goal.pin) : null
  const distanceOf = useCallback((point: MapPoint) => formatMeters(worldMeters(player, point)), [player])

  const launch = (target: Target) => {
    if (leaving) return
    play('select')
    setLeaving(true)
    setSelectedId(target.id)
    // Al volver, el jugador reaparece junto a la última misión visitada.
    setPlayerAt({ x: target.pin.x, y: target.pin.y + 16 })
    const current = view()
    if (isMotionReduced() || !current) navigate(target.route)
    else current.focus(target.pin, true, () => navigate(target.route))
  }

  const select = (id: string) => {
    if (selectedId === id) return
    setSelectedId(id)
    play('move')
    const target = targets.find((t) => t.id === id)
    if (target) view()?.ensureVisible(target.pin)
  }

  const toggleWaypoint = () => {
    if (!selected) return
    play('select')
    setWaypointId((current) => (current === selected.id ? null : selected.id))
  }

  const reset = () => {
    play('back')
    setTilted(false)
    view()?.reset()
  }
  const toggle3D = () => {
    const current = view()
    if (!current || engine !== '3d' || !shown3d) return
    play('open')
    setTilted(current.toggle3D())
  }
  const switchTab = (next: Tab) => {
    if (next === tab) return
    play('move')
    setTab(next)
  }
  const cycleTab = (dir: 1 | -1) => {
    const index = TABS.findIndex((t) => t.id === tab)
    switchTab(TABS[(index + dir + TABS.length) % TABS.length].id)
  }

  // ---------- Teclado (sin diálogos abiertos) ----------
  const latestKeys = useRef<(event: globalThis.KeyboardEvent) => void>(() => {})
  const onGlobalKey = (event: globalThis.KeyboardEvent) => {
    if (paused || listOpen || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
    const target = event.target as HTMLElement
    if (target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return
    const key = event.key.toLowerCase()
    const actions: Record<string, () => void> = {
      q: () => cycleTab(-1),
      e: () => cycleTab(1),
      r: reset,
      v: toggle3D,
      f: toggleWaypoint,
    }
    const action = actions[key]
    if (!action) return
    event.preventDefault()
    action()
  }
  useEffect(() => {
    latestKeys.current = onGlobalKey
  })
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => latestKeys.current(event)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  /** Flechas, WASD y + − mueven el mapa cuando el foco está en él (o en una chincheta). */
  const onStageKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest('[data-no-pan]')) return
    const step = 110
    const moves: Record<string, [number, number]> = {
      arrowleft: [-step, 0],
      a: [-step, 0],
      arrowright: [step, 0],
      d: [step, 0],
      arrowup: [0, -step],
      w: [0, -step],
      arrowdown: [0, step],
      s: [0, step],
    }
    const key = event.key.toLowerCase()
    if (moves[key]) {
      event.preventDefault()
      view()?.panBy(...moves[key])
    } else if (key === '+' || key === '=') {
      event.preventDefault()
      view()?.zoomBy(1.6)
    } else if (key === '-') {
      event.preventDefault()
      view()?.zoomBy(1 / 1.6)
    }
  }

  const fallBack = useCallback((reason: string) => {
    setEngine('flat')
    setEngineNote(`Mapa plano: ${reason.includes('WebGL') ? 'este navegador no puede dibujar el mapa 3D' : 'el mapa 3D no se pudo cargar'}.`)
  }, [])

  // ---------- Tarjeta ----------
  let cardStyle: CSSProperties | undefined
  if (selected && cardAt) {
    // El escenario ocupa toda la ventana
    const w = window.innerWidth
    const h = window.innerHeight
    const flip = cardAt.x > w * 0.55
    cardStyle = {
      left: `${cardAt.x}px`,
      // Borde superior de la tarjeta (~300 px de alto): bajo la barra de pestañas y sobre las indicaciones
      top: `${Math.max(84, Math.min(cardAt.y - 110, h - 380))}px`,
      '--card-shift': flip ? 'calc(-100% - 48px)' : '48px',
    } as CSSProperties
  }
  const cardRows = (target: Target): MissionCardRow[] => [
    { label: 'Estado', value: target.done ? 'Completada' : 'Pendiente' },
    { label: 'Lugar', value: target.place },
    ...(target.tags?.length ? [{ label: 'Tecnologías', value: target.tags.join(', ') }] : []),
    { label: 'Recompensa', value: `+${percentPerObjective} % de progreso` },
    ...(route && goalId === target.id ? [{ label: 'Ruta', value: formatMeters(route.length * 2) }] : []),
  ]

  // ---------- Raíl de filtros ----------
  const pendingMain = progress.mains < progress.mainsTotal
  const pendingSide = progress.sides < progress.sidesTotal
  const pendingCubes = progress.collectibles < progress.collectiblesTotal
  const filters: { id: MapFilter; label: string; icon: GameIconName; pending: boolean; accent: string }[] = [
    // Nombres visibles junto al icono (en táctil no hay hover que muestre un tooltip)
    { id: 'all', label: 'Todo', icon: 'grid', pending: pendingMain || pendingSide || pendingCubes, accent: 'var(--map-route)' },
    { id: 'main', label: 'Misiones', icon: 'flag', pending: pendingMain, accent: 'var(--mission-accent)' },
    { id: 'side', label: 'Proyectos', icon: 'code', pending: pendingSide, accent: 'var(--map-target)' },
    { id: 'collectibles', label: 'Coleccionables', icon: 'cube', pending: pendingCubes, accent: 'var(--map-b-crane)' },
  ]

  const coarse = typeof window !== 'undefined' && isCoarsePointer()
  const hints: Hint[] = [
    { keys: 'R', label: 'Restablecer', onClick: reset },
    ...(engine === '3d' && shown3d ? [{ keys: 'V', label: tilted ? 'Vista 2D' : 'Vista 3D', onClick: toggle3D }] : []),
    ...(selected ? [{ keys: 'F', label: waypointId === selected.id ? 'Quitar destino' : 'Fijar destino', onClick: toggleWaypoint }] : []),
    ...(selected ? [{ keys: 'Enter', label: 'Iniciar', keyboardOnly: true }] : []),
    {
      keys: 'Esc',
      label: 'Salir',
      onClick: () => {
        play('open')
        setPaused(true)
      },
    },
  ]

  const viewProps = {
    targets: visibleTargets,
    selectedId,
    player,
    route,
    showCube: filter === 'all' || filter === 'collectibles',
    distanceOf,
    cardId: CARD_ID,
    onSelect: select,
    onActivate: (id: string) => {
      const target = targets.find((t) => t.id === id)
      if (target) launch(target)
    },
    onClear: () => setSelectedId(null),
    onPlayer: () => navigate('/prologo'),
    onSelectedScreen: setCardAt,
  }

  return (
    <Screen className="map-screen" transition="iris" stagger={false} label="Mapa de misiones">
      <h1 className="sr-only">Mapa de misiones</h1>

      <div
        ref={stageRef}
        id={tab === 'map' ? PANEL_ID : undefined}
        className="map-stage"
        tabIndex={0}
        role="application"
        aria-roledescription="mapa"
        aria-label="Mapa de la ciudad. Flechas o WASD para desplazarte, + y − para el zoom, R para restablecer. Tab recorre las misiones y Enter inicia la seleccionada."
        onKeyDown={onStageKey}
        data-engine={engine}
      >
        {engine === '3d' ? (
          <>
            {load3d && (
              <MapBoundary onError={() => fallBack('chunk')}>
                <Suspense fallback={null}>
                  <MapView3D
                    ref={map3dRef}
                    {...viewProps}
                    hidden={!shown3d}
                    startCamera={() => previewRef.current?.getCamera?.() ?? null}
                    onSelectedScreen={shown3d ? setCardAt : ignoreScreen}
                    onZoomLimits={shown3d ? onZoomLimits : ignoreScreen}
                    onFail={fallBack}
                    onReady={onMap3dReady}
                  />
                </Suspense>
              </MapBoundary>
            )}
            {!previewGone && (
              <MapViewPreview
                ref={previewRef}
                {...viewProps}
                leaving={shown3d}
                onSelectedScreen={shown3d ? ignoreScreen : setCardAt}
                onZoomLimits={shown3d ? ignoreScreen : onZoomLimits}
                onSettled={requestLoad3d}
              />
            )}
          </>
        ) : (
          <MapViewFlat ref={flatRef} {...viewProps} onZoomLimits={onZoomLimits} />
        )}
      </div>

      {selected && tab === 'map' && (
        <MissionCard
          id={CARD_ID}
          className="map-card"
          style={cardStyle}
          title={selected.title}
          summary={selected.summary}
          rows={cardRows(selected)}
          done={selected.done}
          secondary={selected.kind === 'side'}
          routed={waypointId === selected.id}
          onRoute={toggleWaypoint}
          onStart={() => launch(selected)}
          onClose={() => setSelectedId(null)}
        />
      )}

      {/* Barra superior: tiempo, pestañas y acciones */}
      <header className="hud-top" data-no-pan>
        <WallClock />
        <div className="hud-tabs" role="tablist" aria-label="Secciones del mapa">
          {!coarse && (
            <kbd className="hud-tabs__key" aria-hidden="true">
              Q
            </kbd>
          )}
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`map-tab-${item.id}`}
              className="hud-tab"
              aria-selected={tab === item.id}
              aria-controls={PANEL_ID}
              tabIndex={tab === item.id ? 0 : -1}
              onClick={() => switchTab(item.id)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                  event.preventDefault()
                  cycleTab(event.key === 'ArrowRight' ? 1 : -1)
                  const next = TABS[(TABS.findIndex((t) => t.id === tab) + (event.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length]
                  document.getElementById(`map-tab-${next.id}`)?.focus()
                }
              }}
            >
              {item.label}
            </button>
          ))}
          {!coarse && (
            <kbd className="hud-tabs__key" aria-hidden="true">
              E
            </kbd>
          )}
        </div>
        <div className="hud-top__actions">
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

      {/* Raíl de filtros (izquierda) */}
      {tab === 'map' && (
        <nav className="hud-rail" aria-labelledby="hud-rail-title" data-no-pan>
          <p id="hud-rail-title" className="hud-rail__title">
            Mostrar en el mapa
          </p>
          <div className="hud-rail__list">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                className="hud-rail__btn"
                style={{ '--accent': item.accent } as CSSProperties}
                aria-pressed={filter === item.id}
                onClick={() => {
                  play('move')
                  setFilter(item.id)
                }}
              >
                <GameIcon name={item.icon} />
                <span>{item.label}</span>
                {item.pending && (
                  <>
                    <span className="hud-rail__new" aria-hidden="true" />
                    <span className="sr-only"> (con pendientes)</span>
                  </>
                )}
              </button>
            ))}
          </div>
        </nav>
      )}

      {/* Avisos (derecha). El progreso se consulta en la pestaña PROGRESO. */}
      {(isGuest || engineNote) && (
        <div className="hud-notes" data-no-pan>
          {isGuest && <p className="hud__guest">Invitado: esta partida no se guarda</p>}
          {engineNote && (
            <p className="hud__note" role="status">
              {engineNote}
            </p>
          )}
        </div>
      )}

      {/* Pestañas INFORME y PROGRESO */}
      {tab !== 'map' && (
        <section id={PANEL_ID} className="hud-panel" role="tabpanel" aria-labelledby={`map-tab-${tab}`} data-no-pan>
          {tab === 'report' ? (
            <>
              <h2 className="hud-panel__title">Informe de misiones</h2>
              <MissionList
                distanceOf={distanceOf}
                onStart={(path, id) => {
                  const target = targets.find((t) => t.id === id)
                  if (target) setPlayerAt({ x: target.pin.x, y: target.pin.y + 16 })
                  play('select')
                  navigate(path)
                }}
              />
            </>
          ) : (
            <>
              <h2 className="hud-panel__title">Progreso</h2>
              <ProgressSection />
              <h3 className="pause__subtitle">Coleccionables</h3>
              <CollectiblesSection />
            </>
          )}
        </section>
      )}

      {tab === 'map' && (
        <div className="map-zoom" data-no-pan>
          {/* aria-disabled (no disabled): el botón conserva el foco y el lector dice «no disponible» */}
          <button
            type="button"
            className="g-icon-btn"
            aria-label="Acercar"
            aria-disabled={!zoomLimits.canIn}
            onClick={() => zoomLimits.canIn && view()?.zoomBy(1.6)}
          >
            <GameIcon name="plus" />
          </button>
          <button
            type="button"
            className="g-icon-btn"
            aria-label="Alejar"
            aria-disabled={!zoomLimits.canOut}
            onClick={() => zoomLimits.canOut && view()?.zoomBy(1 / 1.6)}
          >
            <GameIcon name="minus" />
          </button>
        </div>
      )}

      <HintBar className="map-hints" hints={hints} />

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
        distanceOf={distanceOf}
        onClose={() => setListOpen(false)}
        onStart={(path, id) => {
          const target = targets.find((t) => t.id === id)
          if (target) setPlayerAt({ x: target.pin.x, y: target.pin.y + 16 })
          play('select')
          navigate(path)
        }}
      />
    </Screen>
  )
}

export default MapScreen
