import { expect, test } from '@playwright/test'
import { comecarLimpo, entrarComo } from './apoio'

test.beforeEach(async ({ page }) => comecarLimpo(page))

test('admin copia a 5ª Aproximação, edita e usa a cópia na recomendação', async ({ page }) => {
  await entrarComo(page, 'Admin da plataforma')
  await page.goto('/metodos')
  await entrarComo(page, 'Admin da plataforma')
  await page.getByRole('button', { name: 'Copiar' }).first().click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Editar método')

  await page.getByLabel('Nome do método').fill('Método da Consultoria')
  await page.getByLabel(/^V% alvo/).fill('70')
  await page.getByLabel(/^Percentual de cada parcela/).fill('50, 30, 30')
  await page.getByRole('button', { name: 'Salvar método' }).click()
  await expect(page.getByRole('alert')).toContainText('As parcelas somam 110%')
  await page.getByLabel(/^Percentual de cada parcela/).fill('50, 50')
  // preenche a tabela de K₂O sem marcar números reais: tira o "a conferir" e vê a validação
  await page.getByLabel('Tabela a conferir').nth(2).uncheck()
  await page.getByRole('button', { name: 'Salvar método' }).click()
  await expect(page.getByRole('alert')).toContainText('células vazias')
  await page.getByLabel('Tabela a conferir').nth(2).check()
  await page.getByRole('button', { name: 'Salvar método' }).click()
  await expect(page.getByText('Método salvo.').filter({ visible: true })).toBeVisible()

  await page.goto('/metodos')
  await expect(page.getByText('Método da Consultoria')).toBeVisible()
  // o oficial continua intacto
  await page.getByRole('link', { name: 'Ver' }).first().click()
  await expect(page.getByText(/V% alvo 60%/)).toBeVisible()

  await page.goto('/talhoes/t1/recomendacao?analise=a1')
  const calcario = page.getByRole('table').first().getByRole('row', { name: /Calcário/ })
  await expect(calcario).toContainText('0,68 t/ha')
  await page.getByLabel('Método').selectOption({ label: 'Método da Consultoria' })
  // V% 70: NC = 7,1174 × (70 − 40,99)/100 × 0,5 = 1,03
  await expect(calcario).toContainText('1,03 t/ha')
  await expect(page.getByText(/50% \+ 50%/)).toBeVisible()
})

test('técnico vê métodos mas não copia; não vê produtos no menu de cadastro', async ({ page }) => {
  await page.goto('/metodos')
  await expect(page.getByRole('button', { name: 'Copiar' })).toHaveCount(0)
  await page.goto('/produtos')
  await expect(page.getByRole('button', { name: 'Adicionar produto' })).toHaveCount(0)
})

test('admin cadastra produto de fósforo e ele converte a dose de P', async ({ page }) => {
  await entrarComo(page, 'Admin da plataforma')
  await page.goto('/produtos')
  await entrarComo(page, 'Admin da plataforma')
  await page.getByRole('button', { name: 'Adicionar produto' }).click()
  await expect(page.getByRole('alert')).toContainText('Informe o nome do produto.')
  await page.getByLabel('Nome').fill('Fosfatado de teste')
  await page.getByLabel(/^P₂O₅/).fill('20')
  await page.getByRole('button', { name: 'Adicionar produto' }).click()
  await expect(page.getByText('20% P₂O₅')).toBeVisible()

  await page.goto('/talhoes/t1/recomendacao?analise=a1')
  await page.getByLabel(/Classe de P/).selectOption({ label: 'Baixo' })
  await page.getByLabel('Produto para P₂O₅').selectOption({ label: 'Fosfatado de teste (20%)' })
  // 40 kg P₂O₅ ÷ 20% = 200 kg/ha
  await expect(page.getByRole('table').first().getByRole('row', { name: /Fósforo/ })).toContainText('200 kg/ha de Fosfatado de teste')
})

test('menu "Mais" no celular dá acesso às outras áreas', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'só no celular')
  await page.getByRole('link', { name: 'Mais' }).click()
  await expect(page.getByRole('link', { name: 'Produtos' })).toBeVisible()
  await page.getByRole('link', { name: 'Componentes' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Componentes')
})
