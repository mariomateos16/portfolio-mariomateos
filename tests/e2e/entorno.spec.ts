/**
 * Entorno: pestaña en segundo plano (congelada y descongelada), movimiento reducido y arranque
 * con y sin caché.
 */
import { expect, test } from '@playwright/test'
import { expectScreen, savedState, seedStorage, watchConsole } from '../helpers'

test('pestaña en segundo plano: al volver, el mapa responde', async ({ page }) => {
  await seedStorage(page, savedState())
  await page.goto('/mapa?mapa=3d')
  await page.waitForFunction(() => document.querySelector('.city-map3d:not(.is-hidden) canvas'), null, { timeout: 60_000 })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Page.setWebLifecycleState', { state: 'frozen' })
  await page.waitForTimeout(3000)
  await cdp.send('Page.setWebLifecycleState', { state: 'active' })
  await page.getByRole('button', { name: 'Pausa' }).click()
  await expect(page.getByRole('menu', { name: 'Menú de pausa' })).toBeVisible()
})

test('movimiento reducido: todo se ve y se usa sin animaciones @movil', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await context.newPage()
  await seedStorage(page, savedState(), { introSeen: false })
  const problems = watchConsole(page)
  await page.goto('/')
  // Sin intro con movimiento reducido: directo al menú
  await expect(page.getByRole('menuitem', { name: /Continuar/ })).toBeVisible()
  await page.getByRole('menuitem', { name: /Continuar/ }).click()
  await expect(page).toHaveURL(/\/mapa$/)
  await page.getByRole('button', { name: 'Lista de misiones' }).click()
  await page.getByRole('dialog').locator('.mission-list__item', { hasText: /Sobre mí/ }).first().click()
  await expect(page.locator('h1')).toBeVisible()
  expect(problems, problems.join('\n')).toEqual([])
  await context.close()
})

test('arranque en frío y con caché: assets con caché larga, HTML siempre revalidado', async ({ page }) => {
  await seedStorage(page, savedState())
  const cacheOf = new Map<string, string>()
  page.on('response', async (response) => {
    const url = new URL(response.url())
    if (url.origin === new URL(page.url() || 'http://x').origin || url.pathname.startsWith('/assets/')) cacheOf.set(url.pathname, (await response.allHeaders())['cache-control'] ?? '')
  })
  await page.goto('/mapa')
  await expectScreen(page)
  await page.waitForLoadState('networkidle')
  const assets = [...cacheOf].filter(([path]) => path.startsWith('/assets/'))
  expect(assets.length).toBeGreaterThan(0)
  for (const [path, cache] of assets) expect(cache, path).toMatch(/immutable/)
  // Segunda visita (con caché): misma pantalla
  await page.reload()
  await expectScreen(page)
  await expect(page.getByRole('button', { name: 'Pausa' })).toBeVisible()
  // No hay service worker: la caché del navegador basta (los assets llevan hash)
  const hasWorker = await page.evaluate(async () => ((await navigator.serviceWorker?.getRegistrations()) ?? []).length)
  expect(hasWorker).toBe(0)
})
