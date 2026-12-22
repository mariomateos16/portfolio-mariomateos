/**
 * Ciudad ligera (`npm run city -- --lite`): la MISMA ciudad que la completa (mismas calles, costa,
 * manzanas y reservas junto a las misiones), adelgazada para móviles y equipos modestos.
 * Se obtiene de la salida completa, así que es igual de determinista.
 *
 * - Sin árboles ni detalles de cubierta.
 * - Casas que se tocan, unidas en hileras; las sueltas muy pequeñas (< 30 u² = 120 m²), fuera.
 * - Contenedores fusionados en bloques por fila.
 * - Geometría simplificada (Douglas-Peucker, 0,6 u) y coordenadas con 5 decimales (~1 m).
 * Siguen los 9 tipos de edificio que se ven a simple vista (casa, bloque, esquina, torre, podio,
 * comercio, nave, singular y contenedor), además de barcos, buques y grúas.
 */
import { lngLatToWorld, worldToLngLat } from '../../src/map/projection'
import { distToSegment, pointInMulti, polygonArea, ringCentroid, union, type MultiPolygon, type Pair, type Polygon, type Ring } from './geometry'

type Props = Record<string, string | number>
type Geometry = { type: 'Polygon'; coordinates: Pair[][] } | { type: 'MultiPolygon'; coordinates: Pair[][][] } | { type: string; coordinates: unknown }
interface Feature {
  type: 'Feature'
  properties: Props
  geometry: Geometry
}
interface FeatureCollection {
  type: 'FeatureCollection'
  features: Feature[]
}

const SIMPLIFY = 0.6 // unidades de mundo
const MIN_HOUSE_AREA = 30 // u²
const round5 = (n: number) => Math.round(n * 1e5) / 1e5

/* ---------- Conversión de coordenadas ---------- */
const toWorld = ([lng, lat]: Pair): Pair => {
  const p = lngLatToWorld(lng, lat)
  return [p.x, p.y]
}
const toLngLat = ([x, y]: Pair): Pair => {
  const [lng, lat] = worldToLngLat(x, y)
  return [round5(lng), round5(lat)]
}

/** Polígonos de un feature, en unidades de mundo. */
function polygonsOf(feature: Feature): Polygon[] {
  const g = feature.geometry
  if (g.type === 'Polygon') return [(g.coordinates as Pair[][]).map((ring) => ring.map(toWorld))]
  if (g.type === 'MultiPolygon') return (g.coordinates as Pair[][][]).map((poly) => poly.map((ring) => ring.map(toWorld)))
  return []
}

/* ---------- Simplificación ---------- */
function douglasPeucker(points: Pair[], tolerance: number): Pair[] {
  if (points.length <= 2) return points
  let worst = 0
  let index = 0
  for (let i = 1; i < points.length - 1; i++) {
    const d = distToSegment(points[i], points[0], points[points.length - 1])
    if (d > worst) {
      worst = d
      index = i
    }
  }
  if (worst <= tolerance) return [points[0], points[points.length - 1]]
  return [...douglasPeucker(points.slice(0, index + 1), tolerance).slice(0, -1), ...douglasPeucker(points.slice(index), tolerance)]
}

/** Anillo cerrado simplificado (o null si se queda sin área). */
function simplifyRing(ring: Ring, tolerance: number): Ring | null {
  if (ring.length <= 5) return ring // rectángulos: nada que quitar
  // Se parte por el punto más lejano al primero para que el cierre no quede fijo en una esquina
  let far = 0
  let best = -1
  for (let i = 1; i < ring.length - 1; i++) {
    const d = Math.hypot(ring[i][0] - ring[0][0], ring[i][1] - ring[0][1])
    if (d > best) {
      best = d
      far = i
    }
  }
  const a = douglasPeucker(ring.slice(0, far + 1), tolerance)
  const b = douglasPeucker(ring.slice(far), tolerance)
  const out = [...a.slice(0, -1), ...b]
  return out.length >= 4 ? out : null
}

function writePolygons(properties: Props, polys: Polygon[], tolerance = SIMPLIFY): Feature | null {
  const coords = polys
    .map((poly) =>
      poly
        .map((ring) => simplifyRing(ring, tolerance))
        .filter((ring): ring is Ring => ring !== null)
        .map((ring) => ring.map(toLngLat).filter((p, i, all) => i === 0 || p[0] !== all[i - 1][0] || p[1] !== all[i - 1][1]))
        .filter((ring) => ring.length >= 4),
    )
    .filter((poly) => poly.length > 0)
  if (!coords.length) return null
  return coords.length === 1
    ? { type: 'Feature', properties, geometry: { type: 'Polygon', coordinates: coords[0] } }
    : { type: 'Feature', properties, geometry: { type: 'MultiPolygon', coordinates: coords } }
}

/** Une los polígonos que se tocan; cada pieza conserva la altura media (y la propiedad n) de los suyos. */
function mergeTouching(features: Feature[], type: string, minArea: number): Feature[] {
  const items = features.map((f) => ({ props: f.properties, polys: polygonsOf(f) }))
  const merged: MultiPolygon = union(...items.map((i) => i.polys))
  const out: Feature[] = []
  for (const piece of merged) {
    const area = polygonArea(piece)
    if (area < minArea) continue
    const members = items.filter((i) => i.polys.some((poly) => pointInMulti(ringCentroid(poly[0]), [piece])))
    const heights = members.map((m) => Number(m.props.h)).filter(Number.isFinite)
    const h = heights.length ? heights.reduce((a, b) => a + b, 0) / heights.length : 6
    const props: Props = { t: type, h: Math.round(h * 2) / 2 }
    if (members[0]?.props.n !== undefined) props.n = members[0].props.n
    const feature = writePolygons(props, [piece])
    if (feature) out.push(feature)
  }
  return out
}

/** Simplifica y redondea un feature de polígonos; las líneas solo se redondean. */
function lighten(feature: Feature, tolerance = SIMPLIFY): Feature | null {
  const g = feature.geometry
  if (g.type === 'Polygon' || g.type === 'MultiPolygon') return writePolygons(feature.properties, polygonsOf(feature), tolerance)
  if (g.type === 'LineString') {
    const line = (g.coordinates as Pair[]).map(toWorld)
    return { ...feature, geometry: { type: 'LineString', coordinates: douglasPeucker(line, tolerance / 2).map(toLngLat) } }
  }
  if (g.type === 'MultiLineString') {
    const lines = (g.coordinates as Pair[][]).map((l) => douglasPeucker(l.map(toWorld), tolerance / 2).map(toLngLat))
    return { ...feature, geometry: { type: 'MultiLineString', coordinates: lines } }
  }
  return feature
}

const parse = (text: string) => JSON.parse(text) as FeatureCollection
const write = (features: (Feature | null)[]) => JSON.stringify({ type: 'FeatureCollection', features: features.filter((f): f is Feature => f !== null) })

export interface LiteStats {
  buildings: number
  byType: Record<string, number>
}

/** Archivos de la ciudad ligera (rutas relativas a src/map/data/) a partir de los completos. */
export function liteFiles(full: Record<string, string>): { files: Record<string, string>; stats: LiteStats } {
  const base = parse(full['base.geojson'])
  const roads = parse(full['roads.geojson'])
  const buildings = parse(full['buildings.geojson'])

  const kept: Feature[] = []
  const houses: Feature[] = []
  const containers: Feature[] = []
  for (const f of buildings.features) {
    const t = f.properties.t
    if (t === 'roof') continue
    if (t === 'house') houses.push(f)
    else if (t === 'container') containers.push(f)
    else kept.push(f)
  }
  const liteBuildings = [...kept.map((f) => lighten(f)), ...mergeTouching(houses, 'house', MIN_HOUSE_AREA), ...mergeTouching(containers, 'container', 0)].filter(
    (f): f is Feature => f !== null,
  )
  const byType: Record<string, number> = {}
  for (const f of liteBuildings) byType[f.properties.t] = (byType[f.properties.t] ?? 0) + 1

  // Sin plazas de aparcamiento pintadas (líneas finas que no se distinguen de lejos)
  const liteRoads = roads.features.filter((f) => f.properties.c !== 'stall').map((f) => lighten(f))
  const liteBase = base.features.map((f) => lighten(f, f.properties.k === 'block' ? SIMPLIFY : SIMPLIFY * 1.5))

  return {
    files: {
      'lite/base.json': write(liteBase),
      'lite/roads.json': write(liteRoads),
      'lite/buildings.json': write(liteBuildings),
    },
    stats: { buildings: liteBuildings.length, byType },
  }
}
