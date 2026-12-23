/**
 * Accesibilidad: axe-core (WCAG 2.1 A y AA) en cada ruta y estado principal, navegación solo con
 * teclado y foco visible. Las infracciones se adjuntan al informe con su selector.
 */
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test, type Page } from '@playwright/test'
import { ROUTES } from '../../scripts/audit/routes.mjs'
import { expectScreen, savedState, seedStorage } from '../helpers'

// axe se inyecta como script en línea: la CSP de producción (bien) lo bloquearía
test.use({ bypassCSP: true })

const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')

interface AxeResult {
  violations: { id: string; impact: string | null; help: string; nodes: { target: string[] }[] }[]
}

async function axe(page: Page) {
  await page.addScriptTag({ content: axeSource })
  return page.evaluate(
    async () =>
      (await (window as unknown as { axe: { run: (ctx: Document, opts: unknown) => Promise<AxeResult> } }).axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      })) as AxeResult,
  )
}

for (const route of ROUTES) {
  test(`axe: ${route.id} @movil`, async ({ page }, info) => {
    await seedStorage(page, savedState({ completedMissions: ['sobre-mi'] }))
    await page.goto(route.path)
    await expectScreen(page)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1200)
    const result = await axe(page)
    const summary = result.violations.map((v) => `${v.impact ?? '-'} · ${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).slice(0, 4).join(' | ')}`)
    await info.attach(`axe-${route.id}.json`, { body: JSON.stringify(result.violations, null, 2), contentType: 'application/json' })
    expect(summary, summary.join('\n')).toEqual([])
  })
}

test('solo teclado: menú → nueva partida → prólogo → mapa → misión, con foco visible', async ({ page }) => {
  await seedStorage(page, null)
  await page.goto('/')
  // Pantalla de inicio: Enter empieza
  await page.keyboard.press('Enter')
  const newGame = page.getByRole('menuitem', { name: /Nueva partida/ })
  const slots = page.getByRole('listbox', { name: 'Ranuras de partida' })
  await expect(newGame.or(slots)).toBeVisible({ timeout: 15_000 })
  if (await newGame.isVisible()) {
    // El menú enfoca su primera opción: se baja con flechas hasta «Nueva partida»
    for (let i = 0; i < 5 && !(await newGame.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('ArrowDown')
    await expect(newGame).toBeFocused()
    await page.keyboard.press('Enter')
  }
  // Sin partidas, Enter lleva directo a las ranuras (la primera, vacía, seleccionada)
  await expect(page).toHaveURL(/\/cargar/)
  const selected = page.getByRole('option', { selected: true })
  await expect(selected).toBeVisible()
  const focusStyle = await page.evaluate(() => {
    const el = document.activeElement
    if (!el || el === document.body) return null
    const style = getComputedStyle(el)
    return { outline: style.outlineStyle !== 'none' && style.outlineWidth !== '0px', shadow: style.boxShadow !== 'none', bg: style.backgroundColor }
  })
  expect(focusStyle, 'hay un elemento con el foco').not.toBeNull()
  expect(focusStyle && (focusStyle.outline || focusStyle.shadow || focusStyle.bg !== 'rgba(0, 0, 0, 0)'), 'foco visible en las ranuras').toBeTruthy()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/prologo$/)
  // Prólogo: Tab hasta «Entrar a la ciudad» (aparece cuando termina de escribirse el texto)
  const start = page.getByRole('button', { name: 'Entrar a la ciudad' })
  await expect(start).toBeVisible({ timeout: 15_000 })
  for (let i = 0; i < 15 && !(await start.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab')
  await expect(start).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/mapa$/)
  // Mapa: Tab recorre las misiones; Enter inicia la seleccionada
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab')
    const label = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '')
    if (/Misión principal/.test(label)) break
  }
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/mision\//)
  await expect(page.locator('h1')).toHaveCount(1)
})
