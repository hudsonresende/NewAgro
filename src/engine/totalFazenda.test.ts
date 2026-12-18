import { describe, expect, it } from 'vitest'
import { analises, produtos, talhoes } from '@/data/bases/testes'
import type { Recomendacao, Talhao } from '@/domain/types'
import { quintaAproximacaoMG } from './metodos/quinta-aproximacao-mg'
import { gerarRecomendacao, type ParametrosRecomendacao } from './recomendacao'
import { totalDaFazenda } from './totalFazenda'

const params: ParametrosRecomendacao = { prnt: 100, modoCalcario: 'superficie', nFoliar: 28, classeP: 1, produtoN: 'pr-ureia', produtoK: 'pr-kcl' }
const a1 = analises[0]
const t1 = talhoes.find((t) => t.id === 't1')! // 4,5 ha
const t2: Talhao = { ...t1, id: 'tx', nome: 'Talhão X', areaHa: 2 }
const t3: Talhao = { ...t1, id: 'ty', nome: 'Talhão Y', areaHa: 1 }

function rec(t: Talhao, criadoEm: string, p = params): Recomendacao {
  const resultado = gerarRecomendacao(quintaAproximacaoMG, a1, t, p, produtos)
  return { id: `${t.id}-${criadoEm}`, empresaId: 'e1', talhaoId: t.id, analiseId: a1.id, metodoId: resultado.metodoId, metodoVersao: resultado.metodoVersao, parametros: p, resultado, criadoPor: 'u-tec1', criadoEm }
}

describe('totalDaFazenda', () => {
  // t1 ficou com duas recomendações: vale a mais recente (sem ureia, N foliar não informado)
  const antiga = rec(t1, '2026-09-01T10:00:00Z', { ...params, produtoN: 'pr-ureia' })
  const r1 = rec(t1, '2026-09-02T10:00:00Z')
  const r2 = rec(t2, '2026-09-02T11:00:00Z')
  const outraSafra = { ...rec(t3, '2026-09-03T10:00:00Z'), resultado: { ...rec(t3, '2026-09-03T10:00:00Z').resultado, safra: '2025/26' } }
  const tot = totalDaFazenda([t1, t2, t3], [antiga, r1, r2, outraSafra], '2026/27')
  const linha = (chave: string) => tot.linhas.find((l) => l.chave === chave)!

  it('usa só a recomendação mais recente de cada talhão na safra', () => {
    expect(tot.usadas.map((r) => r.id).sort()).toEqual([r1.id, r2.id].sort())
  })

  it('ureia: 220 kg N ÷ 45% = 489 kg/ha (arredondado) → × 4,5 ha = 2.200,5 ≈ 2.201 kg + × 2 ha = 978 kg = 3.179 kg', () => {
    const u = linha('pr-ureia')
    expect(u.unidade).toBe('kg')
    expect(u.porTalhao.map((p) => p.quantidade)).toEqual([2201, 978])
    expect(u.total).toBe(3179)
  })

  it('calcário: 0,68 t/ha × 4,5 ha = 3,06 t + 0,68 × 2 = 1,36 t = 4,42 t', () => {
    expect(linha('calcario').total).toBeCloseTo(4.42, 2)
    expect(linha('calcario').unidade).toBe('t')
  })

  it('gesso: 0,17 t/ha × 4,5 = 0,77 t + 0,17 × 2 = 0,34 t = 1,11 t', () => {
    expect(linha('gesso').total).toBeCloseTo(1.11, 2)
  })

  it('corretivos vêm antes dos adubos', () => {
    expect(tot.linhas.slice(0, 2).map((l) => l.unidade)).toEqual(['t', 't'])
  })

  it('talhão sem recomendação na safra aparece como pendente', () => {
    expect(tot.semRecomendacao.map((t) => t.id)).toEqual(['ty'])
  })

  it('usa a área congelada na recomendação, mesmo que o talhão mude depois', () => {
    const t1Maior = { ...t1, areaHa: 10 }
    expect(totalDaFazenda([t1Maior], [r1], '2026/27').linhas.find((l) => l.chave === 'calcario')!.total).toBeCloseTo(3.06, 2)
  })
})
