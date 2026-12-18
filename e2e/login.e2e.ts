import { expect, test } from '@playwright/test'
import { entrarComo, fazerLogin } from './apoio'

/** Login simulado: escolher o usuário, Salmo marcado por padrão, sair e voltar para onde estava. */

test.beforeEach(async ({ page }) => {
  await page.goto('/entrar')
  // Base de testes (fictícia): tem os 6 usuários com vários papéis
  await page.evaluate(() => {
    localStorage.clear()
    localStorage.setItem('newagro:base', 'testes')
  })
})

test('sem login, o app abre na tela de entrar com o Salmo marcado', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/entrar$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Entrar' })).toBeVisible()
  const opcoes = page.getByRole('radiogroup', { name: 'Usuário' }).getByRole('radio')
  // 6 usuários da base de testes: Salmo, Admin da plataforma, Técnico A, Técnico B, Assistente C, Gestor D
  await expect(opcoes).toHaveCount(6)
  await expect(page.getByRole('radio', { name: /^Salmo/ })).toBeChecked()
  await expect(page.getByText('Admin da empresa · Consultoria Exemplo').first()).toBeVisible()

  // Um clique: entra como Salmo
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Olá, Salmo')
  // Salmo é admin da empresa: vê Equipe (PC no menu lateral, celular em "Mais")
  if (await page.getByRole('link', { name: 'Mais', exact: true }).isVisible()) await page.getByRole('link', { name: 'Mais', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Equipe', exact: true }).filter({ visible: true })).toBeVisible()
})

test('entra com outro usuário, continua logado ao recarregar e sai', async ({ page }) => {
  await page.goto('/')
  await fazerLogin(page, 'Técnico B')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Olá, Técnico B')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Olá, Técnico B')

  // O seletor da simulação continua trocando de usuário sem sair
  await entrarComo(page, 'Salmo')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Olá, Salmo')

  if (await page.getByRole('link', { name: 'Mais', exact: true }).isVisible()) await page.getByRole('link', { name: 'Mais', exact: true }).click()
  await page.getByRole('button', { name: 'Sair' }).filter({ visible: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Entrar' })).toBeVisible()
  // Ao sair, o Salmo volta a ser o marcado
  await expect(page.getByRole('radio', { name: /^Salmo/ })).toBeChecked()
  await page.goto('/produtores')
  await expect(page).toHaveURL(/\/entrar\?volta=%2Fprodutores$/)
})

test('link direto sem login pede para entrar e depois volta para a tela pedida', async ({ page }) => {
  await page.goto('/produtores/p1')
  await expect(page).toHaveURL(/\/entrar\?volta=/)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/produtores\/p1$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('João Exemplo')
})
