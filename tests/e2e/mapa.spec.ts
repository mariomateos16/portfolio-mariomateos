/**
 * El mapa aguanta lo que le pase: pérdida del contexto WebGL, navegadores sin WebGL, ahorro de
 * datos, giro de pantalla, cambio de tamaño y zoom del navegador al 200 %.
 */
import { expect, test, type Page } from '@playwright/test'
import { expectScreen, savedState, seedStorage, watchConsole } from '../helpers'

async function waitFor3d(page: Page) {
  await page.waitForFunction(() => document.querySelector('.city-map3d:not(.is-hidden) canvas'), null, { timeout: 60_000 })
}

test('pérdida del contexto WebGL: pasa al mapa plano con un aviso claro, sin pantalla en blanco', async ({ page }) => {
  await seedStorage(page, savedState())
  await page.goto('/mapa?mapa=3d')
  await waitFor3d(page)
  await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('.city-map3d canvas')
    const gl = canvas?.getContext('webgl2') ?? canvas?.getContext('webgl')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  })
  await expect(page.locator('[data-engine]')).toHaveAttribute('data-engine', 'flat')
  await expect(page.getByText(/Mapa plano/)).toBeVisible()
  // El mapa plano sigue funcionando: se puede elegir y abrir una misión
  await page.getByRole('button', { name: /^Sobre mí\./ }).first().click()
  await expect(page.getByRole('region', { name: /Misión: Sobre mí/ })).toBeVisible()
})

test('navegador sin WebGL: mapa plano y Modo rápido a mano @movil', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (/webgl/i.test(type)) return null
      return (original as (...args: unknown[]) => unknown).call(this, type, ...rest)
    } as typeof HTMLCanvasElement.prototype.getContext
  })
  await seedStorage(page, savedState())
  const problems = watchConsole(page)
  await page.goto('/mapa')
  await expectScreen(page)
  await expect(page.locator('[data-engine]')).toHaveAttribute('data-engine', 'flat')
  await expect(page.getByText(/no puede dibujar el mapa 3D/)).toBeVisible()
  await expect(page.getByRole('button', { name: /Modo rápido|portafolio completo/i }).first()).toBeVisible()
  expect(problems).toEqual([])
})

test('ahorro de datos: «Automática» elige la calidad ligera', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '3g' }, configurable: true })
  })
  await seedStorage(page, savedState())
  await page.goto('/mapa?mapa=3d')
  await waitFor3d(page)
  await expect(page.locator('.city-map3d')).toHaveAttribute('data-quality', 'lite')
})

test('girar la pantalla y redimensionar: el lienzo sigue al contenedor @movil', async ({ page }) => {
  await seedStorage(page, savedState())
  await page.goto('/mapa?mapa=3d')
  await waitFor3d(page)
  for (const size of [
    { width: 844, height: 390 },
    { width: 390, height: 844 },
    { width: 1280, height: 720 },
  ]) {
    await page.setViewportSize(size)
    await page.waitForTimeout(600)
    const box = await page.evaluate(() => {
      const map = document.querySelector<HTMLElement>('.city-map3d')
      const canvas = map?.querySelector('canvas')
      return { map: map?.getBoundingClientRect().width ?? 0, canvas: canvas?.getBoundingClientRect().width ?? 0 }
    })
    expect(Math.abs(box.map - box.canvas)).toBeLessThan(2)
    await expect(page.getByRole('button', { name: 'Pausa' })).toBeVisible()
  }
})

test('zoom del navegador al 200 %: el HUD sigue a mano', async ({ browser }) => {
  // 200 % de zoom = la mitad de píxeles CSS con el doble de densidad
  const context = await browser.newContext({ viewport: { width: 720, height: 450 }, deviceScaleFactor: 2 })
  const page = await context.newPage()
  await seedStorage(page, savedState())
  await page.goto('/mapa')
  await expectScreen(page)
  for (const name of ['Pausa', 'Lista de misiones', 'Acercar', 'Alejar']) {
    const button = page.getByRole('button', { name, exact: true })
    await expect(button).toBeVisible()
    await expect(button).toBeInViewport()
  }
  await context.close()
})
