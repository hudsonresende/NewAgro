import { expect, test, type Page } from '@playwright/test'
import { comecarLimpo, entrarComo } from './apoio'

/**
 * Técnico corrige o que lançou errado: exclui relatório ainda não enviado e a análise.
 * O que já foi enviado ao produtor fica no histórico (sem botão de excluir).
 */
test.beforeEach(async ({ page }) => comecarLimpo(page))

async function gerarRelatorio(page: Page) {
  await page.goto('/talhoes/t1/recomendacao?analise=a1')
  await page.getByRole('button', { name: /Gerar relatório do produtor/ }).click()
  await expect(page).toHaveURL(/\/r\//)
}

test('técnico exclui relatório não enviado e depois a análise', async ({ page }) => {
  await gerarRelatorio(page)
  await page.goto('/talhoes/t1')
  await expect(page.getByRole('link', { name: /Relatório de .* não enviado/ })).toBeVisible()

  // Dois toques: o primeiro só mostra o "Confirmar"; Cancelar volta atrás.
  await page.getByRole('button', { name: /Excluir relatório de/ }).click()
  await page.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByRole('link', { name: /Relatório de .* não enviado/ })).toBeVisible()
  await page.getByRole('button', { name: /Excluir relatório de/ }).click()
  await page.getByRole('button', { name: 'Confirmar exclusão' }).click()
  await expect(page.getByRole('link', { name: /Relatório de/ })).toHaveCount(0)

  await page.getByRole('button', { name: 'Excluir análise da safra 2026/27' }).click()
  await expect(page.getByText('Os relatórios não enviados desta análise saem junto.')).toBeVisible()
  await page.getByRole('button', { name: 'Confirmar exclusão' }).click()
  await expect(page.getByText('Nenhuma análise lançada')).toBeVisible()

  // Continua excluída depois de recarregar.
  await page.reload()
  await expect(page.getByText('Nenhuma análise lançada')).toBeVisible()
})

test('relatório enviado não tem excluir, e a análise dele também não', async ({ page }) => {
  await gerarRelatorio(page)
  await page.evaluate(() => {
    window.open = () => null
  })
  await page.getByRole('button', { name: 'Enviar no WhatsApp' }).click()
  await expect(page.getByRole('button', { name: 'Reenviar no WhatsApp' })).toBeVisible()

  await page.goto('/talhoes/t1')
  await expect(page.getByRole('link', { name: /Relatório de .* enviado/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Excluir relatório de/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Excluir análise/ })).toHaveCount(0)
})

test('assistente não vê o botão de excluir', async ({ page }) => {
  await page.goto('/talhoes/t1')
  await entrarComo(page, 'Assistente C')
  await expect(page.getByRole('link', { name: 'Nova análise' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Excluir/ })).toHaveCount(0)
})
