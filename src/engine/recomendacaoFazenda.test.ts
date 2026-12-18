/**
 * Recomendação da fazenda talhão a talhão (aba "Análise e recomendação de solo" da planilha 2 do Salmo):
 * cada linha com o seu laudo e a sua produção esperada. Laudos do Terreiro e da Chegada (planilha 2).
 */
import { describe, expect, it } from 'vitest'
import { talhoes } from '@/data/bases/testes'
import { modeloLaudo, paraInterno, type Digitado } from '@/domain/laudo'
import type { AnaliseSolo, Produto, Talhao } from '@/domain/types'
import { metodoSalmo } from './metodos/salmo'
import type { ParametrosRecomendacao } from './recomendacao'
import { colunasDaTabela, recomendacaoPorTalhao } from './recomendacaoFazenda'

const sp = modeloLaudo('sp-mmolc-resina')
const params: ParametrosRecomendacao = { prnt: 100, modoCalcario: 'superficie', nFoliar: null, classeP: null, produtoN: 'ureia', produtoK: 'nenhum', produtoP: null }
const analise = (id: string, d: Digitado): AnaliseSolo => ({
  id, empresaId: 'e1', talhaoId: id, safra: '2026/27', dataColeta: '2026-08-01', modeloLaudoId: sp.id, extratorP: 'resina',
  camada0a20: paraInterno(sp, d), camada20a40: paraInterno(sp, {}), criadoPor: 'u', criadoEm: '2026-08-01T00:00:00Z',
})
const talhao = (id: string, nome: string, extra: Partial<Talhao> = {}): Talhao => ({ ...talhoes[0], id, nome, areaHa: 6.5, produtividadeEsperadaScHa: null, ...extra })
const terreiro = { P: 58, K: 2.1, Ca: 20, Mg: 7, H: 29, Al: 0, B: 0.3, Cu: 5.1, Mn: 31.7, Zn: 6.8 }
const chegada = { P: 48, K: 2.2, Ca: 15, Mg: 5, H: 34, Al: 0, B: 0.4, Cu: 4, Mn: 11, Zn: 5.9 }
const ureia: Produto = { id: 'ureia', empresaId: null, nome: 'Ureia', tipo: 'adubo', garantias: { N: 45 } }
const dose = (r: { itens: { id: string; dose: number | null }[] }, id: string) => r.itens.find((i) => i.id === id)?.dose

describe('recomendação da fazenda por talhão', () => {
  const amostras = [
    { talhao: talhao('a', 'Terreiro'), analise: analise('a', terreiro) },
    { talhao: talhao('b', 'Chegada'), analise: analise('b', chegada) },
    { talhao: talhao('c', 'Sem produção'), analise: analise('c', terreiro) },
    { talhao: talhao('d', 'Produção do cadastro', { produtividadeEsperadaScHa: 20 }), analise: analise('d', terreiro) },
  ]
  const linhas = recomendacaoPorTalhao(metodoSalmo, amostras, params, { a: 40, b: 30, c: null }, [ureia])

  it('cada talhão usa a sua produção esperada', () => {
    // N = produção × (2,9 + 4,0): Terreiro 40 × 6,9 = 276; Chegada 30 × 6,9 = 207; cadastro 20 × 6,9 = 138
    expect(dose(linhas[0].resultado, 'N')).toBe(276)
    expect(dose(linhas[1].resultado, 'N')).toBe(207)
    expect(dose(linhas[3].resultado, 'N')).toBe(138)
    // P₂O₅: P resina acima de 40 → solo 0; produção × (0,33 + 0,33): 40 × 0,66 = 26,4; 30 × 0,66 = 19,8
    expect(dose(linhas[0].resultado, 'P2O5')).toBeCloseTo(26.4, 6)
    expect(dose(linhas[1].resultado, 'P2O5')).toBeCloseTo(19.8, 6)
    // K₂O: solo (3 − K) × 94,231 + produção × (3,3 + 3,2)
    // Terreiro: 0,9 × 94,231 = 84,81 + 260 = 344,81; Chegada: 0,8 × 94,231 = 75,38 + 195 = 270,38
    expect(dose(linhas[0].resultado, 'K2O')).toBeCloseTo(344.81, 1)
    expect(dose(linhas[1].resultado, 'K2O')).toBeCloseTo(270.38, 1)
  })

  it('sem produção informada, N fica a conferir; o calcário sai do laudo do próprio talhão', () => {
    expect(dose(linhas[2].resultado, 'N')).toBeNull()
    // Planilha 2: Terreiro 1,74 t/ha; Chegada 2,28 t/ha
    expect(dose(linhas[0].resultado, 'calagem')).toBeCloseTo(1.74, 2)
    expect(dose(linhas[1].resultado, 'calagem')).toBeCloseTo(2.28, 2)
  })

  it('guarda nos parâmetros de cada linha a produção usada', () => {
    expect(linhas[0].params.produtividade).toBe(40)
    expect(linhas[2].params.produtividade).toBeNull()
    expect('produtividade' in linhas[3].params).toBe(false)
  })

  it('colunas: os itens do método, na ordem do motor, sem repetir', () => {
    const ids = colunasDaTabela(linhas).map((c) => c.id)
    expect(ids.slice(0, 4)).toEqual(['calagem', 'N', 'P2O5', 'K2O'])
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(expect.arrayContaining(['B', 'Cu', 'Mn', 'Zn']))
  })

  it('talhão sem espaçamento: produto em kg/ha, sem g/planta', () => {
    const [l] = recomendacaoPorTalhao(metodoSalmo, [{ talhao: talhao('e', 'Sem espaçamento', { espacamentoEntreLinhasM: null, espacamentoEntrePlantasM: null }), analise: analise('e', terreiro) }], params, { e: 40 }, [ureia])
    const n = l.resultado.itens.find((i) => i.id === 'N')!
    // 276 kg N ÷ 45% = 613,33 → 613 kg/ha de ureia (dose ≥ 10: sem casas decimais)
    expect(n.produto?.kgHa).toBe(613)
    expect(n.produto?.gPlanta).toBeNull()
    expect(l.resultado.plantasPorHa).toBeNull()
    expect(n.resumo).toContain('613 kg/ha de Ureia')
  })
})
