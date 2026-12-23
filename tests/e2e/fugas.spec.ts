/**
 * Fugas: abrir y cerrar el mapa 30 veces y navegar mapa ↔ misiones ↔ menú 50 veces. Tras recoger
 * la basura, la memoria, los nodos del DOM, las escuchas de eventos, los contextos WebGL vivos y
 * los AudioContext no pueden crecer sin parar. Las cifras se adjuntan al informe.
 */
import { expect, test, type CDPSession, type Page } from '@playwright/test'
import { expectScreen, savedState, seedStorage } from '../helpers'

// Sin traza: sus instantáneas del DOM retienen nodos y escuchas, y se mediría a Playwright, no al juego
test.use({ trace: 'off', screenshot: 'off' })

interface Snapshot {
  heapMb: number
  nodes: number
  listeners: number
  glLive: number
  audio: number
}

/** Cuenta contextos WebGL vivos (creados − perdidos) y AudioContext creados. */
async function instrument(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __gl: { created: number; lost: number }; __audio: number }
    w.__gl = { created: 0, lost: 0 }
    w.__audio = 0
    const seen = new WeakSet<HTMLCanvasElement>()
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      const context = (original as (...args: unknown[]) => unknown).call(this, type, ...rest)
      if (context && /webgl/i.test(type) && !seen.has(this)) {
        seen.add(this)
        w.__gl.created++
        this.addEventListener('webglcontextlost', () => w.__gl.lost++)
      }
      return context
    } as typeof HTMLCanvasElement.prototype.getContext
    const Audio = window.AudioContext
    if (Audio) {
      window.AudioContext = class extends Audio {
        constructor(options?: AudioContextOptions) {
          super(options)
          w.__audio++
        }
      }
    }
  })
}

async function measure(page: Page, cdp: CDPSession): Promise<Snapshot> {
  await page.waitForTimeout(500)
  await cdp.send('HeapProfiler.collectGarbage')
  await cdp.send('HeapProfiler.collectGarbage')
  const { metrics } = (await cdp.send('Performance.getMetrics')) as { metrics: { name: string; value: number }[] }
  const get = (name: string) => metrics.find((m) => m.name === name)?.value ?? 0
  const extra = await page.evaluate(() => {
    const w = window as unknown as { __gl: { created: number; lost: number }; __audio: number }
    return { glLive: w.__gl.created - w.__gl.lost, audio: w.__audio }
  })
  return { heapMb: Math.round((get('JSHeapUsedSize') / 1048576) * 10) / 10, nodes: get('Nodes'), listeners: get('JSEventListeners'), ...extra }
}

async function mapToMissionAndBack(page: Page) {
  await page.getByRole('button', { name: 'Lista de misiones' }).click()
  await page.getByRole('dialog').locator('.mission-list__item', { hasText: /Sobre mí/ }).first().click()
  await expect(page).toHaveURL(/\/mision\/sobre-mi$/)
  await page.getByRole('button', { name: /Volver al mapa/ }).first().click()
  await expect(page).toHaveURL(/\/mapa$/)
  await page.waitForFunction(() => document.querySelector('.city-map3d:not(.is-hidden) canvas') || document.querySelector('[data-engine="flat"]'), null, { timeout: 60_000 })
}

test('abrir y cerrar el mapa 30 veces y navegar 50: sin crecimiento sostenido', async ({ page }, info) => {
  test.setTimeout(900_000)
  await instrument(page)
  await seedStorage(page, savedState({ completedMissions: ['sobre-mi'] }))
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  await page.goto('/mapa?mapa=3d')
  await expectScreen(page)
  await page.waitForFunction(() => document.querySelector('.city-map3d:not(.is-hidden) canvas'), null, { timeout: 60_000 })

  // Calentamiento: las primeras vueltas cargan chunks y cachés que luego se quedan
  for (let i = 0; i < 3; i++) await mapToMissionAndBack(page)
  const start = await measure(page, cdp)
  const series: Snapshot[] = [start]
  for (let i = 1; i <= 30; i++) {
    await mapToMissionAndBack(page)
    if (i % 10 === 0) series.push(await measure(page, cdp))
  }

  // 50 navegaciones mapa ↔ misiones ↔ menú
  const missions = ['Sobre mí', 'Mis habilidades', 'Mis proyectos', 'Contacto']
  for (let i = 0; i < 50; i++) {
    const step = i % 5
    if (step < 4) {
      await page.getByRole('button', { name: 'Lista de misiones' }).click()
      await page.getByRole('dialog').locator('.mission-list__item', { hasText: missions[step] }).first().click()
      await expectScreen(page)
      await page.getByRole('button', { name: /Volver al mapa/ }).first().click()
      await expect(page).toHaveURL(/\/mapa$/)
    } else {
      await page.getByRole('button', { name: 'Pausa' }).click()
      await page.getByRole('menuitem', { name: /salir al menú/i }).click()
      await expect(page).toHaveURL(/\/$/)
      await page.getByRole('menuitem', { name: /Continuar/ }).click()
      await expect(page).toHaveURL(/\/mapa$/)
    }
    if (i % 10 === 9) series.push(await measure(page, cdp))
  }
  const end = series[series.length - 1]
  await info.attach('fugas.json', { body: JSON.stringify({ start, end, series }, null, 2), contentType: 'application/json' })
  console.log(`[fugas] inicio ${JSON.stringify(start)} · final ${JSON.stringify(end)}`)

  // Margen para cachés que se llenan (imágenes, chunks): lo que no vale es crecer sin parar
  expect(end.heapMb - start.heapMb, 'memoria JS (MB)').toBeLessThan(Math.max(15, start.heapMb * 0.35))
  expect(end.nodes - start.nodes, 'nodos del DOM').toBeLessThan(1500)
  expect(end.listeners - start.listeners, 'escuchas de eventos').toBeLessThan(300)
  expect(end.glLive, 'contextos WebGL vivos').toBeLessThanOrEqual(2)
  expect(end.audio, 'AudioContext creados').toBeLessThanOrEqual(1)
  // La segunda mitad de la serie no puede seguir subiendo al ritmo de la primera
  const mid = series[Math.floor(series.length / 2)]
  expect(end.heapMb - mid.heapMb, 'memoria JS en la segunda mitad (MB)').toBeLessThan(Math.max(8, start.heapMb * 0.2))
})
