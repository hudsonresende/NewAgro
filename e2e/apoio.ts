import { expect, type Page } from '@playwright/test'

/** Troca o usuário simulado (seletor do menu lateral no PC ou do topo no celular). */
export async function entrarComo(page: Page, nome: string) {
  const seletor = page.getByRole('combobox', { name: /Usuário/ }).filter({ visible: true }).first()
  if (await seletor.isVisible()) {
    await seletor.selectOption({ label: nome })
    return
  }
  // Celular: a simulação mora em "Mais" (como a conta no UaiTreino). Troca lá e volta para a mesma tela.
  const volta = page.url()
  await page.getByRole('link', { name: 'Mais', exact: true }).click()
  await seletor.selectOption({ label: nome })
  await page.goto(volta)
}

/** Navega pelo menu principal (lateral no PC, inferior no celular). */
export async function irPeloMenu(page: Page, item: string) {
  await page.getByRole('link', { name: item, exact: true }).filter({ visible: true }).first().click()
}

/** Preenche os campos de uma camada da análise, na ordem dos rótulos. */
export async function preencherCamada(page: Page, camada: '0–20' | '20–40', valores: Record<string, string>) {
  const cartao = page.getByRole('group', { name: `Camada ${camada} cm` })
  for (const [rotulo, valor] of Object.entries(valores)) {
    await cartao.getByLabel(new RegExp(`^${rotulo.replace(/[+()]/g, '\\$&')}( \\(|$)`)).fill(valor)
  }
  return cartao
}

/** Na tela de entrar, escolhe o usuário e entra. */
export async function fazerLogin(page: Page, nome: string) {
  await page.getByRole('radiogroup', { name: 'Usuário' }).getByText(nome, { exact: true }).click()
  await page.getByRole('button', { name: 'Entrar' }).click()
}

/**
 * Base de testes (fictícia, com várias empresas e papéis), sem nada criado antes,
 * e entra (por padrão como Técnico A, o usuário dos fluxos de técnico).
 */
export async function comecarLimpo(page: Page, usuario = 'Técnico A') {
  await page.goto('/entrar')
  await page.evaluate(() => {
    localStorage.clear()
    localStorage.setItem('newagro:base', 'testes')
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Entrar' })).toBeVisible()
  await fazerLogin(page, usuario)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Olá')
}

/** Base do Salmo (o padrão do app: o caso das planilhas dele), sem nada criado antes. */
export async function comecarNaBaseDoSalmo(page: Page) {
  await page.goto('/entrar')
  await page.evaluate(() => localStorage.clear())
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Entrar' })).toBeVisible()
  await fazerLogin(page, 'Salmo')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Olá, Salmo')
}
