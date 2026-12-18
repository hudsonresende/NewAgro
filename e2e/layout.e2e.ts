/**
 * Disposição padrão das telas (PC e celular):
 * - a barra com a ação principal (Salvar…) fica sempre no rodapé da tela, nunca no meio, mesmo em formulário curto;
 * - no PC os botões da barra ficam à direita; no celular ocupam a largura, logo acima do menu inferior;
 * - o resumo do método lista uma regra por linha (Calagem, Gessagem, Parcelamento), com as faixas de V% separadas.
 */
import { expect, test, type Page } from '@playwright/test'
import { comecarLimpo } from './apoio'

test.beforeEach(async ({ page }) => comecarLimpo(page))

const ehCelular = (page: Page) => (page.viewportSize()?.width ?? 1280) < 768

/** Confere que a barra está colada no rodapé (PC) ou logo acima do menu inferior (celular), e onde fica o botão. */
async function conferirBarraNoRodape(page: Page, botao: string) {
  const vp = page.viewportSize()!
  const barra = page.locator('[data-barra-acoes]')
  await expect(barra).toBeVisible()
  const caixa = (await barra.boundingBox())!
  if (ehCelular(page)) {
    const menu = (await page.getByRole('navigation', { name: 'Navegação principal' }).boundingBox())!
    // a barra termina onde começa o menu inferior (tolerância de 2 px pela borda)
    expect(Math.abs(caixa.y + caixa.height - menu.y)).toBeLessThanOrEqual(2)
  } else {
    expect(Math.abs(caixa.y + caixa.height - vp.height)).toBeLessThanOrEqual(1)
  }
  const b = (await page.getByRole('button', { name: botao }).boundingBox())!
  if (ehCelular(page)) {
    expect(b.width).toBeGreaterThan(vp.width * 0.8) // botão na largura toda, ao alcance do polegar
  } else {
    expect(b.x + b.width).toBeGreaterThan(vp.width * 0.75) // botão à direita, não no meio da tela
  }
}

test('formulário curto (editar talhão): botão Salvar no rodapé, não no meio da tela', async ({ page }) => {
  await page.goto('/talhoes/t1/editar')
  await expect(page.getByRole('heading', { level: 1, name: 'Editar talhão' })).toBeVisible()
  await conferirBarraNoRodape(page, 'Salvar talhão')
  // plantas por hectare aparece como campo calculado, alinhado aos outros
  await page.getByLabel(/^Espaçamento entre linhas/).fill('3,5')
  await page.getByLabel(/^Espaçamento entre plantas/).fill('0,7')
  await expect(page.locator('output', { hasText: '4.082' })).toBeVisible() // 10.000 ÷ (3,5 × 0,7) = 4.081,6 → 4.082
})

test('formulário longo (nova análise): barra de ações visível sem rolar a tela', async ({ page }) => {
  await page.goto('/talhoes/t1/analise/nova')
  await expect(page.getByRole('heading', { level: 1, name: 'Nova análise de solo' })).toBeVisible()
  await conferirBarraNoRodape(page, 'Salvar e ver recomendação')
  await expect(page.getByRole('button', { name: 'Salvar e ver recomendação' })).toBeInViewport()
})

test('novo produtor: barra no rodapé', async ({ page }) => {
  await page.goto('/produtores/novo')
  await conferirBarraNoRodape(page, 'Salvar produtor')
})

test('método do Salmo: uma regra por linha e faixas de V% pela CTC separadas', async ({ page }) => {
  await page.goto('/metodos/salmo-balanco')
  const regras = page.locator('dl').first()
  await expect(regras.locator('dt')).toHaveText(['Calagem', 'Gessagem (20–40 cm)', 'Parcelamento'])
  // faixas da planilha do Salmo: T < 5: 85%; 5 ≤ T < 6: 80%; 6 ≤ T < 7: 75%; 7 ≤ T ≤ 10: 70%; T ≥ 10: 60%
  const faixas = page.getByRole('list', { name: 'V% alvo por faixa de CTC' }).getByRole('listitem')
  await expect(faixas).toHaveText(['T < 5: 85%', '5 ≤ T < 6: 80%', '6 ≤ T < 7: 75%', '7 ≤ T ≤ 10: 70%', 'T ≥ 10: 60%'])
  // Gessagem fica na própria linha, abaixo da calagem (não ao lado, como antes)
  const calagem = (await regras.locator('dd').nth(0).boundingBox())!
  const gessagem = (await regras.locator('dd').nth(1).boundingBox())!
  expect(gessagem.y).toBeGreaterThanOrEqual(calagem.y + calagem.height)
})
