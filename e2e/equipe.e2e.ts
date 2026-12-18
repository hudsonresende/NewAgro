import { expect, test } from '@playwright/test'
import { comecarLimpo, entrarComo, irPeloMenu } from './apoio'

test.beforeEach(async ({ page }) => comecarLimpo(page))

async function abrirEquipe(page: import('@playwright/test').Page, isMobile: boolean) {
  if (isMobile) {
    await page.getByRole('link', { name: 'Mais' }).click()
    await page.getByRole('link', { name: 'Equipe' }).click()
  } else await irPeloMenu(page, 'Equipe')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Equipe')
}

test('admin convida um técnico, que já pode entrar e cadastrar', async ({ page, isMobile }) => {
  await entrarComo(page, 'Admin da plataforma')
  await abrirEquipe(page, isMobile)
  await page.getByRole('button', { name: 'Convidar' }).click()
  await expect(page.getByText('Informe o nome (mínimo 3 letras).')).toBeVisible()
  await page.getByLabel('Nome').fill('Técnico Novo')
  await page.getByLabel('E-mail').fill('tecnico.a@newagro.test')
  await page.getByRole('button', { name: 'Convidar' }).click()
  await expect(page.getByText('Técnico A já faz parte da equipe.')).toBeVisible()
  await page.getByLabel('E-mail').fill('tecnico.novo@teste.test')
  await page.getByRole('button', { name: 'Convidar' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Técnico Novo entrou na equipe como Técnico.' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Técnico Novo' })).toContainText('0 produtor(es) na carteira')

  // o novo usuário aparece na simulação e vê a carteira vazia
  await entrarComo(page, 'Técnico Novo')
  await irPeloMenu(page, 'Produtores')
  await expect(page.locator('a[href^="/produtores/p"]')).toHaveCount(0)
})

test('admin dá ao assistente a carteira do Técnico B e ele passa a ver os produtores dele', async ({ page, isMobile }) => {
  await entrarComo(page, 'Admin da plataforma')
  await abrirEquipe(page, isMobile)
  const assistente = page.getByRole('group', { name: 'Assistente C' })
  await expect(assistente.getByLabel('Técnico A')).toBeChecked()
  await assistente.getByLabel('Técnico B').check()

  await entrarComo(page, 'Assistente C')
  await irPeloMenu(page, 'Produtores')
  await expect(page.getByRole('link', { name: /Sítio Teste Ltda\./ })).toBeVisible()
})

test('regras da equipe: não fica sem admin e técnico com carteira não sai', async ({ page, isMobile }) => {
  // O Salmo gerencia a equipe. (O admin da plataforma não tem passe livre: vale o papel dele na empresa.)
  await entrarComo(page, 'Salmo')
  await abrirEquipe(page, isMobile)
  // e1 tem dois admins (Salmo e Admin da plataforma): o primeiro pode deixar de ser, o último não
  await page.getByRole('group', { name: 'Admin da plataforma' }).getByLabel('Papel de Admin da plataforma').selectOption({ label: 'Técnico' })
  await expect(page.getByLabel('Papel de Admin da plataforma')).toHaveValue('tecnico')
  await page.getByRole('group', { name: 'Salmo' }).getByLabel('Papel de Salmo').selectOption({ label: 'Técnico' })
  await expect(page.getByRole('group', { name: 'Salmo' }).getByRole('alert')).toHaveText('A empresa precisa ter pelo menos um admin.')

  // Rebaixado a técnico na empresa, o admin da plataforma deixa de ver a equipe
  await entrarComo(page, 'Admin da plataforma')
  await page.goto('/equipe')
  await expect(page.getByText('Sem permissão para ver a equipe')).toBeVisible()
  await entrarComo(page, 'Salmo')
  await abrirEquipe(page, isMobile)

  await page.getByRole('button', { name: 'Remover Técnico B da equipe' }).click()
  await expect(page.getByRole('group', { name: 'Técnico B' }).getByRole('alert')).toContainText('Passe os 1 produtor(es) de Técnico B')

  // muda papel: Técnico B vira Leitura e perde o botão de cadastrar
  await page.getByLabel('Papel de Técnico B').selectOption({ label: 'Leitura' })
  await expect(page.getByLabel('Papel de Técnico B')).toHaveValue('leitura')
  await entrarComo(page, 'Técnico B')
  await irPeloMenu(page, 'Produtores')
  await expect(page.getByRole('link', { name: 'Novo produtor' })).toHaveCount(0)
})

test('técnico não vê a equipe no menu', async ({ page, isMobile }) => {
  if (isMobile) await page.getByRole('link', { name: 'Mais' }).click()
  await expect(page.getByRole('link', { name: 'Equipe' })).toHaveCount(0)
  await page.goto('/equipe')
  await expect(page.getByText('Sem permissão para ver a equipe')).toBeVisible()
})
