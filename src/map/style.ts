/**
 * Estilo de MapLibre de la ciudad, construido en tiempo de ejecución a partir de los tokens
 * --map-* de tokens.css. Sin red: no hay teselas, glyphs ni sprite; los rótulos y pines son HTML.
 */
import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from '@maplibre/maplibre-gl-style-spec'

/** Tokens que usa el estilo (sin el prefijo --map-). */
const TOKENS = [
  'deep', 'mid', 'shallow', 'foam', 'pond', 'street', 'street-edge', 'ground', 'cbd', 'commercial', 'industrial', 'plaza',
  'highway', 'highway-edge', 'highway-mark', 'median', 'shadow', 'green', 'tree', 'tree-2', 'park-curb', 'hedge', 'lawn', 'path', 'bench', 'lamp', 'lamp-light', 'sand', 'parking', 'stall',
  'pier', 'quay', 'pitch', 'track', 'mark',
  'b-house', 'b-block', 'b-corner', 'b-tower', 'b-podium', 'b-shop', 'b-industrial', 'b-industrial-2', 'b-industrial-3', 'b-landmark', 'b-roof', 'b-boat',
  'b-ship', 'b-crane', 'c-0', 'c-1', 'c-2', 'c-3', 'c-4',
  'route', 'route-edge', 'target', 'target-core',
] as const
export type MapToken = (typeof TOKENS)[number]
export type MapColors = Record<MapToken, string>

export function readMapColors(element: Element = document.documentElement): MapColors {
  const css = getComputedStyle(element)
  const colors = {} as MapColors
  for (const token of TOKENS) colors[token] = css.getPropertyValue(`--map-${token}`).trim() || '#888'
  return colors
}

export interface CitySources {
  base: string
  roads: string
  buildings: string
  /** Paso elevado de la autovía (scripts/city/highway.ts) */
  highway: string
  /** Solo en calidad alta: la ligera no tiene árboles. */
  trees?: string
}

/**
 * Ancho en píxeles de algo que mide `meters`, a cualquier zoom: MapLibre dibuja el mundo en
 * 512 px a zoom 0, así que 1 px = 78 271,5 m / 2^z en el ecuador (aquí estamos en el ecuador).
 */
export function meters(m: number): ExpressionSpecification {
  return ['interpolate', ['exponential', 2], ['zoom'], 12, (m * 4096) / 78271.5, 22, (m * 4194304) / 78271.5]
}
/** Como meters(), pero nunca por debajo de `minPx` (líneas finas que deben seguir viéndose). */
function metersMin(m: number, minPx: number): ExpressionSpecification {
  const at = (z: number) => Math.max(minPx, (m * 2 ** z) / 78271.5)
  return ['interpolate', ['exponential', 2], ['zoom'], 12, at(12), 15, at(15), 18, at(18), 22, at(22)]
}

/** Exageración de alturas: con una cámara casi cenital, los edificios reales apenas se leerían. */
const EXAGGERATION = 1.5
const MIN_WALL = 2
const LOW = 20
const HIGH_FACTOR = 0.5

const kind = (...kinds: string[]): ExpressionSpecification => ['in', ['get', 'k'], ['literal', kinds]]
const roadClass = (...classes: string[]): ExpressionSpecification => ['in', ['get', 'c'], ['literal', classes]]
const btype = (...types: string[]): ExpressionSpecification => ['in', ['get', 't'], ['literal', types]]

/** Altura a partir de la cual, en calidad ligera, un edificio se extruye también de lejos. */
const LITE_TALL = 12
/** Zoom desde el que, en calidad ligera, se extruye todo. */
const LITE_FULL_ZOOM = 15

/** lite: estilo de la calidad ligera (quality.ts): sin árboles, plazas ni tejados, y lo bajo plano de lejos. */
export function buildCityStyle(sources: CitySources, c: MapColors, lite = false): StyleSpecification {
  const fill = (id: string, filter: ExpressionSpecification, color: string, extra: Partial<{ outline: string; minzoom: number; opacity: number }> = {}): LayerSpecification => ({
    id,
    type: 'fill',
    source: 'base',
    filter,
    ...(extra.minzoom ? { minzoom: extra.minzoom } : {}),
    paint: {
      'fill-color': color,
      // Ligera: sin contornos ni antialias de relleno, que usan otro programa de WebGL (fillOutline)
      'fill-antialias': !lite,
      ...(extra.outline && !lite ? { 'fill-outline-color': extra.outline } : {}),
      ...(extra.opacity !== undefined ? { 'fill-opacity': extra.opacity } : {}),
    },
  })
  const road = (id: string, filter: ExpressionSpecification, color: string, width: ExpressionSpecification, extra: Record<string, unknown> = {}, minzoom?: number): LayerSpecification =>
    ({
      id,
      type: 'line',
      source: 'roads',
      filter,
      ...(minzoom ? { minzoom } : {}),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': color, 'line-width': width, ...extra },
    }) as LayerSpecification

  const treePaint = (color: string) => ({
    'circle-color': color,
    'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 12, ['*', ['get', 's'], (4.4 * 4096) / 78271.5], 22, ['*', ['get', 's'], (4.4 * 4194304) / 78271.5]] as ExpressionSpecification,
    'circle-stroke-color': c.green,
    'circle-stroke-width': metersMin(0.8, 0.3),
    'circle-pitch-alignment': 'map' as const,
  })

  const buildingColor: ExpressionSpecification = [
    'match',
    ['get', 't'],
    'house', c['b-house'],
    'block', c['b-block'],
    'corner', c['b-corner'],
    'tower', c['b-tower'],
    'podium', c['b-podium'],
    'shop', c['b-shop'],
    'industrial', ['match', ['get', 'n'], 1, c['b-industrial-2'], 2, c['b-industrial-3'], c['b-industrial']],
    'landmark', c['b-landmark'],
    'roof', c['b-roof'],
    'boat', c['b-boat'],
    'ship', c['b-ship'],
    'crane', c['b-crane'],
    'bench', c.bench,
    'lamp', c.lamp,
    'lamp-head', c['lamp-light'],
    'container', ['match', ['get', 'n'], 0, c['c-0'], 1, c['c-1'], 2, c['c-2'], 3, c['c-3'], c['c-4']],
    c['b-block'],
  ]
  // Exagera lo bajo (para que las casas tengan lateral) y comprime lo alto (para que las torres no tapen el mapa).
  const scaled = (prop: 'h' | 'b'): ExpressionSpecification => {
    const v: ExpressionSpecification = ['coalesce', ['get', prop], 0]
    return ['+', MIN_WALL, ['*', EXAGGERATION, ['min', v, LOW]], ['*', HIGH_FACTOR, ['max', 0, ['-', v, LOW]]]]
  }
  // LOD: de lejos, huellas planas; las alturas crecen entre z 13,6 y 14,6.
  const height: ExpressionSpecification = ['interpolate', ['linear'], ['zoom'], 13.6, 0, 14.6, scaled('h')]
  const base: ExpressionSpecification = ['interpolate', ['linear'], ['zoom'], 13.6, 0, 14.6, ['case', ['has', 'b'], scaled('b'), 0]]

  const extrusion = (id: string, filter: ExpressionSpecification, h: ExpressionSpecification, b: ExpressionSpecification | number, minzoom?: number): LayerSpecification => ({
    id,
    type: 'fill-extrusion',
    source: 'buildings',
    filter,
    ...(minzoom ? { minzoom } : {}),
    paint: {
      'fill-extrusion-color': buildingColor,
      'fill-extrusion-height': h,
      'fill-extrusion-base': b,
      'fill-extrusion-vertical-gradient': true,
    },
  })
  // Paso elevado (alturas reales en metros: siempre por encima de las calles). Una capa con el color
  // según la pieza: así comparte programa de WebGL con los edificios (color por dato). Con color fijo
  // por capa haría falta otro programa, y compilarlo bloquea el hilo al arrancar (docs/decisiones.md).
  const hwColor: ExpressionSpecification = ['match', ['get', 'p'], 'top', c.highway, 'barrier', c.median, 'mark', c['highway-mark'], c['highway-edge']]
  const hwLayer = (id: string, filter: ExpressionSpecification, minzoom?: number): LayerSpecification => ({
    id,
    type: 'fill-extrusion',
    source: 'highway',
    filter,
    ...(minzoom ? { minzoom } : {}),
    paint: {
      'fill-extrusion-color': hwColor,
      'fill-extrusion-height': ['get', 'h'],
      'fill-extrusion-base': ['get', 'b'],
      'fill-extrusion-vertical-gradient': false,
    },
  })
  const highwayLayers: LayerSpecification[] = [
    hwLayer('highway-3d', ['!=', ['get', 'p'], 'mark']),
    ...(lite ? [] : [hwLayer('highway-marks', ['==', ['get', 'p'], 'mark'], 15.2)]),
  ]
  const harbourTypes = btype('boat', 'ship', 'container', 'crane')
  const harbourHeight: ExpressionSpecification = ['+', 1, ['*', EXAGGERATION, ['get', 'h']]]
  const harbourBase: ExpressionSpecification = ['*', EXAGGERATION, ['coalesce', ['get', 'b'], 0]]
  // Bancos y farolas de los parques: altura real (sin el muro mínimo de los edificios), solo de cerca
  const furnitureTypes = btype('bench', 'lamp', 'lamp-head')
  const fullBuildings: LayerSpecification[] = [
    extrusion('buildings', ['!', btype('roof', 'boat', 'ship', 'container', 'crane', 'bench', 'lamp', 'lamp-head')], height, base),
    extrusion('harbour', harbourTypes, harbourHeight, harbourBase, 13.8),
    extrusion('roof-details', btype('roof'), scaled('h'), scaled('b'), 16),
    extrusion('park-furniture', furnitureTypes, ['*', EXAGGERATION, ['get', 'h']], ['*', EXAGGERATION, ['coalesce', ['get', 'b'], 0]], 16),
  ]
  // Ligera: de lejos solo se extruye lo alto; lo bajo y el puerto, planos con su color (siguen distinguiéndose).
  const low: ExpressionSpecification = ['<', ['coalesce', ['get', 'h'], 0], LITE_TALL]
  const liteBuildings: LayerSpecification[] = [
    {
      id: 'buildings-flat',
      type: 'fill',
      source: 'buildings',
      maxzoom: LITE_FULL_ZOOM,
      filter: ['any', harbourTypes, low],
      // Sin contorno ni antialias: el contorno con color por dato sería otro programa de WebGL al arrancar
      paint: { 'fill-color': buildingColor, 'fill-antialias': false },
    },
    extrusion('buildings', ['all', ['!', harbourTypes], ['!', low]], height, base),
    extrusion('buildings-low', ['all', ['!', harbourTypes], low], scaled('h'), 0, LITE_FULL_ZOOM),
    extrusion('harbour', harbourTypes, harbourHeight, harbourBase, LITE_FULL_ZOOM),
  ]

  return {
    version: 8,
    name: 'Ciudad del portafolio-juego',
    sources: {
      base: { type: 'geojson', data: sources.base, tolerance: 0.2 },
      roads: { type: 'geojson', data: sources.roads, tolerance: 0.2 },
      buildings: { type: 'geojson', data: sources.buildings, tolerance: 0.2 },
      highway: { type: 'geojson', data: sources.highway, tolerance: 0.1 },
      ...(sources.trees ? { trees: { type: 'geojson', data: sources.trees } as const } : {}),
      route: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      target: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    // Luz del noroeste (docs/referencia-mapa.md): borde norte del techo claro, caras sur y este en sombra suave.
    light: { anchor: 'map', position: [1.3, 315, 32], color: '#ffffff', intensity: 0.22 },
    layers: [
      { id: 'sea', type: 'background', paint: { 'background-color': c.deep } },
      fill('water-mid', kind('mid'), c.mid, { opacity: 0.7 }),
      fill('water-shallow', kind('shallow'), c.shallow, { opacity: 0.9 }),
      {
        // Degradado suave entre el agua somera y la profunda
        id: 'shore-glow',
        type: 'line',
        source: 'base',
        filter: kind('land'),
        paint: { 'line-color': c.shallow, 'line-width': meters(130), 'line-blur': meters(110), 'line-opacity': 0.55 },
      },
      {
        id: 'foam',
        type: 'line',
        source: 'base',
        filter: kind('land'),
        paint: { 'line-color': c.foam, 'line-width': meters(9), 'line-blur': meters(6), 'line-opacity': 0.8 },
      },
      fill('land', kind('land'), c.street),
      fill('sand', kind('sand'), c.sand),
      fill('blocks', kind('block'), c.ground, { outline: c['street-edge'] }),
      // Uso del suelo: tres capas de color fijo en vez de una con `match`, que pediría otro
      // programa de WebGL (color por dato) solo para esto
      fill('blocks-cbd', ['all', kind('block'), ['==', ['get', 'u'], 'cbd']], c.cbd),
      fill('blocks-com', ['all', kind('block'), ['==', ['get', 'u'], 'com']], c.commercial),
      fill('blocks-ind', ['all', kind('block'), ['==', ['get', 'u'], 'ind']], c.industrial),
      fill('yard', kind('yard'), c.industrial, { outline: c['street-edge'] }),
      // Parques: acera alrededor (algo más clara que la calzada), césped y, de cerca, un seto fino
      fill('park-curb', kind('park-curb'), c['park-curb']),
      fill('parks', kind('park'), c.green),
      fill('lawn', kind('lawn'), c.lawn),
      fill('park-plaza', kind('park-plaza'), c.path),
      {
        id: 'park-hedge',
        type: 'line',
        source: 'base',
        filter: kind('park'),
        minzoom: lite ? LITE_FULL_ZOOM : 15,
        paint: { 'line-color': c.hedge, 'line-width': metersMin(1, 0.6), 'line-opacity': 0.9 },
      },
      fill('pond', kind('pond'), c.pond),
      fill('pitch', kind('track'), c.track),
      fill('pitch-grass', kind('pitch'), c.pitch),
      fill('court', kind('court'), c.track),
      fill('plaza', kind('plaza'), c.plaza, { outline: c['street-edge'] }),
      fill('parking', kind('parking'), c.parking),
      fill('quay', kind('quay'), c.quay, { outline: c['street-edge'] }),
      fill('pier', kind('pier'), c.pier),
      fill('helipad', kind('helipad'), c.parking, { outline: c.mark }),
      fill('helipad-mark', kind('mark'), c.mark),

      // En la ligera, desde z 15: el programa de líneas discontinuas no se compila en el arranque
      road('paths', roadClass('path'), c.path, metersMin(2.4, 0.8), { 'line-dasharray': [2, 1] }, lite ? LITE_FULL_ZOOM : 14),
      ...(lite ? [] : [road('stalls', roadClass('stall'), c.stall, metersMin(0.3, 0.5), {}, 16)]),

      // Carreteras: borde + relleno, de menor a mayor jerarquía
      road('service-edge', roadClass('sv'), c['street-edge'], meters(7), {}, 14),
      road('service', roadClass('sv'), c.street, meters(5.4), {}, 14),
      road('street-edge', roadClass('st'), c['street-edge'], meters(13.6)),
      road('street', roadClass('st'), c.street, meters(11.6)),
      road('coast-edge', roadClass('co'), c['street-edge'], meters(16)),
      road('coast', roadClass('co'), c.street, meters(13.6)),
      road('avenue-edge', roadClass('av'), c['street-edge'], meters(20.6)),
      road('avenue', roadClass('av'), c.street, meters(17.8)),
      road('avenue-line', roadClass('av'), c['street-edge'], metersMin(0.4, 0.5), { 'line-dasharray': [5, 4] }, 15.5),

      // Árboles (solo calidad alta)
      ...(sources.trees
        ? ([
          {
            id: 'trees-shadow',
            type: 'circle',
            source: 'trees',
            minzoom: 13.5,
            paint: {
              'circle-color': c.shadow,
              'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 12, ['*', ['get', 's'], (5 * 4096) / 78271.5], 22, ['*', ['get', 's'], (5 * 4194304) / 78271.5]],
              'circle-translate': [1.5, 2],
              'circle-pitch-alignment': 'map',
              'circle-blur': 0.4,
            },
          },
          {
            id: 'trees',
            type: 'circle',
            source: 'trees',
            minzoom: 13.5,
            filter: ['!=', ['get', 'v'], 1],
            paint: treePaint(c.tree),
          },
          {
            // Segundo tono de copa (v = 1, en los parques): otra capa con color fijo, no un `match`,
            // para no pedir otro programa de WebGL (color por dato)
            id: 'trees-2',
            type: 'circle',
            source: 'trees',
            minzoom: 13.5,
            filter: ['==', ['get', 'v'], 1],
            paint: treePaint(c['tree-2']),
          },
          ] as LayerSpecification[])
        : []),

      // Autovía y enlaces: sombras en el suelo (el paso elevado va más abajo, extruido)
      road('ramp-shadow', roadClass('ramp'), c.shadow, meters(11), { 'line-translate': [3, 4], 'line-blur': 3 }),
      road('highway-shadow', roadClass('hw'), c.shadow, meters(36), { 'line-translate': [4, 6], 'line-blur': 5 }),
      road('bridge-shadow', ['all', roadClass('hw'), ['==', ['get', 'br'], 1]], c.shadow, meters(40), { 'line-translate': [8, 12], 'line-blur': 8 }),
      // Franja en sombra justo debajo del tablero (se ve entre los pilares al inclinar)
      road('highway-under', roadClass('hw'), c.shadow, meters(30), { 'line-opacity': 0.55 }),

      // Ruta del jugador (por encima de las calles, por debajo de los edificios)
      {
        id: 'route-edge',
        type: 'line',
        source: 'route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': c['route-edge'], 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 5, 18, 10], 'line-opacity': 0.55 },
      },
      {
        id: 'route',
        type: 'line',
        source: 'route',
        filter: ['!=', ['get', 'straight'], 1],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': c.route, 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 3, 18, 6] },
      },
      {
        // Sin camino por calles: línea recta discontinua
        id: 'route-straight',
        type: 'line',
        source: 'route',
        filter: ['==', ['get', 'straight'], 1],
        layout: { 'line-join': 'round' },
        paint: { 'line-color': c.route, 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 3, 18, 6], 'line-dasharray': [1.5, 1.5] },
      },

      // Edificios
      ...highwayLayers,
      ...(lite ? liteBuildings : fullBuildings),

      // Zona de destino (círculo azul translúcido con núcleo)
      {
        id: 'target',
        type: 'fill',
        source: 'target',
        filter: ['==', ['get', 'part'], 'outer'],
        paint: { 'fill-color': c.target, 'fill-opacity': 0.38 },
      },
      {
        id: 'target-core',
        type: 'fill',
        source: 'target',
        filter: ['==', ['get', 'part'], 'core'],
        paint: { 'fill-color': c['target-core'], 'fill-opacity': 0.75 },
      },
    ],
  }
}
