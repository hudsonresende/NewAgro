import { describe, expect, it } from 'vitest'
import { analises, produtos, talhoes } from '@/data/bases/testes'
import { quintaAproximacaoMG } from './metodos/quinta-aproximacao-mg'
import { gerarRecomendacao, type ParametrosRecomendacao } from './recomendacao'

const params: ParametrosRecomendacao = {
  prnt: 100,
  modoCalcario: 'superficie',
  nFoliar: 28,
  classeP: 1,
  produtoN: 'pr-ureia',
  produtoK: 'pr-kcl',
}
const analise = analises.find((a) => a.id === 'a1')!
const talhao = talhoes.find((t) => t.id === 't1')!
const item = (r: ReturnType<typeof gerarRecomendacao>, id: string) => r.itens.find((i) => i.id === id)!

describe('gerarRecomendacao (5ª Aproximação)', () => {
  const r = gerarRecomendacao(quintaAproximacaoMG, analise, talhao, params, produtos)

  it('calagem: NC = T × (60 − V) / 100 × 100/PRNT × 0,5', () => {
    // K = 85/391; SB = 2,1 + 0,6 + 0,2174 = 2,9174; T = 7,1174; V = 40,99%
    expect(item(r, 'calagem').dose).toBeCloseTo(0.68, 2)
  })

  it('gessagem: Ca 0,4 na camada 20–40 dispara; dose = 25% da NC', () => {
    expect(item(r, 'gessagem').dose).toBeCloseTo(0.17, 2)
  })

  it('N: 35 sc/ha e 28 g/kg na folha → 220 kg/ha → ureia 489 kg/ha', () => {
    const n = item(r, 'N')
    expect(n.dose).toBe(220)
    expect(n.produto?.kgHa).toBe(489)
    expect(r.plantasPorHa).toBe(4082)
    expect(n.produto?.gPlanta).toBeCloseTo(119.8, 1)
    expect(n.produto?.parcelas?.map((p) => p.percentual)).toEqual([40, 30, 30])
  })

  it('P: classe "baixo" e 35 sc/ha → 40 kg P₂O₅/ha', () => {
    expect(item(r, 'P2O5').dose).toBe(40)
  })

  it('K₂O: 35 sc/ha e K 85 mg/dm³ (classe 60–120) → 225 kg/ha → KCl 375 kg/ha', () => {
    // Tabela 3 (Embrapa Café 2022, p. 43): linha 30–40 sc/ha, coluna 60–120 mg/dm³ = 225; KCl 60% K₂O: 225 ÷ 0,6 = 375
    const k = item(r, 'K2O')
    expect(k.dose).toBe(225)
    expect(k.aConferir).toBe(false)
    expect(k.produto?.kgHa).toBe(375)
  })

  it('P₂O₅ conferido na Tabela 4 (p. 44): 55 sc/ha e classe "baixo" → 60; 65 sc/ha → 70', () => {
    // Linhas 50–60 e > 60, coluna Baixa: 60 e 70 kg/ha (antes estavam 55 e 60)
    expect(item(gerarRecomendacao(quintaAproximacaoMG, analise, talhao, { ...params, produtividade: 55 }, produtos), 'P2O5').dose).toBe(60)
    expect(item(gerarRecomendacao(quintaAproximacaoMG, analise, talhao, { ...params, produtividade: 65 }, produtos), 'P2O5').dose).toBe(70)
    expect(item(r, 'P2O5').aConferir).toBe(false)
  })

  it('K₂O: K acima de 200 mg/dm³ com até 40 sc/ha é "---" na fonte = sem dose', () => {
    const rico = { ...analise, camada0a20: { ...analise.camada0a20, K: 250 } }
    expect(item(gerarRecomendacao(quintaAproximacaoMG, rico, talhao, params, produtos), 'K2O').dose).toBe(0)
  })

  it('P sem escolha do técnico: classe pelo P-rem (P 8, P-rem 25 = baixo) e 35 sc/ha → 40 kg P₂O₅/ha', () => {
    const auto = gerarRecomendacao(quintaAproximacaoMG, analise, talhao, { ...params, classeP: null }, produtos)
    const p = item(auto, 'P2O5')
    expect(p.dose).toBe(40)
    expect(p.passos.map((x) => x.id)).toEqual(['classe-p', 'tabela-p'])
    expect(p.observacao).toContain('pelo P-rem: baixo')
  })

  it('P escolhido pelo técnico vale mais que o automático: médio e 35 sc/ha → 25 kg P₂O₅/ha', () => {
    const p = item(gerarRecomendacao(quintaAproximacaoMG, analise, talhao, { ...params, classeP: 2 }, produtos), 'P2O5')
    expect(p.dose).toBe(25)
    expect(p.observacao).toBe('Classe de P escolhida pelo técnico: Médio (pelo P-rem seria baixo).')
  })

  it('sem análise foliar, N não é inventado', () => {
    const semFoliar = gerarRecomendacao(quintaAproximacaoMG, analise, talhao, { ...params, nFoliar: null }, produtos)
    expect(item(semFoliar, 'N').dose).toBeNull()
  })

  it('PRNT menor aumenta a dose de calcário', () => {
    const r80 = gerarRecomendacao(quintaAproximacaoMG, analise, talhao, { ...params, prnt: 80 }, produtos)
    expect(item(r80, 'calagem').dose!).toBeGreaterThan(item(r, 'calagem').dose!)
  })
})

describe('fósforo com produto cadastrado', () => {
  it('converte P₂O₅ em produto e aplica de uma vez (sem parcelas)', () => {
    const produtoTeste = { id: 'pr-p-teste', empresaId: 'e1', nome: 'Fosfatado de teste', tipo: 'adubo' as const, garantias: { P2O5: 20 } }
    const r = gerarRecomendacao(quintaAproximacaoMG, analise, talhao, { ...params, produtoP: 'pr-p-teste' }, [...produtos, produtoTeste])
    const p = item(r, 'P2O5')
    expect(p.dose).toBe(40)
    expect(p.produto?.kgHa).toBe(200) // 40 ÷ 20%
    expect(p.produto?.parcelas).toBeUndefined()
  })
})

describe('talhão esqueletado', () => {
  it('o método por tabelas não inventa dose: N, P e K ficam a conferir com o Salmo', () => {
    const r = gerarRecomendacao(quintaAproximacaoMG, analise, { ...talhao, fase: 'esqueletada' }, params, produtos)
    for (const id of ['N', 'P2O5', 'K2O']) {
      expect(item(r, id).dose).toBeNull()
      expect(item(r, id).resumo).toContain('esqueletada')
    }
    // calcário não depende da fase
    expect(item(r, 'calagem').dose).toBeCloseTo(0.68, 2)
  })
})
