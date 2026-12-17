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
