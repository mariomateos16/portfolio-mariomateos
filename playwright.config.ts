import { defineConfig, devices } from '@playwright/test'

/**
 * Pruebas de estabilidad (tests/e2e) y de regresión visual (tests/visual) contra el build de
 * producción: `npm run build` y después `npm run test:e2e` (arranca `vite preview` en el 4173) o
 * BASE_URL=http://… para probar otro servidor. Usa el Chrome instalado (no descarga navegadores).
 */
const baseURL = process.env.BASE_URL ?? 'http://localhost:4173'
// En Windows, WebGL por la GPU (ANGLE/D3D11) para que el mapa 3D se dibuje igual que en un equipo real;
// en Linux (CI, sin GPU), por software con SwiftShader
const gpu = process.platform === 'win32' ? ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader']

export default defineConfig({
  testDir: 'tests',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: 'test-results/informe' }]] : [['list']],
  outputDir: 'test-results/artefactos',
  // Referencias de la regresión visual: las del build anterior a la auditoría
  snapshotPathTemplate: 'docs/auditoria/regresion-visual/referencia/{arg}{ext}',
  use: {
    baseURL,
    channel: 'chrome',
    launchOptions: { args: gpu },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: process.env.BASE_URL
    ? undefined
    : { command: 'node node_modules/vite/bin/vite.js preview --port 4173 --strictPort --bypass-lock', url: baseURL, reuseExistingServer: true, timeout: 60_000 },
  projects: [
    { name: 'escritorio', testDir: 'tests/e2e', use: { viewport: { width: 1440, height: 900 } } },
    {
      name: 'movil',
      testDir: 'tests/e2e',
      grep: /@movil/,
      use: { ...devices['Pixel 7'], channel: 'chrome', launchOptions: { args: gpu } },
    },
    {
      name: 'cpu-lenta',
      testDir: 'tests/e2e',
      grep: /@cpu-lenta/,
      use: { viewport: { width: 1280, height: 800 } },
    },
    { name: 'visual', testDir: 'tests/visual', timeout: 600_000 },
  ],
})
