/**
 * Recomendação da fazenda talhão a talhão, como a aba "Análise e recomendação de solo" da planilha do Salmo:
 * uma linha por talhão, cada uma com o seu laudo e a sua produção esperada, e o resultado ao lado.
 * Só aplica o mesmo motor a cada talhão; nenhum número agronômico novo.
 */
import type { Id, Produto } from '@/domain/types'
import type { AmostraTalhao } from './mediaPropriedade'
import { gerarRecomendacao, type Nutriente, type ParametrosRecomendacao, type ResultadoRecomendacao } from './recomendacao'
import type { ConfigMetodo } from './tipos'

export interface LinhaFazenda extends AmostraTalhao {
  /** Parâmetros desta linha: os da fazenda + a produção do talhão. */
  params: ParametrosRecomendacao
  resultado: ResultadoRecomendacao
}

/**
 * producoes: produção esperada digitada por talhão (sc/ha). Ausente = a do cadastro do talhão; null = não informada.
 */
export function recomendacaoPorTalhao(
  metodo: ConfigMetodo,
  amostras: AmostraTalhao[],
  params: ParametrosRecomendacao,
  producoes: Record<Id, number | null | undefined>,
  produtos: Produto[],
): LinhaFazenda[] {
  return amostras.map((a) => {
    const p: ParametrosRecomendacao = { ...params, produtividade: producoes[a.talhao.id] }
    if (p.produtividade === undefined) delete p.produtividade
    return { ...a, params: p, resultado: gerarRecomendacao(metodo, a.analise, a.talhao, p, produtos) }
  })
}

/** Colunas da tabela: os itens que aparecem em alguma linha, na ordem do motor. */
export function colunasDaTabela(linhas: { resultado: ResultadoRecomendacao }[]): { id: Nutriente; titulo: string; unidade: string }[] {
  const vistos = new Map<Nutriente, { id: Nutriente; titulo: string; unidade: string }>()
  for (const l of linhas) for (const i of l.resultado.itens) if (!vistos.has(i.id)) vistos.set(i.id, { id: i.id, titulo: i.titulo, unidade: i.unidade })
  return [...vistos.values()]
}
