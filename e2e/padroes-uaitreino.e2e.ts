/**
 * Padrões de layout trazidos do UaiTreino (pacote A da comparação de 18/12):
 * - o PC começa em 1024 px: tablet em pé (768–1023 px) recebe o layout de celular;
 * - largura do conteúdo por tipo de tela (leitura até 720 px, larga até 1200 px);
 * - no celular, campos com 16 px (o iPhone não dá zoom) e botões com 44 px de altura;
 * - edição: o Salvar nasce apagado e acende quando algo muda; Ctrl/⌘ + Enter salva no PC.
 */
import { expect, test, type Page } from '@playwright/test'
import { comecarLimpo } from './apoio'

test.beforeEach(async ({ page }) => comecarLimpo(page))

const ehCelular = (page: Page) => (page.viewportSize()?.width ?? 1280) < 1024

test('tablet em pé (900 px) usa o layout de celular; 1024 px já é PC', async ({ page }) => {
  test.skip(ehCelular(page), 'só no projeto PC, que pode mudar a janela')
  await page.setViewportSize({ width: 900, height: 1200 })
  await expect(page.getByRole('link', { name: 'Mais', exact: true })).toBeVisible()
  await expect(page.locator('aside')).toBeHidden()
  await page.setViewportSize({ width: 1024, height: 800 })
  await expect(page.locator('aside')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Mais', exact: true })).toBeHidden()
})

test('largura do conteúdo: formulário em coluna de leitura, lista em coluna larga', async ({ page }) => {
  test.skip(ehCelular(page), 'no celular as colunas são a tela toda')
  await page.setViewportSize({ width: 1600, height: 900 })
  const conteudo = page.locator('[data-largura-tela]')
  await page.goto('/produtores/novo')
  await expect(page.getByRole('heading', { level: 1, name: 'Novo produtor' })).toBeVisible()
  expect((await conteudo.boundingBox())!.width).toBeLessThanOrEqual(720)
  await page.goto('/produtores')
  await expect(page.getByRole('heading', { level: 1, name: 'Produtores' })).toBeVisible()
  const larga = (await conteudo.boundingBox())!.width
  expect(larga).toBeGreaterThan(1100) // 1600 − 240 do menu = 1360 de espaço; a coluna larga para em 1200
  expect(larga).toBeLessThanOrEqual(1200)
})

test('celular: campos com 16 px e botões com pelo menos 44 px de altura', async ({ page }) => {
  test.skip(!ehCelular(page), 'regra de toque, só no celular')
  await page.goto('/produtores/novo')
  const campo = page.getByLabel('Nome')
  await expect(campo).toBeVisible()
  const fonte = await campo.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  expect(fonte).toBeGreaterThanOrEqual(16)
  expect((await campo.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  expect((await page.getByRole('button', { name: 'Salvar produtor' }).boundingBox())!.height).toBeGreaterThanOrEqual(44)
  expect((await page.getByRole('link', { name: 'Voltar' }).boundingBox())!.height).toBeGreaterThanOrEqual(44)
})

test('editar produtor: Salvar apagado até mudar algo; cadastro novo nasce aceso', async ({ page }) => {
  await page.goto('/produtores/novo')
  await expect(page.getByRole('button', { name: 'Salvar produtor' })).toBeEnabled()

  await page.goto('/produtores/p1/editar')
  const salvar = page.getByRole('button', { name: 'Salvar produtor' })
  await expect(salvar).toBeDisabled()
  const municipio = page.getByLabel('Município')
  const antes = await municipio.inputValue()
  await municipio.fill(antes + ' Novo')
  await expect(salvar).toBeEnabled()
  await municipio.fill(antes) // voltou ao que estava: nada a salvar
  await expect(salvar).toBeDisabled()
})

test('PC: Ctrl + Enter salva a tela (botão marcado como salvar)', async ({ page }) => {
  test.skip(ehCelular(page), 'atalho de teclado, só no PC')
  await page.goto('/talhoes/t1/editar')
  const nome = page.getByLabel('Nome do talhão')
  await nome.fill('Talhão do atalho')
  await nome.press('Control+Enter')
  await expect(page).toHaveURL(/\/talhoes\/t1$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Talhão do atalho')
})
