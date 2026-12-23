/**
 * Mapa 3D (MapLibre GL). Se carga con React.lazy solo en /mapa: MapLibre y sus estilos van en
 * este chunk. Los pines, el jugador, el cubo y los rótulos son marcadores HTML (botones
 * accesibles) que React pinta con portales; el mapa solo dibuja la ciudad, la ruta y el destino.
 */
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { createPortal } from 'react-dom'
import { Marker, type GeoJSONSource } from 'maplibre-gl'
import HiddenCube from '../components/game/HiddenCube'
import MapPin from '../components/game/MapPin'
import PlayerMarker from '../components/game/PlayerMarker'
import type { MapPoint } from '../game/missions'
import { useGame } from '../game/store'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { initialZoom, minViewZoom, zoomLimits } from './camera'
import { createCityMap, DEFAULT_PITCH, type MapLibreMap } from './createCityMap'
import { headingOf } from './headingOf'
import { MAP_CUBE, placeLabels } from './places'
import { worldToLngLat, type LngLatTuple } from './projection'
import { resolveQuality } from './quality'
import type { Route } from './routing'
import type { MapCamera, MapViewHandle, MapViewProps } from './types'

const CLOSE_ZOOM = 17.3
const TARGET_RADIUS = 38
const TARGET_CORE = 11

const ll = (p: MapPoint): LngLatTuple => worldToLngLat(p.x, p.y)

/** Si aún se puede acercar o alejar: el tope de alejar lo pone `maxBounds`, no solo `minZoom`. */
const limitsOf = (map: MapLibreMap) => {
  const box = map.getContainer()
  return zoomLimits(map.getZoom(), Math.max(map.getMinZoom(), minViewZoom(box.clientWidth, box.clientHeight)), map.getMaxZoom())
}


function circle(center: MapPoint, radius: number, steps = 48): LngLatTuple[] {
  const ring: LngLatTuple[] = []
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2
    ring.push(ll({ x: center.x + Math.cos(t) * radius, y: center.y + Math.sin(t) * radius }))
  }
  return ring
}

/** Tramo inicial de una polilínea con la fracción `f` de su longitud. */
function partial(points: MapPoint[], f: number): MapPoint[] {
  if (f >= 1) return points
  const lengths = points.map((p, i) => (i === 0 ? 0 : Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y)))
  const total = lengths.reduce((a, b) => a + b, 0)
  let left = total * f
  const out: MapPoint[] = [points[0]]
  for (let i = 1; i < points.length; i++) {
    if (left >= lengths[i]) {
      out.push(points[i])
      left -= lengths[i]
      continue
    }
    const t = lengths[i] === 0 ? 0 : left / lengths[i]
    out.push({ x: points[i - 1].x + (points[i].x - points[i - 1].x) * t, y: points[i - 1].y + (points[i].y - points[i - 1].y) * t })
    break
  }
  return out
}

const routeData = (route: Route | null, f = 1) => ({
  type: 'FeatureCollection' as const,
  features: route
    ? [
        {
          type: 'Feature' as const,
          properties: { straight: route.byStreets ? 0 : 1 },
          geometry: { type: 'LineString' as const, coordinates: partial(route.points, f).map(ll) },
        },
      ]
    : [],
})

/** Elemento que MapLibre coloca en el mapa y donde React pinta el marcador (portal). */
function hostIn(hosts: Map<string, HTMLDivElement>, key: string) {
  let el = hosts.get(key)
  if (!el) {
    el = document.createElement('div')
    el.className = 'city-marker'
    hosts.set(key, el)
  }
  return el
}

function MapView3D({
  ref,
  targets,
  selectedId,
  player,
  route,
  showCube,
  distanceOf,
  cardId,
  onSelect,
  onActivate,
  onClear,
  onPlayer,
  onSelectedScreen,
  onFail,
  onReady,
  onZoomLimits,
  hidden = false,
  startCamera,
}: MapViewProps & {
  ref?: Ref<MapViewHandle>
  /** Mientras carga detrás de la miniatura: invisible, sin foco ni clics y sin mover la tarjeta. */
  hidden?: boolean
  /** Cámara de la miniatura al arrancar (en planta): así el relevo no salta. */
  startCamera?: () => MapCamera | null
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const markers = useRef(new Map<string, Marker>())
  const [hosts] = useState(() => new Map<string, HTMLDivElement>())
  const [ready, setReady] = useState(false)
  const dragged = useRef(false)
  const tilted = useRef(false)
  const reduced = useReducedMotion()
  const reducedRef = useRef(reduced)
  // Últimas versiones de las funciones del padre, para no recrear el mapa al cambiar.
  const latest = useRef({ onClear, onFail, onSelectedScreen, onReady, onZoomLimits, startCamera })
  useEffect(() => {
    latest.current = { onClear, onFail, onSelectedScreen, onReady, onZoomLimits, startCamera }
    reducedRef.current = reduced
  })

  const host = (key: string) => hostIn(hosts, key)

  // ---------- Crear y destruir el mapa (compatible con StrictMode) ----------
  const startAt = useRef(player)
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let map: MapLibreMap
    const start = latest.current.startCamera?.() ?? null
    // Se lee al crear el mapa: cambiar el ajuste se aplica la próxima vez que se abre
    const quality = resolveQuality(useGame.getState().settings.mapQuality)
    container.dataset.quality = quality
    try {
      map = createCityMap(container, {
        center: ll(start?.center ?? startAt.current),
        zoom: start?.zoom ?? initialZoom(container.clientWidth || 1024),
        // Desde la miniatura se empieza en planta, como ella, y se inclina al aparecer
        pitch: start ? 0 : DEFAULT_PITCH,
        keyboard: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        doubleClickZoom: true,
        quality,
      })
    } catch (error) {
      latest.current.onFail?.(error instanceof Error ? error.message : 'WebGL no disponible')
      return
    }
    map.touchZoomRotate.disableRotation()
    // El teclado lo lleva el escenario (.map-stage, con su etiqueta en español): el lienzo de
    // MapLibre (role="region", aria-label="Map") no debe ser otra parada de Tab ni otra región.
    const canvas = map.getCanvas()
    canvas.tabIndex = -1
    canvas.removeAttribute('role')
    canvas.removeAttribute('aria-label')
    canvas.setAttribute('aria-hidden', 'true')
    mapRef.current = map
    let loaded = false
    map.on('load', () => {
      loaded = true
      setReady(true)
    })
    // Primer fotograma completo (con edificios): ya se puede quitar la miniatura de debajo.
    map.once('idle', () => latest.current.onReady?.())
    map.on('error', (event) => {
      if (!loaded) latest.current.onFail?.(event.error?.message ?? 'Error al cargar el mapa')
    })
    map.on('webglcontextlost', () => latest.current.onFail?.('Se perdió el contexto WebGL'))
    // Topes del zoom para los botones + y − (rueda, pellizco, botones, teclado o tamaño nuevo)
    const reportZoom = () => latest.current.onZoomLimits?.(limitsOf(map))
    map.on('zoom', reportZoom)
    map.on('resize', reportZoom)
    map.on('load', reportZoom)
    map.on('dragstart', () => {
      dragged.current = true
    })
    const resetDrag = () => {
      dragged.current = false
    }
    container.addEventListener('pointerdown', resetDrag, true)
    map.on('click', (event) => {
      const target = event.originalEvent.target as Element | null
      if (target?.closest('.city-marker')) return
      latest.current.onClear()
    })
    const markerMap = markers.current
    return () => {
      container.removeEventListener('pointerdown', resetDrag, true)
      for (const marker of markerMap.values()) marker.remove()
      markerMap.clear()
      map.remove() // libera el contexto WebGL
      mapRef.current = null
      setReady(false)
    }
  }, [])

  // ---------- Marcadores ----------
  const wanted: { key: string; at: MapPoint; className: string }[] = [
    ...placeLabels.map((label) => ({ key: `label:${label.name}`, at: label.at, className: `city-marker--label${label.minor ? ' is-minor' : ''}` })),
    ...targets.map((target) => ({ key: target.id, at: target.pin, className: 'city-marker--pin' })),
    ...(showCube ? [{ key: 'cube', at: MAP_CUBE, className: 'city-marker--cube' }] : []),
    { key: 'player', at: player, className: 'city-marker--player' },
  ]
  const wantedKey = wanted.map((w) => `${w.key}@${w.at.x},${w.at.y}`).join('|')
  const wantedRef = useRef(wanted)
  useEffect(() => {
    wantedRef.current = wanted
  })
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const keep = new Set<string>()
    for (const item of wantedRef.current) {
      keep.add(item.key)
      const existing = markers.current.get(item.key)
      if (existing) {
        existing.setLngLat(ll(item.at))
        continue
      }
      const element = hostIn(hosts, item.key)
      element.className = `city-marker ${item.className}`
      const anchor = item.key.startsWith('label:') || item.key === 'player' || item.key === 'cube' ? 'center' : 'bottom'
      markers.current.set(item.key, new Marker({ element, anchor }).setLngLat(ll(item.at)).addTo(map))
    }
    for (const [key, marker] of markers.current) {
      if (!keep.has(key)) {
        marker.remove()
        markers.current.delete(key)
      }
    }
  }, [hosts, ready, wantedKey]) // wantedKey resume `wanted` (claves y posiciones)

  // Clase de la chincheta seleccionada (para el z-index)
  useEffect(() => {
    for (const [key, el] of hosts) if (!key.startsWith('label:')) el.classList.toggle('is-selected', key === selectedId)
  }, [hosts, selectedId])

  // ---------- Posición en pantalla de la seleccionada (para la tarjeta) ----------
  const selected = targets.find((target) => target.id === selectedId)
  // Clave estable de la seleccionada: los efectos no se repiten en cada render del padre.
  const selectedKey = selected ? `${selected.id}@${selected.pin.x},${selected.pin.y}` : ''
  const [sx, sy] = selected ? [selected.pin.x, selected.pin.y] : [NaN, NaN]
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || hidden) return // oculto: la tarjeta la coloca la miniatura
    if (!selectedKey) {
      latest.current.onSelectedScreen(null)
      return
    }
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const p = map.project(ll({ x: sx, y: sy }))
        latest.current.onSelectedScreen({ x: p.x, y: p.y })
      })
    }
    update()
    map.on('move', update)
    map.on('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      map.off('move', update)
      map.off('resize', update)
    }
  }, [ready, hidden, selectedKey, sx, sy])

  // ---------- Relevo desde la miniatura: al aparecer, de la planta a la inclinación normal ----------
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || hidden || tilted.current || map.getPitch() > 1) return
    if (reducedRef.current) {
      map.jumpTo({ pitch: DEFAULT_PITCH })
      return
    }
    // Primero el fundido (CSS, 0,4 s); después la inclinación, suave.
    const timer = window.setTimeout(() => map.easeTo({ pitch: DEFAULT_PITCH, duration: 700 }), 420)
    return () => window.clearTimeout(timer)
  }, [ready, hidden])

  // Al tomar el relevo, los topes del zoom pasan a ser los de esta vista
  useEffect(() => {
    const map = mapRef.current
    if (map && ready && !hidden) latest.current.onZoomLimits?.(limitsOf(map))
  }, [ready, hidden])

  // ---------- Ruta (dibujo progresivo) ----------
  useEffect(() => {
    const source = ready ? (mapRef.current?.getSource('route') as GeoJSONSource | undefined) : undefined
    if (!source) return
    if (!route || reducedRef.current) {
      source.setData(routeData(route))
      return
    }
    let frame = 0
    const start = performance.now()
    const step = (now: number) => {
      const f = Math.min(1, (now - start) / 600)
      source.setData(routeData(route, 1 - (1 - f) ** 3))
      if (f < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [ready, route])

  // ---------- Zona de destino (círculo azul con pulso) ----------
  useEffect(() => {
    const map = mapRef.current
    const source = ready ? (map?.getSource('target') as GeoJSONSource | undefined) : undefined
    if (!map || !source) return
    if (!selectedKey) {
      source.setData({ type: 'FeatureCollection', features: [] })
      return
    }
    source.setData({
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: { part: 'outer' }, geometry: { type: 'Polygon', coordinates: [circle({ x: sx, y: sy }, TARGET_RADIUS)] } },
        { type: 'Feature', properties: { part: 'core' }, geometry: { type: 'Polygon', coordinates: [circle({ x: sx, y: sy }, TARGET_CORE)] } },
      ],
    })
    if (reducedRef.current) {
      map.setPaintProperty('target', 'fill-opacity', 0.36)
      return
    }
    let frame = 0
    const pulse = (now: number) => {
      map.setPaintProperty('target', 'fill-opacity', 0.3 + 0.1 * Math.sin(now / 320))
      frame = requestAnimationFrame(pulse)
    }
    frame = requestAnimationFrame(pulse)
    return () => cancelAnimationFrame(frame)
  }, [ready, selectedKey, sx, sy])

  // ---------- Órdenes del HUD ----------
  useImperativeHandle(
    ref,
    (): MapViewHandle => {
      const duration = (ms: number) => (reducedRef.current ? 0 : ms)
      return {
        reset: () => {
          const map = mapRef.current
          if (!map) return
          tilted.current = false
          map.dragRotate.disable()
          map.touchZoomRotate.disableRotation()
          map.easeTo({ center: ll(player), zoom: initialZoom(map.getContainer().clientWidth), pitch: DEFAULT_PITCH, bearing: 0, duration: duration(700) })
        },
        toggle3D: () => {
          const map = mapRef.current
          if (!map) return false
          tilted.current = !tilted.current
          if (tilted.current) {
            map.dragRotate.enable()
            map.touchZoomRotate.enableRotation()
            const narrow = map.getContainer().clientWidth < 700
            map.easeTo({ pitch: narrow ? 50 : 60, bearing: -28, zoom: Math.max(map.getZoom(), 15.6), duration: duration(900) })
          } else {
            map.dragRotate.disable()
            map.touchZoomRotate.disableRotation()
            map.easeTo({ pitch: DEFAULT_PITCH, bearing: 0, duration: duration(700) })
          }
          return tilted.current
        },
        zoomBy: (factor) => {
          const map = mapRef.current
          map?.easeTo({ zoom: map.getZoom() + Math.log2(factor), duration: duration(300) })
        },
        panBy: (dx, dy) => mapRef.current?.panBy([dx, dy], { duration: duration(200) }),
        focus: (point, close = false, onDone) => {
          const map = mapRef.current
          if (!map) {
            onDone?.()
            return
          }
          const zoom = close ? Math.max(map.getZoom(), CLOSE_ZOOM) : map.getZoom()
          if (reducedRef.current) {
            map.jumpTo({ center: ll(point), zoom })
            onDone?.()
            return
          }
          if (onDone) map.once('moveend', () => onDone())
          map.flyTo({ center: ll(point), zoom, duration: close ? 650 : 500, essential: false })
        },
        ensureVisible: (point) => {
          const map = mapRef.current
          if (!map) return
          const p = map.project(ll(point))
          const { clientWidth: w, clientHeight: h } = map.getContainer()
          // En pantallas estrechas la tarjeta es una hoja inferior: la chincheta sube al tercio superior.
          if (w < 640) {
            if (p.y > h * 0.42 || p.y < h * 0.22 || p.x < 40 || p.x > w - 40) map.easeTo({ center: ll(point), offset: [0, -h * 0.2], duration: duration(450) })
            return
          }
          const margin = Math.min(120, w * 0.15)
          if (p.x < margin || p.y < margin + 60 || p.x > w - margin || p.y > h - margin) map.easeTo({ center: ll(point), duration: duration(450) })
        },
        setCamera: (camera) => mapRef.current?.jumpTo({ center: ll(camera.center), zoom: camera.zoom, pitch: 0, bearing: 0 }),
      }
    },
    [player],
  )

  const wasDrag = () => dragged.current
  const heading = headingOf(player, route, selected?.pin)

  return (
    <div ref={containerRef} className={`city-map3d${hidden ? ' is-hidden' : ''}`} inert={hidden}>
      {ready &&
        placeLabels.map((label) =>
          createPortal(
            <span className="city-label" aria-hidden="true">
              {label.name}
            </span>,
            host(`label:${label.name}`),
            `label:${label.name}`,
          ),
        )}
      {ready &&
        targets.map((target) =>
          createPortal(
            <MapPin
              pinId={target.id}
              kind={target.kind}
              label={target.title}
              icon={target.icon}
              letter={target.letter}
              done={target.done}
              selected={target.id === selectedId}
              distance={distanceOf(target.pin)}
              cardId={cardId}
              wasDrag={wasDrag}
              onSelect={() => onSelect(target.id)}
              onActivate={() => onActivate(target.id)}
            />,
            host(target.id),
            target.id,
          ),
        )}
      {ready && showCube && createPortal(<HiddenCube id="mapa" />, host('cube'), 'cube')}
      {ready && createPortal(<PlayerMarker heading={heading} where="tu posición" onClick={onPlayer} wasDrag={wasDrag} />, host('player'), 'player')}
    </div>
  )
}

export default MapView3D
