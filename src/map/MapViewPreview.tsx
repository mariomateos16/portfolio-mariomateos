/**
 * Mapa provisional: la miniatura de la ciudad con las chinchetas, el jugador, el cubo, la ruta y el
 * destino de verdad (HTML y SVG), mientras se descarga y arranca MapLibre. Tiene la misma interfaz
 * que las otras vistas: se puede elegir una misión, abrir su tarjeta, iniciarla o fijar el destino,
 * moverse con el teclado y hacer zoom. Cuando el 3D está listo, MapScreen funde una vista con otra
 * con la misma cámara (getCamera → setCamera).
 */
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from 'react'
import HiddenCube from '../components/game/HiddenCube'
import MapPin from '../components/game/MapPin'
import PlayerMarker from '../components/game/PlayerMarker'
import type { MapPoint } from '../game/missions'
import { useReducedMotion } from '../hooks/useReducedMotion'
import { MAX_ZOOM, clampCenter, initialZoom, minViewZoom, pxPerUnit, zoomLimits } from './camera'
import { headingOf } from './headingOf'
import { MAP_CUBE, placeLabels } from './places'
import { PREVIEW_META, PREVIEW_SRC, previewImageRect, worldToPreviewPixel, type Box } from './preview'
import type { MapCamera, MapViewHandle, MapViewProps } from './types'

const CLOSE_ZOOM = 17.3
const TARGET_RADIUS = 38
const TARGET_CORE = 11

interface PreviewProps extends MapViewProps {
  ref?: Ref<MapViewHandle>
  /** El 3D ya está a la vista: la miniatura se desvanece y deja de recibir foco y clics. */
  leaving: boolean
  /** La imagen ha cargado (o ha fallado): ya se puede pedir MapLibre sin competir con ella. */
  onSettled: () => void
}

/** Como el 3D: no se aleja más de lo que deja ver el límite de la ciudad. */
const clampZoom = (z: number, box: Box) => Math.min(MAX_ZOOM, Math.max(minViewZoom(box.width, box.height), z))

function MapViewPreview({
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
  onZoomLimits,
  leaving,
  onSettled,
}: PreviewProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const [box, setBox] = useState<Box>(() => ({ width: window.innerWidth, height: window.innerHeight }))
  const [camera, setCamera] = useState<MapCamera>(() => {
    const zoom = initialZoom(window.innerWidth)
    return { center: clampCenter(player, zoom, window.innerWidth, window.innerHeight), zoom }
  })
  const cameraRef = useRef(camera)
  useEffect(() => {
    cameraRef.current = camera
  })

  // Tamaño del contenedor (giro del móvil, ventana redimensionada)
  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    const measure = () => setBox({ width: el.clientWidth || window.innerWidth, height: el.clientHeight || window.innerHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const at = (p: MapPoint) => worldToPreviewPixel(p, box, camera)
  const place = (p: MapPoint): CSSProperties => {
    const q = at(p)
    return { left: `${q.x}px`, top: `${q.y}px` }
  }

  // Posición en pantalla de la seleccionada (para la tarjeta); solo mientras esta vista manda
  const selected = targets.find((t) => t.id === selectedId)
  const sx = selected ? at(selected.pin).x : NaN
  const sy = selected ? at(selected.pin).y : NaN
  const latest = useRef(onSelectedScreen)
  useEffect(() => {
    latest.current = onSelectedScreen
  })
  useEffect(() => {
    if (leaving) return
    latest.current(Number.isNaN(sx) ? null : { x: sx, y: sy })
  }, [sx, sy, leaving])

  // Topes del zoom para los botones + y −; solo mientras esta vista manda
  const { canIn, canOut } = zoomLimits(camera.zoom, minViewZoom(box.width, box.height), MAX_ZOOM)
  const latestLimits = useRef(onZoomLimits)
  useEffect(() => {
    latestLimits.current = onZoomLimits
  })
  useEffect(() => {
    if (!leaving) latestLimits.current?.({ canIn, canOut })
  }, [canIn, canOut, leaving])

  useImperativeHandle(
    ref,
    (): MapViewHandle => {
      // Mismos límites que el maxBounds del 3D
      const move = (next: MapCamera) => {
        const zoom = clampZoom(next.zoom, box)
        setCamera({ center: clampCenter(next.center, zoom, box.width, box.height), zoom })
      }
      return {
        reset: () => move({ center: player, zoom: initialZoom(box.width) }),
        toggle3D: () => false, // la vista 3D llega con MapLibre
        zoomBy: (factor) => move({ center: cameraRef.current.center, zoom: cameraRef.current.zoom + Math.log2(factor) }),
        panBy: (dx, dy) => {
          const s = pxPerUnit(cameraRef.current.zoom)
          const c = cameraRef.current.center
          move({ center: { x: c.x + dx / s, y: c.y + dy / s }, zoom: cameraRef.current.zoom })
        },
        focus: (point, close = false, onDone) => {
          move({ center: point, zoom: close ? Math.max(cameraRef.current.zoom, CLOSE_ZOOM) : cameraRef.current.zoom })
          // Sin vuelo de cámara: la miniatura se mueve de golpe (y con transición CSS corta si se puede)
          if (onDone) window.setTimeout(onDone, reduced ? 0 : 260)
        },
        ensureVisible: (point) => {
          const q = worldToPreviewPixel(point, box, cameraRef.current)
          if (box.width < 640) {
            if (q.y > box.height * 0.42 || q.y < box.height * 0.22 || q.x < 40 || q.x > box.width - 40) {
              const s = pxPerUnit(cameraRef.current.zoom)
              move({ center: { x: point.x, y: point.y + (box.height * 0.2) / s }, zoom: cameraRef.current.zoom })
            }
            return
          }
          const margin = Math.min(120, box.width * 0.15)
          if (q.x < margin || q.y < margin + 60 || q.x > box.width - margin || q.y > box.height - margin) move({ center: point, zoom: cameraRef.current.zoom })
        },
        getCamera: () => cameraRef.current,
        setCamera: move,
      }
    },
    [player, box, reduced],
  )

  const image = previewImageRect(box, camera)
  const s = pxPerUnit(camera.zoom)
  const heading = headingOf(player, route, selected?.pin)

  return (
    <div
      ref={rootRef}
      className={`city-preview${leaving ? ' is-leaving' : ''}${reduced ? '' : ' is-animated'}`}
      inert={leaving}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget || (event.target as Element).classList.contains('city-preview__img')) onClear()
      }}
    >
      <img
        className="city-preview__img"
        src={PREVIEW_SRC}
        alt=""
        width={PREVIEW_META.image.width}
        height={PREVIEW_META.image.height}
        decoding="async"
        fetchPriority="high"
        draggable={false}
        onLoad={onSettled}
        onError={onSettled}
        style={{ left: image.left, top: image.top, width: image.width, height: image.height }}
      />
      <svg className="city-preview__svg" width={box.width} height={box.height} aria-hidden="true" focusable="false">
        {route && (
          <polyline
            className={`city-preview__route${route.byStreets ? '' : ' is-straight'}`}
            points={route.points.map((p) => `${at(p).x},${at(p).y}`).join(' ')}
          />
        )}
        {selected && (
          <g className="city-preview__target">
            <circle cx={sx} cy={sy} r={TARGET_RADIUS * s} />
            <circle cx={sx} cy={sy} r={TARGET_CORE * s} className="is-core" />
          </g>
        )}
      </svg>
      {placeLabels.map((label) => (
        <span key={label.name} className={`city-preview__label city-label${label.minor ? ' is-minor' : ''}`} style={place(label.at)} aria-hidden="true">
          {label.name}
        </span>
      ))}
      {targets.map((target) => (
        <MapPin
          key={target.id}
          pinId={target.id}
          kind={target.kind}
          label={target.title}
          icon={target.icon}
          letter={target.letter}
          done={target.done}
          selected={target.id === selectedId}
          distance={distanceOf(target.pin)}
          style={place(target.pin)}
          cardId={cardId}
          wasDrag={() => false}
          onSelect={() => onSelect(target.id)}
          onActivate={() => onActivate(target.id)}
        />
      ))}
      {showCube && (
        <div className="city-preview__cube" style={place(MAP_CUBE)}>
          <HiddenCube id="mapa" />
        </div>
      )}
      <PlayerMarker heading={heading} where="tu posición" style={place(player)} onClick={onPlayer} wasDrag={() => false} />
    </div>
  )
}

export default MapViewPreview
