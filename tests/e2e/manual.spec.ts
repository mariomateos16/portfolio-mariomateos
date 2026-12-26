/**
 * Manual del juego: sale entre «Pulsa para empezar» (y la intro) y el menú, una vez por sesión.
 * «Jugar» lleva al menú; abajo sigue la salida al portafolio completo.
 */
import { expect, test } from '@playwright/test'
import { seedStorage, watchConsole } from '../helpers'

test('inicio → manual → Jugar → menú, y no se repite en la sesión @movil', async ({ page }) => {
  await seedStorage(page, null, { introSeen: false, manualSeen: false })
  const problems = watchConsole(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Pulsa para empezar' }).click()
  // Tras la intro del logo, el manual
  await expect(page.getByRole('heading', { level: 1, name: 'Un juego para conocerme' })).toBeVisible({ timeout: 10_000 })
  await expect(page.locator('.manual__mission')).toHaveCount(4)
  await expect(page.getByRole('heading', { name: 'Cómo se juega' })).toBeVisible()
  await expect(page.getByRole('link', { name: '¿Con prisa? Ver el portafolio completo' })).toBeVisible()
  await expect(page.locator('h1')).toHaveCount(1)
  await page.getByRole('button', { name: 'Jugar' }).click()
  await expect(page.getByRole('menuitem', { name: /Nueva partida/ })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: /Cargar partida/ })).toBeVisible()
  // Volver al inicio en la misma sesión: directo al menú
  await page.reload()
  await expect(page.getByRole('menuitem', { name: /Nueva partida/ })).toBeVisible()
  await expect(page.locator('.manual')).toHaveCount(0)
  expect(problems, problems.join('\n')).toEqual([])
})

test('el manual empieza con el foco en «Jugar» y Enter sigue al menú', async ({ page }) => {
  await seedStorage(page, null, { manualSeen: false })
  await page.goto('/')
  const play = page.getByRole('button', { name: 'Jugar' })
  await expect(play).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menuitem', { name: /Nueva partida/ })).toBeVisible()
})

test('«¿Con prisa? Ver el portafolio completo» lleva a /rapido @movil', async ({ page }) => {
  await seedStorage(page, null, { manualSeen: false })
  await page.goto('/')
  await page.getByRole('link', { name: '¿Con prisa? Ver el portafolio completo' }).click()
  await expect(page).toHaveURL(/\/rapido$/)
  await expect(page.locator('h1')).toHaveCount(1)
})

test('con movimiento reducido (sin intro) el manual sale igual', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await context.newPage()
  await seedStorage(page, null, { introSeen: false, manualSeen: false })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Un juego para conocerme' })).toBeVisible()
  await page.getByRole('button', { name: 'Jugar' }).click()
  await expect(page.getByRole('menuitem', { name: /Nueva partida/ })).toBeVisible()
  await context.close()
})

test('en táctil el manual no habla de teclas', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const page = await context.newPage()
  await seedStorage(page, null, { manualSeen: false })
  await page.goto('/')
  await expect(page.locator('.manual__steps')).toContainText('Toca una misión')
  await expect(page.locator('.manual__steps')).not.toContainText('Q y E')
  await context.close()
})
