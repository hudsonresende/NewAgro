import { describe, expect, it } from 'vitest'
import { analises } from '@/data/bases/testes'
import { adicionarFaixa, interpretarSolo, mudarCorte, removerFaixa, validarInterpretacao } from './interpretacao'
import { quintaAproximacaoMG } from './metodos/quinta-aproximacao-mg'

describe('interpretarSolo', () => {
  const r = interpretarSolo(quintaAproximacaoMG, analises[0].camada0a20)

  it('K 85 mg/dm³ cai na faixa 60 a 120 (médio)', () => {
    const k = r.find((x) => x.variavel === 'K')!
    expect(k.classe).toBe('medio')
    expect(k.faixaTexto).toBe('60 a 120')
  })

  it('limite inferior é inclusivo: K 120 → bom', () => {
    const k = interpretarSolo(quintaAproximacaoMG, { ...analises[0].camada0a20, K: 120 }).find((x) => x.variavel === 'K')!
    expect(k.classe).toBe('bom')
  })

  it('sem faixas cadastradas, não classifica (P)', () => {
    const p = r.find((x) => x.variavel === 'P')!
    expect(p.cadastrada).toBe(false)
    expect(p.classe).toBeNull()
    expect(p.valor).toBe(8)
  })

  it('V% vem do cálculo derivado', () => {
    expect(r.find((x) => x.variavel === 'V')!.valor).toBeCloseTo(40.99, 1)
  })
})

describe('validarInterpretacao', () => {
  const k = quintaAproximacaoMG.interpretacao[0]
  it('faixas oficiais de K são válidas', () => expect(validarInterpretacao(k)).toEqual([]))
  it('detecta buraco entre faixas', () => {
    const c = structuredClone(k)
    c.faixas[1].min = 70
    expect(validarInterpretacao(c)[0]).toContain('faixa 2')
  })
})

describe('edição de faixas', () => {
  const k = quintaAproximacaoMG.interpretacao[0]
  it('mudar o corte entre duas faixas move o fim de uma e o início da outra', () => {
    const c = structuredClone(k)
    mudarCorte(c, 0, 50)
    expect(c.faixas[0].max).toBe(50)
    expect(c.faixas[1].min).toBe(50)
    expect(validarInterpretacao(c)).toEqual([])
  })
  it('remover uma faixa do meio mantém tudo contínuo', () => {
    const c = structuredClone(k)
    removerFaixa(c, 1) // tira 60–120: baixo <60, bom 60–200, alto ≥200
    expect(c.faixas.map((f) => [f.min, f.max])).toEqual([[null, 60], [60, 200], [200, null]])
    expect(validarInterpretacao(c)).toEqual([])
  })
  it('faixa nova no fim exige informar onde a anterior termina', () => {
    const c = structuredClone(k)
    adicionarFaixa(c, 'alto')
    expect(validarInterpretacao(c)).toContain('Potássio: informe onde termina a faixa 4.')
    mudarCorte(c, 3, 300)
    expect(validarInterpretacao(c)).toEqual([])
  })
  it('primeira faixa de uma variável sem cadastro fica aberta nas duas pontas', () => {
    const c = structuredClone(quintaAproximacaoMG.interpretacao.find((x) => x.variavel === 'P')!)
    c.fonte = 'teste'
    adicionarFaixa(c, 'baixo')
    expect(c.faixas).toEqual([{ classe: 'baixo', min: null, max: null }])
    expect(validarInterpretacao(c)).toEqual([])
  })
})
