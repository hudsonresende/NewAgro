import { defineConfig, devices } from '@playwright/test'

/**
 * Testes ponta a ponta. Rodam no Chrome instalado na máquina (channel "chrome").
 * Em ambientes sem esse Chrome, defina CHROME_PATH com o caminho do executável.
 */
const navegador = process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : { channel: 'chrome' as const }

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure', locale: 'pt-BR' },
  projects: [
    { name: 'pc', use: { ...devices['Desktop Chrome'], ...navegador } },
    { name: 'celular', use: { ...devices['Pixel 7'], ...navegador } },
  ],
  webServer: { command: 'npm run build && npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI, timeout: 120_000 },
})
