import type { MapQuality } from '../map/quality'

export interface Save {
  /** 1..5 para ranuras; 0 = invitado (no se guarda). */
  id: number
  createdAt: string
  updatedAt: string
  /** ids de misiones principales */
  completedMissions: string[]
  /** slugs de proyectos (misiones secundarias) */
  completedSide: string[]
  /** ids de coleccionables encontrados */
  collectibles: string[]
  /** última ruta visitada */
  lastLocation: string
  /** Ya se mostró "Juego completado" en esta partida. */
  endingSeen: boolean
  /** Ya se mostró el trofeo del 100 %. */
  trophySeen: boolean
  /** Tiempo jugado acumulado (ms). Partidas anteriores al mapa 3D: 0. */
  playTimeMs: number
  /** Dónde reaparece el jugador en el mapa (junto a la última misión visitada); null = plaza central. */
  playerAt: { x: number; y: number } | null
}

export interface Settings {
  muted: boolean
  /** 0..1 */
  volume: number
  reduceMotion: boolean
  /** Calidad del mapa 3D (src/map/quality.ts). Añadido en la versión 3 del guardado; si falta, «auto». */
  mapQuality: MapQuality
}

export const SLOT_COUNT = 5
