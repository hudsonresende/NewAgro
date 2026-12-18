/**
 * Plano da safra (planilha "Planejamento agronômico" do Salmo): cadastro de insumos com classe, dose e preço,
 * operações com vários produtos, duplicar para outro estágio, execução, estoque, custos e plano para o produtor.
 * Produtos, doses e preços fictícios; contas feitas à mão nos comentários.
 */
import { expect, test, type Page } from '@playwright/test'
import { comecarLimpo, entrarComo, irPeloMenu } from './apoio'

const PASTA = process.env.SIMULACAO_PRINTS
async function foto(page: Page, nome: string, isMobile: boolean) {
  if (PASTA && !isMobile) await page.screenshot({ path: `${PASTA}/${nome}.png`, fullPage: true })
}

async function cadastrarInsumo(page: Page, nome: string, classe: string, dose: string, preco: string, extra: { ia?: string; form?: string } = {}) {
  await page.getByRole('link', { name: 'Novo produto' }).click()
  await page.getByLabel('Tipo').selectOption({ label: 'Insumo (defensivo, foliar, adjuvante…)' })
  await page.getByLabel('Nome').fill(nome)
  await page.getByLabel('Classe').selectOption(classe)
  if (extra.ia) await page.getByLabel('Ingrediente ativo').fill(extra.ia)
  if (extra.form) await page.getByLabel('Formulação').selectOption(extra.form)
  await page.getByLabel(/^Dose usual/).fill(dose)
  await page.getByLabel(/^Preço médio/).fill(preco)
  await page.getByRole('button', { name: 'Adicionar produto' }).click()
  await expect(page.getByText(nome, { exact: true })).toBeVisible()
}

async function novoTalhao(page: Page, nome: string, area: string, fase: string) {
  await page.getByRole('link', { name: 'Talhão', exact: true }).first().click()
  await page.getByLabel('Nome do talhão').fill(nome)
  await page.getByLabel(/^Área/).fill(area)
  await page.getByLabel(/^Espaçamento entre linhas/).fill('3,5')
  await page.getByLabel(/^Espaçamento entre plantas/).fill('0,7')
  await page.getByLabel('Ano de plantio').fill('2015')
  await page.getByLabel('Fase').selectOption({ label: fase })
  await page.getByRole('button', { name: 'Salvar talhão' }).click()
  await page.getByRole('link', { name: 'Produtor do plano' }).click()
}

test.beforeEach(async ({ page }) => comecarLimpo(page))

test('plano da safra: operações, estoque, custos e plano para o produtor', async ({ page, isMobile }) => {
  // Insumos da empresa (o admin cadastra): adjuvante 0,15 L/ha a R$ 60; fungicida SC 0,5 L/ha a R$ 200; foliar 5 L/ha a R$ 30
  await page.goto('/produtos')
  await entrarComo(page, 'Admin da plataforma')
  await cadastrarInsumo(page, 'Adjuvante teste', 'Adjuvante', '0,15', '60')
  await cadastrarInsumo(page, 'Fungicida teste', 'Fungicida', '0,5', '200', { ia: 'Ingrediente de teste', form: 'SC' })
  await cadastrarInsumo(page, 'Foliar teste', 'Fert. Foliar', '5', '30')
  await expect(page.getByText('receituário')).toHaveCount(1) // só o fungicida

  // Produtor com 26 ha em produção e 10 ha esqueletados, como a planilha
  await page.goto('/')
  await irPeloMenu(page, 'Produtores')
  await page.getByRole('link', { name: 'Novo produtor' }).click()
  await page.getByLabel('Nome').fill('Produtor do plano')
  await page.getByLabel('Município').fill('Município fictício')
  await page.getByLabel('UF').fill('MG')
  await page.getByRole('button', { name: 'Salvar produtor' }).click()
  await page.getByLabel('Nova fazenda').fill('Fazenda do plano')
  await page.getByRole('button', { name: 'Adicionar fazenda' }).click()
  await novoTalhao(page, 'Café produção', '26', 'Produção')
  await novoTalhao(page, 'Café esqueletado', '10', 'Esqueletada')

  await page.getByRole('link', { name: 'Plano da safra' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Plano da safra')
  const form = page.getByRole('group', { name: 'Operação' })

  // Validação
  await form.getByRole('button', { name: 'Salvar operação' }).click()
  await expect(form.getByRole('alert')).toContainText('Escolha ao menos um talhão.')

  // Pós colheita na produção: três produtos; a dose vem do cadastro
  await form.getByLabel('Operação', { exact: true }).fill('Pós colheita')
  await form.getByLabel('Data sugerida').fill('2026-08-01')
  await form.getByRole('button', { name: 'Todos em produção' }).click()
  const item = (n: number) => form.getByRole('group', { name: `Produto ${n}` })
  await item(1).getByRole('combobox', { name: 'Produto', exact: true }).selectOption({ label: 'Adjuvante teste (Adjuvante)' })
  await expect(item(1).getByLabel(/^Dose/)).toHaveValue('0,15')
  await form.getByRole('button', { name: 'Adicionar produto' }).click()
  await item(2).getByRole('combobox', { name: 'Produto', exact: true }).selectOption({ label: 'Fungicida teste (Fungicida)' })
  await form.getByRole('button', { name: 'Adicionar produto' }).click()
  await item(3).getByRole('combobox', { name: 'Produto', exact: true }).selectOption({ label: 'Foliar teste (Fert. Foliar)' })
  await form.getByRole('button', { name: 'Salvar operação' }).click()

  // 26 ha: 0,15 × 26 = 3,9 L × 60 = 234; 0,5 × 26 = 13 L × 200 = 2.600; 5 × 26 = 130 L × 30 = 3.900 → R$ 6.734
  const opProducao = page.getByRole('article', { name: /Pós colheita .* Café produção/ })
  await expect(opProducao).toContainText('R$ 6.734,00')
  await expect(opProducao).toContainText('13 L')
  await expect(opProducao).toContainText('receituário')
  await expect(page.getByRole('note', { name: 'Receituário agronômico' })).toBeVisible()
  // Ordem no tanque: adjuvante (especiais), fungicida SC (suspensões), foliar (fertilizantes foliares)
  await opProducao.getByText('Ordem de mistura no tanque').click()
  const ordem = opProducao.getByRole('list', { name: 'Ordem de mistura' }).getByRole('listitem')
  await expect(ordem.nth(1)).toContainText('Adjuvante teste')
  await expect(ordem.nth(2)).toContainText('Fungicida teste')
  await expect(ordem.nth(3)).toContainText('Foliar teste')

  // Duplicar para o esqueletado, sem o foliar: 10 ha × (9 + 100) = R$ 1.090
  await opProducao.getByRole('button', { name: 'Duplicar para outros talhões' }).click()
  await expect(form.getByLabel('Operação', { exact: true })).toHaveValue('Pós colheita')
  await form.getByRole('button', { name: 'Todos em esqueletada' }).click()
  await form.getByRole('button', { name: 'Tirar produto 3' }).click()
  await form.getByRole('button', { name: 'Salvar operação' }).click()
  await expect(page.getByRole('article', { name: /Pós colheita .* Café esqueletado/ })).toContainText('R$ 1.090,00')

  // Resumo: 6.734 + 1.090 = R$ 7.824; ÷ 36 ha = R$ 217,33/ha
  const resumo = page.getByLabel('Resumo do plano')
  await expect(resumo).toContainText('R$ 7.824,00')
  await expect(resumo).toContainText('R$ 217,33/ha')

  // Estoque: chegaram 15 L de fungicida; previsto 13 + 5 = 18 L → comprar 3 L. Adjuvante: comprar 3,9 + 1,5 = 5,4 L
  const entrada = page.getByRole('group', { name: 'Entrada no estoque' })
  await entrada.getByLabel('Produto que chegou').selectOption({ label: 'Fungicida teste (Fungicida)' })
  await entrada.getByLabel(/^Quantidade/).fill('15')
  await entrada.getByRole('button', { name: 'Lançar entrada' }).click()
  const estoque = page.getByRole('table', { name: 'Estoque' })
  await expect(estoque.getByRole('row', { name: /Fungicida teste/ })).toContainText('3 L')
  await expect(estoque.getByRole('row', { name: /Adjuvante teste/ })).toContainText('5,4 L')

  // Execução: aplicada como planejada → utilizado 13 L; disponível 15 − 13 = 2 L; previsto 5 L (falta o esqueletado)
  await opProducao.getByRole('button', { name: 'Registrar aplicação' }).click()
  await page.getByRole('dialog', { name: /Registrar aplicação/ }).getByRole('button', { name: 'Confirmar aplicação' }).click()
  await expect(opProducao).toContainText('aplicada em')
  await expect(opProducao).not.toContainText('diferente do planejado')
  await expect(resumo).toContainText('1 de 2')
  const linhaFung = estoque.getByRole('row', { name: /Fungicida teste/ })
  await expect(linhaFung.getByRole('cell').nth(2)).toHaveText('13 L')
  await expect(linhaFung.getByRole('cell').nth(3)).toHaveText('2 L')
  await expect(linhaFung.getByRole('cell').nth(4)).toHaveText('5 L')

  // Custo por talhão: produção 6.734 ÷ 26 = 259/ha; esqueletado 1.090 ÷ 10 = 109/ha
  const porTalhao = page.getByRole('table', { name: 'Custo por talhão' })
  await expect(porTalhao.getByRole('row', { name: /Café produção/ })).toContainText('R$ 259,00')
  await expect(porTalhao.getByRole('row', { name: /Café esqueletado/ })).toContainText('R$ 109,00')
  await foto(page, 'plano-1-safra', isMobile)

  // Editar: muda a % da área da operação do esqueletado para 50% → 5 ha → R$ 545
  const opEsq = page.getByRole('article', { name: /Pós colheita .* Café esqueletado/ })
  await opEsq.getByRole('button', { name: 'Editar o planejado' }).click()
  await form.getByLabel(/^% da área/).fill('50')
  await form.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(opEsq).toContainText('R$ 545,00')
  await expect(opEsq).toContainText('50% da área')

  // Plano para o produtor: sem preços, com ordem de mistura e aviso de receituário
  await page.getByRole('link', { name: 'Plano para o produtor' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Plano da safra')
  await expect(page.getByText('Produtor do plano')).toBeVisible()
  await expect(page.getByRole('region', { name: /Pós colheita/ }).first()).toContainText('Ingrediente de teste')
  await expect(page.getByText('R$')).toHaveCount(0)
  await expect(page.getByRole('note')).toContainText('receituário agronômico')
  await foto(page, 'plano-2-produtor', isMobile)

  // Excluir operação
  await page.getByRole('link', { name: 'Voltar' }).click()
  await page.getByRole('button', { name: 'Excluir Pós colheita' }).last().click()
  // pede confirmação; "Manter" não apaga
  const confirmar = page.getByRole('alertdialog', { name: 'Excluir a operação "Pós colheita"?' })
  await confirmar.getByRole('button', { name: 'Manter' }).click()
  await expect(page.getByRole('article')).toHaveCount(2)
  await page.getByRole('button', { name: 'Excluir Pós colheita' }).last().click()
  await confirmar.getByRole('button', { name: 'Excluir operação' }).click()
  await expect(page.getByRole('article')).toHaveCount(1)
})
