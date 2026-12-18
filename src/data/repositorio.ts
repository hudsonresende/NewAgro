/**
 * Camada de acesso a dados. As telas só falam com esta interface.
 * Hoje: memória + dados fictícios. Depois: backend real (ex.: Supabase), sem mudar as telas.
 * Todos os métodos recebem a empresa atual: nenhum dado cruza empresas.
 */
import type { AnaliseSolo, EntradaEstoque, Fazenda, Id, OperacaoPlano, Produto, Produtor, Recomendacao, Talhao, Usuario } from '@/domain/types'
import type { LinkProdutor, TipoLink } from '@/domain/linkProdutor'
import { motivoParaNaoExcluirAnalise, motivoParaNaoExcluirRecomendacao } from '@/domain/exclusao'
import { METODOS_OFICIAIS } from '@/engine/metodos/quinta-aproximacao-mg'
import type { ConfigMetodo } from '@/engine/tipos'
import * as mock from './mock'

export interface Repositorio {
  listarProdutores(empresaId: Id): Promise<Produtor[]>
  obterProdutor(empresaId: Id, id: Id): Promise<Produtor | undefined>
  salvarProdutor(p: Produtor): Promise<Produtor>
  listarFazendas(empresaId: Id, produtorId?: Id): Promise<Fazenda[]>
  obterFazenda(empresaId: Id, id: Id): Promise<Fazenda | undefined>
  salvarFazenda(f: Fazenda): Promise<Fazenda>
  listarTalhoes(empresaId: Id, fazendaId?: Id): Promise<Talhao[]>
  obterTalhao(empresaId: Id, id: Id): Promise<Talhao | undefined>
  salvarTalhao(t: Talhao): Promise<Talhao>
  /** Talhão com fazenda e produtor (usado para checar a carteira do técnico). */
  obterContextoTalhao(empresaId: Id, id: Id): Promise<{ talhao: Talhao; fazenda: Fazenda; produtor: Produtor } | undefined>
  listarAnalises(empresaId: Id, talhaoId?: Id): Promise<AnaliseSolo[]>
  salvarAnalise(analise: AnaliseSolo): Promise<AnaliseSolo>
  obterAnalise(empresaId: Id, id: Id): Promise<AnaliseSolo | undefined>
  /** Produtos da plataforma + os da empresa. */
  listarProdutos(empresaId: Id): Promise<Produto[]>
  salvarProduto(p: Produto): Promise<Produto>
  /** Métodos oficiais + cópias da empresa. */
  listarMetodos(empresaId: Id): Promise<ConfigMetodo[]>
  obterMetodo(empresaId: Id, id: string): Promise<ConfigMetodo | undefined>
  salvarMetodo(m: ConfigMetodo): Promise<ConfigMetodo>
  salvarRecomendacao(r: Recomendacao): Promise<Recomendacao>
  listarRecomendacoes(empresaId: Id, talhaoId?: Id): Promise<Recomendacao[]>
  /** Acesso do produtor pelo link compartilhado (sem login no protótipo). */
  obterRecomendacaoPorLink(id: Id): Promise<{ recomendacao: Recomendacao; talhao: Talhao; produtor: Produtor; empresaNome: string; corMarca: string } | undefined>
  /** Relatório da fazenda pelo link compartilhado: a recomendação mais recente de cada talhão na safra. */
  obterRelatorioFazendaPorLink(
    fazendaId: Id,
    safra: string,
  ): Promise<{ fazenda: Fazenda; produtor: Produtor; talhoes: Talhao[]; recomendacoes: Recomendacao[]; empresaNome: string; corMarca: string } | undefined>
  marcarEnviada(empresaId: Id, id: Id): Promise<void>
  /** Link do produtor pelo código (sem empresa: quem abre não está logado). */
  obterLink(codigo: string): Promise<LinkProdutor | undefined>
  /** Links de um relatório ou plano, para reenviar o que ainda vale ou revogar. */
  listarLinks(empresaId: Id, tipo: TipoLink, alvoId: Id): Promise<LinkProdutor[]>
  salvarLink(link: LinkProdutor): Promise<LinkProdutor>
  salvarUsuario(u: Usuario): Promise<Usuario>
  listarOperacoes(empresaId: Id, produtorId: Id, safra?: string): Promise<OperacaoPlano[]>
  salvarOperacao(o: OperacaoPlano): Promise<OperacaoPlano>
  excluirOperacao(empresaId: Id, id: Id): Promise<void>
  /** Exclui a análise e as recomendações dela. Recusa se alguma já foi enviada ao produtor. */
  excluirAnalise(empresaId: Id, id: Id): Promise<void>
  /** Exclui uma recomendação ainda não enviada. */
  excluirRecomendacao(empresaId: Id, id: Id): Promise<void>
  listarEntradasEstoque(empresaId: Id, produtorId: Id): Promise<EntradaEstoque[]>
  salvarEntradaEstoque(e: EntradaEstoque): Promise<EntradaEstoque>
}

/**
 * No protótipo, o que o usuário cria fica no localStorage do navegador (some ao limpar o navegador
 * e não aparece em outro aparelho). No sistema real, isso vai para o backend.
 * v3 (18/12/2026): base recomeçada do zero com o caso do Salmo; o que foi criado na v2 fica para trás.
 */
const CHAVE = `newagro:prototipo:v3:${mock.nomeBase}`

interface Criados {
  produtores: Produtor[]
  fazendas: Fazenda[]
  talhoes: Talhao[]
  analises: AnaliseSolo[]
  produtos: Produto[]
  metodos: ConfigMetodo[]
  recomendacoes: Recomendacao[]
  usuarios: Usuario[]
  operacoes: OperacaoPlano[]
  estoque: EntradaEstoque[]
  links: LinkProdutor[]
  /** Ids excluídos: análises e recomendações (inclusive da base inicial) e operações da base inicial. */
  excluidos: Id[]
}
const vazio = (): Criados => ({ produtores: [], fazendas: [], talhoes: [], analises: [], produtos: [], metodos: [], recomendacoes: [], usuarios: [], operacoes: [], estoque: [], links: [], excluidos: [] })

const criados: Criados = (() => {
  try {
    return { ...vazio(), ...JSON.parse(globalThis.localStorage?.getItem(CHAVE) ?? '') }
  } catch {
    return vazio()
  }
})()

function persistir() {
  try {
    globalThis.localStorage?.setItem(CHAVE, JSON.stringify(criados))
  } catch {
    /* sem localStorage (testes): só memória */
  }
}

/** Junta a base inicial e o que foi criado; um item editado (mesmo id) substitui o da base; excluídos somem. */
function juntar<T extends { id: string }>(base: T[], extra: T[]): T[] {
  const editados = new Map(extra.map((x) => [x.id, x]))
  const excluidos = new Set(criados.excluidos)
  return [...base.filter((x) => !excluidos.has(x.id)).map((x) => editados.get(x.id) ?? x), ...extra.filter((x) => !base.some((b) => b.id === x.id))]
}

/** Apaga tudo o que foi criado ou alterado neste navegador e volta para a base inicial. */
export function recomecarDoZero() {
  Object.assign(criados, vazio())
  persistir()
}

/** Base inicial + criados pelo usuário. */
const todos = {
  produtores: () => juntar(mock.produtores, criados.produtores),
  fazendas: () => juntar(mock.fazendas, criados.fazendas),
  talhoes: () => juntar(mock.talhoes, criados.talhoes),
  analises: () => juntar(mock.analises, criados.analises).filter((a) => !criados.excluidos.includes(a.id)),
  produtos: () => juntar(mock.produtos, criados.produtos),
  metodos: () => [...METODOS_OFICIAIS, ...criados.metodos],
  recomendacoes: () => criados.recomendacoes.filter((r) => !criados.excluidos.includes(r.id)),
  usuarios: () => juntar(mock.usuarios, criados.usuarios),
  operacoes: () => juntar(mock.operacoes, criados.operacoes),
  estoque: () => juntar(mock.estoque, criados.estoque),
}

/** Usuários atuais (fictícios + convidados/alterados). Síncrono porque a sessão simulada precisa na hora. */
export const usuariosAtuais = () => todos.usuarios()

function gravar<K extends keyof Criados>(lista: K, item: Criados[K][number] & { id: string }) {
  const arr = criados[lista] as (typeof item)[]
  const i = arr.findIndex((x) => x.id === item.id)
  if (i >= 0) arr[i] = item
  else arr.push(item)
  persistir()
  return item
}

const daEmpresa = <T extends { empresaId: Id }>(lista: T[], empresaId: Id) => lista.filter((x) => x.empresaId === empresaId)

export const repositorioMemoria: Repositorio = {
  async listarProdutores(empresaId) {
    return daEmpresa(todos.produtores(), empresaId).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  },
  async obterProdutor(empresaId, id) {
    return daEmpresa(todos.produtores(), empresaId).find((p) => p.id === id)
  },
  async salvarProdutor(p) {
    return gravar('produtores', p)
  },
  async listarFazendas(empresaId, produtorId) {
    return daEmpresa(todos.fazendas(), empresaId).filter((f) => !produtorId || f.produtorId === produtorId)
  },
  async obterFazenda(empresaId, id) {
    return daEmpresa(todos.fazendas(), empresaId).find((f) => f.id === id)
  },
  async salvarFazenda(f) {
    return gravar('fazendas', f)
  },
  async listarTalhoes(empresaId, fazendaId) {
    return daEmpresa(todos.talhoes(), empresaId).filter((t) => !fazendaId || t.fazendaId === fazendaId)
  },
  async obterTalhao(empresaId, id) {
    return daEmpresa(todos.talhoes(), empresaId).find((t) => t.id === id)
  },
  async salvarTalhao(t) {
    return gravar('talhoes', t)
  },
  async obterContextoTalhao(empresaId, id) {
    const talhao = daEmpresa(todos.talhoes(), empresaId).find((t) => t.id === id)
    const fazenda = talhao && todos.fazendas().find((f) => f.id === talhao.fazendaId)
    const produtor = fazenda && todos.produtores().find((p) => p.id === fazenda.produtorId)
    return talhao && fazenda && produtor ? { talhao, fazenda, produtor } : undefined
  },
  async listarAnalises(empresaId, talhaoId) {
    return daEmpresa(todos.analises(), empresaId).filter((a) => !talhaoId || a.talhaoId === talhaoId)
  },
  async salvarAnalise(analise) {
    return gravar('analises', analise)
  },
  async obterAnalise(empresaId, id) {
    return daEmpresa(todos.analises(), empresaId).find((a) => a.id === id)
  },
  async listarProdutos(empresaId) {
    return todos.produtos().filter((p) => p.empresaId === null || p.empresaId === empresaId)
  },
  async salvarProduto(p) {
    return gravar('produtos', p)
  },
  async listarMetodos(empresaId) {
    return todos.metodos().filter((m) => m.oficial || m.empresaId === empresaId)
  },
  async obterMetodo(empresaId, id) {
    return (await this.listarMetodos(empresaId)).find((m) => m.id === id)
  },
  async salvarMetodo(m) {
    if (m.oficial) throw new Error('Métodos oficiais não podem ser alterados; faça uma cópia.')
    return gravar('metodos', m)
  },
  async salvarRecomendacao(r) {
    return gravar('recomendacoes', r)
  },
  async listarRecomendacoes(empresaId, talhaoId) {
    return daEmpresa(todos.recomendacoes(), empresaId).filter((r) => !talhaoId || r.talhaoId === talhaoId)
  },
  async obterRecomendacaoPorLink(id) {
    const recomendacao = todos.recomendacoes().find((r) => r.id === id)
    if (!recomendacao) return undefined
    const ctx = await this.obterContextoTalhao(recomendacao.empresaId, recomendacao.talhaoId)
    const empresa = mock.empresas.find((e) => e.id === recomendacao.empresaId)
    if (!ctx || !empresa) return undefined
    return { recomendacao, talhao: ctx.talhao, produtor: ctx.produtor, empresaNome: empresa.marca.nomeExibicao, corMarca: empresa.marca.corPrimaria }
  },
  async obterRelatorioFazendaPorLink(fazendaId, safra) {
    const fazenda = todos.fazendas().find((f) => f.id === fazendaId)
    if (!fazenda) return undefined
    const produtor = todos.produtores().find((p) => p.id === fazenda.produtorId && p.empresaId === fazenda.empresaId)
    const empresa = mock.empresas.find((e) => e.id === fazenda.empresaId)
    if (!produtor || !empresa) return undefined
    const talhoes = daEmpresa(todos.talhoes(), fazenda.empresaId).filter((t) => t.fazendaId === fazenda.id)
    const ultimas = new Map<string, Recomendacao>()
    for (const r of daEmpresa(todos.recomendacoes(), fazenda.empresaId)) {
      if (r.resultado.safra !== safra || !talhoes.some((t) => t.id === r.talhaoId)) continue
      const atual = ultimas.get(r.talhaoId)
      if (!atual || r.criadoEm > atual.criadoEm) ultimas.set(r.talhaoId, r)
    }
    return { fazenda, produtor, talhoes, recomendacoes: [...ultimas.values()], empresaNome: empresa.marca.nomeExibicao, corMarca: empresa.marca.corPrimaria }
  },
  async marcarEnviada(empresaId, id) {
    const r = daEmpresa(todos.recomendacoes(), empresaId).find((x) => x.id === id)
    if (r) gravar('recomendacoes', { ...r, enviadoEm: new Date().toISOString() })
  },
  async salvarUsuario(u) {
    return gravar('usuarios', u)
  },
  async listarOperacoes(empresaId, produtorId, safra) {
    return daEmpresa(todos.operacoes(), empresaId)
      .filter((o) => o.produtorId === produtorId && (!safra || o.safra === safra))
      .sort((a, b) => a.dataSugerida.localeCompare(b.dataSugerida) || a.criadoEm.localeCompare(b.criadoEm))
  },
  async salvarOperacao(o) {
    return gravar('operacoes', o)
  },
  async excluirOperacao(empresaId, id) {
    if (!todos.operacoes().some((o) => o.id === id && o.empresaId === empresaId)) return
    criados.operacoes = criados.operacoes.filter((o) => o.id !== id)
    if (mock.operacoes.some((o) => o.id === id)) criados.excluidos.push(id)
    persistir()
  },
  async excluirAnalise(empresaId, id) {
    const analise = daEmpresa(todos.analises(), empresaId).find((a) => a.id === id)
    if (!analise) return
    const recs = daEmpresa(todos.recomendacoes(), empresaId).filter((r) => r.analiseId === id)
    const motivo = motivoParaNaoExcluirAnalise(recs)
    if (motivo) throw new Error(motivo)
    criados.excluidos.push(id, ...recs.map((r) => r.id))
    persistir()
  },
  async obterLink(codigo) {
    return criados.links.find((l) => l.codigo === codigo)
  },
  async listarLinks(empresaId, tipo, alvoId) {
    return daEmpresa(criados.links, empresaId).filter((l) => l.tipo === tipo && l.alvoId === alvoId)
  },
  async salvarLink(link) {
    const i = criados.links.findIndex((l) => l.codigo === link.codigo)
    if (i >= 0) criados.links[i] = link
    else criados.links.push(link)
    persistir()
    return link
  },
  async excluirRecomendacao(empresaId, id) {
    const r = daEmpresa(todos.recomendacoes(), empresaId).find((x) => x.id === id)
    if (!r) return
    const motivo = motivoParaNaoExcluirRecomendacao(r)
    if (motivo) throw new Error(motivo)
    criados.excluidos.push(id)
    persistir()
  },
  async listarEntradasEstoque(empresaId, produtorId) {
    return daEmpresa(todos.estoque(), empresaId).filter((e) => e.produtorId === produtorId)
  },
  async salvarEntradaEstoque(e) {
    return gravar('estoque', e)
  },
}

export const repositorio: Repositorio = repositorioMemoria

/** Copia um método (oficial ou não) para a empresa, pronto para editar. */
export function copiarMetodo(origem: ConfigMetodo, empresaId: Id): ConfigMetodo {
  const copia: ConfigMetodo = structuredClone(origem)
  return {
    ...copia,
    id: `${origem.id}-copia-${crypto.randomUUID().slice(0, 8)}`,
    nome: `${origem.nome} (cópia)`,
    oficial: false,
    empresaId,
    copiadoDe: origem.id,
    versao: `${origem.versao} – cópia de ${new Date().toLocaleDateString('pt-BR')}`,
  }
}
