/**
 * Lugares fijos del mapa en unidades de mundo (1600 × 1000). Los usan el generador de la ciudad
 * (para reservar terreno) y el mapa (rótulos y coleccionable). Nombres: decorado de interfaz.
 */
import type { MapPoint } from '../game/missions'

/** Dónde está escondido el coleccionable del mapa (parque del suroeste). */
export const MAP_CUBE: MapPoint = { x: 70, y: 860 }

export interface PlaceLabel {
  name: string
  at: MapPoint
  /** Rótulo secundario (agua, parques): más pequeño. */
  minor?: boolean
}

/** Rótulos de barrios y lugares. Los cuatro primeros son los `place` de las misiones principales. */
export const placeLabels: PlaceLabel[] = [
  { name: 'Barrio Origen', at: { x: 250, y: 165 } },
  { name: 'Distrito Stack', at: { x: 1235, y: 150 } },
  { name: 'Puerto Deploy', at: { x: 1000, y: 470 } },
  { name: 'Plaza del Mensaje', at: { x: 250, y: 700 } },
  { name: 'Centro', at: { x: 760, y: 240 } },
  { name: 'Ladera', at: { x: 180, y: 540 } },
  { name: 'Bahía Píxel', at: { x: 1480, y: 600 }, minor: true },
  // Centrado en el parque (centro de masas 1467, 165), un poco por debajo para no tapar la plazoleta
  { name: 'Parque Caché', at: { x: 1467, y: 180 }, minor: true },
  { name: 'Playa Localhost', at: { x: 330, y: 985 }, minor: true },
]
