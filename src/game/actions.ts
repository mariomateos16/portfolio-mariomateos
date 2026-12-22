/**
 * Acciones de juego con efectos (progreso + avisos + sonido), reutilizables desde cualquier pantalla.
 */
import { collectibleById, collectibles } from './collectibles'
import { mainMissionById, sideMissionById } from './missions'
import { progressOf } from './progress'
import { selectCurrentSave, useGame } from './store'
import { useUi } from './ui'

const currentPercent = () => progressOf(selectCurrentSave(useGame.getState())).percent

/** Principal: se anuncia al volver al mapa. */
export function completeMainMission(id: string) {
  const from = currentPercent()
  if (!useGame.getState().completeMission(id)) return false
  const mission = mainMissionById(id)
  useUi.getState().addPending(
    { title: 'Misión completada', text: mission?.title ?? id, icon: 'flag', sound: 'mission' },
    from,
  )
  return true
}

/** Secundaria (proyecto): se anuncia al volver al mapa. */
export function completeSideMission(id: string) {
  const from = currentPercent()
  if (!useGame.getState().completeSide(id)) return false
  const side = sideMissionById(id)
  useUi.getState().addPending(
    { title: 'Misión secundaria completada', text: side?.title ?? id, icon: 'check', sound: 'mission' },
    from,
  )
  return true
}

/** Coleccionable: se anuncia en el momento. */
export function findCollectible(id: string) {
  const result = useGame.getState().findCollectible(id)
  if (!result) return false
  const state = useGame.getState()
  const owned = result === 'save' ? (selectCurrentSave(state)?.collectibles ?? []) : state.pocket
  const found = owned.filter((item) => collectibleById(item)).length
  const name = collectibleById(id)?.name ?? id
  useUi.getState().pushToast({
    title: `Coleccionable encontrado (${found}/${collectibles.length})`,
    text: result === 'save' ? name : `${name} · se sumará a tu próxima partida`,
    icon: 'cube',
    sound: 'collectible',
    tone: 'collectible',
  })
  return true
}

