import { expect, test } from '@playwright/test'
import { comecarLimpo, entrarComo, preencherCamada } from './apoio'

test.beforeEach(async ({ page }) => comecarLimpo(page))

test('laudo SP/IAC (mmolc, resina) vai direto para o método do Salmo e bate com a planilha', async ({ page }) => {
  await page.goto('/talhoes/t1/analise/nova')
  await page.getByLabel('Modelo do laudo').selectOption({ label: 'Padrão SP/IAC (mmolc, resina)' })
  // Talhão 01 da planilha "Recomendação de adubações"
  const c1 = await preencherCamada(page, '0–20', { 'P resina': '47', 'K': '3,7', 'Ca': '99', 'Mg': '26', 'H': '30', 'Al': '1', 'B': '0,38', 'Mn': '4,2', 'Zn': '3,8', 'Cu': '4,8' })
  // SB = 3,7 + 99 + 26 = 128,7 mmolc; T = (30 + 1) + 128,7 = 159,7 mmolc
  await expect(c1.getByText('128,7')).toBeVisible()
  await expect(c1.getByText('159,7')).toBeVisible()
  await expect(c1.getByText('SB e T em mmolc/dm³ · H+Al = H + Al')).toBeVisible()

  await page.getByRole('button', { name: 'Salvar e ver recomendação' }).click()
  await expect(page.getByLabel('Método')).toHaveValue('salmo-balanco')
  // o método não usa PRNT nem profundidade, e N e P não dependem de folha ou classe
  await expect(page.getByLabel(/^PRNT/)).toHaveCount(0)
  await expect(page.getByLabel('Aplicação do calcário')).toHaveCount(0)
  await expect(page.getByLabel(/N na folha/)).toHaveCount(0)

  await page.getByLabel(/^Produção esperada nesta safra/).fill('40')
  const resumo = page.getByRole('table').first()
  await expect(resumo.getByRole('row', { name: /Calcário/ })).toContainText('0 t/ha')
  await expect(resumo.getByRole('row', { name: /Nitrogênio/ })).toContainText('276') // 40 × 6,9
  await expect(resumo.getByRole('row', { name: /Fósforo/ })).toContainText('26,4') // 0 + 40 × 0,66
  await expect(resumo.getByRole('row', { name: /Potássio/ })).toContainText('260') // 0 + 40 × 6,5
  await expect(resumo.getByRole('row', { name: /Manganês/ })).toContainText('41,6') // (25 − 4,2) × 2
  await expect(resumo.getByRole('row', { name: /Gesso/ })).toHaveCount(0)

  // memória de cálculo do potássio mostra as duas partes
  await page.getByRole('button', { name: /De onde sai esse número/ }).nth(3).click()
  await expect(page.getByText('Repor o que a lavoura exporta e usa para crescer').first()).toBeVisible()

  // o modelo de laudo escolhido fica lembrado
  await page.goto('/talhoes/t1/analise/nova')
  await expect(page.getByLabel('Modelo do laudo')).toHaveValue('sp-mmolc-resina')
})

test('V% alvo muda com a CTC: Terreiro (CTC 58,1 mmolc) pede 80% e 1,74 t/ha', async ({ page }) => {
  await page.goto('/talhoes/t1/analise/nova')
  await page.getByLabel('Modelo do laudo').selectOption({ label: 'Padrão SP/IAC (mmolc, resina)' })
  await preencherCamada(page, '0–20', { 'P resina': '58', 'K': '2,1', 'Ca': '20', 'Mg': '7', 'H': '29', 'Al': '0', 'B': '0,3' })
  await page.getByRole('button', { name: 'Salvar e ver recomendação' }).click()
  const resumo = page.getByRole('table').first()
  // 5,81 cmolc × (80 − 50,09) ÷ 100 = 1,74
  await expect(resumo.getByRole('row', { name: /Calcário/ })).toContainText('1,74 t/ha')
  await expect(resumo.getByRole('row', { name: /Boro/ })).toContainText('1 kg B/ha') // (0,8 − 0,3) × 2
  await page.getByRole('button', { name: /De onde sai esse número/ }).first().click()
  await expect(page.getByText('V% desejado para esta CTC')).toBeVisible()
  // sem produção esperada nesta safra, N fica pendente com o motivo
  await page.getByLabel(/^Produção esperada nesta safra/).fill('')
  await expect(resumo.getByRole('row', { name: /Nitrogênio/ })).toContainText('a conferir')
})

test('admin copia o método do Salmo, muda o N por saca e a recomendação acompanha', async ({ page }) => {
  await entrarComo(page, 'Admin da plataforma')
  await page.goto('/metodos')
  await entrarComo(page, 'Admin da plataforma')
  // a tela do método mostra a regra de balanço
  await page.getByRole('link', { name: 'Ver' }).nth(1).click()
  await expect(page.getByText('dose = máx(0, alvo − teor) × fator + produção × (kg/sc produção + kg/sc vegetação)')).toBeVisible()
  await expect(page.getByText('o método não recomenda gesso')).toBeVisible()
  await page.goto('/metodos')
  await entrarComo(page, 'Admin da plataforma')
  await page.getByRole('button', { name: 'Copiar' }).nth(1).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Editar método')
  await page.getByLabel('Nome do método').fill('Salmo ajustado')
  await page.getByRole('region', { name: 'Balanço de Nitrogênio (N)' }).getByLabel('kg/sc produção').fill('3')
  await page.getByRole('button', { name: 'Salvar método' }).click()
  await expect(page.getByText('Método salvo.').filter({ visible: true })).toBeVisible()

  await page.goto('/talhoes/t1/recomendacao?analise=a1')
  await page.getByLabel('Método').selectOption({ label: 'Salmo ajustado' })
  // Talhão 1 tem 35 sc/ha no cadastro: 35 × (3 + 4) = 245
  await expect(page.getByRole('table').first().getByRole('row', { name: /Nitrogênio/ })).toContainText('245')
})
