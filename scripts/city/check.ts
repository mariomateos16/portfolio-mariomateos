/**
 * Comprobaciones de los parques de la ciudad generada (`npm run city:check`). Trabaja sobre los
 * GeoJSON ya escritos (lo que de verdad ve el jugador), en unidades de mundo:
 *
 * - ningún edificio dentro del parque ni a menos de BUILDING_MARGIN de su borde;
 * - ninguna calle (de ninguna clase, salvo los senderos) cruza el parque;
 * - ningún árbol fuera del parque retraído TREE_INSET (no se salen ni tocan el bordillo);
 * - cada extremo de sendero acaba en una entrada (en el borde y con una calle delante) o en otro sendero;
 * - bancos y farolas, dentro del parque y sin pisar ningún sendero.
 *
 * El determinismo y el peso los comprueba scripts/city-check.mjs, que llama a esto.
 */
import { MAP_CUBE, placeLabels } from '../../src/map/places'
import { lngLatToWorld } from '../../src/map/projection'
import { bboxOf, boxesOverlap, bufferLine, difference, dist, distToPolyline, intersection, multiArea, pointInMulti, segmentIntersection, union, type MultiPolygon, type Pair, type Polygon } from './geometry'

/** Separación mínima entre un edificio y el parque (u; 1 u = 2 m): la calle de delante y la acera. */
export const BUILDING_MARGIN = 4
/** Ningún árbol a menos de esto del borde del parque (copa de ~4,4 u · s, s ≤ 1,5 → radio ≤ 3,3). */
export const TREE_INSET = 2.5
/** Un extremo de sendero cuenta como entrada si está a esto del borde del césped (cruza la acera de 1,5 u)… */
const ENTRANCE_EDGE = 2.5
/** …y hay una calle a esta distancia (el eje de la calle de alrededor). */
const ENTRANCE_STREET = 8
/** Dos senderos se tocan si un extremo de uno está a esto del otro. */
const PATH_JOIN = 1.2
/** El rótulo de un parque: a esto de su centro como mucho y a esto de su borde como poco (u). */
const LABEL_CENTRE = 25
const LABEL_EDGE = 20
/** Mobiliario de la plazoleta: no cuenta como edificio, pero no puede pisar un sendero (medio ancho, u). */
const FURNITURE = new Set(['bench', 'lamp', 'lamp-head'])
const PATH_HALF = 0.6

/** Centros de los parques (los mismos antes y después del cambio): dan nombre a cada polígono. */
export const PARK_NAMES: { id: string; at: Pair; keep?: Pair; label?: string }[] = [
  // Su rótulo (places.ts) va dentro del parque, cerca de su centro
  { id: 'parque-cache', at: [1465, 140], label: 'Parque Caché' },
  { id: 'parque-central', at: [712, 652] },
  // El coleccionable escondido del mapa sigue en su sitio, dentro del parque
  { id: 'parque-suroeste', at: [120, 850], keep: [MAP_CUBE.x, MAP_CUBE.y] },
]

type Props = Record<string, string | number>
interface Feature {
  type: 'Feature'
  properties: Props
  geometry: { type: string; coordinates: unknown }
}
interface FeatureCollection {
  features: Feature[]
}

const toWorld = ([lng, lat]: Pair): Pair => {
  const p = lngLatToWorld(lng, lat)
  return [p.x, p.y]
}
function polygonsOf(f: Feature): Polygon[] {
  const g = f.geometry
  if (g.type === 'Polygon') return [(g.coordinates as Pair[][]).map((ring) => ring.map(toWorld))]
  if (g.type === 'MultiPolygon') return (g.coordinates as Pair[][][]).map((poly) => poly.map((ring) => ring.map(toWorld)))
  return []
}
function linesOf(f: Feature): Pair[][] {
  const g = f.geometry
  if (g.type === 'LineString') return [(g.coordinates as Pair[]).map(toWorld)]
  if (g.type === 'MultiLineString') return (g.coordinates as Pair[][]).map((l) => l.map(toWorld))
  return []
}

export interface ParkReport {
  id: string
  /** Área en m² (1 u² = 4 m²). */
  areaM2: number
  pieces: number
  buildings: number
  streets: string[]
  treesOutside: number
  trees: number
  paths: number
  danglingEnds: number
  benches: number
  lamps: number
  failures: string[]
}

/** Analiza los parques de una ciudad (archivos base, roads, buildings y, si hay, trees). */
export function checkParks(files: { base: string; roads: string; buildings: string; trees?: string }): ParkReport[] {
  const base = JSON.parse(files.base) as FeatureCollection
  const roads = JSON.parse(files.roads) as FeatureCollection
  const buildings = (JSON.parse(files.buildings) as FeatureCollection).features.map((f) => ({ t: String(f.properties.t), polys: polygonsOf(f) }))
  const trees = files.trees ? (JSON.parse(files.trees) as FeatureCollection).features.map((f) => toWorld(f.geometry.coordinates as Pair)) : []

  // Parques: los polígonos k=park, agrupados por el centro de parque más cercano
  const groups = new Map<string, Polygon[]>()
  for (const f of base.features) {
    if (f.properties.k !== 'park') continue
    for (const poly of polygonsOf(f)) {
      const box = bboxOf(poly[0])
      const c: Pair = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2]
      const id = typeof f.properties.id === 'string' ? f.properties.id : PARK_NAMES.reduce((a, b) => (dist(a.at, c) <= dist(b.at, c) ? a : b)).id
      groups.set(id, [...(groups.get(id) ?? []), poly])
    }
  }

  const streetLines = roads.features
    .filter((f) => f.properties.c !== 'path' && f.properties.c !== 'stall')
    .map((f) => ({ c: String(f.properties.c), lines: linesOf(f) }))
  const pathLines = roads.features.filter((f) => f.properties.c === 'path').flatMap(linesOf)

  const reports: ParkReport[] = []
  for (const { id, keep, label } of PARK_NAMES) {
    const park: MultiPolygon = union(...(groups.get(id) ?? []))
    const failures: string[] = []
    if (park.length === 0) {
      reports.push({ id, areaM2: 0, pieces: 0, buildings: 0, streets: [], treesOutside: 0, trees: 0, paths: 0, danglingEnds: 0, benches: 0, lamps: 0, failures: ['no hay parque'] })
      continue
    }
    const box = bboxOf(park.flatMap((p) => p[0]))
    const rings = park.flatMap((p) => p)
    const edge: MultiPolygon = union(...rings.map((ring) => bufferLine(ring, 0.001 + BUILDING_MARGIN)))
    const near = union(park, edge)

    // Edificios dentro o a menos del margen
    let touching = 0
    for (const b of buildings) {
      if (FURNITURE.has(b.t)) continue
      for (const poly of b.polys) {
        if (!boxesOverlap(bboxOf(poly[0]), box, BUILDING_MARGIN + 1)) continue
        if (intersection(poly, near).length > 0) {
          touching++
          break
        }
      }
    }
    if (touching) failures.push(`${touching} edificio(s) dentro o a menos de ${BUILDING_MARGIN} u`)

    // Calles que cruzan el interior (el parque retraído 0,5 u, para no contar las que lo bordean) o
    // que pasan entre dos trozos del mismo parque (una avenida que lo parte en dos)
    const core = difference(park, ...rings.map((ring) => bufferLine(ring, 0.5)))
    const grown = park.map((poly) => union(poly, ...poly.map((ring) => bufferLine(ring, 6))))
    const gaps: MultiPolygon = []
    for (let i = 0; i < grown.length; i++) for (let j = i + 1; j < grown.length; j++) gaps.push(...intersection(grown[i], grown[j]))
    const inner = union(core, gaps)
    const crossing = new Set<string>()
    for (const s of streetLines) {
      for (const l of s.lines) {
        if (!boxesOverlap(bboxOf(l), box)) continue
        if (l.some((p) => pointInMulti(p, inner)) || crossesArea(l, inner)) crossing.add(s.c)
      }
    }
    if (crossing.size) failures.push(`calles que lo cruzan: ${[...crossing].join(', ')}`)
    if (park.length > 1) failures.push(`partido en ${park.length} trozos`)
    if (keep && !pointInMulti(keep, park)) failures.push(`el coleccionable (${keep.join(', ')}) ya no está dentro`)
    if (label) {
      const place = placeLabels.find((p) => p.name === label)
      const at: Pair | null = place ? [place.at.x, place.at.y] : null
      const centre = areaCentroid(park)
      if (!at || !pointInMulti(at, park) || rings.some((ring) => distToPolyline(at, ring) < LABEL_EDGE) || dist(at, centre) > LABEL_CENTRE)
        failures.push(`el rótulo «${label}» no está centrado dentro (a menos de ${LABEL_CENTRE} u del centro y a ${LABEL_EDGE} u del borde)`)
    }

    // Árboles fuera del parque retraído
    const inset = difference(park, ...rings.map((ring) => bufferLine(ring, TREE_INSET)))
    const mine = trees.filter((p) => p[0] > box.x0 - 6 && p[0] < box.x1 + 6 && p[1] > box.y0 - 6 && p[1] < box.y1 + 6)
    const inPark = mine.filter((p) => pointInMulti(p, near))
    const outside = inPark.filter((p) => !pointInMulti(p, inset)).length
    if (outside) failures.push(`${outside} árbol(es) fuera del parque retraído ${TREE_INSET} u`)

    // Senderos: cada extremo, en una entrada o en otro sendero
    const paths = pathLines.filter((l) => l.some((p) => pointInMulti(p, near)))
    let dangling = 0
    paths.forEach((l, index) => {
      for (const end of [l[0], l[l.length - 1]]) {
        const atEdge = rings.some((ring) => distToPolyline(end, ring) <= ENTRANCE_EDGE)
        const facesStreet = streetLines.some((s) => s.lines.some((sl) => distToPolyline(end, sl) <= ENTRANCE_STREET))
        const joins = paths.some((other, k) => k !== index && distToPolyline(end, other) <= PATH_JOIN)
        if (!((atEdge && facesStreet) || joins)) dangling++
      }
    })
    if (dangling) failures.push(`${dangling} extremo(s) de sendero sin entrada ni cruce`)

    // Mobiliario (bancos y farolas): todo dentro del césped y ninguna pieza encima de un sendero
    const pieces = buildings.filter((b) => FURNITURE.has(b.t) && b.polys.some((poly) => poly[0].some((p) => pointInMulti(p, near))))
    const misplaced = pieces.filter((b) =>
      b.polys.some((poly) => poly[0].some((p) => !pointInMulti(p, park) || paths.some((l) => distToPolyline(p, l) < PATH_HALF + 0.1))),
    ).length
    if (misplaced) failures.push(`${misplaced} pieza(s) de mobiliario fuera del parque o sobre un sendero`)

    reports.push({
      id,
      areaM2: Math.round(multiArea(park) * 4),
      pieces: park.length,
      buildings: touching,
      streets: [...crossing],
      treesOutside: outside,
      trees: inPark.length,
      paths: paths.length,
      danglingEnds: dangling,
      benches: pieces.filter((b) => b.t === 'bench').length,
      lamps: pieces.filter((b) => b.t === 'lamp').length,
      failures,
    })
  }
  return reports
}

/** Centro de masas de un multipolígono (solo anillos exteriores; los parques no tienen huecos). */
function areaCentroid(multi: MultiPolygon): Pair {
  let a = 0
  let cx = 0
  let cy = 0
  for (const poly of multi) {
    const ring = poly[0]
    for (let i = 1; i < ring.length; i++) {
      const [x0, y0] = ring[i - 1]
      const [x1, y1] = ring[i]
      const k = x0 * y1 - x1 * y0
      a += k
      cx += (x0 + x1) * k
      cy += (y0 + y1) * k
    }
  }
  return a === 0 ? [0, 0] : [cx / (3 * a), cy / (3 * a)]
}

/** true si algún tramo de la polilínea corta el borde del área (entra o sale). */
function crossesArea(line: Pair[], area: MultiPolygon) {
  for (let i = 1; i < line.length; i++) {
    for (const poly of area) {
      for (const ring of poly) {
        for (let k = 1; k < ring.length; k++) if (segmentIntersection(line[i - 1], line[i], ring[k - 1], ring[k])) return true
      }
    }
  }
  return false
}
