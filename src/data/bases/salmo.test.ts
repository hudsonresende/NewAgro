/**
 * A base do Salmo reproduz as duas planilhas que ele enviou (17/12/2026).
 * Números esperados: células das planilhas (arquivos do projeto, conhecimento/fontes/), indicadas em cada teste.
 */
import { describe, expect, it } from 'vitest'
import { calcularDerivados } from '@/engine/derivados'
import { metodoSalmo } from '@/engine/metodos/salmo'
import { resumirPlano } from '@/engine/planoSafra'
import { gerarRecomendacao, type ParametrosRecomendacao } from '@/engine/recomendacao'
import * as salmo from './salmo'

const params: ParametrosRecomendacao = { prnt: 80, modoCalcario: 'superficie', nFoliar: null, classeP: null, produtoN: 'nenhum', produtoK: 'nenhum', produtoP: null }
const talhao = (id: string) => salmo.talhoes.find((t) => t.id === id)!
const analiseDe = (talhaoId: string) => salmo.analises.find((a) => a.talhaoId === talhaoId)!
const rec = (talhaoId: string) => gerarRecomendacao(metodoSalmo, analiseDe(talhaoId), talhao(talhaoId), params, [])
const dose = (r: ReturnType<typeof gerarRecomendacao>, id: string) => r.itens.find((i) => i.id === id)?.dose

describe('cadastro da base do Salmo', () => {
  it('uma empresa, o Salmo (admin) e o admin da plataforma; o Salmo abre o app', () => {
    expect(salmo.empresas).toHaveLength(1)
    expect(salmo.usuarios.map((u) => u.nome)).toEqual(['Salmo', 'Admin da plataforma'])
    expect(salmo.usuarioPadraoId).toBe('u-salmo')
  })
  it('dois produtores das planilhas, na carteira do Salmo', () => {
    expect(salmo.produtores.map((p) => p.nome)).toEqual(['Valdir Aparecido', 'José Orlando Fernandes']) // nomes completos, como nos arquivos das planilhas
    expect(salmo.produtores.every((p) => p.tecnicoId === 'u-salmo')).toBe(true)
  })
  it('Valdir: 36 ha, 26 em produção (4 talhões do laudo) e 10 esqueletados, como a aba "Planejamento agronômico" (C3 e C9)', () => {
    const doValdir = salmo.talhoes.filter((t) => t.fazendaId === 'f-valdir')
    expect(doValdir.reduce((s, t) => s + t.areaHa, 0)).toBe(36)
    expect(doValdir.filter((t) => t.fase === 'producao').reduce((s, t) => s + t.areaHa, 0)).toBe(26)
    expect(doValdir.filter((t) => t.fase === 'esqueletada').reduce((s, t) => s + t.areaHa, 0)).toBe(10)
  })
  it('5 laudos no padrão SP/IAC (P resina) na safra 2026/27', () => {
    expect(salmo.analises).toHaveLength(5)
    expect(salmo.analises.every((a) => a.modeloLaudoId === 'sp-mmolc-resina' && a.extratorP === 'resina' && a.safra === '2026/27')).toBe(true)
  })
  it('39 insumos da aba Estoque + Ureia e KCl da plataforma; ids sem repetição', () => {
    expect(salmo.produtos).toHaveLength(41)
    expect(new Set(salmo.produtos.map((p) => p.id)).size).toBe(41)
    expect(salmo.produtos.filter((p) => p.empresaId === 'e1' && p.tipo === 'insumo')).toHaveLength(39)
  })
  it('todo produto das operações existe no cadastro', () => {
    const ids = new Set(salmo.produtos.map((p) => p.id))
    expect(salmo.operacoes.flatMap((o) => o.itens).every((i) => ids.has(i.produtoId))).toBe(true)
    expect(salmo.estoque.every((e) => ids.has(e.produtoId))).toBe(true)
  })
})

describe('laudos: índices iguais aos da planilha', () => {
  // Valdir, aba "Análise e recomendação de solo": SB (M5:M8) e CTC (N5:N8), em mmolc/dm³ → cmolc/dm³ no sistema (÷ 10)
  const casos: [string, number, number][] = [
    ['t-terreiro', 2.91, 5.81],
    ['t-chegada', 2.22, 5.62],
    ['t-campinho', 2.41, 6.41],
    ['t-gloria', 2.52, 5.32],
    // José Orlando: SB 128,7 (M5); CTC 158,7 (N5) na planilha = H + SB; com o Al (1 mmolc), 159,7
    ['t-talhao-01', 12.87, 15.97],
  ]
  for (const [id, sb, t] of casos)
    it(`${id}: SB ${sb} e CTC ${t} cmolc/dm³`, () => {
      const d = calcularDerivados(analiseDe(id).camada0a20)
      expect(d.SB).toBeCloseTo(sb, 2)
      expect(d.T).toBeCloseTo(t, 2)
    })
})

describe('recomendação pelo método do Salmo, com os dados da base', () => {
  it('José Orlando, talhão 01 com 40 sc/ha no cadastro: calcário 0; N 276; P₂O₅ 26,4; K₂O 260 (planilha C30, C32, C33, C34)', () => {
    const r = rec('t-talhao-01')
    expect(dose(r, 'calagem')).toBe(0)
    expect(dose(r, 'N')).toBe(276)
    expect(dose(r, 'P2O5')).toBe(26.4)
    expect(dose(r, 'K2O')).toBe(260)
  })
  it('Valdir: calcário por talhão 1,74; 2,28; 2,40; 1,74 t/ha (AH5:AH8)', () => {
    expect(['t-terreiro', 't-chegada', 't-campinho', 't-gloria'].map((id) => dose(rec(id), 'calagem'))).toEqual([1.74, 2.28, 2.4, 1.74])
  })
  it('Valdir sem produção esperada (a planilha também está em branco): N, P e K ficam a conferir', () => {
    const r = rec('t-terreiro')
    expect(dose(r, 'N')).toBeNull()
  })
})

describe('plano da safra do Valdir', () => {
  const talhoesValdir = salmo.talhoes.filter((t) => t.fazendaId === 'f-valdir')
  const r = resumirPlano(salmo.operacoes, talhoesValdir, salmo.produtos, salmo.estoque)

  it('24 operações da aba "P. A. - Planejado" (124 linhas de produto), 8 já aplicadas', () => {
    expect(r.operacoes).toHaveLength(24)
    expect(salmo.operacoes.flatMap((o) => o.itens)).toHaveLength(124)
    expect(r.aplicadas).toBe(8)
  })
  it('custo do que foi aplicado = soma da coluna R$ (Q3:Q51) da aba "Planejamento agronômico" = R$ 56.841,84', () => {
    expect(r.custoAplicado).toBe(56841.84)
  })
  it('custo do plano inteiro: dose × área × % × preço médio de cada linha do "P. A. - Planejado" = R$ 156.096,89', () => {
    // Soma das 124 linhas feita fora do sistema, com os preços da aba Estoque (coluna H).
    expect(r.custoTotal).toBe(156096.89)
  })
  it('"Utilizado" no estoque = coluna "Utilizado" da aba Estoque (J3:J41), produto a produto', () => {
    // A fórmula da planilha soma a aba "Planejamento agronômico" (o realizado).
    const utilizado: Record<string, number> = {
      Oberon: 18, 'Essencial pH': 21.6, 'CPNutri CaB': 104, 'Kafé - Pós colheita': 180, 'Kafé - Florada': 180, 'Kafé - Expansão': 180,
      Cantus: 5.4, 'Miravis Duo': 43.2, 'Nativo Plus': 36, 'Sphere Max': 21.6, Curbix: 52, Curyom: 28.8, Piriproxifem: 36, Polytrin: 43.2, Aureo: 72,
    }
    for (const l of r.estoque) expect([l.produto.nome, l.utilizado]).toEqual([l.produto.nome, utilizado[l.produto.nome] ?? 0])
  })
  it('estoque e disponível: Oberon 36,5 L em estoque, 18 usados, 18,5 no galpão (I3, J3, K3)', () => {
    const oberon = r.estoque.find((l) => l.produto.nome === 'Oberon')!
    expect([oberon.emEstoque, oberon.utilizado, oberon.disponivel]).toEqual([36.5, 18, 18.5])
  })
})
