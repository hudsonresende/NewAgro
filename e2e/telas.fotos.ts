/**
 * Fotos de referência das telas principais, no celular (Pixel 7) e no PC (1366 × 860).
 * Base de testes (fictícia) e data fixa (18/12/2026), para a foto não mudar sozinha com a safra.
 * Rodar: npm run test:fotos · aceitar uma mudança de layout de propósito: npm run fotos:atualizar
 */
import { expect, test } from '@playwright/test'
import { comecarLimpo } from './apoio'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-18T12:00:00-03:00'))
  await comecarLimpo(page)
})

const TELAS: [string, string, string][] = [
  ['inicio', '/', 'Olá, Técnico A'],
  ['produtores', '/produtores', 'Produtores'],
  ['produtor', '/produtores/p1', 'João Exemplo'],
  ['talhao', '/talhoes/t1', 'Talhão 1 – Baixada'],
  ['editar-talhao', '/talhoes/t1/editar', 'Editar talhão'],
  ['nova-analise', '/talhoes/t1/analise/nova', 'Nova análise de solo'],
  ['produtos', '/produtos', 'Produtos'],
  ['metodos', '/metodos', 'Métodos'],
]

for (const [nome, caminho, titulo] of TELAS) {
  test(`foto: ${nome}`, async ({ page }) => {
    await page.goto(caminho)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(titulo)
    await page.waitForLoadState('networkidle')
    await expect(page).toHaveScreenshot(`${nome}.png`)
  })
}
