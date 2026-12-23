import type { GameIconName } from '../components/game/gameIcons'
import type { MapPoint } from '../game/missions'
import type { ZoomLimits } from './camera'
import type { Route } from './routing'

export type TargetKind = 'main' | 'side'

/** Una misión tal como la pinta el mapa (las dos vistas usan lo mismo). */
export interface MapTarget {
  id: string
  kind: TargetKind
  title: string
  icon?: GameIconName
  letter: string
  done: boolean
  pin: MapPoint
}

/** Filtros del raíl izquierdo. */
export type MapFilter = 'all' | 'main' | 'side' | 'collectibles'

export interface ScreenPoint {
  x: number
  y: number
}

export interface MapViewProps {
  /** Misiones visibles (ya filtradas). */
  targets: MapTarget[]
  selectedId: string | null
  player: MapPoint
  route: Route | null
  /** Muestra el cubo escondido del mapa. */
  showCube: boolean
  /** "120 m" desde el jugador. */
  distanceOf: (point: MapPoint) => string
  cardId: string
  onSelect: (id: string) => void
  onActivate: (id: string) => void
  /** Toque o clic en el mapa vacío. */
  onClear: () => void
  onPlayer: () => void
  /** Posición en pantalla de la misión seleccionada (para colocar la tarjeta), o null. */
  onSelectedScreen: (point: ScreenPoint | null) => void
  /** La vista 3D no pudo arrancar (sin WebGL, contexto perdido…): se pasa al mapa plano. */
  onFail?: (reason: string) => void
  /** La vista 3D ya ha dibujado la ciudad (se retira la miniatura provisional). */
  onReady?: () => void
  /** Si aún se puede acercar o alejar (los botones + y − se ven desactivados en el tope). */
  onZoomLimits?: (limits: ZoomLimits) => void
}

/** Lo que MapScreen puede pedir a la vista (botones del HUD y teclado). */
export interface MapViewHandle {
  reset: () => void
  /** Activa o desactiva la vista 3D (inclinación y giro). Devuelve el estado nuevo. */
  toggle3D: () => boolean
  zoomBy: (factor: number) => void
  panBy: (dx: number, dy: number) => void
  /** Centra un punto; con `close`, además acerca (al iniciar una misión). */
  focus: (point: MapPoint, close?: boolean, onDone?: () => void) => void
  /** Si el punto no se ve, centra el mapa en él. */
  ensureVisible: (point: MapPoint) => void
  /** Cámara cenital actual (miniatura): el 3D arranca con ella para no saltar. */
  getCamera?: () => MapCamera
  /** Coloca la cámara (3D: en planta, sin inclinación) para el relevo desde la miniatura. */
  setCamera?: (camera: MapCamera) => void
}

/** Centro (unidades de mundo) y zoom de MapLibre. */
export interface MapCamera {
  center: MapPoint
  zoom: number
}
