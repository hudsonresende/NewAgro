/**
 * O que a planilha do Salmo fazia e o sistema passou a fazer (17/12/2026):
 * laudo com várias amostras numa tela, recomendação pela média da propriedade, saturação na CTC e relações,
 * carbono e P total no laudo, estágio "Esqueletada" e produto para micronutrientes e fósforo.
 * Laudos: os 4 talhões da planilha 2. Áreas, espaçamento e produtos de teste são fictícios.
 */
import { expect, test, type Page } from '@playwright/test'
import { comecarLimpo, entrarComo, irPeloMenu } from './apoio'

const AMOSTRAS: [string, Record<string, string>][] = [
  ['Café - Terreiro', { 'P resina': '58', 'K': '2,1', 'Ca': '20', 'Mg': '7', 'H': '29', 'Al': '0', 'B': '0,3', 'Cu': '5,1', 'Mn': '31,7', 'Zn': '6,8', 'Carbono': '16', 'P total': '1500' }],
  ['Café - Chegada', { 'P resina': '48', 'K': '2,2', 'Ca': '15', 'Mg': '5', 'H': '34', 'Al': '0', 'B': '0,4', 'Cu': '4', 'Mn': '11', 'Zn': '5,9' }],
  ['Café - Campinho', { 'P resina': '78', 'K': '1,1', 'Ca': '17', 'Mg': '6', 'H': '40', 'Al': '0', 'B': '0,2', 'Cu': '4,4', 'Mn': '8,5', 'Zn': '13,1' }],
  ['Café - Glória', { 'P resina': '47', 'K': '2,2', 'Ca': '17', 'Mg': '6', 'H': '28', 'Al': '0', 'B': '0,3', 'Cu': '2,5', 'Mn': '17', 'Zn': '6' }],
]

const PASTA = process.env.SIMULACAO_PRINTS
async function foto(page: Page, nome: string, isMobile: boolean) {
  if (PASTA && !isMobile) await page.screenshot({ path: `${PASTA}/${nome}.png`, fullPage: true })
}

const rotulo = (r: string) => new RegExp(`^${r.replace(/[+()]/g, '\\$&')}( \\(|$)`)

async function novoTalhao(page: Page, nome: string, fase?: string) {
  await page.getByRole('link', { name: 'Talhão', exact: true }).first().click()
  await page.getByLabel('Nome do talhão').fill(nome)
  await page.getByLabel(/^Área/).fill('6,5')
  await page.getByLabel(/^Espaçamento entre linhas/).fill('3,5')
  await page.getByLabel(/^Espaçamento entre plantas/).fill('0,7')
  await page.getByLabel('Ano de plantio').fill('2015')
  if (fase) await page.getByLabel('Fase').selectOption({ label: fase })
  await page.getByRole('button', { name: 'Salvar talhão' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(nome)
  await page.getByRole('link', { name: 'Produtor da média' }).click()
}

async function cadastrarProdutosDeTeste(page: Page) {
  await page.goto('/produtos')
  await entrarComo(page, 'Admin da plataforma')
  await page.getByRole('link', { name: 'Novo produto' }).click()
  await page.getByLabel('Nome').fill('Fonte de B teste')
  await page.getByLabel(/^B \(/).fill('10')
  await page.getByRole('button', { name: 'Adicionar produto' }).click()
  await expect(page.getByText('10% B', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Novo produto' }).click()
  await page.getByLabel('Nome').fill('Fonte de P teste')
  await page.getByLabel(/^P₂O₅/).fill('20')
  await page.getByRole('button', { name: 'Adicionar produto' }).click()
  await expect(page.getByText('20% P₂O₅', { exact: true })).toBeVisible()
}

test.beforeEach(async ({ page }) => comecarLimpo(page))

test('laudo da fazenda com 4 amostras e recomendação pela média, como a planilha 1', async ({ page, isMobile }) => {
  await cadastrarProdutosDeTeste(page)
  await page.goto('/')
  await irPeloMenu(page, 'Produtores')
  await page.getByRole('link', { name: 'Novo produtor' }).click()
  await page.getByLabel('Nome').fill('Produtor da média')
  await page.getByLabel('Município').fill('Município fictício')
  await page.getByLabel('UF').fill('MG')
  await page.getByRole('button', { name: 'Salvar produtor' }).click()
  await page.getByLabel('Nova fazenda').fill('Fazenda da média')
  await page.getByRole('button', { name: 'Adicionar fazenda' }).click()
  for (const [nome] of AMOSTRAS) await novoTalhao(page, nome)
  await novoTalhao(page, 'Café - Esqueletada', 'Esqueletada')
  await expect(page.getByRole('link', { name: /Café - Esqueletada/ })).toContainText('Esqueletada')

  // Um laudo, várias amostras: uma linha por talhão
  await page.getByRole('link', { name: 'Laudo da fazenda' }).click()
  const modelo = page.getByLabel('Modelo do laudo')
  if ((await modelo.inputValue()) !== 'sp-mmolc-resina') await modelo.selectOption({ label: 'Padrão SP/IAC (mmolc, resina)' })
  await page.getByLabel('Laboratório (opcional)').fill('Laboratório fictício')
  for (const [nome, valores] of AMOSTRAS) {
    const grupo = page.getByRole('group', { name: `Amostra ${nome}` })
    for (const [r, v] of Object.entries(valores)) await grupo.getByLabel(rotulo(r)).fill(v)
  }
  // Terreiro: SB 29,1; T = 29,1 + 29 + 0 = 58,1 mmolc; V = 50,1%
  await expect(page.getByRole('group', { name: 'Amostra Café - Terreiro' })).toContainText('T 58,1 · V 50,1%')
  await foto(page, 'lacunas-1-laudo-da-fazenda', isMobile)
  await page.getByRole('button', { name: 'Salvar laudo e ver recomendação' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Recomendação da fazenda · Fazenda da média')
  // A recomendação abre por talhão (planilha 2); a média da planilha 1 é uma opção
  await page.getByRole('button', { name: 'Média da propriedade' }).click()
  await expect(page.getByLabel('Método')).toHaveValue('salmo-balanco')
  await expect(page.getByText('Laudo médio (4 amostras)')).toBeVisible()
  await expect(page.getByText(/fora da recomendação\): Café - Esqueletada/)).toBeVisible()
  // K médio 1,9 mmolc; T médio 57,9 mmolc → K na CTC = 1,9 ÷ 57,9 = 3,3%
  await expect(page.getByRole('definition').first()).toHaveText('3,3%')

  await page.getByLabel(/^Produção esperada nesta safra/).fill('30')
  await page.getByText('Converter em produto').click()
  await page.getByLabel('Produto para P₂O₅').selectOption({ label: 'Fonte de P teste (20%)' })
  await page.getByLabel('Produto para B').selectOption({ label: 'Fonte de B teste (10%)' })
  const linha = (n: RegExp) => page.getByRole('table').getByRole('row', { name: n })
  // Calcário = (1,74 + 2,28 + 2,40 + 1,74) ÷ 4 = 2,04 t/ha; 26 ha → 53,04 t
  await expect(linha(/Calcário/)).toContainText('2,04 t/ha')
  await expect(linha(/Calcário/)).toContainText('53,04 t')
  await expect(linha(/Nitrogênio/)).toContainText('207 kg N') // 30 × 6,9
  await expect(linha(/Potássio/)).toContainText('298,65 kg K₂O') // (3 − 1,9) × 94,231 + 30 × 6,5
  await expect(linha(/Fósforo/)).toContainText('99 kg/ha de Fonte de P teste') // 19,8 ÷ 20%
  await expect(linha(/Boro/)).toContainText('10 kg/ha de Fonte de B teste') // 1 ÷ 10%
  await expect(linha(/Boro/)).toContainText('260 kg') // 10 × 26 ha

  await foto(page, 'lacunas-2-media-da-fazenda', isMobile)
  // De onde sai o calcário: a NC de cada amostra e a média
  await page.getByRole('button', { name: /De onde sai/ }).first().click() // o primeiro cartão é o do calcário
  await expect(page.getByText('Calcário da propriedade (média das amostras)')).toBeVisible()

  // Grava a média em cada talhão e abre o relatório da fazenda; o total da safra soma os 4 talhões
  await page.getByRole('button', { name: 'Usar a média em todos os talhões' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Adubação do café · Fazenda da média')
  const compras = page.getByRole('region', { name: /Compras da safra/ })
  await expect(compras).toContainText('53,04 t') // 4 × 2,04 × 6,5
  await expect(compras).toContainText('11.960 kg') // ureia: 207 ÷ 45% = 460 kg/ha × 6,5 × 4
  await expect(compras).toContainText('12.948 kg') // KCl: 298,65 ÷ 60% = 498 kg/ha × 6,5 = 3.237 × 4
  await expect(compras).toContainText('2.576 kg') // fonte de P: 99 × 6,5 = 644 × 4
  await expect(compras).toContainText('260 kg') // fonte de B: 10 × 6,5 = 65 × 4
  await expect(compras.getByRole('note')).toContainText('Café - Esqueletada')
  await expect(page.getByText(/dose única da propriedade \(média de 4 amostras\)/).first()).toBeVisible()
  await page.getByRole('link', { name: 'Voltar' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Produtor da média')

  // No talhão: saturação na CTC, relações e os dados extras do laudo
  await page.getByRole('link', { name: /Café - Terreiro/ }).click()
  const sat = page.getByRole('definition')
  await expect(page.getByLabel('Saturação na CTC e relações')).toContainText('Ca/Mg')
  await expect(sat.nth(5)).toHaveText('2,9') // Ca/Mg = 20 ÷ 7 = 2,86
  await expect(page.getByLabel('Outros dados do laudo')).toContainText('Carbono 16,00 g/dm³')
  await expect(page.getByLabel('Outros dados do laudo')).toContainText('P total 1.500,00 mg/dm³')

  await foto(page, 'lacunas-3-talhao-saturacao', isMobile)
  // O relatório do talhão avisa que a dose é a da média
  await page.getByRole('link', { name: /Relatório de/ }).click()
  await expect(page.getByText(/Dose única da propriedade: média de 4 amostras/)).toBeVisible()
})

test('talhão esqueletado avisa que a dose está a conferir', async ({ page }) => {
  await irPeloMenu(page, 'Produtores')
  await page.getByRole('link', { name: 'Novo produtor' }).click()
  await page.getByLabel('Nome').fill('Produtor da média')
  await page.getByLabel('Município').fill('Município fictício')
  await page.getByLabel('UF').fill('MG')
  await page.getByRole('button', { name: 'Salvar produtor' }).click()
  await page.getByLabel('Nova fazenda').fill('Fazenda da média')
  await page.getByRole('button', { name: 'Adicionar fazenda' }).click()
  await novoTalhao(page, 'Café - Esqueletada', 'Esqueletada')
  await page.getByRole('link', { name: /Café - Esqueletada/ }).click()
  await page.getByRole('link', { name: 'Nova análise' }).click()
  const c = page.getByRole('group', { name: 'Camada 0–20 cm' })
  // A tela da análise já mostra a saturação na CTC enquanto digita
  await c.getByLabel(/^Ca \(/).fill('2')
  await c.getByLabel(/^Mg \(/).fill('1')
  await expect(c.getByLabel('Saturação na CTC e relações')).toContainText('2,0') // Ca/Mg
  await page.getByRole('button', { name: 'Salvar e ver recomendação' }).click()
  await expect(page.getByRole('note', { name: 'Talhão esqueletado' })).toContainText('O método ainda não diz como a dose muda')
})
