/**
 * Regresión visual: cada ruta y estado del juego (y del portafolio original) a 1440, 768 y 390 px,
 * comparados píxel a píxel con las referencias del build anterior a la auditoría
 * (docs/auditoria/regresion-visual/referencia/). Fecha y hora fijas, movimiento reducido (salvo
 * la pantalla de inicio, que solo existe sin él) y animaciones CSS paradas, para que dos pasadas
 * del mismo build den la misma imagen.
 *
 *   Referencias:  BASE_URL=http://localhost:4310 npx playwright test --project=visual --update-snapshots
 *   Comparación:  BASE_URL=http://localhost:4311 npx playwright test --project=visual
 *   Original:     VISUAL_TARGET=react BASE_URL=http://localhost:4320 npx playwright test --project=visual …
 */
import { expect, test, type Page } from '@playwright/test'
import { COLLECTIBLES, MISSIONS, PROJECT_SLUGS, savedState, seedStorage } from '../helpers'

const WIDTHS = [
  { width: 1440, height: 900 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
]

interface Shot {
  id: string
  path: string
  save?: unknown
  /** Movimiento reducido (por defecto, sí). */
  reduced?: boolean
  introSeen?: boolean
  /** El manual del juego sin ver todavía (por defecto, ya visto). */
  manual?: boolean
  fullPage?: boolean
  /** Acción antes de la captura. */
  act?: (page: Page) => Promise<void>
}

const progress = { completedMissions: [...MISSIONS], collectibles: ['menu', 'sobre-mi'], completedSide: ['ubrigest', 'web-gamer'], endingSeen: true }
const complete = { completedMissions: [...MISSIONS], completedSide: [...PROJECT_SLUGS], collectibles: [...COLLECTIBLES], endingSeen: true, trophySeen: true }

const GAME: Shot[] = [
  { id: 'inicio-pulsa', path: '/', save: null, reduced: false, introSeen: false },
  { id: 'manual', path: '/', save: null, manual: true, fullPage: true },
  { id: 'menu', path: '/', save: null },
  { id: 'menu-con-partida', path: '/', save: savedState(progress) },
  { id: 'cargar', path: '/cargar', save: savedState(progress) },
  { id: 'nueva', path: '/cargar?modo=nueva', save: savedState(progress) },
  { id: 'ajustes', path: '/ajustes', save: savedState(progress) },
  { id: 'prologo', path: '/prologo', save: savedState() },
  { id: 'mapa', path: '/mapa', save: savedState(progress) },
  { id: 'mapa-lista', path: '/mapa', save: savedState(progress), act: async (page) => page.getByRole('button', { name: 'Lista de misiones' }).click() },
  { id: 'mapa-pausa', path: '/mapa', save: savedState(progress), act: async (page) => page.getByRole('button', { name: 'Pausa' }).click() },
  ...MISSIONS.map((m) => ({ id: `mision-${m}`, path: `/mision/${m}`, save: savedState(progress), fullPage: true })),
  ...PROJECT_SLUGS.map((s) => ({ id: `proyecto-${s}`, path: `/mision/proyectos/${s}`, save: savedState(progress), fullPage: true })),
  { id: 'completado', path: '/completado', save: savedState({ completedMissions: [...MISSIONS], endingSeen: true }), fullPage: true },
  { id: 'completado-100', path: '/completado', save: savedState(complete), fullPage: true },
  { id: 'rapido', path: '/rapido', save: null, fullPage: true },
  { id: 'no-existe', path: '/zona-que-no-existe', save: null },
]

const ORIGINAL: Shot[] = [
  { id: 'react-inicio', path: '/', fullPage: true },
  { id: 'react-menu-movil', path: '/', act: async (page) => {
      const toggle = page.locator('button[aria-controls], .menu-toggle, button[aria-label*="menú" i]').first()
      if (await toggle.isVisible()) await toggle.click()
    } },
]

const target = process.env.VISUAL_TARGET === 'react' ? ORIGINAL : GAME

/** Espera a que la pantalla esté quieta: red, fuentes, imágenes y (en /mapa) el mapa 3D. */
async function settle(page: Page, path: string) {
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
  if (path.startsWith('/mapa')) {
    await page.waitForFunction(() => document.querySelector('.city-map3d:not(.is-hidden) canvas') || document.querySelector('[data-engine="flat"]'), null, { timeout: 60_000 })
  }
  // Imágenes diferidas: se cargan todas antes de la captura de página completa
  await page.evaluate(async () => {
    for (const img of Array.from(document.images)) img.loading = 'eager'
    const loaded = (img: HTMLImageElement) =>
      new Promise<void>((ok) => {
        img.addEventListener('load', () => ok(), { once: true })
        img.addEventListener('error', () => ok(), { once: true })
        setTimeout(ok, 3000)
      })
    await Promise.all(Array.from(document.images).map((img) => (img.complete ? null : loaded(img))))
  })
  await page.waitForTimeout(1500)
}

for (const shot of target) {
  for (const size of WIDTHS) {
    if (shot.id === 'react-menu-movil' && size.width > 768) continue
    test(`${shot.id} @ ${size.width}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: size, reducedMotion: shot.reduced === false ? 'no-preference' : 'reduce', deviceScaleFactor: 1 })
      const page = await context.newPage()
      await page.clock.setFixedTime(new Date('2026-12-23T10:00:00'))
      if (process.env.VISUAL_TARGET !== 'react') await seedStorage(page, shot.save ?? null, { introSeen: shot.introSeen ?? true, manualSeen: !shot.manual })
      await page.goto(shot.path)
      await settle(page, shot.path)
      if (shot.act) {
        await shot.act(page)
        await page.waitForTimeout(800)
      }
      await expect(page).toHaveScreenshot(`${shot.id}-${size.width}.png`, {
        fullPage: shot.fullPage ?? false,
        animations: 'disabled',
        caret: 'hide',
        // Tolerancia mínima: suavizado de texto y del lienzo WebGL entre pasadas
        // (VISUAL_ESTRICTO=1: ni un píxel, para listar cada diferencia y justificarla)
        threshold: 0.15,
        ...(process.env.VISUAL_ESTRICTO ? { maxDiffPixels: 0 } : { maxDiffPixelRatio: 0.002 }),
        timeout: 30_000,
      })
      await context.close()
    })
  }
}
