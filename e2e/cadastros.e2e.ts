import { expect, test } from '@playwright/test'
import { comecarLimpo, entrarComo, irPeloMenu, preencherCamada } from './apoio'

test.beforeEach(async ({ page }) => comecarLimpo(page))

test('cadastra produtor, fazenda e talhão e chega à recomendação', async ({ page }) => {
  await irPeloMenu(page, 'Produtores')
  await page.getByRole('link', { name: 'Novo produtor' }).click()

  // validação
  await page.getByRole('button', { name: 'Salvar produtor' }).click()
  await expect(page.getByText('Informe o nome (mínimo 3 letras).')).toBeVisible()
  await expect(page.getByText('Use a sigla com 2 letras (ex.: MG).')).toBeVisible()

  await page.getByLabel('Nome').fill('Ana Teste')
  await page.getByLabel('Telefone (WhatsApp)').fill('(00) 90000-9999')
  await page.getByLabel('Município').fill('Cidade Teste')
  await page.getByLabel('UF').fill('mg')
  await page.getByRole('button', { name: 'Salvar produtor' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ana Teste')
  await expect(page.getByText('Cidade Teste/MG')).toBeVisible()
  await expect(page.getByText('Nenhuma fazenda cadastrada')).toBeVisible()

  await page.getByLabel('Nova fazenda').fill('Sítio Teste')
  await page.getByRole('button', { name: 'Adicionar fazenda' }).click()
  await expect(page.getByRole('heading', { name: 'Sítio Teste' })).toBeVisible()

  await page.getByRole('link', { name: 'Talhão' }).click()
  await page.getByRole('button', { name: 'Salvar talhão' }).click()
  await expect(page.getByText('Corrija os campos marcados.').filter({ visible: true })).toBeVisible()
  await expect(page.getByText('Em produção, informe a produtividade esperada.')).toBeVisible()

  await page.getByLabel('Nome do talhão').fill('Talhão Novo')
  await page.getByLabel(/^Área/).fill('2,5')
  await page.getByLabel(/^Espaçamento entre linhas/).fill('3,5')
  await page.getByLabel(/^Espaçamento entre plantas/).fill('0,7')
  await expect(page.getByText('4.082')).toBeVisible() // plantas/ha calculado na hora
  await page.getByLabel('Ano de plantio').fill('2018')
  await page.getByLabel(/^Produtividade esperada/).fill('35')
  await page.getByRole('button', { name: 'Salvar talhão' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Talhão Novo')

  await page.getByRole('link', { name: 'Nova análise' }).click()
  await preencherCamada(page, '0–20', { K: '78,2', Ca: '2', Mg: '0,6', Al: '0,3', 'H+Al': '4,2' })
  await page.getByRole('button', { name: 'Salvar e ver recomendação' }).click()
  // V% = 40 → NC = 7 × (60 − 40)/100 × 0,5 = 0,70 t/ha
  await expect(page.getByRole('table').first().getByRole('row', { name: /Calcário/ })).toContainText('0,70 t/ha')

  // tudo continua lá depois de recarregar
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Talhão Novo')
})

test('técnico B não vê o produtor cadastrado pelo técnico A', async ({ page }) => {
  await page.goto('/produtores/novo')
  await page.getByLabel('Nome').fill('Produtor do A')
  await page.getByLabel('Município').fill('Cidade')
  await page.getByLabel('UF').fill('MG')
  await page.getByRole('button', { name: 'Salvar produtor' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Produtor do A')

  await entrarComo(page, 'Técnico B')
  await irPeloMenu(page, 'Produtores')
  await expect(page.getByRole('link', { name: /Produtor do A/ })).toHaveCount(0)
})

test('filtro de produtores', async ({ page }) => {
  await page.goto('/produtores')
  await page.getByLabel('Filtrar produtores').fill('maria')
  await expect(page.locator('main a[href^="/produtores/p"]')).toHaveCount(1)
  await page.getByLabel('Filtrar produtores').fill('zzz')
  await expect(page.getByText('Nenhum produtor encontrado')).toBeVisible()
})

test('técnico edita produtor, renomeia fazenda e corrige o talhão', async ({ page }) => {
  await page.goto('/produtores/p1')
  await page.getByRole('link', { name: 'Editar' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Editar produtor')
  await expect(page.getByLabel('Nome')).toHaveValue('João Exemplo')
  await page.getByLabel('UF').fill('M')
  await page.getByRole('button', { name: 'Salvar produtor' }).click()
  await expect(page.getByText('Use a sigla com 2 letras (ex.: MG).')).toBeVisible()
  await page.getByLabel('UF').fill('ES')
  await page.getByLabel('Município').fill('Cidade Editada')
  await page.getByRole('button', { name: 'Salvar produtor' }).click()
  await expect(page.getByText('Cidade Editada/ES')).toBeVisible()

  await page.getByRole('button', { name: /Renomear Fazenda Boa Vista/ }).click()
  await page.getByRole('textbox', { name: 'Nome da fazenda' }).fill('Fazenda Renomeada')
  await page.getByRole('textbox', { name: 'Nome da fazenda' }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Fazenda Renomeada' })).toBeVisible()

  await page.getByRole('link', { name: /Talhão 1 – Baixada/ }).click()
  await page.getByRole('link', { name: 'Editar' }).click()
  await expect(page.getByLabel(/^Produtividade esperada/)).toHaveValue('35')
  await page.getByLabel(/^Produtividade esperada/).fill('40')
  await page.getByRole('button', { name: 'Salvar talhão' }).click()
  await expect(page.getByText('40 sc/ha')).toBeVisible()

  // a edição sobrevive ao recarregar e não duplica o produtor na lista
  await page.reload()
  await expect(page.getByText('40 sc/ha')).toBeVisible()
  await irPeloMenu(page, 'Produtores')
  await expect(page.getByRole('link', { name: /João Exemplo/ })).toHaveCount(1)
  await expect(page.getByText('Cidade Editada/ES')).toBeVisible()
})

test('admin da empresa passa um produtor para outro técnico', async ({ page }) => {
  await entrarComo(page, 'Admin da plataforma')
  await page.goto('/produtores/p3/editar')
  await entrarComo(page, 'Admin da plataforma')
  await page.getByLabel('Técnico responsável').selectOption({ label: 'Técnico A' })
  await page.getByRole('button', { name: 'Salvar produtor' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sítio Teste Ltda.')
  await entrarComo(page, 'Técnico A')
  await irPeloMenu(page, 'Produtores')
  await expect(page.getByRole('link', { name: /Sítio Teste Ltda\./ })).toBeVisible()
})

test('técnico não edita produtor de outra carteira', async ({ page }) => {
  await page.goto('/produtores/p3/editar')
  await expect(page.getByText(/Produtor não encontrado|Sem permissão/)).toBeVisible()
})
