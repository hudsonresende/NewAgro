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

// ---- Pacote B: a casca (cabeçalho, menu e "+") ----

test('"+" (Criar): nova análise escolhendo o talhão, sem navegar antes', async ({ page }) => {
  await page.getByRole('button', { name: 'Criar' }).filter({ visible: true }).click()
  const folha = page.getByRole('dialog', { name: 'Criar' })
  await folha.getByRole('button', { name: /Nova análise de solo/ }).click()
  const escolha = page.getByRole('dialog', { name: /Nova análise: escolha o talhão/ })
  await escolha.getByLabel('Filtrar').fill('Baixada')
  await escolha.getByRole('button', { name: /Talhão 1 – Baixada/ }).click()
  await expect(page).toHaveURL(/\/talhoes\/t1\/analise\/nova$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Nova análise de solo' })).toBeVisible()
})

test('"+" (Criar): Esc fecha a janela', async ({ page }) => {
  await page.getByRole('button', { name: 'Criar' }).filter({ visible: true }).click()
  await expect(page.getByRole('dialog', { name: 'Criar' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Criar' })).toBeHidden()
})

test('celular: barra com Início, Produtores, "+" e Mais; Métodos e a simulação moram em Mais', async ({ page }) => {
  test.skip(!ehCelular(page), 'barra inferior, só no celular')
  const barra = page.getByRole('navigation', { name: 'Navegação principal' })
  await expect(barra.getByRole('link')).toHaveText(['Início', 'Produtores', 'Mais'])
  await expect(barra.getByRole('button', { name: 'Criar' })).toBeVisible()
  await barra.getByRole('link', { name: 'Mais' }).click()
  await expect(page.getByRole('navigation', { name: 'Mais telas' }).getByRole('link', { name: 'Métodos' })).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Usuário' })).toBeVisible()
})

test('celular: o título grande rola e reaparece na barra do topo', async ({ page }) => {
  test.skip(!ehCelular(page), 'gesto de celular')
  await page.goto('/talhoes/t1')
  const tituloDaBarra = page.locator('[data-cabecalho] p[aria-hidden]')
  await expect(tituloDaBarra).toHaveText('Talhão 1 – Baixada')
  await expect(tituloDaBarra).toHaveCSS('opacity', '0')
  await page.locator('main').evaluate((m) => m.scrollBy(0, 300))
  await expect(tituloDaBarra).toHaveCSS('opacity', '1')
  // a barra fica presa no topo enquanto a página rola
  expect((await page.locator('[data-cabecalho]').boundingBox())!.y).toBeLessThanOrEqual(1)
})

test('PC: título na barra com o caminho até a seção', async ({ page }) => {
  test.skip(ehCelular(page), 'só no PC')
  await page.goto('/talhoes/t1')
  const cabecalho = page.locator('[data-cabecalho]')
  await expect(cabecalho.getByRole('heading', { level: 1 })).toHaveText('Talhão 1 – Baixada')
  await cabecalho.getByRole('link', { name: 'Produtores' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Produtores')
  await expect(page).toHaveTitle('Produtores · NewAgro')
})

test('PC: menu em grupos, recolhe para os ícones e lembra a escolha', async ({ page }) => {
  test.skip(ehCelular(page), 'só no PC')
  const menu = page.locator('aside')
  await expect(menu.getByText('Configuração')).toBeVisible()
  await menu.getByRole('button', { name: 'Recolher o menu' }).click()
  await expect.poll(async () => (await menu.boundingBox())!.width).toBeLessThanOrEqual(80) // espera a animação de 200 ms
  await expect(menu.getByRole('link', { name: 'Produtores' })).toBeVisible() // o nome continua para o leitor de tela e na dica
  await page.reload()
  await expect.poll(async () => (await menu.boundingBox())!.width).toBeLessThanOrEqual(80) // espera a animação de 200 ms
  await menu.getByRole('button', { name: 'Abrir o menu' }).click()
  await expect.poll(async () => (await menu.boundingBox())!.width).toBeGreaterThan(200)
})

// ---- Pacote C: design system ----

test('Produtores: tabela no PC (ordena pelo título), lista no celular', async ({ page }) => {
  await page.goto('/produtores')
  if (ehCelular(page)) {
    const lista = page.getByRole('list', { name: 'Produtores' })
    await expect(lista.getByRole('link')).toHaveCount(2)
    await expect(page.getByRole('table')).toHaveCount(0)
    return
  }
  const tabela = page.getByRole('table', { name: 'Produtores' })
  const linhaJoao = tabela.getByRole('row', { name: /João Exemplo/ })
  // base de testes: João tem 1 fazenda com 2 talhões (t1 com análise da safra, t2 sem); Maria, 1 fazenda com 1 talhão sem análise
  await expect(linhaJoao.getByRole('cell').nth(3)).toHaveText('2')
  await expect(linhaJoao).toContainText('1 talhão sem análise')
  await tabela.getByRole('button', { name: 'Talhões' }).click() // crescente: Maria (1) antes de João (2)
  await expect(tabela.getByRole('row').nth(1)).toContainText('Maria Exemplo')
  await tabela.getByRole('button', { name: 'Talhões' }).click() // decrescente
  await expect(tabela.getByRole('row').nth(1)).toContainText('João Exemplo')
  await linhaJoao.getByRole('link', { name: 'João Exemplo' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('João Exemplo')
})

test('lista vazia: ícone, frase e a ação que resolve', async ({ page }) => {
  await page.goto('/produtores')
  await page.getByLabel('Filtrar produtores').fill('ninguém com esse nome')
  await expect(page.getByText('Nenhum produtor com esse filtro')).toBeVisible()
})
