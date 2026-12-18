/**
 * Plano da safra: quantidades, custos, estoque e ordem de mistura.
 * Reproduz a planilha "Planejamento agronômico" do Salmo:
 *   insumo = dose/ha × área × % da área   ·   R$/ha = dose/ha × preço   ·   R$ = insumo × preço
 *   estoque: utilizado = soma do aplicado; disponível = estoque − utilizado; previsto = soma do que falta aplicar;
 *            comprar = máx(0, previsto − disponível)
 *   planejado e aplicado ficam separados: aplicar com outro produto ou dose não apaga o plano.
 * Só contas; nenhum número agronômico novo (doses e preços vêm do cadastro do técnico).
 */
import { somarAnos } from '@/domain/safra'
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

/** Uma versão da operação (o planejado ou o aplicado): área, produtos e custo. */
export interface VersaoOperacao {
  talhaoIds: string[]
  percentualArea: number
  /** Área que recebe a operação: soma dos talhões × % da área. */
  area: number
  linhas: LinhaItem[]
  custo: number
  /** Custo sem arredondar, para somar totais sem acumular centavos. */
  custoBruto: number
  /** Algum produto sem preço: o custo está incompleto. */
  semPreco: boolean
}

export interface ResumoOperacao extends VersaoOperacao {
  operacao: OperacaoPlano
  /** O que foi aplicado (igual ao planejado quando não houve mudança); null = ainda não aplicada. */
  aplicado: VersaoOperacao | null
  /** O que mudou do planejado para o aplicado, em frases curtas. Vazio = aplicada como planejada. */
  diferencas: string[]
  /** O que vale para custo e estoque: o aplicado, se já aplicada; senão, o planejado. */
  efetiva: VersaoOperacao
  receituario: boolean
  /** Produtos na ordem de adição no tanque (da versão efetiva). */
  ordemMistura: { produto: Produto; grupo: { ordem: number; nome: string } | null }[]
}

type Execucao = Pick<OperacaoPlano, 'talhaoIds' | 'percentualArea' | 'itens'>

/** O que foi aplicado: o realizado, se registrado; senão, o planejado. null = não aplicada. */
export function execucao(o: OperacaoPlano): Execucao | null {
  if (!o.aplicadaEm) return null
  return o.realizado ?? { talhaoIds: o.talhaoIds, percentualArea: o.percentualArea, itens: o.itens }
}

function resumirVersao(v: Execucao, talhoes: Talhao[], produtos: Produto[]): VersaoOperacao {
  const areaTalhoes = talhoes.filter((t) => v.talhaoIds.includes(t.id)).reduce((s, t) => s + t.areaHa, 0)
  const area = arred((areaTalhoes * v.percentualArea) / 100, 4)
  const linhas: LinhaItem[] = v.itens.flatMap((i) => {
    const produto = produtos.find((p) => p.id === i.produtoId)
    if (!produto) return []
    const quantidade = arred(i.doseHa * area, 4)
    const preco = produto.precoUnitario ?? null
    return [{ produto, doseHa: i.doseHa, quantidade, custoHa: preco === null ? null : arred(i.doseHa * preco), custo: preco === null ? null : arred(quantidade * preco) }]
  })
  // Soma sem arredondar cada linha (como a planilha); arredonda só o total.
  const custoBruto = linhas.reduce((s, l) => s + (l.produto.precoUnitario === undefined ? 0 : l.quantidade * l.produto.precoUnitario), 0)
  return { talhaoIds: v.talhaoIds, percentualArea: v.percentualArea, area, linhas, custo: arred(custoBruto), custoBruto, semPreco: linhas.some((l) => l.custo === null) }
}

const fmt = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 4 })

/** Diferenças entre o planejado e o aplicado, para o técnico ver de relance. Só compara; não julga. */
export function compararExecucao(planejado: Execucao, aplicado: Execucao, talhoes: Talhao[], produtos: Produto[]): string[] {
  const d: string[] = []
  const nomeTalhao = (id: string) => talhoes.find((t) => t.id === id)?.nome ?? id
  const nomeProduto = (id: string) => produtos.find((p) => p.id === id)?.nome ?? id
  const un = (id: string) => produtos.find((p) => p.id === id)?.unidade ?? 'kg'
  const saiu = planejado.talhaoIds.filter((t) => !aplicado.talhaoIds.includes(t))
  const entrou = aplicado.talhaoIds.filter((t) => !planejado.talhaoIds.includes(t))
  if (saiu.length) d.push(`Não aplicada em: ${saiu.map(nomeTalhao).join(', ')}`)
  if (entrou.length) d.push(`Aplicada também em: ${entrou.map(nomeTalhao).join(', ')}`)
  if (planejado.percentualArea !== aplicado.percentualArea) d.push(`% da área: ${fmt(planejado.percentualArea)}% planejado, ${fmt(aplicado.percentualArea)}% aplicado`)
  for (const p of planejado.itens) {
    const a = aplicado.itens.find((i) => i.produtoId === p.produtoId)
    if (!a) d.push(`${nomeProduto(p.produtoId)} planejado e não aplicado`)
    else if (a.doseHa !== p.doseHa) d.push(`${nomeProduto(p.produtoId)}: dose de ${fmt(p.doseHa)} para ${fmt(a.doseHa)} ${un(p.produtoId)}/ha`)
  }
  for (const a of aplicado.itens) {
    if (!planejado.itens.some((i) => i.produtoId === a.produtoId)) d.push(`${nomeProduto(a.produtoId)} aplicado sem estar no plano (${fmt(a.doseHa)} ${un(a.produtoId)}/ha)`)
  }
  return d
}

export function resumirOperacao(o: OperacaoPlano, talhoes: Talhao[], produtos: Produto[]): ResumoOperacao {
  const planejado = resumirVersao(o, talhoes, produtos)
  const exec = execucao(o)
  const aplicado = exec ? (o.realizado ? resumirVersao(exec, talhoes, produtos) : planejado) : null
  const efetiva = aplicado ?? planejado
  const ordemMistura = efetiva.linhas
    .map((l) => ({ produto: l.produto, grupo: grupoMistura(l.produto) }))
    .sort((a, b) => (a.grupo?.ordem ?? 99) - (b.grupo?.ordem ?? 99))
  return {
    ...planejado,
    operacao: o,
    aplicado,
    diferencas: exec && o.realizado ? compararExecucao(o, exec, talhoes, produtos) : [],
    efetiva,
    receituario: efetiva.linhas.some((l) => exigeReceituario(l.produto)) || planejado.linhas.some((l) => exigeReceituario(l.produto)),
    ordemMistura,
  }
}

export interface LinhaEstoque {
  produto: Produto
  /** Soma das entradas. */
  emEstoque: number
  /** Soma do que foi aplicado (a coluna "Utilizado" da aba Estoque, que soma o realizado). */
  utilizado: number
  /** Entradas − utilizado: o que deve haver no galpão hoje (a coluna "Disponível"). Negativo = falta lançar entrada. */
  disponivel: number
  /** Soma das operações ainda não aplicadas, pelo planejado: o que ainda vai sair do galpão nesta safra. */
  previsto: number
  /** máx(0, previsto − disponível): o que falta comprar para cumprir o resto do plano. */
  comprar: number
  /** Soma do plano original, aplicado ou não (para comparar com o que foi feito). */
  planejado: number
}

export interface ResumoPlano {
  operacoes: ResumoOperacao[]
  /** Custo da safra: o aplicado das operações feitas + o planejado das que faltam. */
  custoTotal: number
  /** Custo do plano original, todas as operações pelo planejado. */
  custoPlanejado: number
  /** Custo das operações já aplicadas, pelo que foi feito (o "realizado"; na planilha, a aba "Planejamento agronômico"). */
  custoAplicado: number
  /** Área dos talhões que aparecem no plano (cada talhão conta uma vez). */
  areaPlano: number
  custoHa: number | null
  porTalhao: { talhao: Talhao; custo: number; custoHa: number }[]
  estoque: LinhaEstoque[]
  aplicadas: number
  /** Operações aplicadas com alguma diferença do planejado. */
  comDiferenca: number
}

export function resumirPlano(operacoes: OperacaoPlano[], talhoes: Talhao[], produtos: Produto[], entradas: EntradaEstoque[]): ResumoPlano {
  const ops = operacoes.map((o) => resumirOperacao(o, talhoes, produtos))
  const custoTotal = arred(ops.reduce((s, o) => s + o.efetiva.custoBruto, 0))
  const idsNoPlano = new Set(ops.flatMap((o) => [...o.talhaoIds, ...o.efetiva.talhaoIds]))
  const noPlano = talhoes.filter((t) => idsNoPlano.has(t.id))
  const areaPlano = arred(noPlano.reduce((s, t) => s + t.areaHa, 0), 4)

  // Custo por talhão: cada operação (na versão efetiva) reparte o custo pela área de cada talhão que ela cobre.
  const porTalhao = noPlano.map((t) => {
    let custo = 0
    for (const o of operacoes) {
      const v = execucao(o) ?? o
      if (!v.talhaoIds.includes(t.id)) continue
      const area = (t.areaHa * v.percentualArea) / 100
      for (const i of v.itens) {
        const p = produtos.find((x) => x.id === i.produtoId)
        if (p?.precoUnitario !== undefined) custo += i.doseHa * area * p.precoUnitario
      }
    }
    return { talhao: t, custo: arred(custo), custoHa: arred(custo / t.areaHa) }
  })

  const ids = new Set([...ops.flatMap((o) => [...o.linhas, ...o.efetiva.linhas].map((l) => l.produto.id)), ...entradas.map((e) => e.produtoId)])
  const soma = (versoes: VersaoOperacao[], id: string) =>
    arred(versoes.flatMap((v) => v.linhas).filter((l) => l.produto.id === id).reduce((s, l) => s + l.quantidade, 0), 4)
  const estoque: LinhaEstoque[] = [...ids].flatMap((id) => {
    const produto = produtos.find((p) => p.id === id)
    if (!produto) return []
    const emEstoque = arred(entradas.filter((e) => e.produtoId === id).reduce((s, e) => s + e.quantidade, 0), 4)
    const utilizado = soma(ops.flatMap((o) => (o.aplicado ? [o.aplicado] : [])), id)
    const previsto = soma(ops.filter((o) => !o.aplicado), id)
    const disponivel = arred(emEstoque - utilizado, 4)
    return [{ produto, emEstoque, utilizado, disponivel, previsto, comprar: arred(Math.max(0, previsto - Math.max(0, disponivel)), 4), planejado: soma(ops, id) }]
  })
  estoque.sort((a, b) => (a.produto.classe ?? '').localeCompare(b.produto.classe ?? '', 'pt-BR') || a.produto.nome.localeCompare(b.produto.nome, 'pt-BR'))

  return {
    operacoes: ops,
    custoTotal,
    custoPlanejado: arred(ops.reduce((s, o) => s + o.custoBruto, 0)),
    custoAplicado: arred(ops.reduce((s, o) => s + (o.aplicado?.custoBruto ?? 0), 0)),
    areaPlano,
    custoHa: areaPlano > 0 ? arred(custoTotal / areaPlano) : null,
    porTalhao,
    estoque,
    aplicadas: operacoes.filter((o) => o.aplicadaEm).length,
    comDiferenca: ops.filter((o) => o.diferencas.length > 0).length,
  }
}

/**
 * Copia o plano de uma safra para outra (o calendário se repete muito de um ano para o outro; jornada, ajuste 6).
 * Cada operação vai com a data deslocada pelos anos entre as safras e volta a ser só planejada.
 * Leva o que foi feito (o realizado, quando houve mudança), porque é o calendário que de fato funcionou;
 * talhões que não existem mais saem, e a operação sem nenhum talhão fica de fora.
 */
export function copiarPlano(
  origem: OperacaoPlano[],
  destino: { safra: string; anos: number; talhaoIds: string[]; usuarioId: string; agora: string; novoId: () => string },
): OperacaoPlano[] {
  return origem
    .slice()
    .sort((a, b) => a.dataSugerida.localeCompare(b.dataSugerida))
    .flatMap((o) => {
      const v = execucao(o) ?? o
      const talhaoIds = v.talhaoIds.filter((t) => destino.talhaoIds.includes(t))
      if (talhaoIds.length === 0) return []
      return [
        {
          id: destino.novoId(),
          empresaId: o.empresaId,
          produtorId: o.produtorId,
          safra: destino.safra,
          nome: o.nome,
          dataSugerida: somarAnos(o.dataSugerida, destino.anos),
          talhaoIds,
          percentualArea: v.percentualArea,
          itens: v.itens.map((i) => ({ ...i })),
          criadoPor: destino.usuarioId,
          criadoEm: destino.agora,
        },
      ]
    })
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
