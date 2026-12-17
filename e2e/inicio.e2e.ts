import { expect, test } from '@playwright/test'
import { comecarLimpo, irPeloMenu } from './apoio'

test.beforeEach(async ({ page }) => comecarLimpo(page))

test('pendências: talhões sem análise e relatórios não enviados', async ({ page }) => {
  // Técnico A tem 3 talhões (t1, t2, t3); só t1 tem análise na safra atual.
  const semAnalise = page.getByText(/Talhões sem análise/).locator('xpath=ancestor::div[contains(@class,"rounded-cartao")]')
  await expect(semAnalise.getByRole('link')).toHaveCount(2)
  await expect(page.getByTestId('numero-Pendências')).toHaveText('2')
  await expect(page.getByText('Nenhum relatório esperando envio.')).toBeVisible()

  await page.goto('/talhoes/t1/recomendacao?analise=a1')
  await page.getByRole('button', { name: /Gerar relatório do produtor/ }).click()
  await expect(page).toHaveURL(/\/r\//)
  await page.getByRole('link', { name: 'Voltar' }).click()
  await irPeloMenu(page, 'Início')
  await expect(page.getByTestId('numero-Pendências')).toHaveText('3')
  await page.getByRole('link', { name: /Talhão 1 – Baixada.*João Exemplo.*enviar/ }).click()
  await expect(page).toHaveURL(/\/r\//)
})

test('busca no início leva ao produtor', async ({ page }) => {
  await page.getByLabel('Buscar produtor').fill('joão')
  await page.getByRole('link', { name: 'João Exemplo', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('João Exemplo')
})
