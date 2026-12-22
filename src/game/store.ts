import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createSafeStorage } from './storage'
import { MAP_QUALITIES } from '../map/quality'
import { SLOT_COUNT, type Save, type Settings } from './types'

/** Clave versionada en localStorage. Si cambia el esquema: subir STORE_VERSION y migrar. */
export const STORAGE_KEY = 'mm-saves-v1'
// v2 (mapa 3D): las partidas ganan playTimeMs y playerAt. Las v1 se migran con valores por defecto.
const STORE_VERSION = 3

interface PersistedState {
  /** Índice 0 = ranura 1. null = vacía. */
  saves: (Save | null)[]
  /** Ranura en juego (o la última usada, para "Continuar"). */
  activeSlot: number | null
  settings: Settings
  /** Coleccionables encontrados sin partida en curso (p. ej. en el menú): pasan a la siguiente. */
  pocket: string[]
}

interface GameState extends PersistedState {
  /** Sesión de invitado: enlaces directos sin partida. No ocupa ranura ni se guarda. */
  guest: Save | null
  /** true mientras se juega como invitado (aunque exista una ranura activa de antes). */
  playingAsGuest: boolean

  newGame: (slot: number) => void
  loadGame: (slot: number) => boolean
  deleteSlot: (slot: number) => void
  /** Crea una sesión de invitado si no hay partida en curso. */
  ensureSession: () => void
  completeMission: (id: string) => boolean
  completeSide: (id: string) => boolean
  /** 'save': en la partida · 'pocket': sin partida, se guarda para la siguiente · false: ya lo tenía. */
  findCollectible: (id: string) => 'save' | 'pocket' | false
  setLocation: (path: string) => void
  markEnding: () => void
  markTrophy: () => void
  /** Suma tiempo jugado a la partida en curso. */
  addPlayTime: (ms: number) => void
  setPlayerAt: (point: { x: number; y: number }) => void
  setSettings: (patch: Partial<Settings>) => void
  resetAll: () => void
}

export const defaultSettings: Settings = { muted: false, volume: 0.6, reduceMotion: false, mapQuality: 'auto' }

const emptySlots = (): (Save | null)[] => Array.from({ length: SLOT_COUNT }, () => null)

export function freshSave(id: number): Save {
  const now = new Date().toISOString()
  return {
    id,
    createdAt: now,
    updatedAt: now,
    completedMissions: [],
    completedSide: [],
    collectibles: [],
    lastLocation: '/prologo',
    endingSeen: false,
    trophySeen: false,
    playTimeMs: 0,
    playerAt: null,
  }
}

// ---------- Validación (datos guardados corruptos o de otra versión) ----------

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const strings = (value: unknown) => (Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === 'string'))] : [])
const isoOr = (value: unknown, fallback: string) =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : fallback

function sanitizeSave(value: unknown, id: number): Save | null {
  if (!isRecord(value)) return null
  const now = new Date().toISOString()
  return {
    id,
    createdAt: isoOr(value.createdAt, now),
    updatedAt: isoOr(value.updatedAt, now),
    completedMissions: strings(value.completedMissions),
    completedSide: strings(value.completedSide),
    collectibles: strings(value.collectibles),
    lastLocation: typeof value.lastLocation === 'string' && value.lastLocation.startsWith('/') ? value.lastLocation : '/mapa',
    endingSeen: value.endingSeen === true,
    trophySeen: value.trophySeen === true,
    playTimeMs: typeof value.playTimeMs === 'number' && Number.isFinite(value.playTimeMs) && value.playTimeMs > 0 ? Math.round(value.playTimeMs) : 0,
    playerAt: sanitizePoint(value.playerAt),
  }
}

/** Punto dentro del mundo del mapa (1600 × 1000, con margen) o null. */
function sanitizePoint(value: unknown): { x: number; y: number } | null {
  if (!isRecord(value)) return null
  const { x, y } = value
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return null
  if (x < -100 || x > 1700 || y < -100 || y > 1100) return null
  return { x, y }
}

function sanitizeSettings(value: unknown): Settings {
  if (!isRecord(value)) return { ...defaultSettings }
  const volume = typeof value.volume === 'number' && Number.isFinite(value.volume) ? Math.min(1, Math.max(0, value.volume)) : defaultSettings.volume
  return {
    muted: value.muted === true,
    volume,
    reduceMotion: value.reduceMotion === true,
    // v3: campo nuevo; los guardados v2 no lo tienen y quedan en «auto»
    mapQuality: MAP_QUALITIES.find((q) => q === value.mapQuality) ?? defaultSettings.mapQuality,
  }
}

export function sanitizeState(value: unknown): PersistedState {
  const state = isRecord(value) ? value : {}
  const rawSaves = Array.isArray(state.saves) ? state.saves : []
  const saves = emptySlots().map((_, index) => sanitizeSave(rawSaves[index], index + 1))
  const slot = typeof state.activeSlot === 'number' && Number.isInteger(state.activeSlot) ? state.activeSlot : null
  const activeSlot = slot && slot >= 1 && slot <= SLOT_COUNT && saves[slot - 1] ? slot : null
  return { saves, activeSlot, settings: sanitizeSettings(state.settings), pocket: strings(state.pocket) }
}

/** Suma a una partida nueva o cargada lo que se encontró sin partida. */
const withPocket = (save: Save, pocket: string[]): Save =>
  pocket.length ? { ...save, collectibles: [...new Set([...save.collectibles, ...pocket])] } : save

// ---------- Store ----------

export const useGame = create<GameState>()(
  persist(
    (set, get) => {
      /** Aplica un cambio a la partida en curso. Devuelve false si no hay partida. */
      const mutate = (change: (save: Save) => Save | null): boolean => {
        const { playingAsGuest, guest, activeSlot, saves } = get()
        if (playingAsGuest) {
          if (!guest) return false
          const next = change(guest)
          if (!next) return false
          set({ guest: { ...next, updatedAt: new Date().toISOString() } })
          return true
        }
        const current = activeSlot ? saves[activeSlot - 1] : null
        if (!activeSlot || !current) return false
        const next = change(current)
        if (!next) return false
        const copy = [...saves]
        copy[activeSlot - 1] = { ...next, updatedAt: new Date().toISOString() }
        set({ saves: copy })
        return true
      }

      /** Añade un id a una lista de la partida; devuelve true solo si es nuevo. */
      const addTo = (key: 'completedMissions' | 'completedSide' | 'collectibles', id: string) =>
        mutate((save) => (save[key].includes(id) ? null : { ...save, [key]: [...save[key], id] }))

      return {
        saves: emptySlots(),
        activeSlot: null,
        settings: { ...defaultSettings },
        guest: null,
        playingAsGuest: false,
        pocket: [],

        newGame: (slot) => {
          if (slot < 1 || slot > SLOT_COUNT) return
          const saves = [...get().saves]
          saves[slot - 1] = withPocket(freshSave(slot), get().pocket)
          set({ saves, activeSlot: slot, guest: null, playingAsGuest: false, pocket: [] })
        },

        loadGame: (slot) => {
          const save = get().saves[slot - 1]
          if (!save) return false
          const saves = [...get().saves]
          saves[slot - 1] = withPocket(save, get().pocket)
          set({ saves, activeSlot: slot, guest: null, playingAsGuest: false, pocket: [] })
          return true
        },

        deleteSlot: (slot) => {
          const saves = [...get().saves]
          saves[slot - 1] = null
          const activeSlot = get().activeSlot === slot ? null : get().activeSlot
          set({ saves, activeSlot })
        },

        ensureSession: () => {
          const state = get()
          if (state.playingAsGuest && state.guest) return
          if (!state.playingAsGuest && state.activeSlot && state.saves[state.activeSlot - 1]) return
          set({ guest: withPocket(freshSave(0), state.pocket), playingAsGuest: true })
        },

        completeMission: (id) => addTo('completedMissions', id),
        completeSide: (id) => addTo('completedSide', id),
        findCollectible: (id) => {
          if (selectCurrentSave(get())) return addTo('collectibles', id) ? 'save' : false
          if (get().pocket.includes(id)) return false
          set({ pocket: [...get().pocket, id] })
          return 'pocket'
        },
        setLocation: (path) => {
          mutate((save) => (save.lastLocation === path ? null : { ...save, lastLocation: path }))
        },
        markEnding: () => {
          mutate((save) => (save.endingSeen ? null : { ...save, endingSeen: true }))
        },
        markTrophy: () => {
          mutate((save) => (save.trophySeen ? null : { ...save, trophySeen: true }))
        },
        addPlayTime: (ms) => {
          if (!Number.isFinite(ms) || ms <= 0) return
          mutate((save) => ({ ...save, playTimeMs: save.playTimeMs + Math.round(ms) }))
        },
        setPlayerAt: (point) => {
          const safe = sanitizePoint(point)
          if (safe) mutate((save) => ({ ...save, playerAt: safe }))
        },

        setSettings: (patch) => set({ settings: sanitizeSettings({ ...get().settings, ...patch }) }),

        resetAll: () =>
          set({ saves: emptySlots(), activeSlot: null, settings: { ...defaultSettings }, guest: null, playingAsGuest: false, pocket: [] }),
      }
    },
    {
      name: STORAGE_KEY,
      version: STORE_VERSION,
      storage: createSafeStorage<PersistedState>(),
      partialize: (state): PersistedState => ({
        saves: state.saves,
        activeSlot: state.activeSlot,
        settings: state.settings,
        pocket: state.pocket,
      }),
      // Migraciones: cada versión antigua se lleva a la actual. v1 → v2 solo añade campos con
      // valor por defecto, y sanitizeState los rellena; cualquier cosa desconocida se valida y se limpia.
      migrate: (persisted) => sanitizeState(persisted),
      merge: (persisted, current) => ({ ...current, ...sanitizeState(persisted) }),
    },
  ),
)

// ---------- Selectores ----------

type Snapshot = Pick<GameState, 'saves' | 'activeSlot' | 'guest' | 'playingAsGuest'>

export const selectCurrentSave = (state: Snapshot): Save | null =>
  state.playingAsGuest ? state.guest : state.activeSlot ? (state.saves[state.activeSlot - 1] ?? null) : null

/** Ranura que carga "Continuar": la activa o, si no, la guardada más reciente. */
export function selectContinueSlot(state: Snapshot): number | null {
  if (state.activeSlot && state.saves[state.activeSlot - 1]) return state.activeSlot
  const latest = state.saves
    .filter((save): save is Save => save !== null)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  return latest?.id ?? null
}
