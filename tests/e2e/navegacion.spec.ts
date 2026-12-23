/**
 * Navegación sin estados raros: atrás/adelante, recargar en cualquier ruta, enlaces directos,
 * doble clic rápido, teclas repetidas, Konami y 5 toques al logo.
 */
import { expect, test } from '@playwright/test'
import { ROUTES } from '../../scripts/audit/routes.mjs'
import { STORAGE_KEY, expectScreen, savedState, seedStorage, watchConsole } from '../helpers'

test('atrás y adelante por el juego @movil', async ({ page }) => {
  await seedStorage(page, savedState())
  const problems = watchConsole(page)
  await page.goto('/')
  await page.getByRole('menuitem', { name: /Ajustes/ }).click()
  await expect(page).toHaveURL(/\/ajustes$/)
  await page.goBack()
  await expect(page).toHaveURL(/\/$/)
  await page.getByRole('menuitem', { name: /Continuar/ }).click()
  await expect(page).toHaveURL(/\/mapa$/)
  await page.getByRole('button', { name: 'Lista de misiones' }).click()
  await page.getByRole('dialog').locator('.mission-list__item', { hasText: /Contacto/ }).first().click()
  await expect(page).toHaveURL(/\/mision\/contacto$/)
  await page.goBack()
  await expect(page).toHaveURL(/\/mapa$/)
  await expect(page.getByRole('button', { name: 'Pausa' })).toBeVisible()
  await page.goForward()
  await expect(page).toHaveURL(/\/mision\/contacto$/)
  await expect(page.locator('h1')).toHaveCount(1)
  await page.goBack()
  await page.goBack()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('menuitem', { name: /Continuar/ })).toBeVisible()
  expect(problems, problems.join('\n')).toEqual([])
})

test('recargar en cada ruta conserva la pantalla y la partida', async ({ page }) => {
  await seedStorage(page, savedState({ completedMissions: ['sobre-mi'] }))
  for (const route of ROUTES) {
    await page.goto(route.path)
    await expectScreen(page)
    await page.reload()
    await expectScreen(page)
    await expect(page.locator('h1')).toHaveCount(1)
    expect(new URL(page.url()).pathname).toBe(route.path)
  }
  const state = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state, STORAGE_KEY)
  expect(state.saves[0].completedMissions).toContain('sobre-mi')
})

test('enlaces directos con barra final, mayúsculas y parámetros', async ({ page }) => {
  for (const path of ['/mapa/', '/mision/sobre-mi/', '/rapido?utm_source=prueba', '/Mapa']) {
    await page.goto(path)
    await expectScreen(page)
    await expect(page.locator('h1')).toHaveCount(1)
  }
})

test('doble clic rápido y teclas repetidas no dejan estados incoherentes', async ({ page }) => {
  await seedStorage(page, savedState())
  const problems = watchConsole(page)
  await page.goto('/')
  await page.getByRole('menuitem', { name: /Continuar/ }).dblclick()
  await expect(page).toHaveURL(/\/mapa$/)
  await page.getByRole('button', { name: 'Pausa' }).dblclick()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expectScreen(page)
  // Zoom con teclas mantenidas y R repetida
  for (let i = 0; i < 25; i++) await page.keyboard.press('+')
  for (let i = 0; i < 25; i++) await page.keyboard.press('-')
  for (let i = 0; i < 10; i++) await page.keyboard.press('r')
  await expectScreen(page)
  expect(problems, problems.join('\n')).toEqual([])
})

test('Konami y 5 toques al logo: un solo coleccionable, sin duplicados @movil', async ({ page }) => {
  await seedStorage(page, savedState())
  await page.goto('/')
  const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']
  for (const key of konami) await page.keyboard.press(key)
  for (const key of konami) await page.keyboard.press(key)
  const logo = page.getByRole('button', { name: 'Mario Mateos' })
  for (let i = 0; i < 10; i++) await logo.click()
  await expect(page.getByText(/Coleccionable encontrado/)).toHaveCount(1)
  const state = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state, STORAGE_KEY)
  expect(state.saves[0].collectibles).toEqual(['menu'])
})
