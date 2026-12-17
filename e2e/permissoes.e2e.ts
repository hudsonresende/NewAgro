import { expect, test } from '@playwright/test'
import { comecarLimpo, entrarComo } from './apoio'

test.beforeEach(async ({ page }) => comecarLimpo(page))

const casos = [
  { usuario: 'Técnico A', produtores: 2, novaAnalise: true, gerar: true, plataforma: false },
  { usuario: 'Técnico B', produtores: 1, novaAnalise: false, gerar: false, plataforma: false },
  { usuario: 'Assistente C', produtores: 2, novaAnalise: true, gerar: false, plataforma: false },
  { usuario: 'Admin da plataforma', produtores: 3, novaAnalise: true, gerar: true, plataforma: true },
]

for (const c of casos) {
  test(`permissões: ${c.usuario}`, async ({ page, isMobile }) => {
    await entrarComo(page, c.usuario)
    await page.goto('/produtores')
    await entrarComo(page, c.usuario)
    await expect(page.locator('main a[href^="/produtores/p"]')).toHaveCount(c.produtores)

    await page.goto('/talhoes/t1')
    await entrarComo(page, c.usuario)
    await expect(page.getByRole('link', { name: 'Nova análise' })).toHaveCount(c.novaAnalise ? 1 : 0)

    await page.goto('/talhoes/t1/recomendacao?analise=a1')
    await entrarComo(page, c.usuario)
    await expect(page.getByRole('button', { name: /Gerar relatório/ })).toHaveCount(c.gerar ? 1 : 0)

    if (!isMobile) await expect(page.getByRole('link', { name: 'Plataforma' })).toHaveCount(c.plataforma ? 1 : 0)
  })
}

test('gestor de outra empresa não vê dados da Consultoria Exemplo', async ({ page }) => {
  await entrarComo(page, 'Gestor D')
  await page.goto('/talhoes/t1')
  await entrarComo(page, 'Gestor D')
  await expect(page.getByText('Talhão não encontrado')).toBeVisible()
})

test('área da plataforma redireciona quem não é admin', async ({ page }) => {
  await page.goto('/admin')
  await expect(page).toHaveURL('/')
})
