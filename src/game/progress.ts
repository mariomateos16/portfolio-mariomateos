import { collectibles } from './collectibles'
import { mainMissions, sideMissions } from './missions'
import type { Save } from './types'

/** Total de objetivos: 4 principales + 1 por proyecto + coleccionables (calculado). */
export const TOTAL_OBJECTIVES = mainMissions.length + sideMissions.length + collectibles.length

export interface Progress {
  mains: number
  mainsTotal: number
  sides: number
  sidesTotal: number
  collectibles: number
  collectiblesTotal: number
  done: number
  total: number
  /** Redondeado: el valor que se muestra. */
  percent: number
  /** Las 4 principales: "Juego completado". */
  mainsDone: boolean
  /** Todo: 100 %. */
  complete: boolean
}

const countKnown = (ids: string[], known: { id: string }[]) => known.filter((item) => ids.includes(item.id)).length

export function progressOf(save: Save | null | undefined): Progress {
  const mains = save ? countKnown(save.completedMissions, mainMissions) : 0
  const sides = save ? countKnown(save.completedSide, sideMissions) : 0
  const found = save ? countKnown(save.collectibles, collectibles) : 0
  const done = mains + sides + found
  return {
    mains,
    mainsTotal: mainMissions.length,
    sides,
    sidesTotal: sideMissions.length,
    collectibles: found,
    collectiblesTotal: collectibles.length,
    done,
    total: TOTAL_OBJECTIVES,
    percent: Math.round((done / TOTAL_OBJECTIVES) * 100),
    mainsDone: mains === mainMissions.length,
    complete: done === TOTAL_OBJECTIVES,
  }
}

/** Puntos de % que da un objetivo (para la "recompensa" de la tarjeta). */
export const percentPerObjective = Math.round(100 / TOTAL_OBJECTIVES)
