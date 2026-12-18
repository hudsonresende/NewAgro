/**
 * Jornada, ajustes 5 e 6 (conhecimento/revisoes/jornada-2026-12-17.md): o plano guarda o planejado e o aplicado
 * separados, o estoque desconta o que foi feito, e a safra seguinte nasce da cópia da anterior.
 * Base do Salmo (plano do Valdir). Contas feitas à mão nos comentários; preços da aba Estoque da planilha.
 */
import { expect, test } from '@playwright/test'
import { comecarNaBaseDoSalmo, irPeloMenu } from './apoio'

test.beforeEach(async ({ page }) => {
  await comecarNaBaseDoSalmo(page)
  await irPeloMenu(page, 'Produtores')
  await page.getByRole('link', { name: 'Valdir Aparecido' }).click()
  await page.getByRole('link', { name: 'Plano da safra' }).click()
})

test('registrar aplicação diferente do planejado: o plano fica, a diferença aparece e o estoque desconta o feito', async ({ page }) => {
  const resumo = page.getByLabel('Resumo do plano')
  const estoque = page.getByRole('table', { name: 'Estoque' })
  const boro = estoque.getByRole('row', { name: /Stoller Boro/ })
  const celula = (n: number) => boro.getByRole('cell').nth(n)
  // Stoller Boro: 140 L no estoque; plano 2 L/ha nos 2 tratamentos de solo: (26 + 10) × 2 × 2 = 144 L; nada aplicado → comprar 4 L
  await expect(celula(1)).toHaveText('140 L')
  await expect(celula(2)).toHaveText('0 L')
  await expect(celula(4)).toHaveText('144 L')
  await expect(celula(5)).toHaveText('4 L')

  // 1° Trat. Solo na produção (26 ha): na hora, Stoller Boro a 1,5 L/ha e sem o Stoller Magnésio
  const op = page.getByRole('article', { name: /^1° Trat\. Solo .*Café - Terreiro/ })
  await op.getByRole('button', { name: 'Registrar aplicação' }).click()
  const folha = page.getByRole('dialog', { name: 'Registrar aplicação: 1° Trat. Solo' })
  // a folha abre com o planejado preenchido e mostra o estoque de cada produto
  await expect(folha.getByRole('group', { name: 'Produto 3' }).getByLabel(/^Dose/)).toHaveValue('2')
  await expect(folha.getByLabel('Estoque de Stoller Boro')).toHaveText('No galpão: 140 L · previsto no plano: 144 L')
  // nome de produto comprido não empurra a dose para fora da folha (celular)
  const dose = await folha.getByRole('group', { name: 'Produto 1' }).getByLabel(/^Dose/).boundingBox()
  const caixaFolha = await folha.boundingBox()
  expect(dose!.x + dose!.width).toBeLessThanOrEqual(caixaFolha!.x + caixaFolha!.width)
  await folha.getByRole('group', { name: 'Produto 3' }).getByLabel(/^Dose/).fill('1,5')
  await folha.getByRole('button', { name: 'Tirar produto 4' }).click()
  await folha.getByLabel('Observação (opcional)').fill('Magnésio ficou para a próxima')
  await folha.getByRole('button', { name: 'Confirmar aplicação' }).click()
  await expect(folha).toBeHidden()

  // Aplicado: Verdadero 26 × 209,61352 = 5.449,95; Prospera 5 × 26 × 36,29444 = 4.718,28; Boro 1,5 × 26 = 39 L × 28,69357 = 1.119,05 → R$ 11.287,28
  // Planejado: Boro 2 × 26 = 52 L × 28,69357 = 1.492,07 (em vez de 1.119,05) + Magnésio 52 L × 23,33214 = 1.213,27 → R$ 12.873,57
  await expect(op).toContainText('aplicada em')
  await expect(op).toContainText('diferente do planejado')
  await expect(op).toContainText('R$ 11.287,28')
  const diferencas = op.getByRole('note', { name: 'Diferenças do planejado' })
  await expect(diferencas).toContainText('R$ 12.873,57 planejados')
  await expect(diferencas).toContainText('Stoller Boro: dose de 2 para 1,5 L/ha')
  await expect(diferencas).toContainText('Stoller Magnésio planejado e não aplicado')
  await expect(diferencas).toContainText('Magnésio ficou para a próxima')
  // o planejado continua guardado
  await op.getByText('Ver o planejado').click()
  await expect(op.getByRole('table', { name: 'Planejado' })).toContainText('Stoller Magnésio')
  await expect(resumo).toContainText('9 de 24')
  await expect(resumo).toContainText('1 com mudança')
  await expect(resumo).toContainText('planejado: R$ 156.096,89')

  // Estoque: utilizado 1,5 × 26 = 39 L; disponível 140 − 39 = 101 L; previsto 10 × 2 + 26 × 2 + 10 × 2 = 92 L → nada a comprar
  await expect(celula(2)).toHaveText('39 L')
  await expect(celula(3)).toHaveText('101 L')
  await expect(celula(4)).toHaveText('92 L')
  await expect(celula(5)).toHaveText('–')

  // Plano para o produtor mostra o que foi feito e a diferença
  await page.getByRole('link', { name: 'Plano para o produtor' }).click()
  const noRelatorio = page.getByRole('note', { name: 'Diferente do planejado' })
  await expect(noRelatorio).toContainText('Stoller Boro: dose de 2 para 1,5 L/ha')
  await page.getByRole('link', { name: 'Voltar' }).click()

  // Desfazer pede confirmação e volta ao planejado
  await op.getByRole('button', { name: 'Desfazer aplicação' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Desfazer aplicação' }).click()
  await expect(op).toContainText('planejada')
  await expect(op).not.toContainText('diferente do planejado')
  await expect(celula(5)).toHaveText('4 L')
})

test('escolher a safra e copiar o plano da anterior', async ({ page }) => {
  const safras = page.getByRole('group', { name: 'Safra' })
  await expect(safras.getByRole('button', { name: /2026\/27/ })).toHaveAttribute('aria-pressed', 'true')
  await safras.getByRole('button', { name: '2027/28' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plano da safra 2027/28')
  await expect(page.getByText('Nenhuma operação planejada para 2027/28')).toBeVisible()
  await page.getByRole('button', { name: 'Copiar plano da safra 2026/27' }).click()

  // 24 operações, todas só planejadas, um ano depois; a primeira (pós colheita) em 01/08/2027
  await expect(page.getByRole('article')).toHaveCount(24)
  await expect(page.getByLabel('Resumo do plano')).toContainText('0 de 24')
  await expect(page.getByRole('article').first()).toHaveAccessibleName(/^Pós colheita · 01\/08\/2027/)
  await expect(page.getByText('aplicada em')).toHaveCount(0)

  // a safra atual continua igual
  await safras.getByRole('button', { name: /2026\/27/ }).click()
  await expect(page.getByLabel('Resumo do plano')).toContainText('8 de 24')
})
