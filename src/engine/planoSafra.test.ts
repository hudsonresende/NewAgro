/**
 * Plano da safra (planilha "Planejamento agronômico"). Produtos, doses e preços fictícios;
 * as contas são as da planilha. A conferência com a planilha real (R$ 56.841,84 e o estoque)
 * foi feita fora do repositório, para não publicar dados do produtor.
 */
import { describe, expect, it } from 'vitest'
import { talhoes as mockTalhoes } from '@/data/bases/testes'
import type { EntradaEstoque, OperacaoPlano, Produto, Talhao } from '@/domain/types'
import { copiarPlano, exigeReceituario, grupoMistura, resumirOperacao, resumirPlano, validarOperacao } from './planoSafra'

const prod = (id: string, classe: string, extra: Partial<Produto> = {}): Produto => ({ id, empresaId: 'e1', nome: id, tipo: 'insumo', garantias: {}, classe, ...extra })
const produtos: Produto[] = [
  prod('adjuvante', 'Adjuvante', { unidade: 'L', precoUnitario: 60 }),
  prod('fungicida', 'Fungicida', { unidade: 'L', formulacao: 'SC', ingredienteAtivo: 'IA teste', precoUnitario: 200 }),
  prod('inseticida', 'Inseticida', { unidade: 'L', formulacao: 'EC', ingredienteAtivo: 'IA teste', precoUnitario: 50 }),
  prod('foliar', 'Fert. Foliar', { unidade: 'L', precoUnitario: 30 }),
  prod('solido', 'Fungicida', { unidade: 'kg', formulacao: 'WG', ingredienteAtivo: 'IA teste' }), // sem preço
]
const talhao = (id: string, area: number): Talhao => ({ ...mockTalhoes[0], id, nome: id, areaHa: area })
const talhoes = [talhao('producao', 26), talhao('esqueletada', 10)]
const op = (id: string, talhaoIds: string[], itens: [string, number][], extra: Partial<OperacaoPlano> = {}): OperacaoPlano => ({
  id, empresaId: 'e1', produtorId: 'p', safra: '2026/27', nome: id, dataSugerida: '2026-08-01', talhaoIds, percentualArea: 100,
  itens: itens.map(([produtoId, doseHa]) => ({ produtoId, doseHa })), criadoPor: 'u', criadoEm: '2026-08-01', ...extra,
})

describe('operação', () => {
  // Pós colheita na produção (26 ha): adjuvante 0,15 L/ha, fungicida 0,5 L/ha, foliar 5 L/ha
  const o = resumirOperacao(op('pos', ['producao'], [['adjuvante', 0.15], ['fungicida', 0.5], ['foliar', 5]]), talhoes, produtos)
  it('insumo = dose × área: 0,15 × 26 = 3,9 L; 0,5 × 26 = 13 L; 5 × 26 = 130 L', () => {
    expect(o.area).toBe(26)
    expect(o.linhas.map((l) => l.quantidade)).toEqual([3.9, 13, 130])
  })
  it('R$/ha = dose × preço: 9; 100; 150 · R$ = insumo × preço: 234; 2.600; 3.900 → 6.734', () => {
    expect(o.linhas.map((l) => l.custoHa)).toEqual([9, 100, 150])
    expect(o.linhas.map((l) => l.custo)).toEqual([234, 2600, 3900])
    expect(o.custo).toBe(6734)
  })
  it('fungicida exige receituário', () => expect(o.receituario).toBe(true))
  it('% da área: 50% de 26 ha = 13 ha → fungicida 6,5 L', () => {
    const meia = resumirOperacao(op('meia', ['producao'], [['fungicida', 0.5]], { percentualArea: 50 }), talhoes, produtos)
    expect(meia.area).toBe(13)
    expect(meia.linhas[0].quantidade).toBe(6.5)
  })
  it('produto sem preço: quantidade sai, custo fica pendente', () => {
    const s = resumirOperacao(op('s', ['producao'], [['solido', 0.15]]), talhoes, produtos)
    expect(s.linhas[0].quantidade).toBe(3.9)
    expect(s.linhas[0].custo).toBeNull()
    expect(s.semPreco).toBe(true)
  })
  it('ordem no tanque: adjuvante (2), sólido WG (3), suspensão SC (4), emulsão EC (6), foliar (8)', () => {
    const t = resumirOperacao(op('t', ['producao'], [['foliar', 1], ['inseticida', 1], ['fungicida', 1], ['solido', 1], ['adjuvante', 1]]), talhoes, produtos)
    expect(t.ordemMistura.map((m) => m.produto.id)).toEqual(['adjuvante', 'solido', 'fungicida', 'inseticida', 'foliar'])
  })
})

describe('plano da safra', () => {
  const ops = [
    op('pos-prod', ['producao'], [['adjuvante', 0.15], ['fungicida', 0.5]], { aplicadaEm: '2026-08-05' }),
    op('pos-esq', ['esqueletada'], [['adjuvante', 0.15], ['fungicida', 0.5]]),
    op('pulv', ['producao', 'esqueletada'], [['inseticida', 2]]),
  ]
  const entradas: EntradaEstoque[] = [
    { id: '1', empresaId: 'e1', produtorId: 'p', produtoId: 'adjuvante', quantidade: 45, data: '2026-08-01', criadoPor: 'u' },
    { id: '2', empresaId: 'e1', produtorId: 'p', produtoId: 'fungicida', quantidade: 10, data: '2026-08-01', criadoPor: 'u' },
    { id: '3', empresaId: 'e1', produtorId: 'p', produtoId: 'fungicida', quantidade: 5, data: '2026-08-02', criadoPor: 'u' },
  ]
  const r = resumirPlano(ops, talhoes, produtos, entradas)

  it('custo: 26 ha (9 + 100) = 2.834; 10 ha (9 + 100) = 1.090; 36 ha × 2 × 50 = 3.600 → 7.524', () => {
    expect(r.operacoes.map((o) => o.custo)).toEqual([2834, 1090, 3600])
    expect(r.custoTotal).toBe(7524)
  })
  it('custo já aplicado: só a 1ª operação (aplicada em 05/08) = 2.834', () => expect(r.custoAplicado).toBe(2834))
  it('R$/ha da safra = 7.524 ÷ 36 = 209', () => {
    expect(r.areaPlano).toBe(36)
    expect(r.custoHa).toBe(209)
  })
  it('por talhão: produção 2.834 + 26 × 100 = 5.434 (209/ha); esqueletada 1.090 + 10 × 100 = 2.090 (209/ha)', () => {
    expect(r.porTalhao.map((p) => [p.talhao.id, p.custo, p.custoHa])).toEqual([['producao', 5434, 209], ['esqueletada', 2090, 209]])
  })
  it('estoque do fungicida: entradas 15; utilizado 13 (aplicado); disponível 2; previsto 5 (falta aplicar); comprar 5 − 2 = 3', () => {
    const f = r.estoque.find((e) => e.produto.id === 'fungicida')!
    expect(f).toMatchObject({ emEstoque: 15, planejado: 18, utilizado: 13, disponivel: 2, previsto: 5, comprar: 3 })
  })
  it('estoque do adjuvante: 45 − 3,9 = 41,1 disponível; previsto 1,5; nada a comprar', () => {
    const a = r.estoque.find((e) => e.produto.id === 'adjuvante')!
    expect(a).toMatchObject({ emEstoque: 45, planejado: 5.4, utilizado: 3.9, disponivel: 41.1, previsto: 1.5, comprar: 0 })
  })
  it('sem mudança na aplicação, o custo da safra é o do plano', () => {
    expect(r.custoPlanejado).toBe(7524)
    expect(r.comDiferenca).toBe(0)
  })
  it('inseticida sem estoque: comprar 72 L', () => expect(r.estoque.find((e) => e.produto.id === 'inseticida')!.comprar).toBe(72))
  it('conta operações aplicadas', () => expect(r.aplicadas).toBe(1))
})

describe('planejado × aplicado (jornada, ajuste 5)', () => {
  // Pós colheita na produção: planejado adjuvante 0,15 + fungicida 0,5 em 100% dos 26 ha.
  // Na hora, aplicou em 50% (13 ha), adjuvante 0,2 L/ha e trocou o fungicida por inseticida 1 L/ha.
  const trocada = op('pos-prod', ['producao'], [['adjuvante', 0.15], ['fungicida', 0.5]], {
    aplicadaEm: '2026-08-05',
    realizado: { talhaoIds: ['producao'], percentualArea: 50, itens: [{ produtoId: 'adjuvante', doseHa: 0.2 }, { produtoId: 'inseticida', doseHa: 1 }] },
  })
  const ops = [trocada, op('pos-esq', ['esqueletada'], [['adjuvante', 0.15], ['fungicida', 0.5]]), op('pulv', ['producao', 'esqueletada'], [['inseticida', 2]])]
  const entradas: EntradaEstoque[] = [
    { id: '1', empresaId: 'e1', produtorId: 'p', produtoId: 'adjuvante', quantidade: 45, data: '2026-08-01', criadoPor: 'u' },
    { id: '2', empresaId: 'e1', produtorId: 'p', produtoId: 'fungicida', quantidade: 15, data: '2026-08-01', criadoPor: 'u' },
  ]
  const r = resumirPlano(ops, talhoes, produtos, entradas)
  const o = r.operacoes[0]

  it('o planejado continua lá: 26 ha, adjuvante 3,9 L e fungicida 13 L = R$ 2.834', () => {
    expect([o.area, o.linhas.map((l) => [l.produto.id, l.quantidade]), o.custo]).toEqual([26, [['adjuvante', 3.9], ['fungicida', 13]], 2834])
  })
  it('o aplicado: 13 ha; adjuvante 0,2 × 13 = 2,6 L (R$ 156); inseticida 1 × 13 = 13 L (R$ 650) → R$ 806', () => {
    expect(o.aplicado!.area).toBe(13)
    expect(o.aplicado!.linhas.map((l) => [l.produto.id, l.quantidade, l.custo])).toEqual([['adjuvante', 2.6, 156], ['inseticida', 13, 650]])
    expect(o.aplicado!.custo).toBe(806)
    expect(o.efetiva).toBe(o.aplicado)
  })
  it('mostra o que mudou', () => {
    expect(o.diferencas).toEqual([
      '% da área: 100% planejado, 50% aplicado',
      'adjuvante: dose de 0,15 para 0,2 L/ha',
      'fungicida planejado e não aplicado',
      'inseticida aplicado sem estar no plano (1 L/ha)',
    ])
    expect(r.comDiferenca).toBe(1)
  })
  it('custo da safra = aplicado 806 + falta aplicar 1.090 + 3.600 = 5.496; plano original 7.524', () => {
    expect(r.custoAplicado).toBe(806)
    expect(r.custoTotal).toBe(5496)
    expect(r.custoPlanejado).toBe(7524)
    expect(r.custoHa).toBe(152.67) // 5.496 ÷ 36 = 152,666…
  })
  it('custo por talhão pelo que foi feito: produção 806 + 26 × 2 × 50 = 3.406 (131/ha); esqueletada 2.090 (209/ha)', () => {
    expect(r.porTalhao.map((p) => [p.talhao.id, p.custo, p.custoHa])).toEqual([['producao', 3406, 131], ['esqueletada', 2090, 209]])
  })
  it('estoque desconta o aplicado: fungicida não saiu (utilizado 0, disponível 15, previsto 5, nada a comprar)', () => {
    expect(r.estoque.find((e) => e.produto.id === 'fungicida')).toMatchObject({ emEstoque: 15, utilizado: 0, disponivel: 15, previsto: 5, comprar: 0, planejado: 18 })
  })
  it('inseticida sem entrada: utilizado 13, disponível −13 (falta lançar a compra), previsto 72, comprar 72', () => {
    expect(r.estoque.find((e) => e.produto.id === 'inseticida')).toMatchObject({ emEstoque: 0, utilizado: 13, disponivel: -13, previsto: 72, comprar: 72 })
  })
  it('adjuvante: 45 − 2,6 = 42,4 disponível; previsto 1,5', () => {
    expect(r.estoque.find((e) => e.produto.id === 'adjuvante')).toMatchObject({ utilizado: 2.6, disponivel: 42.4, previsto: 1.5, comprar: 0 })
  })
  it('aplicada sem mudança: sem diferenças e o aplicado é o planejado', () => {
    const igual = resumirOperacao(op('x', ['producao'], [['adjuvante', 0.15]], { aplicadaEm: '2026-08-05' }), talhoes, produtos)
    expect(igual.diferencas).toEqual([])
    expect(igual.aplicado!.custo).toBe(igual.custo)
  })
  it('talhão que ficou de fora e talhão que entrou', () => {
    const t = resumirOperacao(
      op('t', ['producao'], [['adjuvante', 0.15]], { aplicadaEm: '2026-08-05', realizado: { talhaoIds: ['esqueletada'], percentualArea: 100, itens: [{ produtoId: 'adjuvante', doseHa: 0.15 }] } }),
      talhoes,
      produtos,
    )
    expect(t.diferencas).toEqual(['Não aplicada em: producao', 'Aplicada também em: esqueletada'])
  })
})

describe('copiar o plano para a safra seguinte (jornada, ajuste 6)', () => {
  const origem = [
    op('pulv', ['producao', 'esqueletada'], [['inseticida', 2]], { dataSugerida: '2026-12-01' }),
    op('pos-prod', ['producao'], [['adjuvante', 0.15], ['fungicida', 0.5]], {
      aplicadaEm: '2026-08-05',
      realizado: { talhaoIds: ['producao'], percentualArea: 50, itens: [{ produtoId: 'adjuvante', doseHa: 0.2 }] },
    }),
    op('so-esq', ['esqueletada'], [['foliar', 1]]),
  ]
  let n = 0
  const copia = copiarPlano(origem, { safra: '2027/28', anos: 1, talhaoIds: ['producao'], usuarioId: 'u2', agora: '2027-01-10', novoId: () => `n${++n}` })

  it('em ordem de data, um ano depois, só planejadas, com o que foi feito', () => {
    expect(copia.map((o) => [o.nome, o.dataSugerida, o.safra, o.aplicadaEm, o.realizado])).toEqual([
      ['pos-prod', '2027-08-01', '2027/28', undefined, undefined],
      ['pulv', '2027-12-01', '2027/28', undefined, undefined],
    ])
    expect(copia[0]).toMatchObject({ percentualArea: 50, itens: [{ produtoId: 'adjuvante', doseHa: 0.2 }], criadoPor: 'u2', id: 'n1' })
  })
  it('talhão que não existe mais sai; operação sem talhão fica de fora', () => {
    expect(copia[1].talhaoIds).toEqual(['producao'])
    expect(copia.some((o) => o.nome === 'so-esq')).toBe(false)
  })
})

describe('receituário e mistura', () => {
  it('agrotóxicos exigem receituário; foliar e adjuvante não', () => {
    expect(exigeReceituario(produtos[1])).toBe(true)
    expect(exigeReceituario(produtos[0])).toBe(false)
    expect(exigeReceituario(produtos[3])).toBe(false)
  })
  it('tratamento de solo só exige quando tem ingrediente ativo', () => {
    expect(exigeReceituario(prod('ts', 'Trat. Solo', { ingredienteAtivo: '---' }))).toBe(false)
    expect(exigeReceituario(prod('ts', 'Trat. Solo', { ingredienteAtivo: 'IA teste' }))).toBe(true)
  })
  it('sem formulação nem classe conhecida, a ordem de mistura fica indefinida', () => expect(grupoMistura(prod('x', 'Outro'))).toBeNull())
})

describe('validarOperacao', () => {
  const ok = { nome: 'Pós colheita', dataSugerida: '2026-08-01', percentualArea: 100, talhaoIds: ['t'], itens: [{ produtoId: 'p', doseHa: 1 }] }
  it('aceita operação completa', () => expect(validarOperacao(ok)).toEqual([]))
  it('pede talhão, produto e dose', () => {
    expect(validarOperacao({ ...ok, talhaoIds: [] })).toContain('Escolha ao menos um talhão.')
    expect(validarOperacao({ ...ok, itens: [{ produtoId: '', doseHa: null }] })).toContain('Inclua ao menos um produto.')
    expect(validarOperacao({ ...ok, itens: [{ produtoId: 'p', doseHa: null }] })).toContain('Informe a dose por hectare de cada produto.')
  })
  it('% da área entre 1 e 100', () => expect(validarOperacao({ ...ok, percentualArea: 120 })).toContain('A % da área deve estar entre 1 e 100.'))
})
