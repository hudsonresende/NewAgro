/**
 * Camada de acesso a dados. As telas só falam com esta interface.
 * Hoje: memória + dados fictícios. Depois: backend real (ex.: Supabase), sem mudar as telas.
 * Todos os métodos recebem a empresa atual: nenhum dado cruza empresas.
 */
import type { AnaliseSolo, Fazenda, Id, Produto, Produtor, Recomendacao, Talhao } from '@/domain/types'
import * as mock from './mock'

export interface Repositorio {
  listarProdutores(empresaId: Id): Promise<Produtor[]>
  obterProdutor(empresaId: Id, id: Id): Promise<Produtor | undefined>
  listarFazendas(empresaId: Id, produtorId: Id): Promise<Fazenda[]>
  listarTalhoes(empresaId: Id, fazendaId?: Id): Promise<Talhao[]>
  obterTalhao(empresaId: Id, id: Id): Promise<Talhao | undefined>
  /** Talhão com fazenda e produtor (usado para checar a carteira do técnico). */
  obterContextoTalhao(empresaId: Id, id: Id): Promise<{ talhao: Talhao; fazenda: Fazenda; produtor: Produtor } | undefined>
  listarAnalises(empresaId: Id, talhaoId: Id): Promise<AnaliseSolo[]>
  salvarAnalise(analise: AnaliseSolo): Promise<AnaliseSolo>
  obterAnalise(empresaId: Id, id: Id): Promise<AnaliseSolo | undefined>
  /** Produtos da plataforma + os da empresa. */
  listarProdutos(empresaId: Id): Promise<Produto[]>
  salvarRecomendacao(r: Recomendacao): Promise<Recomendacao>
  listarRecomendacoes(empresaId: Id, talhaoId: Id): Promise<Recomendacao[]>
  /** Acesso do produtor pelo link compartilhado (sem login no protótipo). */
  obterRecomendacaoPorLink(id: Id): Promise<{ recomendacao: Recomendacao; talhao: Talhao; produtor: Produtor; empresaNome: string; corMarca: string } | undefined>
  marcarEnviada(empresaId: Id, id: Id): Promise<void>
}

/**
 * No protótipo, o que o usuário cria fica no localStorage do navegador (some ao limpar o navegador
 * e não aparece em outro aparelho). No sistema real, isso vai para o backend.
 */
const CHAVE = 'newagro:prototipo:v1'
const persistido: { analises: AnaliseSolo[]; recomendacoes: Recomendacao[] } = (() => {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(CHAVE) ?? '') ?? { analises: [], recomendacoes: [] }
  } catch {
    return { analises: [], recomendacoes: [] }
  }
})()
for (const a of persistido.analises) if (!mock.analises.some((x) => x.id === a.id)) mock.analises.push(a)
const recomendacoes: Recomendacao[] = persistido.recomendacoes
const salvarLocal = () => {
  try {
    const iniciais = new Set(['a1'])
    globalThis.localStorage?.setItem(CHAVE, JSON.stringify({ analises: mock.analises.filter((a) => !iniciais.has(a.id)), recomendacoes }))
  } catch {
    /* sem localStorage (testes): só memória */
  }
}

const daEmpresa = <T extends { empresaId: Id }>(lista: T[], empresaId: Id) => lista.filter((x) => x.empresaId === empresaId)

export const repositorioMemoria: Repositorio = {
  async listarProdutores(empresaId) {
    return daEmpresa(mock.produtores, empresaId)
  },
  async obterProdutor(empresaId, id) {
    return daEmpresa(mock.produtores, empresaId).find((p) => p.id === id)
  },
  async listarFazendas(empresaId, produtorId) {
    return daEmpresa(mock.fazendas, empresaId).filter((f) => f.produtorId === produtorId)
  },
  async listarTalhoes(empresaId, fazendaId) {
    return daEmpresa(mock.talhoes, empresaId).filter((t) => !fazendaId || t.fazendaId === fazendaId)
  },
  async obterTalhao(empresaId, id) {
    return daEmpresa(mock.talhoes, empresaId).find((t) => t.id === id)
  },
  async obterContextoTalhao(empresaId, id) {
    const talhao = daEmpresa(mock.talhoes, empresaId).find((t) => t.id === id)
    const fazenda = talhao && mock.fazendas.find((f) => f.id === talhao.fazendaId)
    const produtor = fazenda && mock.produtores.find((p) => p.id === fazenda.produtorId)
    return talhao && fazenda && produtor ? { talhao, fazenda, produtor } : undefined
  },
  async listarAnalises(empresaId, talhaoId) {
    return daEmpresa(mock.analises, empresaId).filter((a) => a.talhaoId === talhaoId)
  },
  async salvarAnalise(analise) {
    mock.analises.push(analise)
    salvarLocal()
    return analise
  },
  async obterAnalise(empresaId, id) {
    return daEmpresa(mock.analises, empresaId).find((a) => a.id === id)
  },
  async listarProdutos(empresaId) {
    return mock.produtos.filter((p) => p.empresaId === null || p.empresaId === empresaId)
  },
  async salvarRecomendacao(r) {
    const i = recomendacoes.findIndex((x) => x.id === r.id)
    if (i >= 0) recomendacoes[i] = r
    else recomendacoes.push(r)
    salvarLocal()
    return r
  },
  async listarRecomendacoes(empresaId, talhaoId) {
    return daEmpresa(recomendacoes, empresaId).filter((r) => r.talhaoId === talhaoId)
  },
  async obterRecomendacaoPorLink(id) {
    const recomendacao = recomendacoes.find((r) => r.id === id)
    if (!recomendacao) return undefined
    const ctx = await this.obterContextoTalhao(recomendacao.empresaId, recomendacao.talhaoId)
    const empresa = mock.empresas.find((e) => e.id === recomendacao.empresaId)
    if (!ctx || !empresa) return undefined
    return { recomendacao, talhao: ctx.talhao, produtor: ctx.produtor, empresaNome: empresa.marca.nomeExibicao, corMarca: empresa.marca.corPrimaria }
  },
  async marcarEnviada(empresaId, id) {
    const r = daEmpresa(recomendacoes, empresaId).find((x) => x.id === id)
    if (r) r.enviadoEm = new Date().toISOString()
    salvarLocal()
  },
}

export const repositorio: Repositorio = repositorioMemoria
