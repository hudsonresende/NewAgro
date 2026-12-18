/**
 * Plano da safra: quantidades, custos, estoque e ordem de mistura.
 * Reproduz a planilha "Planejamento agronômico" do Salmo:
 *   insumo = dose/ha × área × % da área   ·   R$/ha = dose/ha × preço   ·   R$ = insumo × preço
 *   estoque: utilizado = soma do planejado; disponível = máx(0, estoque − utilizado)
 * Só contas; nenhum número agronômico novo (doses e preços vêm do cadastro do técnico).
 */
import type { EntradaEstoque, OperacaoPlano, Produto, Talhao } from '@/domain/types'

const arred = (v: number, casas = 2) => Math.round(v * 10 ** casas) / 10 ** casas

/** Classes que são agrotóxicos: exigem receituário agronômico assinado por responsável técnico. */
export const CLASSES_COM_RECEITUARIO = ['Acaricida', 'Biológico', 'Fungicida', 'Herbicida', 'Inseticida', 'Nematicida', 'Trat. Solo']

/** Classes usadas na aba Estoque da planilha. */
export const CLASSES_INSUMO = ['Acaricida', 'Adjuvante', 'Biológico', 'Fert. Foliar', 'Fungicida', 'Herbicida', 'Inseticida', 'Nematicida', 'Óleo mineral', 'Óleo vegetal', 'Trat. Solo', 'Outro']

/**
 * Exige receituário quando a classe é de agrotóxico. Em "Trat. Solo", só quando há ingrediente ativo
 * (a planilha põe nessa classe tanto inseticida de solo quanto fertilizante).
 */
export function exigeReceituario(p: Produto): boolean {
  if (!p.classe || !CLASSES_COM_RECEITUARIO.includes(p.classe)) return false
  if (p.classe === 'Trat. Solo') return !!p.ingredienteAtivo && p.ingredienteAtivo !== '---'
  return true
}

/**
 * Ordem de adição no tanque (aba Informativos da planilha do Salmo).
 * 1 água (70% do tanque) · 2 especiais (adjuvantes, corretivos de água) · 3 sólidos · 4 suspensões ·
 * 5 intermediários · 6 emulsões e adjuvantes em óleo · 7 alta solubilidade · 8 fertilizantes foliares · 9 água.
 */
export const GRUPOS_MISTURA: { ordem: number; nome: string; siglas: string[] }[] = [
  { ordem: 2, nome: 'Especiais (adjuvantes, corretivos de água)', siglas: [] },
  { ordem: 3, nome: 'Sólidos', siglas: ['SG', 'SP', 'WP', 'WG'] },
  { ordem: 4, nome: 'Suspensões', siglas: ['CS', 'SC', 'OD'] },
  { ordem: 5, nome: 'Intermediários', siglas: ['SE'] },
  { ordem: 6, nome: 'Emulsões', siglas: ['EC', 'EO', 'EW', 'ME'] },
  { ordem: 7, nome: 'Alta solubilidade', siglas: ['SL'] },
  { ordem: 8, nome: 'Especiais (fertilizantes foliares, espalhantes, antiespumantes)', siglas: [] },
]

/** Grupo de mistura do produto: pela formulação; sem formulação, pela classe. null = não dá para saber. */
export function grupoMistura(p: Produto): { ordem: number; nome: string } | null {
  const sigla = p.formulacao?.trim().toUpperCase()
  const porSigla = sigla ? GRUPOS_MISTURA.find((g) => g.siglas.includes(sigla)) : undefined
  if (porSigla) return porSigla
  const g = (o: number) => GRUPOS_MISTURA.find((x) => x.ordem === o)!
  if (p.classe === 'Adjuvante') return g(2)
  if (p.classe === 'Óleo mineral' || p.classe === 'Óleo vegetal') return { ordem: 6, nome: 'Emulsões (adjuvantes em óleo)' }
  if (p.classe === 'Fert. Foliar') return g(8)
  return null
}

export interface LinhaItem {
  produto: Produto
  doseHa: number
  /** dose × área × % */
  quantidade: number
  /** dose × preço; null sem preço cadastrado */
  custoHa: number | null
  custo: number | null
}

export interface ResumoOperacao {
  operacao: OperacaoPlano
  /** Área que recebe a operação: soma dos talhões × % da área. */
  area: number
  linhas: LinhaItem[]
  custo: number
  /** Custo sem arredondar, para somar totais sem acumular centavos. */
  custoBruto: number
  /** Algum produto sem preço: o custo está incompleto. */
  semPreco: boolean
  receituario: boolean
  /** Produtos na ordem de adição no tanque. */
  ordemMistura: { produto: Produto; grupo: { ordem: number; nome: string } | null }[]
}

export function resumirOperacao(o: OperacaoPlano, talhoes: Talhao[], produtos: Produto[]): ResumoOperacao {
  const areaTalhoes = talhoes.filter((t) => o.talhaoIds.includes(t.id)).reduce((s, t) => s + t.areaHa, 0)
  const area = arred((areaTalhoes * o.percentualArea) / 100, 4)
  const linhas: LinhaItem[] = o.itens.flatMap((i) => {
    const produto = produtos.find((p) => p.id === i.produtoId)
    if (!produto) return []
    const quantidade = arred(i.doseHa * area, 4)
    const preco = produto.precoUnitario ?? null
    return [{ produto, doseHa: i.doseHa, quantidade, custoHa: preco === null ? null : arred(i.doseHa * preco), custo: preco === null ? null : arred(quantidade * preco) }]
  })
  const ordemMistura = linhas
    .map((l) => ({ produto: l.produto, grupo: grupoMistura(l.produto) }))
    .sort((a, b) => (a.grupo?.ordem ?? 99) - (b.grupo?.ordem ?? 99))
  return {
    operacao: o,
    area,
    linhas,
    // Soma sem arredondar cada linha (como a planilha); arredonda só o total.
    custo: arred(linhas.reduce((s, l) => s + (l.produto.precoUnitario === undefined ? 0 : l.quantidade * l.produto.precoUnitario), 0)),
    custoBruto: linhas.reduce((s, l) => s + (l.produto.precoUnitario === undefined ? 0 : l.quantidade * l.produto.precoUnitario), 0),
    semPreco: linhas.some((l) => l.custo === null),
    receituario: linhas.some((l) => exigeReceituario(l.produto)),
    ordemMistura,
  }
}

export interface LinhaEstoque {
  produto: Produto
  /** Soma das entradas. */
  emEstoque: number
  /** Soma de todas as operações planejadas (a coluna "Utilizado" da planilha). */
  planejado: number
  /** Soma das operações já aplicadas. */
  aplicado: number
  /** Entradas − aplicado: o que deve haver no galpão hoje. */
  saldoHoje: number
  /** máx(0, estoque − planejado): sobra depois de cumprir o plano (a coluna "Disponível"). */
  disponivelAposPlano: number
  /** máx(0, planejado − estoque): o que falta comprar para cumprir o plano. */
  comprar: number
}

export interface ResumoPlano {
  operacoes: ResumoOperacao[]
  custoTotal: number
  /** Custo das operações já aplicadas (o "realizado"; na planilha, a aba "Planejamento agronômico"). */
  custoAplicado: number
  /** Área dos talhões que aparecem no plano (cada talhão conta uma vez). */
  areaPlano: number
  custoHa: number | null
  porTalhao: { talhao: Talhao; custo: number; custoHa: number }[]
  estoque: LinhaEstoque[]
  aplicadas: number
}

export function resumirPlano(operacoes: OperacaoPlano[], talhoes: Talhao[], produtos: Produto[], entradas: EntradaEstoque[]): ResumoPlano {
  const ops = operacoes.map((o) => resumirOperacao(o, talhoes, produtos))
  const custoTotal = arred(ops.reduce((s, o) => s + o.custoBruto, 0))
  const idsNoPlano = new Set(operacoes.flatMap((o) => o.talhaoIds))
  const noPlano = talhoes.filter((t) => idsNoPlano.has(t.id))
  const areaPlano = arred(noPlano.reduce((s, t) => s + t.areaHa, 0), 4)

  // Custo por talhão: cada operação reparte o custo pela área de cada talhão que ela cobre.
  const porTalhao = noPlano.map((t) => {
    let custo = 0
    for (const o of operacoes) {
      if (!o.talhaoIds.includes(t.id)) continue
      const area = (t.areaHa * o.percentualArea) / 100
      for (const i of o.itens) {
        const p = produtos.find((x) => x.id === i.produtoId)
        if (p?.precoUnitario !== undefined) custo += i.doseHa * area * p.precoUnitario
      }
    }
    return { talhao: t, custo: arred(custo), custoHa: arred(custo / t.areaHa) }
  })

  const ids = new Set([...ops.flatMap((o) => o.linhas.map((l) => l.produto.id)), ...entradas.map((e) => e.produtoId)])
  const estoque: LinhaEstoque[] = [...ids].flatMap((id) => {
    const produto = produtos.find((p) => p.id === id)
    if (!produto) return []
    const emEstoque = arred(entradas.filter((e) => e.produtoId === id).reduce((s, e) => s + e.quantidade, 0), 4)
    const soma = (lista: ResumoOperacao[]) => arred(lista.flatMap((o) => o.linhas).filter((l) => l.produto.id === id).reduce((s, l) => s + l.quantidade, 0), 4)
    const planejado = soma(ops)
    const aplicado = soma(ops.filter((o) => o.operacao.aplicadaEm))
    return [
      {
        produto,
        emEstoque,
        planejado,
        aplicado,
        saldoHoje: arred(emEstoque - aplicado, 4),
        disponivelAposPlano: arred(Math.max(0, emEstoque - planejado), 4),
        comprar: arred(Math.max(0, planejado - emEstoque), 4),
      },
    ]
  })
  estoque.sort((a, b) => (a.produto.classe ?? '').localeCompare(b.produto.classe ?? '', 'pt-BR') || a.produto.nome.localeCompare(b.produto.nome, 'pt-BR'))

  return {
    operacoes: ops,
    custoTotal,
    custoAplicado: arred(ops.filter((o) => o.operacao.aplicadaEm).reduce((s, o) => s + o.custoBruto, 0)),
    areaPlano,
    custoHa: areaPlano > 0 ? arred(custoTotal / areaPlano) : null,
    porTalhao,
    estoque,
    aplicadas: operacoes.filter((o) => o.aplicadaEm).length,
  }
}

/** Valor em reais no formato brasileiro. */
export const reais = (v: number | null) => (v === null ? '–' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }))

/** Operação sendo digitada (campos ainda podem estar vazios). */
export interface RascunhoOperacao {
  id?: string
  nome: string
  dataSugerida: string
  percentualArea: number | null
  talhaoIds: string[]
  itens: { produtoId: string; doseHa: number | null }[]
}

export function validarOperacao(r: RascunhoOperacao): string[] {
  const e: string[] = []
  if (r.nome.trim().length < 2) e.push('Informe a operação.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.dataSugerida)) e.push('Informe a data sugerida.')
  if (r.talhaoIds.length === 0) e.push('Escolha ao menos um talhão.')
  if (r.percentualArea === null || !(r.percentualArea > 0 && r.percentualArea <= 100)) e.push('A % da área deve estar entre 1 e 100.')
  const itens = r.itens.filter((i) => i.produtoId)
  if (itens.length === 0) e.push('Inclua ao menos um produto.')
  if (itens.some((i) => i.doseHa === null || !(i.doseHa > 0))) e.push('Informe a dose por hectare de cada produto.')
  return e
}
