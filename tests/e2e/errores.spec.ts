/**
 * Nada de pantallas en blanco: si falta el código de una pantalla (sin conexión o web
 * actualizada), si una pantalla falla al pintarse o si salta un error suelto, se ve un aviso
 * amable con salida. Y la app nunca se queda «cargando» para siempre.
 */
import { expect, test } from '@playwright/test'
import { expectScreen, savedState, seedStorage } from '../helpers'

test('sin conexión al cambiar de pantalla: aviso con Reintentar, y Reintentar la recupera @movil', async ({ page, context }) => {
  await seedStorage(page, savedState())
  await page.goto('/')
  await expectScreen(page)
  await context.setOffline(true)
  await page.getByRole('menuitem', { name: /Modo rápido/ }).click()
  const alert = page.getByRole('alert')
  await expect(alert).toBeVisible()
  await expect(alert).toContainText('No se ha podido cargar esta pantalla')
  await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Menú principal' })).toBeVisible()
  // Vuelve la conexión: Reintentar recarga y la pantalla aparece
  await context.setOffline(false)
  await page.getByRole('button', { name: 'Reintentar' }).click()
  await expect(page).toHaveURL(/\/rapido$/)
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('un chunk que no existe (web publicada de nuevo): se recarga sola una vez', async ({ page }) => {
  await seedStorage(page, savedState())
  await page.goto('/')
  await expectScreen(page)
  let blocked = 0
  await page.route(/\/assets\/QuickMode-[^/]+\.js$/, (route) => {
    blocked++
    return blocked === 1 ? route.fulfill({ status: 404, body: 'no existe' }) : route.continue()
  })
  await page.getByRole('menuitem', { name: /Modo rápido/ }).click()
  await expect(page).toHaveURL(/\/rapido$/)
  await expect(page.locator('h1')).toHaveCount(1, { timeout: 20_000 })
})

test('una pantalla que falla al pintarse: aviso y vuelta al menú', async ({ page }) => {
  await seedStorage(page, savedState())
  await page.route(/\/assets\/NotFoundScreen-[^/]+\.js$/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: 'export default function Rota(){ throw new Error("fallo de prueba") }' }),
  )
  await page.goto('/zona-que-no-existe')
  const alert = page.getByRole('alert')
  await expect(alert).toBeVisible()
  await expect(alert).toContainText('Tu partida guardada sigue intacta')
  await page.getByRole('link', { name: 'Menú principal' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('error suelto o promesa rechazada: aviso amable, una vez, y la pantalla sigue viva', async ({ page }) => {
  await seedStorage(page, savedState())
  await page.goto('/mision/sobre-mi')
  await expectScreen(page)
  await page.evaluate(() => {
    setTimeout(() => {
      throw new Error('error de prueba')
    }, 0)
    void Promise.reject(new Error('promesa de prueba'))
  })
  await expect(page.getByText('Algo no ha ido bien')).toHaveCount(1)
  await page.getByRole('button', { name: /Volver al mapa/ }).click()
  await expect(page).toHaveURL(/\/mapa$/)
})

test('sin conexión con los datos del mapa: el mapa no se queda cargando', async ({ page }) => {
  await seedStorage(page, savedState())
  await page.route(/\/assets\/.*\.json$/, (route) => route.abort('internetdisconnected'))
  await page.goto('/mapa?mapa=3d')
  await expectScreen(page)
  // O el mapa plano con su nota, o la miniatura con el HUD: nunca una pantalla vacía ni un spinner eterno
  await expect(page.getByRole('button', { name: 'Pausa' })).toBeVisible()
  await expect(page.locator('[data-engine]')).toHaveAttribute('data-engine', /flat|3d/)
  await page.waitForTimeout(4000)
  const engine = await page.locator('[data-engine]').getAttribute('data-engine')
  if (engine === 'flat') await expect(page.getByText(/Mapa plano/)).toBeVisible()
  await expect(page.getByRole('button', { name: /Sobre mí/ }).first()).toBeVisible()
})
