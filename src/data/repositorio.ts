/**
 * Camada de acesso a dados. As telas só falam com esta interface.
 * Hoje: memória + dados fictícios. Depois: backend real (ex.: Supabase), sem mudar as telas.
 * Todos os métodos recebem a empresa atual: nenhum dado cruza empresas.
 */
import type { AnaliseSolo, Fazenda, Id, Produtor, Talhao } from '@/domain/types'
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
    return analise
  },
}

export const repositorio: Repositorio = repositorioMemoria
