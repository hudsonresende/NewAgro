import { useSessao } from '@/auth/sessao'
import { resumirPlano } from '@/engine/planoSafra'
import { repositorio } from './repositorio'
import { useConsulta } from './useConsulta'

/** Produtor, talhões, produtos, operações e estoque de uma safra, já resumidos. */
export function usePlano(produtorId: string, safra: string, versao = 0) {
  const { empresa } = useSessao()
  const { dados: produtor, carregando } = useConsulta(() => repositorio.obterProdutor(empresa.id, produtorId), [empresa.id, produtorId])
  const { dados: fazendas = [] } = useConsulta(() => repositorio.listarFazendas(empresa.id, produtorId), [empresa.id, produtorId])
  const { dados: todosTalhoes = [] } = useConsulta(() => repositorio.listarTalhoes(empresa.id), [empresa.id])
  const { dados: produtos = [] } = useConsulta(() => repositorio.listarProdutos(empresa.id), [empresa.id, versao])
  const { dados: operacoes = [] } = useConsulta(() => repositorio.listarOperacoes(empresa.id, produtorId, safra), [empresa.id, produtorId, safra, versao])
  const { dados: entradas = [] } = useConsulta(() => repositorio.listarEntradasEstoque(empresa.id, produtorId), [empresa.id, produtorId, versao])
  const talhoes = todosTalhoes.filter((t) => fazendas.some((f) => f.id === t.fazendaId))
  return { produtor, carregando, fazendas, talhoes, produtos, operacoes, entradas, resumo: resumirPlano(operacoes, talhoes, produtos, entradas) }
}
