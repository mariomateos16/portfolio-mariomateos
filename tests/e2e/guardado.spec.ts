/**
 * El guardado nunca rompe el arranque: JSON inválido, forma desconocida, versiones antiguas
 * (v1 y v2), cuota llena y almacenamiento bloqueado (navegación privada o cookies desactivadas).
 */
import { expect, test, type Page } from '@playwright/test'
import { STORAGE_KEY, expectScreen, savedState, seedStorage, watchConsole } from '../helpers'

async function openMenuAndMap(page: Page) {
  await page.goto('/')
  await expectScreen(page)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.goto('/mapa')
  await expectScreen(page)
  await expect(page.getByRole('button', { name: 'Pausa' })).toBeVisible()
}

test('JSON corrupto: arranca limpio, avisa y guarda una copia @movil', async ({ page }) => {
  const problems = watchConsole(page)
  await seedStorage(page, '{"state": {"saves": [ esto no es JSON')
  await page.goto('/')
  await expectScreen(page)
  await expect(page.getByText('Partida guardada ilegible')).toBeVisible()
  const backup = await page.evaluate((key) => localStorage.getItem(`${key}-ilegible`), STORAGE_KEY)
  expect(backup).toContain('esto no es JSON')
  await page.goto('/mapa')
  await expect(page.getByRole('button', { name: 'Pausa' })).toBeVisible()
  expect(problems).toEqual([])
})

test('forma desconocida y valores absurdos: se limpian sin romper', async ({ page }) => {
  await seedStorage(page, { state: { saves: 'no', activeSlot: 99, settings: { volume: 'alto', mapQuality: 'ultra' }, pocket: 7 }, version: 3 })
  await openMenuAndMap(page)
  const weird = { state: { saves: [{ completedMissions: 'x', playerAt: { x: 1e9, y: 'y' }, lastLocation: 'http://otro' }], activeSlot: 1 }, version: 3 }
  await page.evaluate(([key, value]) => localStorage.setItem(key as string, value as string), [STORAGE_KEY, JSON.stringify(weird)])
  await openMenuAndMap(page)
})

test('sin la envoltura de zustand (otro formato): avisa y empieza limpio', async ({ page }) => {
  await seedStorage(page, { saves: [], activeSlot: null })
  await page.goto('/')
  await expect(page.getByText('Partida guardada ilegible')).toBeVisible()
})

for (const version of [1, 2]) {
  test(`partida v${version}: se migra y se conserva el progreso`, async ({ page }) => {
    const old = savedState({ completedMissions: ['sobre-mi', 'contacto'] })
    const save = old.state.saves[0] as Record<string, unknown>
    delete save.playTimeMs
    delete save.playerAt
    if (version === 1) delete (old.state.settings as Record<string, unknown>).mapQuality
    await seedStorage(page, { ...old, version })
    await page.goto('/')
    await expect(page.getByRole('menuitem', { name: /Continuar/ })).toContainText('Partida 1')
    const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), STORAGE_KEY)
    expect(stored.version).toBe(3)
    expect(stored.state.saves[0].completedMissions).toEqual(['sobre-mi', 'contacto'])
    expect(stored.state.settings.mapQuality).toBe('auto')
  })
}

test('cuota llena: se juega igual y se avisa de que no se puede guardar', async ({ page }) => {
  await seedStorage(page, null)
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key: string, value: string) {
      if (this === window.localStorage) throw new DOMException('Cuota llena', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await page.goto('/')
  await expectScreen(page)
  await expect(page.getByText('No se puede guardar')).toBeVisible()
  await page.getByRole('menuitem', { name: /Nueva partida/ }).click()
  await page.getByRole('option').first().click()
  await expect(page).toHaveURL(/\/prologo$/)
})

test('almacenamiento bloqueado (navegación privada estricta): arranca y se juega en memoria', async ({ page }) => {
  await seedStorage(page, null)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Acceso denegado', 'SecurityError')
      },
    })
  })
  const problems = watchConsole(page)
  await page.goto('/')
  await expectScreen(page)
  await page.getByRole('menuitem', { name: /Nueva partida/ }).click()
  await page.getByRole('option').first().click()
  await expect(page).toHaveURL(/\/prologo$/)
  expect(problems).toEqual([])
})
