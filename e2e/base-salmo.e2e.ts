/**
 * Base do Salmo: o app abre "do zero" com o caso das duas planilhas que ele enviou (17/12/2026),
 * já cadastrado. Números esperados: células das planilhas (arquivos do projeto, conhecimento/fontes/).
 */
import { expect, test } from '@playwright/test'
import { comecarNaBaseDoSalmo, irPeloMenu } from './apoio'

test.beforeEach(async ({ page }) => comecarNaBaseDoSalmo(page))

test('abre como o Salmo, só com os dois produtores das planilhas', async ({ page }) => {
  await expect(page.getByText(/Consultoria do Salmo · safra/)).toBeVisible()
  await irPeloMenu(page, 'Produtores')
  const lista = page.getByRole('main').getByRole('link').filter({ hasNotText: /Novo produtor|Voltar/ })
  await expect(lista).toHaveText([/^José Orlando/, /^Valdir/]) // no celular a linha também mostra a situação da safra
  // nada dos dados fictícios antigos
  await expect(page.getByText('João Exemplo')).toHaveCount(0)
})

test('José Orlando: o talhão 01 já tem o laudo e a recomendação bate com a planilha', async ({ page }) => {
  await irPeloMenu(page, 'Produtores')
  await page.getByRole('link', { name: 'José Orlando' }).click()
  await page.getByRole('link', { name: /Café - Talhão 01/ }).click()
  await page.getByRole('link', { name: 'Ver recomendação' }).click()
  await expect(page.getByLabel('Método')).toHaveValue('salmo-balanco')
  // 40 sc/ha no cadastro do talhão (C29). Planilha: calcário 0 (C30); N 276 (C32); P₂O₅ 26,4 (C33); K₂O 260 (C34)
  const linha = (nome: RegExp) => page.getByRole('table').first().getByRole('row', { name: nome })
  await expect(linha(/Calcário/)).toContainText('0 t/ha')
  await expect(linha(/Nitrogênio/)).toContainText('276 kg N')
  await expect(linha(/Fósforo/)).toContainText('26,40 kg P₂O₅')
  await expect(linha(/Potássio/)).toContainText('260 kg K₂O')
})

test('Valdir: recomendação da fazenda com os 4 laudos e o plano da safra da planilha', async ({ page }) => {
  await irPeloMenu(page, 'Produtores')
  await page.getByRole('link', { name: 'Valdir' }).click()
  // 4 talhões do laudo (6,5 ha cada, a conferir) + 10 ha esqueletados
  await expect(page.getByRole('link', { name: /Café - (Terreiro|Chegada|Campinho|Glória)/ })).toHaveCount(4)
  await expect(page.getByRole('link', { name: /Esqueletada/ })).toContainText('sem análise')

  await page.getByRole('link', { name: 'Recomendação da fazenda' }).click()
  const tabela = page.getByRole('table', { name: 'Recomendação por talhão' })
  // Calcário por talhão (aba "Análise e recomendação de solo", AH5:AH8)
  for (const [talhao, calcario] of [['Terreiro', '1,74'], ['Chegada', '2,28'], ['Campinho', '2,40'], ['Glória', '1,74']])
    await expect(tabela.getByRole('row', { name: new RegExp(`Café - ${talhao}`) })).toContainText(calcario)

  await page.getByRole('link', { name: 'Voltar' }).click()
  await page.getByRole('link', { name: 'Plano da safra' }).click()
  const resumo = page.getByLabel('Resumo do plano')
  // 24 operações do "P. A. - Planejado"; as 8 de ago a dez estão na aba "Planejamento agronômico" (o realizado), que soma R$ 56.841,84
  await expect(resumo).toContainText('8 de 24')
  await expect(resumo).toContainText('R$ 56.841,84 já aplicados')
  // Plano inteiro: Σ dose × área × % × preço médio das 124 linhas = R$ 156.096,89
  await expect(resumo).toContainText('R$ 156.096,89')
  // Estoque: Oberon 36,5 L; usado 18 L (J3); 18,5 L no galpão (K3)
  const oberon = page.getByRole('table', { name: 'Estoque' }).getByRole('row', { name: /Oberon/ })
  await expect(oberon).toContainText('36,5 L')
  await expect(oberon).toContainText('18,5 L')
})
