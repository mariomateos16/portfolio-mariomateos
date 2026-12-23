/**
 * Cada ruta arranca en frío (sin caché ni partida) sin quedarse en blanco, sin errores de consola,
 * con un solo <h1>, lang="es" y título y descripción propios. También en móvil táctil.
 */
import { expect, test } from '@playwright/test'
import { ROUTES } from '../../scripts/audit/routes.mjs'
import { expectScreen, watchConsole } from '../helpers'

for (const route of ROUTES) {
  test(`${route.id}: arranca limpia @movil @cpu-lenta`, async ({ page }, info) => {
    if (info.project.name === 'cpu-lenta') {
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    }
    const problems = watchConsole(page)
    const response = await page.goto(route.path)
    expect(response?.ok() || response?.status() === 404).toBeTruthy()
    await expectScreen(page)
    await page.waitForLoadState('networkidle')
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page).toHaveTitle(/\| Mario Mateos( Web)?$/)
    expect(problems, problems.join('\n')).toEqual([])
  })
}

test('títulos y descripciones únicos por ruta', async ({ page }) => {
  const seen = new Map<string, string>()
  const descriptions = new Map<string, string>()
  for (const route of ROUTES) {
    await page.goto(route.path)
    await expectScreen(page)
    await page.waitForTimeout(300)
    const title = await page.title()
    const description = (await page.locator('meta[name="description"]').getAttribute('content')) ?? ''
    expect(seen.get(title), `${route.path} repite el título de ${seen.get(title)}`).toBeUndefined()
    expect(descriptions.get(description), `${route.path} repite la descripción de ${descriptions.get(description)}`).toBeUndefined()
    seen.set(title, route.path)
    descriptions.set(description, route.path)
    expect(await page.locator('meta[property="og:title"]').getAttribute('content')).toBe(title)
  }
})
