/**
 * Recorrido completo, como un jugador: nueva partida → prólogo → las 4 misiones (con su cubo
 * escondido) → «Juego completado» → proyectos, cubo del mapa y del menú → 100 %. Después,
 * cargar partida, Modo rápido y silencio. Se mide cuánto tarda en responder cada pulsación.
 */
import { expect, test, type Page } from '@playwright/test'
import { STORAGE_KEY, expectScreen, interactions, seedStorage, trackInteractions, watchConsole } from '../helpers'

const MISSION_TITLES: [string, RegExp][] = [
  ['sobre-mi', /Sobre mí/],
  ['habilidades', /Mis habilidades/],
  ['proyectos', /Mis proyectos/],
  ['contacto', /Contacto/],
]

async function openFromList(page: Page, title: RegExp) {
  await page.getByRole('button', { name: 'Lista de misiones' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.locator('.mission-list__item', { hasText: title }).first().click()
}

async function findCube(page: Page) {
  const cube = page.getByRole('button', { name: 'Objeto escondido: cubo M' })
  await cube.scrollIntoViewIfNeeded()
  await cube.click()
  await expect(page.getByText(/Coleccionable encontrado/).last()).toBeVisible()
}

const saved = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state, STORAGE_KEY)

test('partida completa hasta el 100 %, cargar partida, Modo rápido y sonido @movil', async ({ page }, info) => {
  test.setTimeout(300_000)
  await trackInteractions(page)
  await seedStorage(page, null)
  const problems = watchConsole(page)

  await page.goto('/')
  await page.getByRole('menuitem', { name: /Nueva partida/ }).click()
  await page.getByRole('option').first().click()
  await expect(page).toHaveURL(/\/prologo$/)
  await page.getByRole('button', { name: 'Entrar a la ciudad' }).click()
  await expect(page).toHaveURL(/\/mapa$/)

  for (const [id, title] of MISSION_TITLES) {
    await openFromList(page, title)
    await expect(page).toHaveURL(new RegExp(`/mision/${id}$`))
    await expectScreen(page)
    await expect(page.getByText(/Misión completada/).first()).toBeVisible({ timeout: 10_000 })
    await findCube(page)
    await page.getByRole('button', { name: /Volver al mapa/ }).first().click()
    await expect(page).toHaveURL(/\/mapa$/)
  }
  // Tras la cuarta: celebración y «Juego completado»
  await expect(page).toHaveURL(/\/completado$/, { timeout: 15_000 })
  await expect(page.locator('h1')).toHaveCount(1)

  // Misiones secundarias (los 6 proyectos), desde «Mis proyectos»
  await page.goto('/mision/proyectos')
  const cards = await page.locator('a[href^="/mision/proyectos/"]').evaluateAll((links) => [...new Set(links.map((l) => l.getAttribute('href') ?? ''))])
  expect(cards.length).toBeGreaterThanOrEqual(6)
  for (const href of cards) {
    await page.locator(`a[href="${href}"]`).first().click()
    await expect(page).toHaveURL(new RegExp(`${href}$`))
    await expectScreen(page)
    await page.getByRole('button', { name: /Volver/ }).first().click()
  }

  // Cubo del mapa y del menú (código Konami)
  await page.goto('/mapa')
  await expectScreen(page)
  const mapCube = page.getByRole('button', { name: 'Objeto escondido: cubo M' })
  await expect(mapCube).toBeAttached({ timeout: 60_000 })
  await mapCube.focus()
  await page.keyboard.press('Enter')
  await page.goto('/')
  await expectScreen(page)
  for (const key of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await page.keyboard.press(key)
  await expect(page.getByText(/Coleccionable encontrado \(6\/6\)/)).toBeVisible()

  const state = await saved(page)
  expect(state.saves[0].completedMissions).toHaveLength(4)
  expect(state.saves[0].completedSide).toHaveLength(6)
  expect(state.saves[0].collectibles).toHaveLength(6)

  // 100 %: «Continuar» lo dice y la pantalla final lo celebra
  await expect(page.getByRole('menuitem', { name: /Continuar/ })).toContainText('100 %')
  await page.goto('/completado')
  await expect(page.locator('h1')).toContainText(/100/)

  // Cargar partida
  await page.goto('/')
  await page.getByRole('menuitem', { name: /Cargar partida/ }).click()
  await page.getByRole('option').first().click()
  await expect(page).toHaveURL(/\/mapa$/)

  // Modo rápido y vuelta
  await page.getByRole('button', { name: /portafolio completo|Modo rápido/i }).first().click()
  await expect(page).toHaveURL(/\/rapido$/)
  await expect(page.locator('h1')).toHaveCount(1)

  // Sonido: silenciar y volver a activar (se guarda en los ajustes)
  await page.goto('/')
  await page.getByRole('button', { name: 'Silenciar sonido' }).click()
  expect((await saved(page)).settings.muted).toBe(true)
  await page.getByRole('button', { name: 'Activar sonido' }).click()
  expect((await saved(page)).settings.muted).toBe(false)

  expect(problems, problems.join('\n')).toEqual([])

  // Respuesta a cada pulsación (Event Timing). INP «bueno» ≤ 200 ms
  const events = await interactions(page)
  const worst = events.reduce((max, e) => Math.max(max, e.duration), 0)
  const processing = events.reduce((max, e) => Math.max(max, e.processing), 0)
  await info.attach('interacciones.json', { body: JSON.stringify({ count: events.length, worst, processing, events }, null, 2), contentType: 'application/json' })
  console.log(`[${info.project.name}] ${events.length} interacciones lentas (> 16 ms) · peor ${Math.round(worst)} ms · peor procesado ${Math.round(processing)} ms`)
  expect(worst).toBeLessThanOrEqual(200)
})
