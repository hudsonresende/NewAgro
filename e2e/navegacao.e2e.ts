/**
 * Navegação: botão voltar em todas as telas e aviso antes de perder o que foi preenchido.
 * Telas que não aparecem para o usuário: Componentes (só no desenvolvimento) e Empresa (só o admin da plataforma).
 */
import { expect, test } from '@playwright/test'
import { comecarLimpo, entrarComo, irPeloMenu, preencherCamada } from './apoio'

test.beforeEach(async ({ page }) => comecarLimpo(page))

const titulo = (page: import('@playwright/test').Page) => page.getByRole('heading', { level: 1 })
const voltar = (page: import('@playwright/test').Page) => page.getByRole('link', { name: 'Voltar' })

test('voltar sobe um nível de cada vez na jornada', async ({ page }) => {
  await irPeloMenu(page, 'Produtores')
  await page.getByRole('link', { name: /João Exemplo/ }).click()
  await page.getByRole('link', { name: /Talhão 1 – Baixada/ }).click()
  await page.getByRole('link', { name: 'Ver recomendação' }).click()
  await expect(titulo(page)).toContainText('Recomendação · Talhão 1 – Baixada')
  await voltar(page).click()
  await expect(titulo(page)).toHaveText('Talhão 1 – Baixada')
  await page.getByRole('link', { name: 'Nova análise' }).click()
  await voltar(page).click() // nada digitado: sai sem perguntar
  await expect(titulo(page)).toHaveText('Talhão 1 – Baixada')
  await voltar(page).click()
  await expect(titulo(page)).toHaveText('João Exemplo')
  await page.getByRole('link', { name: 'Plano da safra' }).click()
  await voltar(page).click()
  await expect(titulo(page)).toHaveText('João Exemplo')
  await voltar(page).click()
  await expect(titulo(page)).toHaveText('Produtores')
  await voltar(page).click()
  await expect(titulo(page)).toContainText('Olá')
})

test('cadastro com campos preenchidos pergunta antes de sair, pelo voltar e pelo menu', async ({ page }) => {
  await irPeloMenu(page, 'Produtores')
  await page.getByRole('link', { name: 'Novo produtor' }).click()
  await page.getByLabel('Nome').fill('Produtor pela metade')
  const dialogo = page.getByRole('alertdialog', { name: 'Sair sem salvar?' })

  await voltar(page).click()
  await expect(dialogo).toBeVisible()
  await dialogo.getByRole('button', { name: 'Continuar editando' }).click()
  await expect(titulo(page)).toHaveText('Novo produtor')
  await expect(page.getByLabel('Nome')).toHaveValue('Produtor pela metade')

  // pelo menu também
  await irPeloMenu(page, 'Início')
  await expect(dialogo).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialogo).toHaveCount(0)
  await expect(page.getByLabel('Nome')).toHaveValue('Produtor pela metade')

  // sair sem salvar descarta
  await voltar(page).click()
  await dialogo.getByRole('button', { name: 'Sair sem salvar' }).click()
  await expect(titulo(page)).toHaveText('Produtores')
  await expect(page.getByText('Produtor pela metade')).toHaveCount(0)
})

test('depois de salvar, sai sem perguntar', async ({ page }) => {
  await irPeloMenu(page, 'Produtores')
  await page.getByRole('link', { name: 'Novo produtor' }).click()
  await page.getByLabel('Nome').fill('Produtor salvo')
  await page.getByLabel('Município').fill('Cidade de teste')
  await page.getByLabel('UF').fill('MG')
  await page.getByRole('button', { name: 'Salvar produtor' }).click()
  await expect(titulo(page)).toHaveText('Produtor salvo')
  await page.getByRole('link', { name: 'Editar' }).click()
  await voltar(page).click() // nada mudou na edição
  await expect(titulo(page)).toHaveText('Produtor salvo')
  await voltar(page).click()
  await expect(page.getByRole('link', { name: /Produtor salvo/ })).toBeVisible()
})

test('laudo digitado: trocar o modelo e sair pedem confirmação', async ({ page }) => {
  await page.goto('/talhoes/t1/analise/nova')
  await preencherCamada(page, '0–20', { pH: '5,2' })
  const modelo = page.getByLabel('Modelo do laudo')
  const atual = await modelo.inputValue()
  const outro = atual === 'sp-mmolc-resina' ? 'Padrão MG (cmolc, Mehlich-1)' : 'Padrão SP/IAC (mmolc, resina)'
  await modelo.selectOption({ label: outro })
  const troca = page.getByRole('alertdialog', { name: 'Trocar o modelo do laudo?' })
  await troca.getByRole('button', { name: 'Manter o modelo' }).click()
  await expect(modelo).toHaveValue(atual)
  await expect(page.getByRole('group', { name: 'Camada 0–20 cm' }).getByLabel(/^pH/)).toHaveValue('5,2')

  await voltar(page).click()
  await page.getByRole('alertdialog', { name: 'Sair sem salvar?' }).getByRole('button', { name: 'Sair sem salvar' }).click()
  await expect(titulo(page)).toHaveText('Talhão 1 – Baixada')
})

test('Componentes e Empresa saem do menu; Empresa só pelo admin da plataforma', async ({ page, isMobile }) => {
  test.skip(isMobile, 'menu lateral do PC (o celular é testado em metodos-produtos)')
  await entrarComo(page, 'Admin da plataforma')
  const menu = page.getByRole('complementary')
  await expect(menu.getByRole('link', { name: 'Componentes' })).toHaveCount(0)
  await expect(menu.getByRole('link', { name: 'Empresa' })).toHaveCount(0)
  // a tela de componentes não existe no app publicado: volta para o início
  await page.goto('/design')
  await expect(titulo(page)).toContainText('Olá')

  await entrarComo(page, 'Admin da plataforma')
  await irPeloMenu(page, 'Plataforma')
  await page.getByRole('link', { name: 'Papéis e permissões' }).click()
  await expect(page.getByText('Papéis e permissões')).toBeVisible()
  await voltar(page).click()
  await expect(titulo(page)).toHaveText('Plataforma')

  // quem não é admin da plataforma não abre, nem pelo endereço
  await entrarComo(page, 'Técnico A')
  await page.goto('/empresa')
  await expect(titulo(page)).toContainText('Olá')
})
