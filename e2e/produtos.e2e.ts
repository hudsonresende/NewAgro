/**
 * Produtos: lista agrupada com busca, ver e editar. Base do Salmo (os 39 insumos da aba Estoque).
 */
import { expect, test } from '@playwright/test'
import { comecarLimpo, comecarNaBaseDoSalmo, entrarComo, irPeloMenu } from './apoio'

async function abrirProdutos(page: import('@playwright/test').Page, isMobile: boolean) {
  if (isMobile) {
    await page.getByRole('link', { name: 'Mais' }).click()
    await page.getByRole('link', { name: 'Produtos' }).click()
  } else await irPeloMenu(page, 'Produtos')
}

test('Salmo vê os produtos da planilha por classe, busca, abre e edita', async ({ page, isMobile }) => {
  await comecarNaBaseDoSalmo(page)
  await abrirProdutos(page, isMobile)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Produtos')
  await expect(page.getByText('41 produtos')).toBeVisible()
  // grupos pela classe (aba Estoque): 6 fungicidas
  await expect(page.getByRole('region', { name: 'Fungicida' }).getByRole('link')).toHaveCount(6)

  // filtro por classe e busca por ingrediente ativo
  await page.getByLabel('Grupo').selectOption('Inseticida')
  await expect(page.getByRole('region')).toHaveCount(1)
  await page.getByLabel('Buscar produtos').fill('profenofós')
  await expect(page.getByRole('main').getByRole('link').filter({ hasNotText: /Voltar|Novo produto/ })).toHaveText([/Curyom/, /Polytrin/])

  // abre o Oberon: o que a planilha tem (B3:H3)
  await page.getByLabel('Grupo').selectOption('')
  await page.getByLabel('Buscar produtos').fill('oberon')
  await page.getByRole('link', { name: /Oberon/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Oberon')
  await expect(page.getByLabel('Classe')).toHaveValue('Acaricida')
  await expect(page.getByLabel('Ingrediente ativo')).toHaveValue('Espiromesifeno (240 g/L)')
  await expect(page.getByLabel('Formulação')).toHaveValue('SC')
  await expect(page.getByLabel(/^Dose usual/)).toHaveValue('0,5')

  // muda o preço e tenta sair sem salvar: pergunta
  await page.getByLabel(/^Preço médio/).fill('200')
  await page.getByRole('link', { name: 'Voltar' }).click()
  const dialogo = page.getByRole('alertdialog', { name: 'Sair sem salvar?' })
  await expect(dialogo).toBeVisible()
  await dialogo.getByRole('button', { name: 'Continuar editando' }).click()
  await expect(page.getByLabel(/^Preço médio/)).toHaveValue('200')

  // salva: a lista mostra o novo preço e sai sem perguntar
  await page.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(page.getByText('Produto salvo.').filter({ visible: true })).toBeVisible()
  await page.getByRole('link', { name: 'Voltar' }).click()
  await expect(dialogo).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Produtos')
  await expect(page.getByRole('main').getByText(/R\$\s200,00\/L/)).toBeVisible() // na linha (celular) ou na coluna Preço (PC)
})

test('técnico vê o produto só para leitura', async ({ page }) => {
  await comecarLimpo(page)
  await page.goto('/produtos/pr-ureia')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ureia')
  await expect(page.getByText('Só leitura')).toBeVisible()
  await expect(page.getByLabel('Nome')).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Salvar alterações' })).toHaveCount(0)
})

test('produto da plataforma: só o admin da plataforma edita', async ({ page }) => {
  await comecarLimpo(page)
  await page.goto('/produtos/pr-kcl')
  await entrarComo(page, 'Admin da plataforma')
  await expect(page.getByLabel('Nome')).toBeEnabled()
  await page.getByLabel(/^K₂O/).fill('58')
  await page.getByRole('button', { name: 'Salvar alterações' }).click()
  await page.getByRole('link', { name: 'Voltar' }).click()
  await expect(page.getByRole('main').getByText(/58% K₂O/)).toBeVisible() // na linha da lista (celular) ou na coluna Composição (PC)
})
