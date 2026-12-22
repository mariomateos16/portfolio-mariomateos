import type { MapPoint } from '../game/missions'
import type { Route } from './routing'

/** Hacia dónde mira la flecha del jugador (grados, 0 = norte): siguiente punto de la ruta o la misión elegida. */
export function headingOf(player: MapPoint, route: Route | null, target?: MapPoint) {
  const next = route?.points.find((p) => Math.hypot(p.x - player.x, p.y - player.y) > 4) ?? target
  if (!next) return 0
  return (Math.atan2(next.x - player.x, -(next.y - player.y)) * 180) / Math.PI
}
