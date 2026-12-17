import { describe, expect, it } from 'vitest'
import { calcularDerivados } from './derivados'
import { quintaAproximacaoMG } from './metodos/quinta-aproximacao-mg'
import { consultarTabela } from './tabela'

describe('calcularDerivados', () => {
  const camada = { pH: 5.2, P: 8, Prem: 25, K: 78.2, Ca: 2, Mg: 0.6, Al: 0.3, HAl: 4.2, MO: 2.8, argila: 45 }

  it('calcula SB, T, V% e m% e registra a memória de cálculo', () => {
    const d = calcularDerivados(camada)
    // K = 78,2 / 391 = 0,2 → SB = 2 + 0,6 + 0,2 = 2,8
    expect(d.SB).toBeCloseTo(2.8, 6)
    expect(d.T).toBeCloseTo(7.0, 6)
    expect(d.V).toBeCloseTo(40, 6)
    expect(d.m).toBeCloseTo((100 * 0.3) / 3.1, 6)
    expect(d.passos.map((p) => p.id)).toEqual(['k-cmolc', 'sb', 'ctc-t', 'ctc-efetiva', 'v', 'm'])
  })

  it('calcula a saturação de cada cátion na CTC e as relações (laudo do talhão 01 da planilha 1)', () => {
    // Laudo em mmolc/dm³: K 3,7 · Ca 99 · Mg 26 · H 30 · Al 1 → interno cmolc: K 0,37 (144,67 mg/dm³), Ca 9,9, Mg 2,6, H+Al 3,1
    // T = 0,37 + 9,9 + 2,6 + 3,1 = 15,97 cmolc/dm³
    // K na CTC = 0,37/15,97 = 2,3168% · Ca = 61,99% · Mg = 16,28% · Al = 0,626% · H = 18,79%
    // Ca/Mg = 99/26 = 3,8077 · Ca/K = 99/3,7 = 26,757 · Mg/K = 26/3,7 = 7,027
    // (A planilha divide por H + SB = 158,7 mmolc, sem o Al: K dá 2,33%. Diferença registrada na pergunta 21.)
    const d = calcularDerivados({ pH: 5.5, P: 47, Prem: null, K: 144.67, Ca: 9.9, Mg: 2.6, Al: 0.1, HAl: 3.1, MO: 3.4, argila: null })
    expect(d.T).toBeCloseTo(15.97, 6)
    expect(d.saturacao.K).toBeCloseTo(2.3168, 3)
    expect(d.saturacao.Ca).toBeCloseTo(61.99, 2)
    expect(d.saturacao.Mg).toBeCloseTo(16.28, 2)
    expect(d.saturacao.Al).toBeCloseTo(0.626, 3)
    expect(d.saturacao.H).toBeCloseTo(18.785, 2)
    expect(d.relacoes.CaMg).toBeCloseTo(3.8077, 4)
    expect(d.relacoes.CaK).toBeCloseTo(26.757, 3)
    expect(d.relacoes.MgK).toBeCloseTo(7.027, 3)
    expect(d.passosCTC.map((p) => p.id)).toEqual(['sat-K', 'sat-Ca', 'sat-Mg', 'sat-Al', 'sat-H', 'rel-CaMg', 'rel-CaK', 'rel-MgK'])
  })

  it('saturação e relações ficam null quando falta dado', () => {
    const d = calcularDerivados({ ...camada, K: null })
    expect(d.saturacao.K).toBeNull()
    expect(d.relacoes.CaK).toBeNull()
  })

  it('devolve null quando falta dado, sem inventar', () => {
    const d = calcularDerivados({ ...camada, HAl: null })
    expect(d.T).toBeNull()
    expect(d.V).toBeNull()
  })
})

describe('tabela de N da 5ª Aproximação', () => {
  const tabelaN = quintaAproximacaoMG.tabelas.find((t) => t.id === 'n-producao')!

  it('35 sc/ha com 28 g/kg de N na folha → 220 kg N/ha', () => {
    expect(consultarTabela(tabelaN, 35, 28)?.valor).toBe(220)
  })

  it('> 60 sc/ha com N foliar baixo → 450 kg N/ha', () => {
    expect(consultarTabela(tabelaN, 70, 22)?.valor).toBe(450)
  })
})
