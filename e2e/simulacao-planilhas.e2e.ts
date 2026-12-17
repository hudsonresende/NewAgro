/**
 * Simulação: o técnico refaz no sistema o que as duas planilhas do Salmo fazem (recebidas em 17/12/2026),
 * digitando os mesmos laudos. Os números esperados são os que as planilhas calcularam.
 *
 * Dados que as planilhas não têm e o cadastro pede (fictícios, só para a simulação):
 * nome/município/UF do produtor, área, espaçamento e ano de plantio dos talhões.
 * Para manter o repositório sem dados pessoais, os produtores aparecem como "Produtor da planilha 1/2".
 */
import { expect, test, type Page } from '@playwright/test'
import { comecarLimpo, irPeloMenu, preencherCamada } from './apoio'

const PASTA = process.env.SIMULACAO_PRINTS
let passo = 0
async function foto(page: Page, nome: string, isMobile: boolean) {
  if (!PASTA || isMobile) return
  passo++
  await page.screenshot({ path: `${PASTA}/${String(passo).padStart(2, '0')}-${nome}.png`, fullPage: true })
}

async function novoProdutor(page: Page, nome: string) {
  await irPeloMenu(page, 'Produtores')
  await page.getByRole('link', { name: 'Novo produtor' }).click()
  await page.getByLabel('Nome').fill(nome)
  await page.getByLabel('Município').fill('Município fictício')
  await page.getByLabel('UF').fill('MG')
  await page.getByRole('button', { name: 'Salvar produtor' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(nome)
}

async function novaFazenda(page: Page, nome: string) {
  await page.getByLabel('Nova fazenda').fill(nome)
  await page.getByRole('button', { name: 'Adicionar fazenda' }).click()
  await expect(page.getByRole('heading', { name: nome })).toBeVisible()
}

async function novoTalhao(page: Page, nome: string, area: string, producao?: string) {
  await page.getByRole('link', { name: 'Talhão', exact: true }).click()
  await page.getByLabel('Nome do talhão').fill(nome)
  await page.getByLabel(/^Área/).fill(area)
  await page.getByLabel(/^Espaçamento entre linhas/).fill('3,5')
  await page.getByLabel(/^Espaçamento entre plantas/).fill('0,7')
  await page.getByLabel('Ano de plantio').fill('2015')
  if (producao) await page.getByLabel(/^Produtividade esperada/).fill(producao)
  await page.getByRole('button', { name: 'Salvar talhão' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(nome)
}

async function lancarLaudoSP(page: Page, valores: Record<string, string>) {
  await page.getByRole('link', { name: 'Nova análise' }).click()
  const modelo = page.getByLabel('Modelo do laudo')
  if ((await modelo.inputValue()) !== 'sp-mmolc-resina') await modelo.selectOption({ label: 'Padrão SP/IAC (mmolc, resina)' })
  return preencherCamada(page, '0–20', valores)
}

const linha = (page: Page, nome: RegExp) => page.getByRole('table').first().getByRole('row', { name: nome })

test.beforeEach(async ({ page }) => comecarLimpo(page))

test('planilha 1 "Recomendação de adubações": talhão 01, 40 sc/ha', async ({ page, isMobile }) => {
  await novoProdutor(page, 'Produtor da planilha 1')
  await novaFazenda(page, 'Propriedade da planilha 1')
  await novoTalhao(page, 'Café - Talhão 01', '10')
  await foto(page, 'p1-talhao-criado', isMobile)

  // Laudo como está na planilha (mmolc/dm³, P resina)
  const c1 = await lancarLaudoSP(page, { 'pH': '5,5', 'MO': '34', 'P resina': '47', 'K': '3,7', 'Ca': '99', 'Mg': '26', 'H': '30', 'Al': '1', 'S': '43', 'B': '0,38', 'Cu': '4,8', 'Fe': '41', 'Mn': '4,2', 'Zn': '3,8' })
  await expect(c1.getByText('128,7')).toBeVisible() // SB igual à planilha
  await foto(page, 'p1-laudo', isMobile)
  await page.getByRole('button', { name: 'Salvar e ver recomendação' }).click()

  await expect(page.getByLabel('Método')).toHaveValue('salmo-balanco')
  await page.getByLabel(/^Produção esperada nesta safra/).fill('40')
  // Planilha: calcário 0; N 276; P₂O₅ 26,4; K₂O 260
  await expect(linha(page, /Calcário/)).toContainText('0 t/ha')
  await expect(linha(page, /Nitrogênio/)).toContainText('276 kg N')
  await expect(linha(page, /Fósforo/)).toContainText('26,40 kg P₂O₅')
  await expect(linha(page, /Potássio/)).toContainText('260 kg K₂O')
  await foto(page, 'p1-recomendacao', isMobile)

  await page.getByRole('button', { name: /Gerar relatório do produtor/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Adubação do café')
  await foto(page, 'p1-relatorio', isMobile)
})

test('planilha 2 "Planejamento agronômico": 4 talhões, calagem e micronutrientes por talhão', async ({ page, isMobile }) => {
  await novoProdutor(page, 'Produtor da planilha 2')
  await novaFazenda(page, 'Propriedade da planilha 2')

  // Planilha: área em produção de 26 ha, sem divisão por talhão; aqui 6,5 ha cada (fictício). Produção esperada em branco, como na planilha.
  const talhoes: { nome: string; laudo: Record<string, string>; calcario: string; micros: [RegExp, string][] }[] = [
    { nome: 'Café - Terreiro', laudo: { 'pH': '5,5', 'MO': '28', 'P resina': '58', 'K': '2,1', 'Ca': '20', 'Mg': '7', 'H': '29', 'Al': '0', 'B': '0,3', 'Cu': '5,1', 'Fe': '35,4', 'Mn': '31,7', 'Zn': '6,8', 'S': '29,8' }, calcario: '1,74 t/ha', micros: [[/Boro/, '1 kg B/ha'], [/Manganês/, '0 kg Mn/ha']] },
    { nome: 'Café - Chegada', laudo: { 'pH': '5,3', 'MO': '34', 'P resina': '48', 'K': '2,2', 'Ca': '15', 'Mg': '5', 'H': '34', 'Al': '0', 'B': '0,4', 'Cu': '4', 'Fe': '31,7', 'Mn': '11', 'Zn': '5,9', 'S': '33,6' }, calcario: '2,28 t/ha', micros: [[/Boro/, '0,80 kg B/ha'], [/Manganês/, '28 kg Mn/ha']] },
    { nome: 'Café - Campinho', laudo: { 'pH': '5,3', 'MO': '41', 'P resina': '78', 'K': '1,1', 'Ca': '17', 'Mg': '6', 'H': '40', 'Al': '0', 'B': '0,2', 'Cu': '4,4', 'Fe': '25,6', 'Mn': '8,5', 'Zn': '13,1', 'S': '29,4' }, calcario: '2,40 t/ha', micros: [[/Boro/, '1,20 kg B/ha'], [/Manganês/, '33 kg Mn/ha']] },
    { nome: 'Café - Glória', laudo: { 'pH': '5,4', 'MO': '29', 'P resina': '47', 'K': '2,2', 'Ca': '17', 'Mg': '6', 'H': '28', 'Al': '0', 'B': '0,3', 'Cu': '2,5', 'Fe': '30,1', 'Mn': '17', 'Zn': '6', 'S': '38,6' }, calcario: '1,74 t/ha', micros: [[/Boro/, '1 kg B/ha'], [/Manganês/, '16 kg Mn/ha']] },
  ]

  for (const [i, t] of talhoes.entries()) {
    if (i > 0) {
      // do relatório (tela do produtor, fora do app) volta para o cadastro
      await page.getByRole('link', { name: 'Voltar' }).click()
      await irPeloMenu(page, 'Produtores')
      await page.getByRole('link', { name: /Produtor da planilha 2/ }).click()
    }
    await novoTalhao(page, t.nome, '6,5')
    await lancarLaudoSP(page, t.laudo)
    if (i === 0) await foto(page, 'p2-laudo-terreiro', isMobile)
    await page.getByRole('button', { name: 'Salvar e ver recomendação' }).click()
    await expect(linha(page, /Calcário/)).toContainText(t.calcario)
    for (const [nome, dose] of t.micros) await expect(linha(page, nome)).toContainText(dose)
    // Sem produção esperada (a planilha também está em branco): N, P e K ficam pendentes, com o motivo
    await expect(linha(page, /Nitrogênio/)).toContainText('a conferir')
    if (i === 0) await foto(page, 'p2-recomendacao-terreiro', isMobile)
    await page.getByRole('button', { name: /Gerar relatório do produtor/ }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Adubação do café')
  }

  // Total da safra na propriedade: calcário 6,5 × (1,74 + 2,28 + 2,40 + 1,74) = 53,04 t
  await page.getByRole('link', { name: 'Voltar' }).click()
  await irPeloMenu(page, 'Produtores')
  await page.getByRole('link', { name: /Produtor da planilha 2/ }).click()
  const compras = page.getByRole('region', { name: /Compras da safra/ })
  await expect(compras).toContainText('53,04 t')
  await foto(page, 'p2-total-safra', isMobile)
})
