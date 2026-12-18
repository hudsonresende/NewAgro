import { expect, test } from '@playwright/test'
import { comecarLimpo, irPeloMenu, preencherCamada } from './apoio'

test.beforeEach(async ({ page }) => comecarLimpo(page))

test('técnico vai do início ao relatório do produtor', async ({ page }) => {
  await irPeloMenu(page, 'Produtores')
  await page.getByRole('link', { name: /João Exemplo/ }).click()
  await page.getByRole('link', { name: /Talhão 1 – Baixada/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Talhão 1 – Baixada')

  await page.getByRole('link', { name: 'Nova análise' }).click()
  const c1 = await preencherCamada(page, '0–20', { 'pH': '5,1', 'P Mehlich-1': '6', 'K': '90', 'Ca': '1,8', 'Mg': '0,5', 'Al': '0,4', 'H+Al': '4,5' })
  // Índices calculados enquanto digita (conferidos à mão: SB = 1,8 + 0,5 + 90/391)
  await expect(c1.getByText('2,53')).toBeVisible()
  await expect(c1.getByText('7,03')).toBeVisible()
  await expect(c1.getByText('36,0')).toBeVisible()
  await preencherCamada(page, '20–40', { 'K': '40', 'Ca': '0,3', 'Mg': '0,1', 'Al': '0,7', 'H+Al': '5' })

  await page.getByRole('button', { name: 'Salvar e ver recomendação' }).click()
  await expect(page).toHaveURL(/recomendacao\?analise=/)

  const resumo = page.getByRole('table').first()
  await expect(resumo.getByRole('row', { name: /Calcário/ })).toContainText('0,84 t/ha')
  await expect(resumo.getByRole('row', { name: /Gesso/ })).toContainText('0,21 t/ha')
  await expect(resumo.getByRole('row', { name: /Nitrogênio/ })).toContainText('a conferir')

  await page.getByLabel(/N na folha/).fill('28')
  await page.getByLabel(/Classe de P/).selectOption({ label: 'Médio' })
  await expect(resumo.getByRole('row', { name: /Nitrogênio/ })).toContainText('220 kg N/ha/ano')
  await expect(resumo.getByRole('row', { name: /Nitrogênio/ })).toContainText('489 kg/ha de Ureia')
  await expect(resumo.getByRole('row', { name: /Fósforo/ })).toContainText('25 kg')
  // K 90 mg/dm³ (classe 60–120) e 35 sc/ha → 225 kg K₂O (Tabela 3, Embrapa Café 2022); KCl 60%: 225 ÷ 0,6 = 375 kg/ha
  await expect(resumo.getByRole('row', { name: /Potássio/ })).toContainText('225 kg K₂O/ha/ano')
  await expect(resumo.getByRole('row', { name: /Potássio/ })).not.toContainText('a conferir')

  // De onde sai o número
  await page.getByRole('button', { name: /De onde sai esse número/ }).first().click()
  await page.getByRole('button', { name: /Necessidade de calagem/ }).click()
  await expect(page.getByText('NC = T × (V₂ − V₁) ÷ 100 × (100 ÷ PRNT) × p')).toBeVisible()

  await page.getByRole('button', { name: /Gerar relatório do produtor/ }).click()
  await expect(page).toHaveURL(/\/r\//)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Adubação do café')
  await expect(page.getByText('120 g por planta')).toBeVisible()
  // KCl: 375 kg/ha × 1000 ÷ 4.082 plantas/ha = 91,9 → 92 g por planta; 375 × 4,5 ha = 1.687,5 → 1.688 kg no talhão
  await expect(page.getByText('92 g por planta')).toBeVisible()
  await expect(page.getByText(/1\.688 kg no talhão/)).toBeVisible()
  await page.getByRole('button', { name: /Por que essa quantidade/ }).first().click()
  await expect(page.getByText('Necessidade de calagem (NC)')).toBeVisible()

  await page.getByRole('link', { name: 'Voltar' }).click()
  await expect(page.getByRole('link', { name: /Relatório de .* não enviado/ })).toBeVisible()
})

test('o relatório continua disponível depois de recarregar a página', async ({ page }) => {
  await page.goto('/talhoes/t1/recomendacao?analise=a1')
  await page.getByRole('button', { name: /Gerar relatório do produtor/ }).click()
  await expect(page).toHaveURL(/\/r\//)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Adubação do café')
})

test('campo numérico aceita vírgula e ponto', async ({ page }) => {
  await page.goto('/talhoes/t1/analise/nova')
  const ca = page.getByLabel(/^Ca \(/).first()
  await ca.pressSequentially('1,8')
  await expect(ca).toHaveValue('1,8')
  await ca.fill('')
  await ca.pressSequentially('2.5')
  await expect(ca).toHaveValue('2.5')
  await ca.pressSequentially('x')
  await expect(ca).toHaveValue('2.5')
})

test('a barra de ação não cobre os campos e fica visível ao rolar', async ({ page }) => {
  await page.goto('/talhoes/t1/analise/nova')
  const botao = page.getByRole('button', { name: 'Salvar e ver recomendação' })
  await expect(botao).toBeInViewport()
  const caixaBotao = (await botao.boundingBox())!
  const ultimoCampo = page.getByLabel(/^Argila/).last()
  await ultimoCampo.scrollIntoViewIfNeeded()
  const caixaCampo = (await ultimoCampo.boundingBox())!
  await expect(botao).toBeInViewport()
  const caixaBotaoDepois = (await botao.boundingBox())!
  expect(caixaCampo.y + caixaCampo.height <= caixaBotaoDepois.y || caixaCampo.y >= caixaBotaoDepois.y + caixaBotaoDepois.height).toBeTruthy()
  expect(caixaBotao.height).toBeGreaterThan(40)
})

test('fazenda mostra quanto comprar na safra, somando os talhões', async ({ page }) => {
  await page.goto('/talhoes/t1/recomendacao?analise=a1')
  await page.getByLabel(/N na folha/).fill('28')
  await page.getByRole('button', { name: /Gerar relatório do produtor/ }).click()
  await expect(page).toHaveURL(/\/r\//)

  await page.goto('/produtores/p1')
  const compras = page.getByRole('region', { name: /Compras da safra/ })
  // Talhão 1 (4,5 ha): ureia 489 kg/ha × 4,5 = 2.200,5 ≈ 2.201 kg; calcário 0,68 × 4,5 = 3,06 t; gesso 0,17 × 4,5 = 0,77 t
  await expect(compras.getByText('Ureia')).toBeVisible()
  await expect(compras).toContainText('2.201 kg')
  await expect(compras).toContainText('3,06 t')
  await expect(compras).toContainText('0,77 t')
  await expect(compras.getByRole('note')).toContainText('falta recomendação em Talhão 2 – Encosta')
  // abre o detalhe por talhão
  await compras.getByText('Calcário').click()
  await expect(compras.getByRole('group').filter({ hasText: 'Calcário' }).getByText('Talhão 1 – Baixada')).toBeVisible()
})
