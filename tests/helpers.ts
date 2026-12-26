import { expect, type ConsoleMessage, type Page } from '@playwright/test'

export const STORAGE_KEY = 'mm-saves-v1'
export const MISSIONS = ['sobre-mi', 'habilidades', 'proyectos', 'contacto'] as const
export const PROJECT_SLUGS = ['ubrigest', 'app-movil-fubtolistas', 'web-gamer', 'web-seo', 'piratas-del-caribe', 'pokemon-game'] as const
export const COLLECTIBLES = ['menu', 'mapa', 'sobre-mi', 'habilidades', 'proyectos', 'contacto'] as const

const FIXED = '2026-12-23T10:00:00.000Z'

export interface SaveFixture {
  completedMissions?: string[]
  completedSide?: string[]
  collectibles?: string[]
  endingSeen?: boolean
  trophySeen?: boolean
  lastLocation?: string
}

/** Estado guardado (formato v3 de zustand persist) con una partida en la ranura 1. */
export function savedState(save: SaveFixture = {}, settings: Record<string, unknown> = {}) {
  return {
    state: {
      saves: [
        {
          id: 1,
          createdAt: FIXED,
          updatedAt: FIXED,
          completedMissions: save.completedMissions ?? [],
          completedSide: save.completedSide ?? [],
          collectibles: save.collectibles ?? [],
          lastLocation: save.lastLocation ?? '/mapa',
          endingSeen: save.endingSeen ?? false,
          trophySeen: save.trophySeen ?? false,
          playTimeMs: 754_000,
          playerAt: null,
        },
        null,
        null,
        null,
        null,
      ],
      activeSlot: 1,
      settings: { muted: true, volume: 0.6, reduceMotion: false, mapQuality: 'auto', ...settings },
      pocket: [],
    },
    version: 3,
  }
}

/**
 * Antes de cargar la página: guardado (o texto crudo), la intro ya vista y el manual del juego ya
 * visto (`manualSeen: false` para probar el manual).
 */
export async function seedStorage(page: Page, value: unknown | string | null, options: { introSeen?: boolean; manualSeen?: boolean } = {}) {
  const raw = value === null ? null : typeof value === 'string' ? value : JSON.stringify(value)
  await page.addInitScript(
    ([key, data, intro, manual]) => {
      // Solo la primera carga de la pestaña: así una recarga conserva lo que haya guardado el juego
      if (sessionStorage.getItem('e2e-sembrado')) return
      sessionStorage.setItem('e2e-sembrado', '1')
      if (data !== null) localStorage.setItem(key as string, data as string)
      if (intro) sessionStorage.setItem('intro-vista', '1')
      if (manual) sessionStorage.setItem('manual-visto', '1')
    },
    [STORAGE_KEY, raw, options.introSeen ?? true, options.manualSeen ?? true] as const,
  )
}

/** Errores y avisos de consola (y excepciones) durante la prueba. */
export function watchConsole(page: Page, ignore: RegExp[] = []) {
  const problems: string[] = []
  const skip = (text: string) => ignore.some((pattern) => pattern.test(text))
  page.on('console', (message: ConsoleMessage) => {
    if (message.type() !== 'error' && message.type() !== 'warning') return
    const text = `${message.type()}: ${message.text()}`
    if (!skip(text)) problems.push(text)
  })
  page.on('pageerror', (error) => {
    const text = `excepción: ${error.message}`
    if (!skip(text)) problems.push(text)
  })
  return problems
}

/** Espera a que la pantalla tenga contenido (no en blanco). */
export async function expectScreen(page: Page) {
  await expect(page.locator('#root main, #root [role="alert"]').first()).toBeVisible()
}

/** Toques de pantalla del jugador: Event Timing (duración de cada interacción). */
export async function trackInteractions(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __interacciones: { name: string; duration: number; processing: number }[] }
    w.__interacciones = []
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as PerformanceEventTiming[]) {
          if (!entry.interactionId) continue
          w.__interacciones.push({ name: entry.name, duration: entry.duration, processing: entry.processingEnd - entry.processingStart })
        }
      }).observe({ type: 'event', durationThreshold: 16, buffered: true } as PerformanceObserverInit)
    } catch {
      // navegador sin Event Timing
    }
  })
}

export async function interactions(page: Page) {
  return page.evaluate(() => (window as unknown as { __interacciones?: { name: string; duration: number; processing: number }[] }).__interacciones ?? [])
}
