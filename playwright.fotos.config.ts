import { defineConfig, devices } from '@playwright/test'

/**
 * Fotos de referência das telas principais (como no UaiTreino): a cada mudança de layout, as fotos têm de sair
 * iguais às de referência, ou a diferença precisa de motivo (e então `npm run fotos:atualizar`).
 * Separadas do `test:e2e` porque fonte e desenho mudam entre Mac e Linux: cada sistema guarda as suas
 * (sufixo -linux / -darwin). Na primeira vez num sistema novo, as fotos que faltam são gravadas e o teste passa.
 */
const navegador = process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : { channel: 'chrome' as const }

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.fotos.ts',
  snapshotPathTemplate: '{testDir}/fotos/{projectName}/{arg}-{platform}{ext}',
  updateSnapshots: 'missing',
  reporter: [['list']],
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  use: { baseURL: 'http://localhost:4173', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', trace: 'off' },
  projects: [
    { name: 'pc', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 860 }, ...navegador } },
    { name: 'celular', use: { ...devices['Pixel 7'], ...navegador } },
  ],
  webServer: { command: 'npm run build && npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI, timeout: 120_000 },
})
