/**
 * Reproduz os números das planilhas do Salmo (17/12/2026).
 * Laudos digitados como estão no papel (mmolc/dm³, P resina) e convertidos pelo modelo SP/IAC.
 */
import { describe, expect, it } from 'vitest'
import { talhoes } from '@/data/bases/testes'
import { modeloLaudo, paraInterno, type Digitado } from '@/domain/laudo'
import type { AnaliseSolo, Talhao } from '@/domain/types'
import { metodoSalmo } from './metodos/salmo'
import { gerarRecomendacao, type ParametrosRecomendacao } from './recomendacao'

const sp = modeloLaudo('sp-mmolc-resina')
const params: ParametrosRecomendacao = { prnt: 80, modoCalcario: 'superficie', nFoliar: null, classeP: null, produtoN: 'nenhum', produtoK: 'nenhum', produtoP: null }

function analise(d: Digitado): AnaliseSolo {
  return {
    id: 'x', empresaId: 'e1', talhaoId: 't1', safra: '2026/27', dataColeta: '2026-08-01', modeloLaudoId: sp.id, extratorP: 'resina',
    camada0a20: paraInterno(sp, d), camada20a40: paraInterno(sp, {}), criadoPor: 'u', criadoEm: '2026-08-01T00:00:00Z',
  }
}
const talhao = (prod: number | null): Talhao => ({ ...talhoes[0], produtividadeEsperadaScHa: prod })
const dose = (r: ReturnType<typeof gerarRecomendacao>, id: string) => r.itens.find((i) => i.id === id)?.dose

describe('Planilha "Recomendação de adubações", talhão 01 (40 sc/ha)', () => {
  const a = analise({ pH: 5.5, MO: 34, P: 47, K: 3.7, Ca: 99, Mg: 26, H: 30, Al: 1, B: 0.38, Cu: 4.8, Fe: 41, Mn: 4.2, Zn: 3.8, S: 43 })
  const r = gerarRecomendacao(metodoSalmo, a, talhao(40), params, [])

  it('calcário 0: CTC acima de 100 mmolc pede V% 60, e o solo já tem 80,6%', () => {
    expect(r.v2Alvo).toBe(60)
    expect(dose(r, 'calagem')).toBe(0)
  })
  it('N = 40 × (2,9 + 4,0) = 276 kg/ha', () => expect(dose(r, 'N')).toBe(276))
  it('P₂O₅ = máx(0, 40 − 47) × 4,58 + 40 × (0,33 + 0,33) = 0 + 26,4 = 26,4 kg/ha', () => expect(dose(r, 'P2O5')).toBe(26.4))
  it('K₂O = máx(0, 3 − 3,7) × 94,231 + 40 × (3,3 + 3,2) = 0 + 260 = 260 kg/ha', () => expect(dose(r, 'K2O')).toBe(260))
  it('micros: B (0,8 − 0,38) × 2 = 0,84; Cu 0; Mn (25 − 4,2) × 2 = 41,6; Zn (4 − 3,8) × 2 = 0,4', () => {
    expect([dose(r, 'B'), dose(r, 'Cu'), dose(r, 'Mn'), dose(r, 'Zn')]).toEqual([0.84, 0, 41.6, 0.4])
  })
  it('sem gesso e sem PRNT/profundidade: o método não usa', () => {
    expect(r.itens.find((i) => i.id === 'gessagem')).toBeUndefined()
    const nc = r.itens.find((i) => i.id === 'calagem')!.passos.find((p) => p.id === 'nc')!
    expect(nc.formula).toBe('NC = T × (V₂ − V₁) ÷ 100')
  })
  it('memória de cálculo do K₂O mostra solo, exportação e total', () => {
    const k = r.itens.find((i) => i.id === 'K2O')!
    expect(k.passos.map((p) => [p.id, p.resultado])).toEqual([['solo-K2O', 0], ['exportacao-K2O', 260], ['total-K2O', 260]])
  })
})

describe('Planilha "Planejamento agronômico" (Valdir), calagem por talhão', () => {
  // CTC = (H + Al) + SB; V = SB ÷ CTC; NC = CTC/10 × (V₂ − V₁), em mmolc. Al = 0 nos 4 talhões.
  const casos: [string, Digitado, number, number][] = [
    // Terreiro: SB 29,1; CTC 58,1 → V₂ 80%; V₁ 50,09% → 5,81 × 29,91 ÷ 100 = 1,74
    ['Terreiro', { P: 58, K: 2.1, Ca: 20, Mg: 7, H: 29, Al: 0, B: 0.3, Cu: 5.1, Mn: 31.7, Zn: 6.8 }, 80, 1.74],
    // Chegada: SB 22,2; CTC 56,2 → 80%; V₁ 39,50% → 2,28
    ['Chegada', { P: 48, K: 2.2, Ca: 15, Mg: 5, H: 34, Al: 0, B: 0.4, Cu: 4, Mn: 11, Zn: 5.9 }, 80, 2.28],
    // Campinho: SB 24,1; CTC 64,1 → 75%; V₁ 37,60% → 2,40
    ['Campinho', { P: 78, K: 1.1, Ca: 17, Mg: 6, H: 40, Al: 0, B: 0.2, Cu: 4.4, Mn: 8.5, Zn: 13.1 }, 75, 2.4],
    // Glória: SB 25,2; CTC 53,2 → 80%; V₁ 47,37% → 1,74
    ['Glória', { P: 47, K: 2.2, Ca: 17, Mg: 6, H: 28, Al: 0, B: 0.3, Cu: 2.5, Mn: 17, Zn: 6 }, 80, 1.74],
  ]
  for (const [nome, d, v2, nc] of casos) {
    it(`${nome}: V₂ ${v2}% e calcário ${nc} t/ha`, () => {
      const r = gerarRecomendacao(metodoSalmo, analise(d), talhao(null), params, [])
      expect(r.v2Alvo).toBe(v2)
      expect(dose(r, 'calagem')).toBe(nc)
    })
  }

  it('micros da planilha: Terreiro B 1; Chegada Mn 28; Campinho B 1,2 e Mn 33; Glória Mn 16', () => {
    const r = (i: number) => gerarRecomendacao(metodoSalmo, analise(casos[i][1]), talhao(null), params, [])
    expect(dose(r(0), 'B')).toBe(1)
    expect(dose(r(1), 'Mn')).toBe(28)
    expect([dose(r(2), 'B'), dose(r(2), 'Mn')]).toEqual([1.2, 33])
    expect(dose(r(3), 'Mn')).toBe(16)
  })

  it('sem produção esperada, N/P/K não saem, mas a parte do solo do K aparece (Terreiro: (3 − 2,1) × 94,231 = 84,81)', () => {
    const r = gerarRecomendacao(metodoSalmo, analise(casos[0][1]), talhao(null), params, [])
    const k = r.itens.find((i) => i.id === 'K2O')!
    expect(k.dose).toBeNull()
    expect(k.resumo).toBe('Informe a produção esperada desta safra.')
    expect(k.passos[0].resultado).toBe(84.81)
  })

  it('a produção da safra informada na recomendação vale mais que a do cadastro', () => {
    const r = gerarRecomendacao(metodoSalmo, analise(casos[0][1]), talhao(null), { ...params, produtividade: 30 }, [])
    expect(dose(r, 'N')).toBe(207) // 30 × 6,9
  })
})

describe('extrator de P', () => {
  it('laudo Mehlich-1 usa o alvo 25 mg/dm³: (25 − 10) × 4,58 + 40 × 0,66 = 68,7 + 26,4 = 95,1', () => {
    const a = { ...analise({ P: 10 }), extratorP: 'mehlich1' as const }
    expect(dose(gerarRecomendacao(metodoSalmo, a, talhao(40), params, []), 'P2O5')).toBe(95.1)
  })
})
