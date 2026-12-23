/**
 * Mapa plano de respaldo (SVG, sin WebGL): el mapa anterior al 3D con zoom y arrastre propios.
 * Mismas props y órdenes que MapView3D, así que el juego funciona igual con cualquiera de los dos.
 */
import { useEffect, useImperativeHandle, useRef, type CSSProperties, type Ref } from 'react'
import HiddenCube from '../components/game/HiddenCube'
import MapPin from '../components/game/MapPin'
import PlayerMarker from '../components/game/PlayerMarker'
import type { MapPoint } from '../game/missions'
import CityMapFlat, { MAP_H, MAP_W } from './CityMapFlat'
import { headingOf } from './headingOf'
import { MAP_CUBE } from './places'
import type { MapViewHandle, MapViewProps } from './types'
import { usePanZoom } from './usePanZoom'

function MapViewFlat({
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
}: MapViewProps & { ref?: Ref<MapViewHandle> }) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const { view, zoomBy, reset, panTo, panBy, ensureVisible, wasDrag, canIn, canOut } = usePanZoom(viewportRef, { width: MAP_W, height: MAP_H, focus: player })
  useEffect(() => {
    onZoomLimits?.({ canIn, canOut })
  }, [canIn, canOut, onZoomLimits])

  const toScreen = (point: MapPoint) => ({ x: view.x + point.x * view.k, y: view.y + point.y * view.k })
  const place = (point: MapPoint): CSSProperties => {
    const at = toScreen(point)
    return { left: `${at.x}px`, top: `${at.y}px` }
  }
  const selected = targets.find((target) => target.id === selectedId)
  const at = selected ? toScreen(selected.pin) : null
  const ax = at?.x
  const ay = at?.y
  useEffect(() => {
    onSelectedScreen(ax === undefined || ay === undefined ? null : { x: ax, y: ay })
  }, [ax, ay, onSelectedScreen])

  useImperativeHandle(
    ref,
    (): MapViewHandle => ({
      reset,
      toggle3D: () => false,
      zoomBy,
      panBy,
      focus: (point, close = false, onDone) => panTo(point, close ? Math.min(2.6, view.k * 2.2) : view.k, 0.55, onDone),
      ensureVisible,
    }),
    [reset, zoomBy, panBy, panTo, ensureVisible, view.k],
  )

  const ready = view.k > 0
  return (
    <div
      ref={viewportRef}
      className="city-flat"
      onScroll={(event) => {
        // El foco de una chincheta no debe desplazar el contenedor: el mapa se mueve con la vista.
        event.currentTarget.scrollLeft = 0
        event.currentTarget.scrollTop = 0
      }}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget || (event.target as Element).closest('.city-flat__layer')) onClear()
      }}
    >
      <div className="city-flat__layer" style={{ width: MAP_W, height: MAP_H, transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.k || 0.0001})` }}>
        <CityMapFlat className="city-map">
          {route && (
            <polyline
              className={`city-flat__route${route.byStreets ? '' : ' is-straight'}`}
              points={route.points.map((p) => `${p.x},${p.y}`).join(' ')}
            />
          )}
          {selected && (
            <g className="city-flat__target">
              <circle cx={selected.pin.x} cy={selected.pin.y} r={38} />
              <circle cx={selected.pin.x} cy={selected.pin.y} r={11} className="is-core" />
            </g>
          )}
        </CityMapFlat>
      </div>
      {ready && (
        <div className="city-flat__overlay">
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
              wasDrag={wasDrag}
              onSelect={() => onSelect(target.id)}
              onActivate={() => onActivate(target.id)}
            />
          ))}
          {showCube && (
            <div className="city-flat__cube" style={place(MAP_CUBE)}>
              <HiddenCube id="mapa" />
            </div>
          )}
          <PlayerMarker heading={headingOf(player, route, selected?.pin)} where="tu posición" style={place(player)} onClick={onPlayer} wasDrag={wasDrag} />
        </div>
      )}
    </div>
  )
}

export default MapViewFlat
