/**
 * Generador procedural y determinista de la ciudad ficticia del portafolio-juego.
 *
 * Misma semilla ⇒ mismos archivos, byte a byte. No usa datos reales: la costa, las calles y los
 * edificios salen de reglas y de un PRNG con semilla. Trabaja en unidades de mundo (1600 × 1000,
 * 1 u = 2 m), las mismas que las misiones, y convierte a lon/lat solo al escribir (projection.ts).
 *
 * Lo ejecuta scripts/city.mjs (`npm run city`).
 */
import { homePoint, mainMissions, sideMissions } from '../../src/game/missions'
import { MAP_CUBE } from '../../src/map/places'
import { worldToLngLat } from '../../src/map/projection'
import { highwayPieces } from './highway'
import {
  type Box,
  type MultiPolygon,
  type Pair,
  type Polygon,
  type Ring,
  type Rng,
  bboxOf,
  boxesOverlap,
  bufferLine,
  catmullRom,
  clipPolyline,
  clipSegment,
  closeRing,
  createRng,
  difference,
  dist,
  distToPolyline,
  ellipse,
  intersection,
  multiArea,
  multiBox,
  pointInMulti,
  pointInPolygon,
  pointInRing,
  polygonArea,
  rect,
  ringCentroid,
  rotate,
  roundCorners,
  segmentIntersection,
  union,
} from './geometry'

export const DEFAULT_SEED = 20261222

/* ================================================================== */
/* Tipos de salida                                                     */
/* ================================================================== */

type Props = Record<string, string | number>
type Geometry =
  | { type: 'Polygon'; coordinates: Pair[][] }
  | { type: 'MultiPolygon'; coordinates: Pair[][][] }
  | { type: 'LineString'; coordinates: Pair[] }
  | { type: 'MultiLineString'; coordinates: Pair[][] }
  | { type: 'Point'; coordinates: Pair }
interface Feature {
  type: 'Feature'
  properties: Props
  geometry: Geometry
}

/** Dónde escribe una manzana (la ciudad o, al repetir tiradas en vacío, un cajón que se tira). */
interface Out {
  base: Feature[]
  roads: Feature[]
  buildings: Feature[]
  trees: Feature[]
  byType: Record<string, number>
}
const scratchOut = (): Out => ({ base: [], roads: [], buildings: [], trees: [], byType: {} })
const noPark = () => false

function addBuildingTo(out: Out, type: BuildingType, poly: Polygon, height: number, extra: Props = {}) {
  if (poly[0].length < 4 || polygonArea(poly) < 1) return
  out.byType[type] = (out.byType[type] ?? 0) + 1
  out.buildings.push(feature({ t: type, h: Math.round(height * 10) / 10, ...extra }, [poly]))
}

/** Un parque ya elegido: manzanas de la cuadrícula unidas (sin redondear todavía). */
interface Park {
  spec: ParkSpec
  raw: Polygon
  /** Celdas `i,j` de la cuadrícula de su barrio que ocupa. */
  cells: Set<string>
  /** Zona donde no se trazan las calles de la cuadrícula (las que había entre sus manzanas). */
  streetCut: MultiPolygon
  box: Box
}

/** Tipos de edificio (propiedad `t`). Los colores están en tokens.css (--map-b-*). */
export const BUILDING_TYPES = [
  'house', // 1. casas bajas y adosados
  'block', // 2. bloques residenciales medios (con patio)
  'tower', // 3. torres de oficinas
  'shop', // 4. comercio lineal junto a las avenidas
  'industrial', // 5. naves y almacenes
  'landmark', // 6. singulares: estadio, centro comercial, hospital, colegio
  'corner', // 7. edificios en esquina (en L)
  'podium', // basamento de las torres
  'roof', // detalle de cubierta (solo de cerca)
  'container',
  'crane',
  'boat',
  'ship',
] as const
export type BuildingType = (typeof BUILDING_TYPES)[number]

type Style = 'old' | 'downtown' | 'tech' | 'residential' | 'commercial' | 'industrial' | 'villas'
type LandUse = 'res' | 'cbd' | 'com' | 'ind'

interface District {
  id: string
  style: Style
  poly: Pair[]
  angle: number
  sx: number
  sy: number
}

/* ================================================================== */
/* Trazado fijo (diseño)                                               */
/* ================================================================== */

const STREET_HALF = 3 // calle de 12 m
const BOUNDARY_HALF = 3.4
const AVENUE_HALF = 4.6 // avenida de ~18 m
const COAST_ROAD_HALF = 3.6
const HIGHWAY_HALF = 8 // autovía de ~32 m (dos calzadas + mediana)
const RAMP_HALF = 2.6
const ROUNDABOUT_R = 30

const COAST: Pair[] = [
  [20, 90], [110, 45], [230, 70], [330, 40], [470, 62], [600, 35], [720, 55], [860, 30], [1000, 48],
  [1130, 28], [1270, 45], [1400, 30], [1520, 50], [1575, 110], [1585, 230], [1570, 340], [1545, 440],
  [1470, 480], [1390, 500], [1345, 560], [1340, 640], [1385, 700], [1470, 705], [1550, 730], [1590, 800],
  [1580, 870], [1520, 895], [1420, 905], [1330, 915], [1240, 912], [1140, 920], [1040, 912], [940, 918],
  [850, 925], [760, 948], [640, 960], [520, 968], [400, 975], [280, 978], [160, 965], [70, 935], [25, 880],
  [15, 760], [30, 640], [12, 520], [28, 400], [14, 280], [30, 170],
]
const ISLAND = { cx: 1420, cy: 1010, rx: 50, ry: 26 }

const V: Record<string, Pair> = {
  v1: [-100, -100], v2: [620, -100], v3: [930, -100], v4: [1700, -100],
  v5: [-100, 470], v6: [600, 480], v7: [940, 430], v8: [1700, 410],
  v9: [-100, 650], v10: [610, 660], v11: [850, 640], v12: [1330, 560],
  v13: [-100, 1100], v14: [640, 1100], v15: [1700, 1100], v16: [1330, 1100],
}
const deg = (d: number) => (d * Math.PI) / 180
const DISTRICTS: District[] = [
  { id: 'origen', style: 'old', poly: ['v1', 'v2', 'v6', 'v5'].map((k) => V[k]), angle: deg(14), sx: 46, sy: 38 },
  { id: 'centro', style: 'downtown', poly: ['v2', 'v3', 'v7', 'v11', 'v10', 'v6'].map((k) => V[k]), angle: 0, sx: 58, sy: 50 },
  { id: 'stack', style: 'tech', poly: ['v3', 'v4', 'v8', 'v12', 'v7'].map((k) => V[k]), angle: deg(-10), sx: 72, sy: 60 },
  { id: 'ladera', style: 'residential', poly: ['v5', 'v6', 'v10', 'v9'].map((k) => V[k]), angle: deg(24), sx: 54, sy: 44 },
  { id: 'mensaje', style: 'commercial', poly: ['v9', 'v10', 'v14', 'v13'].map((k) => V[k]), angle: deg(-28), sx: 62, sy: 52 },
  { id: 'deploy', style: 'industrial', poly: ['v10', 'v11', 'v7', 'v12', 'v16', 'v14'].map((k) => V[k]), angle: 0, sx: 96, sy: 72 },
  { id: 'bahia', style: 'villas', poly: ['v12', 'v8', 'v15', 'v16'].map((k) => V[k]), angle: deg(35), sx: 46, sy: 40 },
]
const USE: Record<Style, LandUse> = {
  old: 'res',
  residential: 'res',
  villas: 'res',
  downtown: 'cbd',
  tech: 'cbd',
  commercial: 'com',
  industrial: 'ind',
}

const HIGHWAY: Pair[] = [
  [-250, 470], [60, 452], [300, 500], [560, 445], [790, 355], [1010, 370], [1200, 450], [1350, 560],
  [1450, 720], [1490, 850], [1520, 1150],
]
const AVENUES: Pair[][] = [
  // Norte-sur por la plaza central
  [[790, -60], [790, 1080]],
  // Este-oeste, suave
  [[-60, 575], [300, 560], [790, 520], [1100, 505], [1360, 556]],
  // Diagonal del oeste
  [[-60, 1020], [980, 30]],
  // Diagonal de Stack
  [[1000, 470], [1360, 175]],
]
const COAST_ROADS: Pair[][] = [
  [[220, 950], [400, 942], [560, 932], [700, 915], [840, 898], [1000, 888], [1150, 885], [1300, 882], [1385, 866]],
  [[40, 118], [200, 98], [330, 84], [470, 94], [610, 74], [700, 82]],
]
const CITY_CENTER: Pair = [980, 300]

interface Special {
  id: string
  kind: 'park' | 'stadium' | 'mall' | 'hospital' | 'school' | 'yard'
  poly: Polygon
}
/**
 * Los rectángulos `park` ya no se dibujan: son la zona donde antes se estampaba cada parque. Sirven
 * para elegir sus manzanas (PARKS) y para repetir las tiradas del azar de entonces (ver PARK_SALT).
 */
const SPECIALS: Special[] = [
  { id: 'parque-cache', kind: 'park', poly: rect(1465, 140, 180, 112, deg(-10)) },
  { id: 'parque-central', kind: 'park', poly: rect(712, 652, 116, 104) },
  { id: 'parque-suroeste', kind: 'park', poly: rect(120, 850, 168, 148) },
  { id: 'estadio', kind: 'stadium', poly: rect(1400, 322, 150, 116, deg(-10)) },
  { id: 'centro-comercial', kind: 'mall', poly: rect(482, 832, 152, 130, deg(-28)) },
  { id: 'hospital', kind: 'hospital', poly: rect(150, 380, 112, 74, deg(14)) },
  { id: 'colegio', kind: 'school', poly: rect(300, 220, 94, 72, deg(14)) },
  { id: 'patio-contenedores', kind: 'yard', poly: rect(1210, 840, 170, 70) },
]

/**
 * Parques (docs/decisiones-parques.md): nacen de la cuadrícula de su barrio. Son las manzanas de
 * `district` cuyo centro cae en la zona del parque antiguo (el rectángulo `park` de SPECIALS con el
 * mismo id), unidas por las calles que hay entre ellas, que desaparecen. Su borde es el de las
 * manzanas: siempre da a una calle (o al paseo de la costa).
 */
interface ParkSpec {
  id: string
  district: string
  /** Punto que debe quedar dentro (el coleccionable escondido en el parque). */
  keep?: Pair
  pond?: boolean
  /** Helipuerto: donde estaba, si cabe; si no, en el sitio libre más cercano. */
  helipad?: Pair
}
const PARKS: ParkSpec[] = [
  { id: 'parque-cache', district: 'stack', helipad: [1513, 126] },
  { id: 'parque-central', district: 'deploy', pond: true },
  { id: 'parque-suroeste', district: 'mensaje', keep: [MAP_CUBE.x, MAP_CUBE.y] },
]
/**
 * Semilla aparte para todo lo nuevo de los parques y de sus manzanas vecinas. La secuencia principal
 * se consume exactamente como antes (se repiten en vacío las tiradas de las manzanas y parques de
 * entonces), así que el resto de la ciudad (calles, edificios, puerto) sale idéntico byte a byte.
 */
const PARK_SALT = 0x5eed9a4c
/** Acera alrededor del césped (u): 3 m, algo más clara que la calzada. */
const PARK_CURB = 1.5
/** Radio de las esquinas redondeadas del parque (u). */
const PARK_CORNER = 5
/** Radio de la plazoleta donde se juntan los senderos (u): 13 m, con sitio para bancos. */
const PLAZA_R = 6.5
/** Largo de un banco (u): algo más que uno real (2,2 u = 4,4 m) para que se lea de cerca. */
const BENCH_LEN = 2.2

/* ================================================================== */
/* Generación                                                          */
/* ================================================================== */

export interface CityFiles {
  [file: string]: string
}

export interface CityStats {
  buildings: number
  byType: Record<string, number>
  blocks: number
  roads: number
  graphNodes: number
  graphEdges: number
  trees: number
  highwayPieces: number
}

export function generateCity(seed = DEFAULT_SEED): { files: CityFiles; stats: CityStats } {
  const rng = createRng(seed)
  const base: Feature[] = []
  const roads: Feature[] = []
  const buildings: Feature[] = []
  const trees: Feature[] = []

  /* ---------- Costa, isla y agua ---------- */
  const coastRing = closeRing(catmullRom(COAST.map(([x, y]) => [x + rng.range(-6, 6), y + rng.range(-6, 6)] as Pair), 6, true))
  const islandRing = ellipse(ISLAND.cx, ISLAND.cy, ISLAND.rx, ISLAND.ry, 28)
  const land: MultiPolygon = union([coastRing], [islandRing])
  const shorelines = [coastRing, islandRing]
  const shoreBuffer = (half: number) => union(...shorelines.map((ring) => bufferLine(ring, half)))
  const waterMid = union(land, shoreBuffer(120))
  const waterShallow = union(land, shoreBuffer(50))
  const landInset = difference(land, shoreBuffer(7))

  base.push(feature({ k: 'mid' }, waterMid))
  base.push(feature({ k: 'shallow' }, waterShallow))
  base.push(feature({ k: 'land' }, land))

  /* ---------- Vías principales ---------- */
  const highwayLine = catmullRom(HIGHWAY, 10)
  const highwayBuffer = bufferLine(highwayLine, HIGHWAY_HALF + 2)
  for (const piece of clipPolyline(highwayLine, land, true)) roads.push(line({ c: 'hw' }, piece))
  for (const piece of clipPolyline(highwayLine, land, false)) roads.push(line({ c: 'hw', br: 1 }, piece))

  // Enlaces con la avenida norte-sur (salida y entrada)
  const ramps: Pair[][] = [
    catmullRom([[700, 392], [745, 395], [778, 420], [786, 452]], 8),
    catmullRom([[880, 352], [835, 330], [802, 300], [794, 268]], 8),
  ]
  for (const ramp of ramps) roads.push(line({ c: 'ramp' }, ramp))
  const rampBuffer = union(...ramps.map((ramp) => bufferLine(ramp, RAMP_HALF + 1)))
  // Paso elevado con volumen (tablero, asfalto, pretiles, marcas, pilares y rampas)
  const highway = highwayPieces(highwayLine, HIGHWAY_HALF, ramps, RAMP_HALF).map(({ props, multi }) => feature(props, multi))

  const roundabout = ellipse(homePoint.x, homePoint.y, ROUNDABOUT_R, ROUNDABOUT_R, 36)
  const roundaboutDisc: MultiPolygon = [[ellipse(homePoint.x, homePoint.y, ROUNDABOUT_R, ROUNDABOUT_R, 36)]]

  const graphLines: Pair[][] = []
  const avenueLines: Pair[][] = []
  const avenueArea = difference(landInset, roundaboutDisc)
  for (const control of AVENUES) {
    const smooth = control.length > 2 ? catmullRom(control, 12) : control
    for (const piece of clipPolyline(smooth, avenueArea, true)) {
      if (polylineLen(piece) < 8) continue
      roads.push(line({ c: 'av' }, piece))
      avenueLines.push(piece)
      graphLines.push(piece)
    }
  }
  roads.push(line({ c: 'av', ring: 1 }, roundabout))
  graphLines.push(roundabout)
  avenueLines.push(roundabout)

  const coastLines: Pair[][] = []
  for (const control of COAST_ROADS) {
    for (const piece of clipPolyline(catmullRom(control, 10), landInset, true)) {
      roads.push(line({ c: 'co' }, piece))
      coastLines.push(piece)
      graphLines.push(piece)
    }
  }
  const bigRoads: MultiPolygon[] = [
    highwayBuffer,
    rampBuffer,
    ...avenueLines.map((l) => bufferLine(l, AVENUE_HALF + 1)),
    ...coastLines.map((l) => bufferLine(l, COAST_ROAD_HALF + 1)),
  ]

  /* ---------- Reservas de terreno junto a los pines ---------- */
  const reserves: { at: Pair; r: number; plaza: boolean }[] = [
    ...mainMissions.map((m) => ({ at: [m.pin.x, m.pin.y] as Pair, r: 24, plaza: true })),
    ...sideMissions.map((m) => ({ at: [m.pin.x, m.pin.y] as Pair, r: 14, plaza: true })),
    { at: [MAP_CUBE.x, MAP_CUBE.y], r: 10, plaza: false },
    { at: [homePoint.x, homePoint.y], r: ROUNDABOUT_R - 4, plaza: true },
  ]
  for (const reserve of reserves) {
    if (reserve.plaza) base.push(feature({ k: 'plaza' }, [[ellipse(reserve.at[0], reserve.at[1], reserve.r, reserve.r, 32)]]))
  }
  const isReserved = (poly: Polygon, pad = 2) =>
    reserves.some((reserve) => poly[0].some((p) => dist(p, reserve.at) < reserve.r + pad) || pointInPolygon(reserve.at, poly))

  /* ---------- Superbloques (edificios singulares) y zonas de los parques antiguos ---------- */
  const specials = SPECIALS.map((special) => ({ ...special, area: difference(intersection(special.poly, landInset), ...bigRoads) }))
  // Los de antes, parques incluidos: solo para repetir en vacío las tiradas del azar (PARK_SALT)
  const legacySpecialsArea = union(...specials.map((special) => special.area))
  const specialsArea = union(...specials.filter((special) => special.kind !== 'park').map((special) => special.area))
  const legacyParkBoxes = specials.filter((special) => special.kind === 'park').map((special) => bboxOf(special.poly[0]))
  const parkRng = createRng((seed ^ PARK_SALT) >>> 0)

  /* ---------- Calles de borde entre distritos ---------- */
  // Los parques nacen dentro de un barrio: ninguna calle de borde los cruza.
  const boundaryLinesAvoiding = (blocked: MultiPolygon) => {
    const boundaryArea = difference(landInset, blocked, roundaboutDisc)
    const edgeKeys = new Set<string>()
    const lines: Pair[][] = []
    for (const district of DISTRICTS) {
      const ring = district.poly
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i]
        const b = ring[(i + 1) % ring.length]
        const key = [a.join(','), b.join(',')].sort().join('|')
        if (edgeKeys.has(key)) continue
        edgeKeys.add(key)
        for (const [p0, p1] of clipSegment(a, b, boundaryArea)) {
          if (dist(p0, p1) < 10) continue
          lines.push([p0, p1])
        }
      }
    }
    return lines
  }
  const boundaryLines = boundaryLinesAvoiding(specialsArea)
  for (const boundary of boundaryLines) {
    roads.push(line({ c: 'st' }, boundary))
    graphLines.push(boundary)
  }
  const bufferBoundary = (lines: Pair[][]) => union(...lines.map((l) => bufferLine(l, BOUNDARY_HALF + 0.6)))
  const boundaryBuffer = bufferBoundary(boundaryLines)

  /* ---------- Distritos: cuadrículas, manzanas y parcelas ---------- */
  // Las calles de borde y las avenidas son multipolígonos enormes: se trocean por cajas para
  // que cada celda solo reste lo que la toca.
  const tiles = tileClips([...bigRoads, boundaryBuffer, specialsArea, roundaboutDisc])
  const legacyTiles = tileClips([...bigRoads, bufferBoundary(boundaryLinesAvoiding(legacySpecialsArea)), legacySpecialsArea, roundaboutDisc])

  let blockCount = 0
  const byType: Record<string, number> = {}
  const out: Out = { base, roads, buildings, trees, byType }
  const addBuilding = (type: BuildingType, poly: Polygon, height: number, extra: Props = {}) => addBuildingTo(out, type, poly, height, extra)
  const parks: Park[] = []
  /** ¿Da este punto a un parque? (manzanas vecinas: frente de parque, algo más bajo) */
  const facesPark = (p: Pair) => parks.some((park) => pointInPolygon(p, park.raw) || distToPolyline(p, park.raw[0]) < 30)

  for (const district of DISTRICTS) {
    const area = intersection([closeRing([...district.poly])], landInset)
    if (area.length === 0) continue
    const origin: Pair = ringCentroid(closeRing([...district.poly]))
    origin[0] += rng.range(-10, 10)
    origin[1] += rng.range(-10, 10)
    const toLocal = (p: Pair): Pair => rotate([p[0] - origin[0], p[1] - origin[1]], -district.angle)
    const toWorld = (p: Pair): Pair => {
      const [x, y] = rotate(p, district.angle)
      return [x + origin[0], y + origin[1]]
    }
    const local = bboxOf(area.flatMap((poly) => poly[0]).map(toLocal))
    const xs = gridLines(local.x0, local.x1, district.sx, rng)
    const ys = gridLines(local.y0, local.y1, district.sy, rng)
    const localRect = (x0: number, y0: number, x1: number, y1: number): Polygon => [
      closeRing(
        (
          [
            [x0, y0],
            [x1, y0],
            [x1, y1],
            [x0, y1],
          ] as Pair[]
        ).map(toWorld),
      ),
    ]
    // Parques de este barrio: antes de trazar las calles, porque las de dentro no se trazan
    const mine = PARKS.filter((spec) => spec.district === district.id)
      .map((spec) => selectPark(spec, area, xs, ys, localRect, toWorld))
      .filter((park): park is Park => park !== null)
    parks.push(...mine)
    const parkCells = new Set(mine.flatMap((park) => [...park.cells]))
    const streetArea = difference(area, specialsArea, roundaboutDisc, ...mine.map((park) => park.streetCut))

    // Calles de la cuadrícula
    const far = 4000
    for (const x of xs) {
      for (const [p0, p1] of clipSegment(toWorld([x, -far]), toWorld([x, far]), streetArea)) {
        if (dist(p0, p1) < 12) continue
        roads.push(line({ c: 'st' }, [p0, p1]))
        graphLines.push([p0, p1])
      }
    }
    for (const y of ys) {
      for (const [p0, p1] of clipSegment(toWorld([-far, y]), toWorld([far, y]), streetArea)) {
        if (dist(p0, p1) < 12) continue
        roads.push(line({ c: 'st' }, [p0, p1]))
        graphLines.push([p0, p1])
      }
    }

    // Manzanas: celdas de la cuadrícula − avenidas, autovía, bordes y superbloques
    for (let i = 1; i < xs.length; i++) {
      for (let j = 1; j < ys.length; j++) {
        const cellLocal: Pair[] = [
          [xs[i - 1] + STREET_HALF, ys[j - 1] + STREET_HALF],
          [xs[i] - STREET_HALF, ys[j - 1] + STREET_HALF],
          [xs[i] - STREET_HALF, ys[j] - STREET_HALF],
          [xs[i - 1] + STREET_HALF, ys[j] - STREET_HALF],
        ]
        const cell: Polygon = [closeRing(cellLocal.map(toWorld))]
        const cellBox = bboxOf(cell[0])
        const piecesWith = (clipTiles: typeof tiles) => {
          const pieces = intersection(cell, area)
          if (pieces.length === 0) return pieces
          const clips = clipTiles.query(cellBox)
          return clips.length ? difference(pieces, ...clips) : pieces
        }
        const emit = (pieces: MultiPolygon, r: Rng, fronts: (p: Pair) => boolean) => {
          for (const piece of pieces) {
            if (polygonArea(piece) < 70) continue
            blockCount++
            base.push(feature({ k: 'block', u: USE[district.style] }, [piece]))
            buildBlock(piece, district, toLocal, toWorld, r, out, fronts)
          }
        }
        const nearPark = legacyParkBoxes.some((box) => boxesOverlap(box, cellBox, 6)) || mine.some((park) => boxesOverlap(park.box, cellBox, 8))
        if (!nearPark) {
          emit(piecesWith(legacyTiles), rng, noPark)
          continue
        }
        // Junto a un parque: se repiten en vacío las tiradas de la manzana de antes y la de ahora
        // (o el parque) sale de la semilla de los parques
        for (const piece of piecesWith(legacyTiles)) if (polygonArea(piece) >= 70) buildBlock(piece, district, toLocal, toWorld, rng, scratchOut(), noPark)
        if (parkCells.has(`${i},${j}`)) continue
        emit(piecesWith(tiles), parkRng, facesPark)
      }
    }
  }

  /**
   * Parque de un barrio: las manzanas enteras de su cuadrícula cuyo centro cae en la zona del parque
   * antiguo, unidas por las calles que las separan (que desaparecen). Una manzana partida por una
   * avenida o con una misión dentro no entra; tampoco se une por encima de una avenida.
   */
  function selectPark(spec: ParkSpec, area: MultiPolygon, xs: number[], ys: number[], localRect: (x0: number, y0: number, x1: number, y1: number) => Polygon, toWorld: (p: Pair) => Pair): Park | null {
    const zone = SPECIALS.find((special) => special.id === spec.id)?.poly
    if (!zone) return null
    const SH = STREET_HALF
    const solid = (poly: Polygon) => {
      const clips = tiles.query(bboxOf(poly[0]))
      const pieces = intersection(poly, area)
      return clips.length ? difference(pieces, ...clips) : pieces
    }
    // Lo que queda de una franja entre manzanas (o de un cruce) si es sobre todo terreno libre; si la
    // ocupa una avenida o una calle de borde, nada (no se une por encima)
    const bridge = (poly: Polygon): MultiPolygon | null => {
      const part = solid(poly)
      return multiArea(part) >= polygonArea(poly) * 0.6 ? part : null
    }
    const withMission = (piece: Polygon) => reserves.some((r) => r.plaza && (pointInPolygon(r.at, piece) || piece[0].some((p) => dist(p, r.at) < r.r + 2)))

    // Manzanas candidatas
    const cand = new Map<string, Polygon>()
    for (let i = 1; i < xs.length; i++) {
      for (let j = 1; j < ys.length; j++) {
        const cell = localRect(xs[i - 1] + SH, ys[j - 1] + SH, xs[i] - SH, ys[j] - SH)
        const mid = toWorld([(xs[i - 1] + xs[i]) / 2, (ys[j - 1] + ys[j]) / 2])
        if (!pointInPolygon(mid, zone) && !(spec.keep && pointInPolygon(spec.keep, cell))) continue
        const pieces = solid(cell).filter((p) => polygonArea(p) >= 70)
        if (pieces.length !== 1 || polygonArea(pieces[0]) < polygonArea(cell) * 0.5 || withMission(pieces[0])) continue
        cand.set(`${i},${j}`, pieces[0])
      }
    }
    // Uniones por las calles de la cuadrícula (si la calle entre las dos está entera)
    const links = new Map<string, { part: MultiPolygon; cut: Polygon }>()
    const linkKey = (a: string, b: string) => (a < b ? `${a}>${b}` : `${b}>${a}`)
    for (const key of cand.keys()) {
      const [i, j] = key.split(',').map(Number)
      const right = `${i + 1},${j}`
      if (cand.has(right)) {
        const part = bridge(localRect(xs[i] - SH, ys[j - 1] + SH, xs[i] + SH, ys[j] - SH))
        if (part) links.set(linkKey(key, right), { part, cut: localRect(xs[i] - SH - 0.2, ys[j - 1] + 0.5, xs[i] + SH + 0.2, ys[j] - 0.5) })
      }
      const down = `${i},${j + 1}`
      if (cand.has(down)) {
        const part = bridge(localRect(xs[i - 1] + SH, ys[j] - SH, xs[i] - SH, ys[j] + SH))
        if (part) links.set(linkKey(key, down), { part, cut: localRect(xs[i - 1] + 0.5, ys[j] - SH - 0.2, xs[i] - 0.5, ys[j] + SH + 0.2) })
      }
    }
    // Grupos unidos: el que guarda el punto obligatorio o, si no hay, el mayor
    const seen = new Set<string>()
    let best: string[] = []
    let bestScore = -1
    for (const start of cand.keys()) {
      if (seen.has(start)) continue
      const group: string[] = []
      const stack = [start]
      seen.add(start)
      while (stack.length) {
        const key = stack.pop() as string
        group.push(key)
        for (const other of cand.keys()) {
          if (!seen.has(other) && links.has(linkKey(key, other))) {
            seen.add(other)
            stack.push(other)
          }
        }
      }
      const groupArea = group.reduce((sum, key) => sum + polygonArea(cand.get(key) as Polygon), 0)
      const keeps = spec.keep ? group.some((key) => pointInPolygon(spec.keep as Pair, cand.get(key) as Polygon)) : false
      const score = groupArea + (keeps ? 1e9 : 0)
      if (score > bestScore) {
        bestScore = score
        best = group
      }
    }
    if (best.length === 0) return null
    best.sort()
    const cells = new Set(best)
    const parts: Polygon[] = best.map((key) => cand.get(key) as Polygon)
    const cuts: Polygon[] = []
    for (const [key, link] of [...links.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
      const [a, b] = key.split('>')
      if (!cells.has(a) || !cells.has(b)) continue
      parts.push(...link.part)
      cuts.push(link.cut)
    }
    // Cruces interiores (cuatro manzanas del parque alrededor): también son parque
    for (const key of best) {
      const [i, j] = key.split(',').map(Number)
      const quad = [key, `${i + 1},${j}`, `${i},${j + 1}`, `${i + 1},${j + 1}`]
      if (!quad.every((k) => cells.has(k))) continue
      const ring = [linkKey(quad[0], quad[1]), linkKey(quad[0], quad[2]), linkKey(quad[1], quad[3]), linkKey(quad[2], quad[3])]
      if (!ring.every((k) => links.has(k))) continue
      const square = bridge(localRect(xs[i] - SH, ys[j] - SH, xs[i] + SH, ys[j] + SH))
      if (!square) continue
      parts.push(...square)
      cuts.push(localRect(xs[i] - SH - 0.2, ys[j] - SH - 0.2, xs[i] + SH + 0.2, ys[j] + SH + 0.2))
    }
    const merged = union(...parts)
    if (merged.length === 0) return null
    const raw = merged.reduce((a, b) => (polygonArea(a) >= polygonArea(b) ? a : b))
    return { spec, raw: [raw[0]], cells, streetCut: union(...cuts), box: bboxOf(raw[0]) }
  }

  function buildBlock(piece: Polygon, district: District, toLocal: (p: Pair) => Pair, toWorld: (p: Pair) => Pair, rng: Rng, out: Out, facesPark: (p: Pair) => boolean) {
    const addBuilding = (type: BuildingType, poly: Polygon, height: number, extra: Props = {}) => addBuildingTo(out, type, poly, height, extra)
    const ring = piece[0].map(toLocal)
    const box = bboxOf(ring)
    const W = box.x1 - box.x0
    const H = box.y1 - box.y0
    const center = ringCentroid(piece[0])
    const f = Math.max(0.3, Math.min(1, 1.15 - dist(center, CITY_CENTER) / 1000))
    const nearAvenue = (p: Pair) => avenueLines.some((l) => distToPolyline(p, l) < AVENUE_HALF + 22)
    const footprints: Polygon[] = []
    const place = (localRect: Box, shape: 'rect' | 'L' = 'rect'): Polygon | null => {
      const corners: Pair[] = [
        [localRect.x0, localRect.y0],
        [localRect.x1, localRect.y0],
        [localRect.x1, localRect.y1],
        [localRect.x0, localRect.y1],
      ]
      let poly: Polygon = [closeRing(corners.map(toWorld))]
      if (shape === 'L') {
        const w = localRect.x1 - localRect.x0
        const h = localRect.y1 - localRect.y0
        const cut: Box = rng.chance(0.5)
          ? { x0: localRect.x0 + w * 0.5, y0: localRect.y0 + h * 0.5, x1: localRect.x1 + 1, y1: localRect.y1 + 1 }
          : { x0: localRect.x0 - 1, y0: localRect.y0 + h * 0.5, x1: localRect.x0 + w * 0.5, y1: localRect.y1 + 1 }
        const cutPoly: Polygon = [
          closeRing(
            (
              [
                [cut.x0, cut.y0],
                [cut.x1, cut.y0],
                [cut.x1, cut.y1],
                [cut.x0, cut.y1],
              ] as Pair[]
            ).map(toWorld),
          ),
        ]
        const lShape = difference(poly, cutPoly)
        if (lShape.length === 1) poly = lShape[0]
      }
      const inside = poly[0].every((p) => pointInPolygon(p, piece))
      if (!inside) {
        const clipped = intersection(poly, piece)
        if (clipped.length === 0) return null
        const biggest = clipped.reduce((a, b) => (polygonArea(a) >= polygonArea(b) ? a : b))
        if (polygonArea(biggest) < polygonArea(poly) * 0.45) return null
        poly = biggest
      }
      if (isReserved(poly)) return null
      footprints.push(poly)
      return poly
    }

    const roofDetails = (poly: Polygon, height: number) => {
      if (polygonArea(poly) < 120) return
      const c = ringCentroid(poly[0])
      for (let k = 0; k < rng.int(1, 2); k++) {
        const at: Pair = [c[0] + rng.range(-3, 3), c[1] + rng.range(-3, 3)]
        const detail = rect(at[0], at[1], rng.range(2.5, 4), rng.range(1.6, 2.6), district.angle)
        if (detail[0].every((p) => pointInPolygon(p, poly))) {
          out.byType.roof = (out.byType.roof ?? 0) + 1
          out.buildings.push(feature({ t: 'roof', h: Math.round((height + rng.range(2, 4)) * 10) / 10, b: Math.round(height * 10) / 10 }, [detail]))
        }
      }
    }

    switch (district.style) {
      case 'old':
      case 'villas':
      case 'residential':
      case 'commercial': {
        const cfg = {
          old: { depth: 13, wMin: 7, wMax: 11, gap: 1 },
          villas: { depth: 15, wMin: 10, wMax: 14, gap: 3 },
          residential: { depth: 16, wMin: 12, wMax: 22, gap: 1.2 },
          commercial: { depth: 18, wMin: 18, wMax: 32, gap: 1.4 },
        }[district.style]
        const lots = perimeterLots(box, cfg.depth, cfg.wMin, cfg.wMax, rng)
        for (const lot of lots) {
          const worldCenter = toWorld([(lot.box.x0 + lot.box.x1) / 2, (lot.box.y0 + lot.box.y1) / 2])
          const shopFront = district.style !== 'villas' && nearAvenue(worldCenter)
          let type: BuildingType
          let height: number
          let footprint = shrink(lot.box, cfg.gap)
          if (shopFront && rng.chance(0.85)) {
            type = 'shop'
            height = rng.range(5, 9)
            footprint = front(footprint, lot.side, cfg.depth * 0.85)
          } else if (lot.corner && district.style !== 'villas' && rng.chance(district.style === 'old' ? 0.3 : 0.55)) {
            type = 'corner'
            height = Math.min(38, rng.range(14, 30) * Math.max(f, 0.7)) * (district.style === 'old' ? 0.7 : 1)
          } else if (district.style === 'residential' || (district.style === 'old' && rng.chance(0.18))) {
            type = 'block'
            height = rng.range(12, 30) * Math.max(f, 0.6)
          } else if (district.style === 'commercial') {
            type = 'shop'
            height = rng.range(6, 11)
          } else {
            type = 'house'
            height = rng.range(4, 9)
            footprint = front(footprint, lot.side, cfg.depth * rng.range(0.5, 0.7))
            const along = lot.side === 'top' || lot.side === 'bottom'
            const trim = rng.range(0.5, 2)
            footprint = along ? { ...footprint, x0: footprint.x0 + trim, x1: footprint.x1 - trim } : { ...footprint, y0: footprint.y0 + trim, y1: footprint.y1 - trim }
          }
          // Frente de parque: bloques algo más bajos, para que el verde no quede encajonado
          if (facesPark(worldCenter) && (type === 'block' || type === 'corner')) height = Math.max(10, height * 0.72)
          const poly = place(footprint, type === 'corner' ? 'L' : 'rect')
          if (!poly) continue
          addBuilding(type, poly, height)
          if (type === 'block' || type === 'corner') roofDetails(poly, height)
        }
        // Patio interior: árboles donde no hay edificio
        const inner = { x0: box.x0 + cfg.depth + 2, y0: box.y0 + cfg.depth + 2, x1: box.x1 - cfg.depth - 2, y1: box.y1 - cfg.depth - 2 }
        if (inner.x1 - inner.x0 > 4 && inner.y1 - inner.y0 > 4) {
          const count = Math.min(6, Math.floor(((inner.x1 - inner.x0) * (inner.y1 - inner.y0)) / 60))
          for (let k = 0; k < count; k++) {
            const p = toWorld([rng.range(inner.x0, inner.x1), rng.range(inner.y0, inner.y1)])
            if (pointInPolygon(p, piece) && !footprints.some((fp) => pointInPolygon(p, fp))) out.trees.push(point({ t: 'tree', s: round1(rng.range(0.7, 1.2)) }, p))
          }
        }
        break
      }
      case 'downtown':
      case 'tech': {
        const nx = W > 44 ? 2 : 1
        const ny = H > 40 ? 2 : 1
        const cw = W / nx
        const ch = H / ny
        for (let i = 0; i < nx; i++) {
          for (let j = 0; j < ny; j++) {
            const lot: Box = { x0: box.x0 + i * cw, y0: box.y0 + j * ch, x1: box.x0 + (i + 1) * cw, y1: box.y0 + (j + 1) * ch }
            const tech = district.style === 'tech'
            // Frente de parque: torres más contenidas (no tapan el verde ni su rótulo al inclinar)
            const cap = facesPark(toWorld([(lot.x0 + lot.x1) / 2, (lot.y0 + lot.y1) / 2])) ? 46 : Infinity
            if (tech && rng.chance(0.55)) {
              const podium = place(shrink(lot, 1.5))
              if (!podium) continue
              const podiumH = rng.range(10, 16)
              addBuilding('podium', podium, podiumH)
              const tower = place(shrink(lot, Math.min(cw, ch) * rng.range(0.18, 0.3)), rng.chance(0.35) ? 'L' : 'rect')
              if (tower) {
                const h = Math.min(cap, Math.max(48, (60 + rng.next() * 100) * f))
                addBuilding('tower', tower, h)
                roofDetails(tower, h)
              }
            } else if (!tech && rng.chance(0.12)) {
              // Plaza abierta entre torres
              const open = place(shrink(lot, 2))
              if (open) {
                footprints.pop()
                out.base.push(feature({ k: 'plaza' }, [open]))
                for (let k = 0; k < 3; k++) {
                  const p = toWorld([rng.range(lot.x0 + 5, lot.x1 - 5), rng.range(lot.y0 + 5, lot.y1 - 5)])
                  out.trees.push(point({ t: 'tree', s: round1(rng.range(0.7, 1)) }, p))
                }
              }
            } else {
              const poly = place(shrink(lot, rng.range(3, 7)), rng.chance(0.3) ? 'L' : 'rect')
              if (!poly) continue
              const h = Math.min(cap, tech ? (55 + rng.next() * 95) * f : (28 + rng.next() * 70) * f)
              const type: BuildingType = h > 40 ? 'tower' : 'block'
              addBuilding(type, poly, Math.max(type === 'tower' ? 42 : 14, h))
              roofDetails(poly, h)
            }
          }
        }
        break
      }
      case 'industrial': {
        const long = W >= H
        const n = Math.max(1, Math.min(3, Math.round((long ? W : H) / 42)))
        const size = (long ? W : H) / n
        for (let k = 0; k < n; k++) {
          const lot: Box = long
            ? { x0: box.x0 + k * size, y0: box.y0, x1: box.x0 + (k + 1) * size, y1: box.y1 }
            : { x0: box.x0, y0: box.y0 + k * size, x1: box.x1, y1: box.y0 + (k + 1) * size }
          // Algunas parcelas son aparcamientos de camiones en vez de naves
          if (rng.chance(0.18)) {
            const yard = place(shrink(lot, 2.5))
            if (yard) {
              footprints.pop()
              out.base.push(feature({ k: 'parking' }, [yard]))
            }
            continue
          }
          const poly = place(shrink(lot, rng.range(3, 4.5)))
          if (!poly) continue
          const h = rng.range(8, 14)
          addBuilding('industrial', poly, h, { n: rng.int(0, 2) })
          roofDetails(poly, h)
          // Vía de servicio entre naves
          if (k > 0) {
            const a: Pair = long ? [lot.x0, box.y0 + 2] : [box.x0 + 2, lot.y0]
            const b: Pair = long ? [lot.x0, box.y1 - 2] : [box.x1 - 2, lot.y0]
            for (const [p0, p1] of clipSegment(toWorld(a), toWorld(b), [piece])) if (dist(p0, p1) > 8) out.roads.push(line({ c: 'sv' }, [p0, p1]))
          }
        }
        break
      }
    }
  }

  /* ---------- Superbloques: contenido ---------- */
  for (const special of specials) {
    if (special.area.length === 0) continue
    const c = ringCentroid(special.poly[0])
    const angle = Math.atan2(special.poly[0][1][1] - special.poly[0][0][1], special.poly[0][1][0] - special.poly[0][0][0])
    /** Punto a d unidades a lo largo del eje del superbloque y side en perpendicular. */
    const along = (d: number, side: number): Pair => [c[0] + Math.cos(angle) * d - Math.sin(angle) * side, c[1] + Math.sin(angle) * d + Math.cos(angle) * side]
    switch (special.kind) {
      case 'park': {
        // Parque antiguo: no se dibuja; solo se repiten sus tiradas del azar (PARK_SALT). Mismo
        // orden y mismas comprobaciones que tenía, para consumir exactamente los mismos números.
        const box = multiBox(special.area)
        const paths: Pair[][] = []
        for (let k = 0; k < 2; k++) {
          const a: Pair = k === 0 ? [box.x0, rng.range(box.y0, box.y1)] : [rng.range(box.x0, box.x1), box.y0]
          const b: Pair = k === 0 ? [box.x1, rng.range(box.y0, box.y1)] : [rng.range(box.x0, box.x1), box.y1]
          const mid: Pair = [c[0] + rng.range(-12, 12), c[1] + rng.range(-12, 12)]
          paths.push(...clipPolyline(catmullRom([a, mid, b], 10), special.area, true))
        }
        const pond = special.id === 'parque-central' ? ellipse(c[0] - 22, c[1] + 18, 18, 11, 24) : null
        const helipad: Pair | null = special.id === 'parque-cache' ? [c[0] + 48, c[1] - 14] : null
        const count = Math.floor(multiArea(special.area) / 85)
        let planted = 0
        for (let k = 0; k < count * 3 && planted < count; k++) {
          const p: Pair = [rng.range(box.x0, box.x1), rng.range(box.y0, box.y1)]
          if (!pointInMulti(p, special.area)) continue
          if (paths.some((l) => distToPolyline(p, l) < 3.5)) continue
          if (pond && pointInPolygon(p, [pond])) continue
          if (helipad && dist(p, helipad) < 14) continue
          if (dist(p, [MAP_CUBE.x, MAP_CUBE.y]) < 9) continue
          rng.next() // tamaño del árbol
          planted++
        }
        break
      }
      case 'stadium': {
        base.push(feature({ k: 'block', u: 'com' }, special.area))
        const outer = ellipse(c[0], c[1], 62, 46, 44, angle)
        const inner = ellipse(c[0], c[1], 44, 30, 44, angle)
        addBuilding('landmark', [outer, [...inner].reverse()], 26)
        base.push(feature({ k: 'track' }, [[ellipse(c[0], c[1], 43, 29, 44, angle)]]))
        base.push(feature({ k: 'pitch' }, [rect(c[0], c[1], 58, 34, angle)]))
        break
      }
      case 'mall': {
        base.push(feature({ k: 'block', u: 'com' }, special.area))
        const mallAt = along(0, -24)
        const mall = union(rect(mallAt[0], mallAt[1], 124, 50, angle), rect(...along(0, -2), 34, 18, angle))
        addBuilding('landmark', mall[0], 17)
        const entrance = along(0, -2)
        addBuilding('roof', rect(entrance[0], entrance[1], 30, 14, angle), 20, { b: 17 })
        // Aparcamiento con plazas pintadas
        const parkAt = along(0, 34)
        const lot = rect(parkAt[0], parkAt[1], 128, 42, angle)
        base.push(feature({ k: 'parking' }, [lot]))
        const stalls: Pair[][] = []
        for (const row of [-16, -4, 4, 16]) {
          for (let s = -60; s <= 60; s += 2.6) {
            const p0 = along(s, 34 + row - 4.5 * Math.sign(row))
            const p1 = along(s, 34 + row)
            stalls.push([p0, p1])
          }
        }
        roads.push(multiLine({ c: 'stall' }, stalls))
        break
      }
      case 'hospital': {
        base.push(feature({ k: 'block', u: 'res' }, special.area))
        const shape = union(rect(...along(-34, 0), 16, 56, angle), rect(...along(34, 0), 16, 56, angle), rect(c[0], c[1], 70, 14, angle))
        addBuilding('landmark', shape[0], 32)
        const pad = along(0, 24)
        base.push(feature({ k: 'helipad' }, [[ellipse(pad[0], pad[1], 6, 6, 20)]]))
        break
      }
      case 'school': {
        base.push(feature({ k: 'block', u: 'res' }, special.area))
        const shape = union(rect(...along(0, -22), 70, 14, angle), rect(...along(-28, 0), 14, 40, angle), rect(...along(28, 0), 14, 40, angle))
        addBuilding('landmark', shape[0], 12)
        base.push(feature({ k: 'court' }, [rect(...along(0, 8), 36, 20, angle)]))
        break
      }
      case 'yard': {
        base.push(feature({ k: 'yard' }, special.area))
        const box = multiBox(special.area)
        for (let row = box.y0 + 6; row < box.y1 - 4; row += 4.2) {
          for (let x = box.x0 + 6; x < box.x1 - 8; x += 7) {
            if (rng.chance(0.15)) continue
            const stack = rng.int(1, 4)
            const poly = rect(x + 3, row + 1.3, 6.1, 1.25)
            if (!poly[0].every((p) => pointInMulti(p, special.area)) || isReserved(poly, 1)) continue
            addBuilding('container', poly, stack * 2.6, { n: rng.int(0, 4) })
          }
        }
        break
      }
    }
  }

  /* ---------- Parques (con su propia semilla) ---------- */
  for (const park of parks) drawPark(park)

  function drawPark(park: Park) {
    const r = parkRng
    // Acera (todo el contorno de la manzana, redondeado) y, dentro, el césped
    const curb: Polygon = [roundCorners(park.raw[0], PARK_CORNER)]
    base.push(feature({ k: 'park-curb', id: park.spec.id }, [curb]))
    const grassPieces = difference(curb, bufferLine(curb[0], PARK_CURB))
    if (grassPieces.length === 0) return
    const grass: Polygon = [grassPieces.reduce((a, b) => (polygonArea(a) >= polygonArea(b) ? a : b))[0]]
    base.push(feature({ k: 'park', id: park.spec.id }, [grass]))
    const ring = grass[0]
    const area = polygonArea(grass)
    const edgeDist = (p: Pair) => distToPolyline(p, ring)
    const inside = (p: Pair, margin = 0) => pointInPolygon(p, grass) && edgeDist(p) >= margin
    const box = bboxOf(ring)
    const cube: Pair = [MAP_CUBE.x, MAP_CUBE.y]
    const cubeHere = pointInPolygon(cube, grass)
    // Puntos de muestra del interior (rejilla de 3 u): para colocar cosas sin depender de la forma
    const samples: Pair[] = []
    for (let x = box.x0 + 1.5; x < box.x1; x += 3) for (let y = box.y0 + 1.5; y < box.y1; y += 3) if (pointInPolygon([x, y], grass)) samples.push([x, y])
    if (samples.length === 0) return
    // Centro de masas (la media de los vértices se iría hacia las esquinas redondeadas, que tienen muchos)
    const c: Pair = [samples.reduce((s, p) => s + p[0], 0) / samples.length, samples.reduce((s, p) => s + p[1], 0) / samples.length]

    // Helipuerto: donde estaba si cabe entero; si no, en el sitio libre más cercano
    let helipad: Pair | null = null
    if (park.spec.helipad) {
      const want = park.spec.helipad
      helipad = inside(want, 13) ? want : bestOf(samples.filter((p) => inside(p, 13)), (p) => -dist(p, want))
    }
    // Plazoleta donde se juntan los senderos: hacia el centro, lejos del borde y de lo demás
    const hub = bestOf(samples, (p) => Math.min(edgeDist(p), 24) - 0.5 * dist(p, c) - (helipad && dist(p, helipad) < 26 ? 100 : 0) - (cubeHere && dist(p, cube) < 16 ? 100 : 0))
    if (!hub) return

    // Estanque de borde orgánico, apartado de la plazoleta
    let pond: Ring | null = null
    if (park.spec.pond) {
      const rx = Math.max(9, Math.min(17, Math.sqrt(area) * 0.2))
      const shape = organicRing([0, 0], rx, rx * r.range(0.55, 0.7), r.range(-0.5, 0.5), r)
      const at = bestOf(
        samples.filter((p) => dist(p, hub) > rx + 14 && shape.every(([x, y]) => inside([p[0] + x, p[1] + y], 5))),
        (p) => Math.min(dist(p, hub), rx + 34) + edgeDist(p) * 0.3,
      )
      if (at) {
        pond = shape.map(([x, y]) => [at[0] + x, at[1] + y] as Pair)
        base.push(feature({ k: 'pond' }, [[pond]]))
      }
    }
    if (helipad) {
      base.push(feature({ k: 'helipad' }, [[ellipse(helipad[0], helipad[1], 10, 10, 28)]]))
      base.push(feature({ k: 'mark' }, union(rect(helipad[0] - 3, helipad[1], 1.4, 8, deg(-10)), rect(helipad[0] + 3, helipad[1], 1.4, 8, deg(-10)), rect(helipad[0], helipad[1], 6, 1.3, deg(-10)))))
    }
    const blocked = (p: Pair, pad: number) =>
      (pond !== null && (pointInPolygon(p, [pond]) || distToPolyline(p, pond) < pad)) || (helipad !== null && dist(p, helipad) < 10 + pad)

    // Entradas: donde desemboca una calle y en los lados largos que dan a una calle
    const fromStreets: Pair[] = []
    for (const l of graphLines) {
      for (const end of [l[0], l[l.length - 1]]) {
        if (!pointInPolygon(end, grass) && edgeDist(end) < PARK_CURB + STREET_HALF + 1.5) fromStreets.push(closestOnRing(end, ring))
      }
    }
    const onSides: Pair[] = []
    for (let i = 1; i < ring.length; i++) {
      const a = ring[i - 1]
      const b = ring[i]
      if (dist(a, b) < 28) continue
      const mid: Pair = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const n = inwardNormal(mid, ring, grass)
      const out: Pair = [mid[0] - n[0] * (PARK_CURB + STREET_HALF), mid[1] - n[1] * (PARK_CURB + STREET_HALF)]
      if (graphLines.some((l) => distToPolyline(out, l) < 3)) onSides.push(mid)
    }
    const perimeter = ring.reduce((sum, p, i) => (i === 0 ? 0 : sum + dist(ring[i - 1], p)), 0)
    const wanted = Math.max(3, Math.min(5, Math.round(perimeter / 110)))
    const entrances: Pair[] = []
    for (const candidate of [...fromStreets, ...onSides]) {
      if (entrances.length >= wanted) break
      if (blocked(candidate, 8) || entrances.some((e) => dist(e, candidate) < 34)) continue
      entrances.push(candidate)
    }

    // Senderos: de cada entrada (cruzando la acera) a la plazoleta, con una curva suave
    const paths: Pair[][] = []
    for (const e of entrances) {
      const n = inwardNormal(e, ring, grass)
      const start: Pair = [e[0] - n[0] * PARK_CURB, e[1] - n[1] * PARK_CURB]
      const inner: Pair = [e[0] + n[0] * 7, e[1] + n[1] * 7]
      const len = dist(inner, hub)
      const side: Pair = len > 0 ? [-(hub[1] - inner[1]) / len, (hub[0] - inner[0]) / len] : [0, 0]
      const bend = r.range(-0.16, 0.16)
      for (const k of [bend, 0, -bend]) {
        const mid: Pair = [(inner[0] + hub[0]) / 2 + side[0] * k * len, (inner[1] + hub[1]) / 2 + side[1] * k * len]
        const path = catmullRom([start, inner, mid, hub], 8)
        const ok = path.slice(9).every((q) => (inside(q, 1.8) || dist(q, hub) < 1) && !blocked(q, 3) && !(cubeHere && dist(q, cube) < 4))
        if (ok) {
          paths.push(path)
          break
        }
      }
    }
    for (const path of paths) roads.push(line({ c: 'path' }, path))
    if (paths.length >= 2) {
      base.push(feature({ k: 'park-plaza' }, [[ellipse(hub[0], hub[1], PLAZA_R, PLAZA_R, 28)]]))
      plazaFurniture(hub, paths, (p) => inside(p, 2) && !blocked(p, 2) && !(cubeHere && dist(p, cube) < 4))
    }

    // Césped en dos tonos: manchas algo más claras (claros sin apenas árboles)
    const lawnArea = difference(grass, bufferLine(ring, 2))
    const clearings: Ring[] = []
    const lawnCount = Math.min(5, 2 + Math.floor(area / 5000))
    for (let k = 0; k < lawnCount; k++) {
      const at = samples[Math.floor(r.next() * samples.length)]
      const rx = r.range(10, 20)
      const blob = organicRing(at, rx, rx * r.range(0.6, 0.9), r.range(0, Math.PI), r)
      const lawn = intersection([blob], lawnArea)
      if (lawn.length === 0) continue
      clearings.push(blob)
      base.push(feature({ k: 'lawn' }, lawn))
    }

    // Árboles: en bosquetes (más densos hacia su centro), con claros, dos tonos y sin rejilla visible.
    // Siempre dentro del césped retraído TREE_INSET: la copa (≤ 3,3 u de radio) no toca la acera.
    const TREE_INSET = 3.6
    const groves = Math.max(3, Math.round(area / 1500))
    const centers: { at: Pair; sigma: number; dark: boolean }[] = []
    const roomy = samples.filter((p) => inside(p, 8) && !blocked(p, 6) && !clearings.some((b) => pointInRing(p, b)))
    for (let k = 0; k < groves && roomy.length; k++) centers.push({ at: roomy[Math.floor(r.next() * roomy.length)], sigma: r.range(9, 15), dark: k % 2 === 1 })
    const target = Math.floor(area / 80)
    const placed: Pair[] = []
    const tooClose = (p: Pair) => placed.some((q) => Math.abs(q[0] - p[0]) < 2.8 && Math.abs(q[1] - p[1]) < 2.8 && dist(p, q) < 2.8)
    for (let k = 0; k < target * 25 && placed.length < target; k++) {
      const p: Pair = [r.range(box.x0, box.x1), r.range(box.y0, box.y1)]
      const pull = centers.reduce((best, g) => Math.max(best, Math.exp(-(dist(p, g.at) ** 2) / (2 * g.sigma ** 2))), 0)
      const weight = (0.12 + 0.88 * pull) * (clearings.some((b) => pointInRing(p, b)) ? 0.2 : 1)
      if (r.next() > weight) continue
      if (!inside(p, TREE_INSET) || blocked(p, 3) || paths.some((l) => distToPolyline(p, l) < 3.4)) continue
      if (dist(p, hub) < PLAZA_R + 3.5 || (cubeHere && dist(p, cube) < 9) || tooClose(p)) continue
      const grove = centers.reduce((a, b) => (dist(p, a.at) <= dist(p, b.at) ? a : b), centers[0])
      const props: Props = { t: 'tree', s: round1(Math.max(0.7, Math.min(1.5, 0.75 + 0.7 * pull + r.range(-0.1, 0.1)))) }
      if (r.chance(grove?.dark ? 0.45 : 0.12)) props.v = 1
      trees.push(point(props, p))
      placed.push(p)
    }
  }

  /**
   * Bancos y farolas de la plazoleta (sin azar: salen de la forma de los senderos). Los bancos, en
   * el borde interior de la plazoleta, mirando al centro y en los huecos entre senderos; una farola
   * en el césped junto a la boca de cada sendero. Son piezas de `buildings` con tipo propio
   * (bench, lamp, lamp-head): el estilo las extruye a escala real solo de cerca y la ligera las quita.
   */
  function plazaFurniture(hub: Pair, paths: Pair[][], free: (p: Pair) => boolean) {
    const polar = (angle: number, radius: number): Pair => [hub[0] + Math.cos(angle) * radius, hub[1] + Math.sin(angle) * radius]
    const clearOfPaths = (p: Pair, gap: number) => paths.every((l) => distToPolyline(p, l) >= gap)
    // Ángulo por el que entra cada sendero en la plazoleta (donde cruza su borde)
    const arrivals = paths
      .map((path) => {
        for (let i = path.length - 1; i > 0; i--) {
          const a = path[i - 1]
          const b = path[i]
          const da = dist(a, hub)
          const db = dist(b, hub)
          if (da >= PLAZA_R && db < PLAZA_R) {
            const t = (da - PLAZA_R) / (da - db)
            return Math.atan2(a[1] + (b[1] - a[1]) * t - hub[1], a[0] + (b[0] - a[0]) * t - hub[0])
          }
        }
        return null
      })
      .filter((a): a is number => a !== null)
      .sort((a, b) => a - b)
    if (arrivals.length < 2) return

    // Bancos: en cada hueco entre dos senderos, uno o dos, centrados en el hueco
    const benchR = PLAZA_R - 1.3
    const pathHalf = 1.4 / benchR // medio sendero y algo de aire, en radianes
    const benchHalf = BENCH_LEN / 2 / benchR
    const step = (BENCH_LEN + 1.6) / benchR
    arrivals.forEach((from, i) => {
      const to = i + 1 < arrivals.length ? arrivals[i + 1] : arrivals[0] + Math.PI * 2
      const usable = to - from - 2 * (pathHalf + benchHalf)
      if (usable < 0) return
      const count = Math.min(2, 1 + Math.floor(usable / step))
      const middle = (from + to) / 2
      for (let k = 0; k < count; k++) {
        const angle = middle + (k - (count - 1) / 2) * step
        const at = polar(angle, benchR)
        if (!clearOfPaths(at, 1.8)) continue
        buildings.push(feature({ t: 'bench', h: 0.9 }, [rect(at[0], at[1], BENCH_LEN, 0.7, angle + Math.PI / 2)]))
      }
    })

    // Farolas: en el césped, a la derecha de cada boca de sendero (vista desde la plazoleta)
    // (si dos senderos llegan juntos, comparten farola: nunca dos a menos de 4 u)
    const lampR = PLAZA_R + 1.1
    const lamps: Pair[] = []
    for (const angle of arrivals) {
      for (const side of [1, -1]) {
        const at = polar(angle + (side * 2.4) / lampR, lampR)
        if (!free(at) || !clearOfPaths(at, 1.2) || lamps.some((l) => dist(l, at) < 4)) continue
        lamps.push(at)
        buildings.push(feature({ t: 'lamp', h: 4.5 }, [rect(at[0], at[1], 0.4, 0.4)]))
        buildings.push(feature({ t: 'lamp-head', h: 5.1, b: 4.5 }, [rect(at[0], at[1], 1, 1)]))
        break
      }
    }
  }

  /* ---------- Puerto: grúas, muelles, barcos ---------- */
  const piers: { poly: Polygon; axis: Pair; along: Pair; length: number }[] = []
  const addPier = (from: Pair, angle: number, length: number, width: number, kind: 'pier' | 'quay') => {
    const dir: Pair = [Math.cos(angle), Math.sin(angle)]
    const center: Pair = [from[0] + (dir[0] * length) / 2, from[1] + (dir[1] * length) / 2]
    const poly = rect(center[0], center[1], length, width, angle)
    base.push(feature({ k: kind }, [poly]))
    piers.push({ poly, axis: from, along: dir, length })
  }
  // Marina del Barrio Origen (costa norte): pantalanes de madera hacia el norte
  for (const x of [150, 195, 240, 285]) addPier([x, shoreY(coastRing, x, 'north') + 4], deg(-90), 46, 2.2, 'pier')
  // Bahía Píxel: pantalanes hacia el este
  for (const y of [590, 622, 654]) addPier([shoreX(coastRing, y, 1300, 1420) - 4, y], 0, 40, 2.2, 'pier')
  // Puerto Deploy: espigones de hormigón hacia el sur
  for (const x of [930, 1010]) addPier([x, shoreY(coastRing, x, 'south') - 6], deg(90), 74, 15, 'quay')

  for (const pier of piers) {
    const wide = pier.length > 60
    const normal: Pair = [-pier.along[1], pier.along[0]]
    for (let s = 8; s < pier.length - 4; s += wide ? 80 : 9) {
      for (const side of [-1, 1]) {
        if (!wide && !rng.chance(0.62)) continue
        const offset = wide ? 17 : rng.range(3.4, 4.2)
        const at: Pair = [pier.axis[0] + pier.along[0] * (s + (wide ? 28 : 0)) + normal[0] * offset * side, pier.axis[1] + pier.along[1] * (s + (wide ? 28 : 0)) + normal[1] * offset * side]
        const angle = Math.atan2(pier.along[1], pier.along[0])
        if (wide) {
          if (side === 1 && pier.axis[0] > 1000) continue
          const hull = boatShape(at, angle, 64, 12)
          addBuilding('ship', hull, 9)
          for (let k = -24; k <= 18; k += 7) {
            const p: Pair = [at[0] + pier.along[0] * k, at[1] + pier.along[1] * k]
            addBuilding('container', rect(p[0], p[1], 6.1, 8, angle), 9 + rng.int(1, 3) * 2.6, { b: 9, n: rng.int(0, 4) })
          }
        } else {
          addBuilding('boat', boatShape(at, angle, rng.range(6, 10), rng.range(2.2, 3)), rng.range(2, 3.2))
        }
      }
    }
  }
  // Grúas en el muelle junto al patio de contenedores
  for (const x of [1150, 1205, 1260]) {
    const y = shoreY(coastRing, x, 'south') - 10
    addBuilding('crane', rect(x - 4, y, 1.6, 1.6), 38)
    addBuilding('crane', rect(x + 4, y, 1.6, 1.6), 38)
    addBuilding('crane', rect(x, y + 12, 3, 44), 44, { b: 36 })
  }
  // Algunos barcos fondeados en la bahía
  for (let k = 0; k < 7; k++) {
    const at: Pair = [rng.range(1380, 1560), rng.range(520, 690)]
    if (pointInMulti(at, land)) continue
    addBuilding('boat', boatShape(at, rng.range(0, Math.PI), rng.range(7, 12), rng.range(2.4, 3.4)), 2.6)
  }

  /* ---------- Playa ---------- */
  const beachZone: Polygon = rect(380, 975, 460, 80)
  const southRoad = catmullRom(COAST_ROADS[0], 10)
  const beach = difference(intersection(land, beachZone, bufferLine(southRoad, 60)), bufferLine(southRoad, COAST_ROAD_HALF + 2))
  const peninsulaBeach = intersection(land, rect(1560, 820, 60, 150), shoreBuffer(16))
  base.push(feature({ k: 'sand' }, union(beach, peninsulaBeach)))
  // La isla: árboles y una casa
  for (let k = 0; k < 30; k++) {
    const p: Pair = [rng.range(ISLAND.cx - ISLAND.rx, ISLAND.cx + ISLAND.rx), rng.range(ISLAND.cy - ISLAND.ry, ISLAND.cy + ISLAND.ry)]
    if (pointInPolygon(p, [islandRing]) && dist(p, [ISLAND.cx, ISLAND.cy]) > 6) trees.push(point({ t: 'tree', s: round1(rng.range(0.8, 1.4)) }, p))
  }
  addBuilding('house', rect(ISLAND.cx, ISLAND.cy, 8, 6, deg(20)), 6)

  /* ---------- Grafo de calles ---------- */
  const graph = buildGraph(graphLines)

  /* ---------- Salida ---------- */
  const fc = (features: Feature[]) => JSON.stringify({ type: 'FeatureCollection', features })
  const files: CityFiles = {
    'base.geojson': fc(base),
    'roads.geojson': fc(roads),
    'buildings.geojson': fc(buildings),
    'trees.geojson': fc(trees),
    'highway.geojson': fc(highway),
    'roads-graph.json': JSON.stringify(graph),
  }
  return {
    files,
    stats: {
      buildings: buildings.length,
      byType,
      blocks: blockCount,
      roads: roads.length,
      graphNodes: graph.nodes.length / 2,
      graphEdges: graph.edges.length / 2,
      trees: trees.length,
      highwayPieces: highway.length,
    },
  }
}

/* ================================================================== */
/* Piezas                                                              */
/* ================================================================== */

/** El elemento de mayor puntuación (el primero, si empatan), o null si no hay ninguno. */
function bestOf<T>(items: T[], score: (item: T) => number): T | null {
  let best: T | null = null
  let bestScore = -Infinity
  for (const item of items) {
    const s = score(item)
    if (s > bestScore) {
      bestScore = s
      best = item
    }
  }
  return best
}

/** Óvalo de borde irregular (estanques, manchas de césped): radio modulado por tres senos. */
function organicRing(at: Pair, rx: number, ry: number, angle: number, rng: Rng, steps = 28): Ring {
  const f1 = rng.range(0, Math.PI * 2)
  const f2 = rng.range(0, Math.PI * 2)
  const f3 = rng.range(0, Math.PI * 2)
  const points: Pair[] = []
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2
    const k = 1 + 0.12 * Math.sin(2 * t + f1) + 0.07 * Math.sin(3 * t + f2) + 0.035 * Math.sin(5 * t + f3)
    points.push(rotate([at[0] + Math.cos(t) * rx * k, at[1] + Math.sin(t) * ry * k], angle, at))
  }
  return closeRing(points)
}

/** Punto del anillo más cercano a p. */
function closestOnRing(p: Pair, ring: Ring): Pair {
  let best: Pair = ring[0]
  let bestD = Infinity
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1]
    const [bx, by] = ring[i]
    const dx = bx - ax
    const dy = by - ay
    const len2 = dx * dx + dy * dy
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / len2))
    const q: Pair = [ax + t * dx, ay + t * dy]
    const d = dist(p, q)
    if (d < bestD) {
      bestD = d
      best = q
    }
  }
  return best
}

/** Normal hacia dentro del polígono en el punto del borde más cercano a p. */
function inwardNormal(p: Pair, ring: Ring, poly: Polygon): Pair {
  let seg = 1
  let bestD = Infinity
  for (let i = 1; i < ring.length; i++) {
    const d = distToPolyline(p, [ring[i - 1], ring[i]])
    if (d < bestD) {
      bestD = d
      seg = i
    }
  }
  const [ax, ay] = ring[seg - 1]
  const [bx, by] = ring[seg]
  const len = Math.hypot(bx - ax, by - ay) || 1
  const n: Pair = [-(by - ay) / len, (bx - ax) / len]
  return pointInPolygon([p[0] + n[0] * 0.8, p[1] + n[1] * 0.8], poly) ? n : [-n[0], -n[1]]
}

/** Posiciones de las calles de una cuadrícula, con separación variable. */
function gridLines(from: number, to: number, spacing: number, rng: Rng) {
  const out: number[] = []
  let at = from - spacing * rng.range(0.2, 0.8)
  while (at < to + spacing) {
    out.push(at)
    at += spacing * rng.range(0.82, 1.22)
  }
  return out
}

interface Lot {
  box: Box
  side: 'top' | 'bottom' | 'left' | 'right'
  corner: boolean
}

/** Parcelas alrededor del perímetro de una manzana (en coordenadas locales). Deja patio interior. */
function perimeterLots(box: Box, depth: number, wMin: number, wMax: number, rng: Rng): Lot[] {
  const W = box.x1 - box.x0
  const H = box.y1 - box.y0
  const lots: Lot[] = []
  const split = (length: number) => {
    const widths: number[] = []
    let left = length
    while (left > 0) {
      let w = rng.range(wMin, wMax)
      if (left - w < wMin) w = left
      widths.push(w)
      left -= w
    }
    return widths
  }
  const row = (y0: number, y1: number, side: 'top' | 'bottom') => {
    let x = box.x0
    const widths = split(W)
    widths.forEach((w, index) => {
      lots.push({ box: { x0: x, y0, x1: x + w, y1 }, side, corner: index === 0 || index === widths.length - 1 })
      x += w
    })
  }
  const column = (x0: number, x1: number, y0: number, y1: number, side: 'left' | 'right') => {
    let y = y0
    for (const h of split(y1 - y0)) {
      lots.push({ box: { x0, y0: y, x1, y1: y + h }, side, corner: false })
      y += h
    }
  }
  if (H < depth * 2 + 3) {
    row(box.y0, box.y1, 'top')
    return lots
  }
  row(box.y0, box.y0 + depth, 'top')
  row(box.y1 - depth, box.y1, 'bottom')
  if (W > depth * 2 + 3 && H - depth * 2 > wMin) {
    column(box.x0, box.x0 + depth, box.y0 + depth, box.y1 - depth, 'left')
    column(box.x1 - depth, box.x1, box.y0 + depth, box.y1 - depth, 'right')
  }
  return lots
}

const shrink = (b: Box, m: number): Box => ({ x0: b.x0 + m, y0: b.y0 + m, x1: b.x1 - m, y1: b.y1 - m })

/** Recorta una parcela a su parte delantera (la que da a la calle). */
function front(b: Box, side: Lot['side'], depth: number): Box {
  switch (side) {
    case 'top':
      return { ...b, y1: Math.min(b.y1, b.y0 + depth) }
    case 'bottom':
      return { ...b, y0: Math.max(b.y0, b.y1 - depth) }
    case 'left':
      return { ...b, x1: Math.min(b.x1, b.x0 + depth) }
    case 'right':
      return { ...b, x0: Math.max(b.x0, b.x1 - depth) }
  }
}

function boatShape(at: Pair, angle: number, length: number, width: number): Polygon {
  const l = length / 2
  const w = width / 2
  const shape: Pair[] = [
    [-l, -w],
    [l * 0.55, -w],
    [l, 0],
    [l * 0.55, w],
    [-l, w],
  ]
  return [closeRing(shape.map(([x, y]) => rotate([at[0] + x, at[1] + y], angle, at)))]
}

/** y de la costa norte/sur en una x (el punto de costa más al norte/sur). */
function shoreY(ring: Pair[], x: number, side: 'north' | 'south') {
  const hits: number[] = []
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1]
    const [bx, by] = ring[i]
    if ((ax <= x && bx > x) || (bx <= x && ax > x)) hits.push(ay + ((x - ax) / (bx - ax)) * (by - ay))
  }
  return side === 'north' ? Math.min(...hits) : Math.max(...hits)
}

/** x de la orilla oeste de la bahía a una altura y, dentro de un rango de x. */
function shoreX(ring: Pair[], y: number, xMin: number, xMax: number) {
  const hits: number[] = []
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1]
    const [bx, by] = ring[i]
    if ((ay <= y && by > y) || (by <= y && ay > y)) {
      const x = ax + ((y - ay) / (by - ay)) * (bx - ax)
      if (x >= xMin && x <= xMax) hits.push(x)
    }
  }
  return hits.length ? Math.max(...hits) : xMin
}

/** Trocea los recortes en una rejilla de cajas de 100 u para consultarlos por zona. */
function tileClips(geoms: MultiPolygon[]) {
  const size = 100
  const buckets = new Map<string, Polygon[]>()
  for (const geom of geoms) {
    for (const poly of geom) {
      const box = bboxOf(poly[0])
      for (let gx = Math.floor(box.x0 / size); gx <= Math.floor(box.x1 / size); gx++) {
        for (let gy = Math.floor(box.y0 / size); gy <= Math.floor(box.y1 / size); gy++) {
          const key = `${gx},${gy}`
          const list = buckets.get(key) ?? []
          if (!list.includes(poly)) list.push(poly)
          buckets.set(key, list)
        }
      }
    }
  }
  return {
    query(box: Box): Polygon[] {
      const out: Polygon[] = []
      for (let gx = Math.floor(box.x0 / size); gx <= Math.floor(box.x1 / size); gx++) {
        for (let gy = Math.floor(box.y0 / size); gy <= Math.floor(box.y1 / size); gy++) {
          for (const poly of buckets.get(`${gx},${gy}`) ?? []) {
            if (!out.includes(poly) && boxesOverlap(bboxOf(poly[0]), box, 0.5)) out.push(poly)
          }
        }
      }
      return out
    },
  }
}

/**
 * Grafo de calles: corta todos los tramos en sus cruces, une nodos cercanos (0,6 u) y se queda
 * con la componente conexa mayor. Formato compacto: nodes = [x0, y0, x1, y1…] (unidades de
 * mundo, 1 decimal); edges = [a0, b0, a1, b1…] (índices de nodo). La longitud se calcula al cargar.
 */
function buildGraph(lines: Pair[][]) {
  const segments: [Pair, Pair][] = []
  for (const l of lines) for (let i = 1; i < l.length; i++) if (dist(l[i - 1], l[i]) > 0.05) segments.push([l[i - 1], l[i]])

  // Puntos de corte por tramo (rejilla espacial para no comparar todos con todos)
  const cuts: number[][] = segments.map(() => [0, 1])
  const cell = 60
  const grid = new Map<string, number[]>()
  segments.forEach(([a, b], index) => {
    const box = bboxOf([a, b])
    for (let gx = Math.floor(box.x0 / cell); gx <= Math.floor(box.x1 / cell); gx++) {
      for (let gy = Math.floor(box.y0 / cell); gy <= Math.floor(box.y1 / cell); gy++) {
        const key = `${gx},${gy}`
        const list = grid.get(key) ?? []
        list.push(index)
        grid.set(key, list)
      }
    }
  })
  const seen = new Set<string>()
  for (const list of grid.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i]
        const b = list[j]
        const key = a < b ? `${a}|${b}` : `${b}|${a}`
        if (seen.has(key)) continue
        seen.add(key)
        const [p, q] = segments[a]
        const [r, s] = segments[b]
        const hit = segmentIntersection(p, q, r, s)
        if (!hit) continue
        cuts[a].push(paramOn(p, q, hit))
        cuts[b].push(paramOn(r, s, hit))
      }
    }
  }

  const nodeIndex = new Map<string, number>()
  const nodes: Pair[] = []
  const snap = 0.6
  const nodeOf = (p: Pair) => {
    const kx = Math.round(p[0] / snap)
    const ky = Math.round(p[1] / snap)
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const found = nodeIndex.get(`${kx + dx},${ky + dy}`)
        if (found !== undefined && dist(nodes[found], p) <= snap) return found
      }
    }
    nodes.push(p)
    nodeIndex.set(`${kx},${ky}`, nodes.length - 1)
    return nodes.length - 1
  }
  const edgeSet = new Set<string>()
  const edges: [number, number][] = []
  segments.forEach(([a, b], index) => {
    const ts = [...new Set(cuts[index].map((t) => Math.round(t * 1e6) / 1e6))].sort((m, n) => m - n)
    for (let k = 1; k < ts.length; k++) {
      const p0: Pair = [a[0] + (b[0] - a[0]) * ts[k - 1], a[1] + (b[1] - a[1]) * ts[k - 1]]
      const p1: Pair = [a[0] + (b[0] - a[0]) * ts[k], a[1] + (b[1] - a[1]) * ts[k]]
      const n0 = nodeOf(p0)
      const n1 = nodeOf(p1)
      if (n0 === n1) continue
      const key = n0 < n1 ? `${n0}|${n1}` : `${n1}|${n0}`
      if (edgeSet.has(key)) continue
      edgeSet.add(key)
      edges.push([n0, n1])
    }
  })

  // Componente conexa mayor
  const adjacency: number[][] = nodes.map(() => [])
  for (const [a, b] of edges) {
    adjacency[a].push(b)
    adjacency[b].push(a)
  }
  const component = new Array<number>(nodes.length).fill(-1)
  let best = -1
  let bestSize = 0
  let label = 0
  for (let start = 0; start < nodes.length; start++) {
    if (component[start] !== -1) continue
    let size = 0
    const stack = [start]
    component[start] = label
    while (stack.length) {
      const n = stack.pop() as number
      size++
      for (const m of adjacency[n]) {
        if (component[m] === -1) {
          component[m] = label
          stack.push(m)
        }
      }
    }
    if (size > bestSize) {
      bestSize = size
      best = label
    }
    label++
  }
  const remap = new Map<number, number>()
  const outNodes: number[] = []
  nodes.forEach((p, index) => {
    if (component[index] !== best) return
    remap.set(index, outNodes.length / 2)
    outNodes.push(round1(p[0]), round1(p[1]))
  })
  const outEdges: number[] = []
  for (const [a, b] of edges) {
    const ra = remap.get(a)
    const rb = remap.get(b)
    if (ra !== undefined && rb !== undefined) outEdges.push(ra, rb)
  }
  return { nodes: outNodes, edges: outEdges }
}

function paramOn(a: Pair, b: Pair, p: Pair) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  return Math.abs(dx) > Math.abs(dy) ? (p[0] - a[0]) / dx : (p[1] - a[1]) / dy
}

/* ================================================================== */
/* Serialización                                                       */
/* ================================================================== */

const round1 = (n: number) => Math.round(n * 10) / 10
const round6 = (n: number) => Math.round(n * 1e6) / 1e6
const ll = ([x, y]: Pair): Pair => {
  const [lng, lat] = worldToLngLat(x, y)
  return [round6(lng), round6(lat)]
}
const polylineLen = (l: Pair[]) => l.reduce((sum, p, i) => (i === 0 ? 0 : sum + dist(l[i - 1], p)), 0)

/** Quita puntos consecutivos que quedan iguales tras redondear. */
function dedupe(points: Pair[]) {
  return points.filter((p, i) => i === 0 || p[0] !== points[i - 1][0] || p[1] !== points[i - 1][1])
}

function feature(properties: Props, multi: MultiPolygon): Feature {
  const polys = multi.map((poly) => poly.map((ring) => dedupe(ring.map(ll))).filter((ring) => ring.length >= 4)).filter((poly) => poly.length > 0)
  return polys.length === 1
    ? { type: 'Feature', properties, geometry: { type: 'Polygon', coordinates: polys[0] } }
    : { type: 'Feature', properties, geometry: { type: 'MultiPolygon', coordinates: polys } }
}
function line(properties: Props, points: Pair[]): Feature {
  return { type: 'Feature', properties, geometry: { type: 'LineString', coordinates: dedupe(points.map(ll)) } }
}
function multiLine(properties: Props, lines: Pair[][]): Feature {
  return { type: 'Feature', properties, geometry: { type: 'MultiLineString', coordinates: lines.map((l) => dedupe(l.map(ll))) } }
}
function point(properties: Props, p: Pair): Feature {
  return { type: 'Feature', properties, geometry: { type: 'Point', coordinates: ll(p) } }
}
