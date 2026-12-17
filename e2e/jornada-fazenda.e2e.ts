/**
 * Jornada da fazenda como o Salmo trabalha (revisão de 17/12/2026, ajustes 1 a 4):
 * talhão criado direto no laudo (só nome, área e fase), recomendação em tabela com uma linha por talhão
 * e a produção de cada um (aba "Análise e recomendação de solo" da planilha 2), produtos recolhidos
 * abaixo do resultado e um relatório só da fazenda, com um envio no WhatsApp.
 * Laudos do Terreiro e da Chegada (planilha 2); áreas fictícias. Contas feitas à mão nos comentários.
 */
import { expect, test } from '@playwright/test'
import { comecarLimpo, irPeloMenu } from './apoio'

const LAUDOS: [string, Record<string, string>][] = [
  ['Café - Terreiro', { 'P resina': '58', 'K': '2,1', 'Ca': '20', 'Mg': '7', 'H': '29', 'Al': '0', 'B': '0,3', 'Cu': '5,1', 'Mn': '31,7', 'Zn': '6,8' }],
  ['Café - Chegada', { 'P resina': '48', 'K': '2,2', 'Ca': '15', 'Mg': '5', 'H': '34', 'Al': '0', 'B': '0,4', 'Cu': '4', 'Mn': '11', 'Zn': '5,9' }],
]
const rotulo = (r: string) => new RegExp(`^${r.replace(/[+()]/g, '\\$&')}( \\(|$)`)

test.beforeEach(async ({ page }) => comecarLimpo(page))

test('laudo com talhão rápido, recomendação por talhão e relatório único da fazenda', async ({ page }) => {
  await irPeloMenu(page, 'Produtores')
  await page.getByRole('link', { name: 'Novo produtor' }).click()
  await page.getByLabel('Nome').fill('Produtor da jornada')
  await page.getByLabel('Município').fill('Município fictício')
  await page.getByLabel('UF').fill('MG')
  await page.getByRole('button', { name: 'Salvar produtor' }).click()
  await page.getByLabel('Nova fazenda').fill('Sítio da jornada')
  await page.getByRole('button', { name: 'Adicionar fazenda' }).click()

  // Laudo da fazenda sem nenhum talhão cadastrado: os talhões nascem no próprio laudo
  await page.getByRole('link', { name: 'Laudo da fazenda' }).click()
  await expect(page.getByText('Nenhum talhão nesta fazenda')).toBeVisible()
  const novo = page.getByRole('group', { name: 'Adicionar talhão' })
  await novo.getByRole('button', { name: 'Adicionar talhão' }).click()
  await expect(novo.getByRole('alert')).toHaveText('Informe o nome do talhão.')
  for (const [nome] of LAUDOS) {
    await novo.getByLabel('Novo talhão').fill(nome)
    await novo.getByLabel(/^Área/).fill('6,5')
    await novo.getByRole('button', { name: 'Adicionar talhão' }).click()
    await expect(page.getByRole('group', { name: `Amostra ${nome}` })).toBeVisible()
  }

  const modelo = page.getByLabel('Modelo do laudo')
  if ((await modelo.inputValue()) !== 'sp-mmolc-resina') await modelo.selectOption({ label: 'Padrão SP/IAC (mmolc, resina)' })
  for (const [nome, valores] of LAUDOS) {
    const grupo = page.getByRole('group', { name: `Amostra ${nome}` })
    for (const [r, v] of Object.entries(valores)) await grupo.getByLabel(rotulo(r)).fill(v)
  }
  await page.getByRole('button', { name: 'Salvar laudo e ver recomendação' }).click()

  // Recomendação da fazenda: abre por talhão, uma linha por talhão
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Recomendação da fazenda · Sítio da jornada')
  await expect(page.getByRole('button', { name: 'Por talhão' })).toHaveAttribute('aria-pressed', 'true')
  const tabela = page.getByRole('table', { name: 'Recomendação por talhão' })
  const terreiro = tabela.getByRole('row', { name: /Café - Terreiro/ })
  const chegada = tabela.getByRole('row', { name: /Café - Chegada/ })
  // Sem produção esperada, N fica a conferir; o calcário já sai do laudo (planilha 2: 1,74 e 2,28 t/ha)
  await expect(terreiro).toContainText('a conferir')
  await expect(terreiro).toContainText('1,74')
  await expect(chegada).toContainText('2,28')

  // Cada talhão com a sua produção, digitada na própria linha
  await page.getByLabel('Produção esperada Café - Terreiro').fill('40')
  await page.getByLabel('Produção esperada Café - Chegada').fill('30')
  // Terreiro 40 sc/ha: N 40 × 6,9 = 276; P₂O₅ 40 × 0,66 = 26,40; K₂O (3 − 2,1) × 94,231 + 40 × 6,5 = 344,81
  await expect(terreiro).toContainText('276')
  await expect(terreiro).toContainText('26,40')
  await expect(terreiro).toContainText('344,81')
  // Chegada 30 sc/ha: N 207; P₂O₅ 19,80; K₂O (3 − 2,2) × 94,231 + 30 × 6,5 = 270,38
  await expect(chegada).toContainText('207')
  await expect(chegada).toContainText('19,80')
  await expect(chegada).toContainText('270,38')

  // Prévia do que comprar, antes de salvar: calcário 6,5 × (1,74 + 2,28) = 26,13 t
  // Ureia (45% N): Terreiro 276 ÷ 0,45 = 613 kg/ha × 6,5 = 3.985 kg; Chegada 207 ÷ 0,45 = 460 × 6,5 = 2.990 kg → 6.975 kg
  const previa = page.getByRole('region', { name: /Compras da safra/ })
  await expect(previa).toContainText('26,13 t')
  await expect(previa).toContainText('6.975 kg')

  // Produtos recolhidos abaixo do resultado, mostrando o que está escolhido
  await expect(page.getByText('Converter em produto')).toBeVisible()
  await expect(page.getByLabel('Produto para N')).toBeHidden()
  await expect(page.getByLabel('Converter em produto')).toContainText('Ureia')

  // Memória de cálculo de cada talhão
  await page.getByText('De onde sai cada número · Café - Terreiro').click()
  const contas = page.locator('details', { hasText: 'De onde sai cada número · Café - Terreiro' })
  await contas.getByRole('button', { name: 'De onde sai esse número' }).nth(1).click() // o segundo cartão é o do N
  await expect(contas).toContainText('613 kg/ha de Ureia')
  await expect(contas.getByText('Quanto de Ureia')).toBeVisible()

  // Um relatório só para a fazenda
  await page.getByRole('button', { name: 'Gerar relatório da fazenda' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Adubação do café · Sítio da jornada')
  await expect(page.getByText('Produtor da jornada · 2 talhões · 13 ha')).toBeVisible()
  await expect(page.getByRole('region', { name: /Compras da safra/ })).toContainText('6.975 kg')
  const resumo = page.getByRole('region', { name: 'Resumo por talhão' })
  await expect(resumo.getByRole('row', { name: /Café - Terreiro/ })).toContainText('276')
  await expect(resumo.getByRole('row', { name: /Café - Chegada/ })).toContainText('207')
  // Talhão sem espaçamento: o produto vai em kg/ha (sem g por planta)
  const secaoTerreiro = page.getByRole('region', { name: 'Talhão Café - Terreiro' })
  await expect(secaoTerreiro).toContainText('produção esperada 40 sc/ha')
  await expect(secaoTerreiro).toContainText('613 kg/ha')
  await expect(secaoTerreiro).not.toContainText('g por planta')

  // Um envio no WhatsApp com o link da fazenda
  await page.evaluate(() => {
    ;(window as unknown as { abertos: string[] }).abertos = []
    window.open = (url?: string | URL) => {
      ;(window as unknown as { abertos: string[] }).abertos.push(String(url))
      return null
    }
  })
  await page.getByRole('button', { name: 'Enviar no WhatsApp' }).click()
  await expect(page.getByRole('button', { name: 'Reenviar no WhatsApp' })).toBeVisible()
  const abertos = await page.evaluate(() => (window as unknown as { abertos: string[] }).abertos)
  expect(abertos).toHaveLength(1)
  expect(decodeURIComponent(abertos[0])).toContain('com 2 talhões')
  expect(decodeURIComponent(abertos[0])).toContain('/f/')

  // De volta ao produtor: relatório da fazenda acessível e nada pendente de envio
  await page.getByRole('link', { name: 'Voltar' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Produtor da jornada')
  await expect(page.getByRole('link', { name: 'Relatório da fazenda' })).toBeVisible()
  await irPeloMenu(page, 'Início')
  await expect(page.getByText('Nenhum relatório esperando envio.')).toBeVisible()
})

test('celular: na recomendação do talhão, o resultado aparece antes dos produtos', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'só no celular')
  await page.goto('/talhoes/t1/recomendacao?analise=a1')
  const resultado = page.getByRole('heading', { name: 'O que aplicar' })
  await expect(resultado).toBeInViewport()
  const caixaResultado = await resultado.boundingBox()
  const caixaProdutos = await page.getByText('Converter em produto').boundingBox()
  expect(caixaResultado!.y).toBeLessThan(caixaProdutos!.y)
})
