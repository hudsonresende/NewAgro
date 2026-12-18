import { expect, test, type Page } from '@playwright/test'
import { comecarLimpo, entrarComo } from './apoio'

/**
 * Ajustes de permissões aprovados em 18/12/2026: link do produtor com código e prazo, assistente lança
 * aplicação e corrige estoque, passar a carteira de um técnico para outro.
 */

const LOGIN = 'newagro:usuario-logado'
const DADOS = 'newagro:prototipo:v3:testes'

/** Guarda as URLs que o app tentaria abrir (WhatsApp) em vez de abrir outra aba. */
async function capturarAberturas(page: Page) {
  await page.evaluate(() => {
    ;(window as unknown as { abertos: string[] }).abertos = []
    window.open = (url?: string | URL) => {
      ;(window as unknown as { abertos: string[] }).abertos.push(String(url))
      return null
    }
  })
}
const aberturas = (page: Page) => page.evaluate(() => (window as unknown as { abertos: string[] }).abertos)

/** Sai do login e recarrega: a página passa a ser vista como o produtor (visitante). */
async function comoProdutor(page: Page, url: string) {
  await page.evaluate((k) => localStorage.removeItem(k), LOGIN)
  await page.goto(url)
}

test('link do produtor: só abre com o código, e o técnico pode cancelar', async ({ page }) => {
  await comecarLimpo(page)
  await page.goto('/talhoes/t1/recomendacao?analise=a1')
  await page.getByRole('button', { name: /Gerar relatório do produtor/ }).click()
  await expect(page).toHaveURL(/\/r\//)
  const caminho = new URL(page.url()).pathname

  await capturarAberturas(page)
  await page.getByRole('button', { name: 'Enviar no WhatsApp' }).click()
  await expect(page.getByText(/Link vale até/)).toBeVisible()
  const [whats] = await aberturas(page)
  const texto = new URL(whats).searchParams.get('text')!
  const link = texto.match(/https?:\/\/\S+/)![0]
  expect(link).toMatch(/\/r\/[^?]+\?c=[A-Za-z0-9_-]{22}$/)

  // Reenviar usa o mesmo link enquanto ele vale
  await page.getByRole('button', { name: 'Reenviar no WhatsApp' }).click()
  const [, whats2] = await aberturas(page)
  expect(new URL(whats2).searchParams.get('text')).toContain(link)

  // Produtor, sem login: com o código abre; sem ou com código errado, não
  await comoProdutor(page, new URL(link).pathname + new URL(link).search)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Adubação do café')
  await expect(page.getByRole('button', { name: /Enviar no WhatsApp/ })).toHaveCount(0)
  await page.goto(caminho)
  await expect(page.getByText('Este endereço precisa do código que vem no link enviado pelo seu técnico.')).toBeVisible()
  await page.goto(`${caminho}?c=codigoerrado`)
  await expect(page.getByText('Este link não é válido. Peça um novo link ao seu técnico.')).toBeVisible()

  // O técnico cancela o link: o código antigo deixa de abrir
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [LOGIN, 'u-tec1'])
  await page.goto(caminho)
  await page.getByRole('button', { name: 'Cancelar link' }).click()
  await expect(page.getByText(/Link vale até/)).toHaveCount(0)
  await comoProdutor(page, new URL(link).pathname + new URL(link).search)
  await expect(page.getByText('Este link foi cancelado pelo técnico. Peça um novo link a ele.')).toBeVisible()
})

test('link do produtor vencido não abre', async ({ page }) => {
  await comecarLimpo(page)
  await page.goto('/talhoes/t1/recomendacao?analise=a1')
  await page.getByRole('button', { name: /Gerar relatório do produtor/ }).click()
  await capturarAberturas(page)
  await page.getByRole('button', { name: 'Enviar no WhatsApp' }).click()
  await expect(page.getByText(/Link vale até/)).toBeVisible()
  const link = new URL(new URL((await aberturas(page))[0]).searchParams.get('text')!.match(/https?:\/\/\S+/)![0])

  // Vence o link no armazenamento do protótipo (como se o prazo tivesse passado)
  await page.evaluate((chave) => {
    const d = JSON.parse(localStorage.getItem(chave)!)
    d.links = d.links.map((l: { expiraEm: string }) => ({ ...l, expiraEm: '2000-01-01T00:00:00.000Z' }))
    localStorage.setItem(chave, JSON.stringify(d))
  }, DADOS)
  await comoProdutor(page, link.pathname + link.search)
  await expect(page.getByText('Este link venceu. Peça um novo link ao seu técnico.')).toBeVisible()
})

test('assistente lança a aplicação e corrige a entrada no estoque, mas não planeja', async ({ page }) => {
  await comecarLimpo(page)
  // Uma operação planejada para o João (carteira do Técnico A, que a Assistente C atende)
  await page.evaluate((chave) => {
    const d = JSON.parse(localStorage.getItem(chave) ?? '{}')
    d.operacoes = [
      { id: 'op-teste', empresaId: 'e1', produtorId: 'p1', safra: '2026/27', nome: 'Adubação de teste', dataSugerida: '2026-11-10', talhaoIds: ['t1'], percentualArea: 100, itens: [{ produtoId: 'pr-ureia', doseHa: 100 }], criadoPor: 'u-tec1', criadoEm: '2026-12-01T00:00:00.000Z' },
    ]
    localStorage.setItem(chave, JSON.stringify(d))
  }, DADOS)
  await page.goto('/produtores/p1/plano?safra=2026%2F27')
  await entrarComo(page, 'Assistente C')

  await expect(page.getByRole('button', { name: 'Editar o planejado' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Excluir/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Copiar plano/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Registrar aplicação' }).click()
  await page.getByRole('dialog', { name: /Registrar aplicação/ }).getByRole('button', { name: 'Confirmar aplicação' }).click()
  await expect(page.getByText(/aplicada em/)).toBeVisible()

  // Entrada de 500 kg de Ureia, corrigida para 450 kg
  const estoque = page.getByRole('group', { name: 'Entrada no estoque' })
  await estoque.getByLabel('Produto que chegou').selectOption({ label: 'Ureia' })
  await estoque.getByLabel(/^Quantidade/).fill('500')
  await estoque.getByRole('button', { name: 'Lançar entrada' }).click()
  await page.getByText(/Entradas lançadas/).click()
  await page.getByRole('button', { name: /Corrigir entrada de Ureia/ }).click()
  await estoque.getByLabel(/^Quantidade/).fill('450')
  await estoque.getByRole('button', { name: 'Salvar correção' }).click()
  await expect(page.getByRole('list', { name: 'Entradas lançadas' })).toContainText('450')
  await expect(page.getByRole('list', { name: 'Entradas lançadas' }).getByRole('listitem')).toHaveCount(1)
})

test('admin passa a carteira do Técnico A para o Técnico B', async ({ page }) => {
  await comecarLimpo(page, 'Salmo')
  await page.goto('/equipe')
  const a = page.getByRole('group', { name: 'Técnico A' })
  const b = page.getByRole('group', { name: 'Técnico B' })
  await expect(a).toContainText('2 produtor(es) na carteira')
  await expect(b).toContainText('1 produtor(es) na carteira')

  await a.getByLabel('Passar a carteira de Técnico A para').selectOption({ label: 'Técnico B' })
  await a.getByRole('button', { name: 'Passar 2 produtor(es)' }).click()
  await expect(a).toContainText('0 produtor(es) na carteira')
  await expect(b).toContainText('3 produtor(es) na carteira')

  // Sem carteira, o Técnico A pode sair da equipe
  await a.getByRole('button', { name: 'Remover Técnico A da equipe' }).click()
  await expect(page.getByRole('group', { name: 'Técnico A' })).toHaveCount(0)
})

test('técnico não vê o botão de passar carteira', async ({ page }) => {
  await comecarLimpo(page)
  await page.goto('/equipe')
  await expect(page.getByText(/Passar a carteira/)).toHaveCount(0)
})
