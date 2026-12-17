import { expect, type Page } from '@playwright/test'

/** Troca o usuário simulado (seletor do menu lateral no PC ou do topo no celular). */
export async function entrarComo(page: Page, nome: string) {
  await page.getByRole('combobox', { name: /Usuário/ }).filter({ visible: true }).first().selectOption({ label: nome })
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

export async function comecarLimpo(page: Page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Olá')
}
