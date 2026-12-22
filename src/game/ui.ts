import { create } from 'zustand'
import type { SfxName } from '../audio/sfx'
import type { GameIconName } from '../components/game/gameIcons'

export interface ToastItem {
  id: number
  title: string
  text?: string
  icon: GameIconName
  sound?: SfxName
  tone?: 'mission' | 'collectible' | 'info'
}

/** Logro que se anuncia al volver al mapa (las misiones se completan dentro de su pantalla). */
export interface PendingAnnouncement {
  title: string
  text: string
  icon: GameIconName
  sound: SfxName
}

interface UiState {
  toasts: ToastItem[]
  pending: PendingAnnouncement[]
  /** % que tenía la partida antes de los logros pendientes: la barra anima desde aquí. */
  progressFrom: number | null
  pushToast: (toast: Omit<ToastItem, 'id'>) => void
  dismissToast: (id: number) => void
  addPending: (item: PendingAnnouncement, fromPercent: number) => void
  /** Devuelve y vacía los pendientes. */
  takePending: () => { items: PendingAnnouncement[]; from: number | null }
}

let nextId = 1

export const useUi = create<UiState>()((set, get) => ({
  toasts: [],
  pending: [],
  progressFrom: null,
  pushToast: (toast) => set({ toasts: [...get().toasts, { ...toast, id: nextId++ }] }),
  dismissToast: (id) => set({ toasts: get().toasts.filter((toast) => toast.id !== id) }),
  addPending: (item, fromPercent) =>
    set({ pending: [...get().pending, item], progressFrom: get().progressFrom ?? fromPercent }),
  takePending: () => {
    const { pending, progressFrom } = get()
    set({ pending: [], progressFrom: null })
    return { items: pending, from: progressFrom }
  },
}))
