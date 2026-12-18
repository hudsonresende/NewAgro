/**
 * Recomendação pela média das amostras (planilha "Recomendação de adubações" do Salmo):
 * calcário = média das NC de cada amostra; nutrientes pelo teor médio.
 * Amostras: os 4 laudos da planilha 2 (Terreiro, Chegada, Campinho, Glória), 30 sc/ha.
 */
import { describe, expect, it } from 'vitest'
import { talhoes } from '@/data/bases/testes'
import { modeloLaudo, paraInterno, type Digitado } from '@/domain/laudo'
import type { AnaliseSolo, Produto, Talhao } from '@/domain/types'
import { mediaDasAnalises, recomendacaoDaPropriedade } from './mediaPropriedade'
import { metodoSalmo } from './metodos/salmo'
import type { ParametrosRecomendacao } from './recomendacao'

const sp = modeloLaudo('sp-mmolc-resina')
const params: ParametrosRecomendacao = { prnt: 100, modoCalcario: 'superficie', nFoliar: null, classeP: null, produtoN: 'nenhum', produtoK: 'nenhum', produtoP: null, produtividade: 30 }
const analise = (id: string, d: Digitado, extratorP: 'resina' | 'mehlich1' = 'resina'): AnaliseSolo => ({
  id, empresaId: 'e1', talhaoId: id, safra: '2026/27', dataColeta: '2026-08-01', modeloLaudoId: sp.id, extratorP,
  camada0a20: paraInterno(sp, d), camada20a40: paraInterno(sp, {}), criadoPor: 'u', criadoEm: '2026-08-01T00:00:00Z',
})
// 6,5 ha cada, espaçamento 3,5 × 0,7 (4.082 plantas/ha)
const talhao = (id: string, nome: string): Talhao => ({ ...talhoes[0], id, nome, areaHa: 6.5, produtividadeEsperadaScHa: null })
const amostras = [
  { talhao: talhao('a', 'Terreiro'), analise: analise('a', { P: 58, K: 2.1, Ca: 20, Mg: 7, H: 29, Al: 0, B: 0.3, Cu: 5.1, Mn: 31.7, Zn: 6.8 }) },
  { talhao: talhao('b', 'Chegada'), analise: analise('b', { P: 48, K: 2.2, Ca: 15, Mg: 5, H: 34, Al: 0, B: 0.4, Cu: 4, Mn: 11, Zn: 5.9 }) },
  { talhao: talhao('c', 'Campinho'), analise: analise('c', { P: 78, K: 1.1, Ca: 17, Mg: 6, H: 40, Al: 0, B: 0.2, Cu: 4.4, Mn: 8.5, Zn: 13.1 }) },
  { talhao: talhao('d', 'Glória'), analise: analise('d', { P: 47, K: 2.2, Ca: 17, Mg: 6, H: 28, Al: 0, B: 0.3, Cu: 2.5, Mn: 17, Zn: 6 }) },
]
const dose = (r: { itens: { id: string; dose: number | null }[] }, id: string) => r.itens.find((i) => i.id === id)?.dose

describe('média das análises', () => {
  it('média simples por campo; campo vazio fica de fora', () => {
    const m = mediaDasAnalises([analise('x', { P: 10, K: 2 }), analise('y', { P: 20 })])
    expect(m.camada0a20.P).toBe(15)
    expect(m.camada0a20.K).toBeCloseTo(2 * 39.1, 6) // só uma amostra tem K
    expect(m.camada0a20.Ca).toBeNull()
  })
})

describe('recomendação da propriedade (4 talhões da planilha 2, 30 sc/ha)', () => {
  const rec = recomendacaoDaPropriedade(metodoSalmo, amostras, params, [])
  const r = rec.resultado

  it('calcário = média das NC por amostra: (1,74 + 2,28 + 2,40 + 1,74) ÷ 4 = 2,04 t/ha', () => {
    expect(dose(r, 'calagem')).toBe(2.04)
    expect(r.itens.find((i) => i.id === 'calagem')!.passos.map((p) => p.resultado)).toEqual([1.74, 2.28, 2.4, 1.74, 2.04])
  })
  it('N = 30 × 6,9 = 207', () => expect(dose(r, 'N')).toBe(207))
  it('K médio = (2,1 + 2,2 + 1,1 + 2,2) ÷ 4 = 1,9 mmolc → (3 − 1,9) × 94,231 = 103,65 + 30 × 6,5 = 298,65', () => expect(dose(r, 'K2O')).toBe(298.65))
  it('P médio = 57,75 (acima de 40) → só exportação: 30 × 0,66 = 19,8', () => expect(dose(r, 'P2O5')).toBe(19.8))
  it('B médio 0,3 → (0,8 − 0,3) × 2 = 1; Mn médio 17,05 → (25 − 17,05) × 2 = 15,9', () => {
    expect(dose(r, 'B')).toBe(1)
    expect(dose(r, 'Mn')).toBe(15.9)
  })
  it('área somada 26 ha; cada talhão recebe a mesma dose por hectare', () => {
    expect(r.areaHa).toBe(26)
    expect(rec.porTalhao).toHaveLength(4)
    for (const p of rec.porTalhao) {
      expect(dose(p.resultado, 'calagem')).toBe(2.04)
      expect(dose(p.resultado, 'K2O')).toBe(298.65)
      expect(p.resultado.areaHa).toBe(6.5)
    }
    expect(r.plantasPorHa).toBe(4082)
  })
  it('laudos com extratores diferentes são sinalizados', () => {
    const misturado = [...amostras.slice(0, 1), { ...amostras[1], analise: analise('b', { P: 10 }, 'mehlich1') }]
    expect(recomendacaoDaPropriedade(metodoSalmo, misturado, params, []).extratoresMisturados).toBe(true)
    expect(rec.extratoresMisturados).toBe(false)
  })
})

describe('produto para micronutriente e fósforo', () => {
  // Produtos fictícios de teste (garantias digitadas pelo técnico no cadastro).
  const produtos: Produto[] = [
    { id: 'fonte-b', empresaId: 'e1', nome: 'Fonte de B teste', tipo: 'adubo', garantias: { B: 10 } },
    { id: 'fonte-p', empresaId: 'e1', nome: 'Fonte de P teste', tipo: 'adubo', garantias: { P2O5: 20 } },
  ]
  const rec = recomendacaoDaPropriedade(metodoSalmo, amostras, { ...params, produtoP: 'fonte-p', produtosMicro: { B: 'fonte-b' } }, produtos)
  it('B 1 kg/ha ÷ 10% = 10 kg/ha; 10 × 1000 ÷ 4082 = 2,4 g/planta; 26 ha → 260 kg', () => {
    const b = rec.resultado.itens.find((i) => i.id === 'B')!
    expect(b.produto).toMatchObject({ kgHa: 10, gPlanta: 2.4, kgTotal: 260 })
  })
  it('P₂O₅ 19,8 ÷ 20% = 99 kg/ha; por talhão de 6,5 ha = 643,5 → 644 kg', () => {
    expect(rec.resultado.itens.find((i) => i.id === 'P2O5')!.produto?.kgHa).toBe(99)
    expect(rec.porTalhao[0].resultado.itens.find((i) => i.id === 'P2O5')!.produto?.kgTotal).toBe(644)
  })
})
