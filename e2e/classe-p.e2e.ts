import { expect, test } from '@playwright/test'
import { comecarLimpo } from './apoio'

test.beforeEach(async ({ page }) => comecarLimpo(page))

test('classe de P sai do P-rem pela Tabela 4, e o técnico pode trocar', async ({ page }) => {
  // Análise a1: P 8 mg/dm³, P-rem 25 mg/L → faixa 19–30 (baixo de 6,1 a 8,5) = baixo; talhão com 35 sc/ha
  await page.goto('/talhoes/t1/recomendacao?analise=a1')
  const resumo = page.getByRole('table').first()
  const fosforo = resumo.getByRole('row', { name: /Fósforo/ })
  const classe = page.getByLabel(/Classe de P/)
  await expect(classe.locator('option').first()).toHaveText('Automática: baixo (pelo P-rem)')
  // Tabela de P₂O₅: 30–40 sc/ha × baixo = 40 kg/ha
  await expect(fosforo).toContainText('40 kg')
  await expect(fosforo).not.toContainText('a conferir')

  // De onde sai a classe
  await page.getByRole('heading', { name: 'Fósforo (P₂O₅)', level: 3 }).locator('xpath=following::button[1]').click()
  await expect(page.getByRole('button', { name: /Classe de P no solo/ })).toContainText('Baixo')

  // O técnico troca para médio: 30–40 sc/ha × médio = 25 kg/ha
  await classe.selectOption({ label: 'Médio' })
  await expect(fosforo).toContainText('25 kg')
  // e volta para a automática
  await classe.selectOption({ index: 0 })
  await expect(fosforo).toContainText('40 kg')
})
