import type { Recomendacao } from './types'

/**
 * O que já foi enviado ao produtor vira histórico: não se exclui, nem pelo admin.
 * Devolvem o motivo da recusa, ou null quando pode excluir.
 */
export function motivoParaNaoExcluirRecomendacao(r: Pick<Recomendacao, 'enviadoEm'>): string | null {
  return r.enviadoEm ? 'Esta recomendação já foi enviada ao produtor e fica no histórico.' : null
}

/** A análise só sai se nenhuma recomendação gerada a partir dela foi enviada; as não enviadas saem junto. */
export function motivoParaNaoExcluirAnalise(recomendacoesDaAnalise: Pick<Recomendacao, 'enviadoEm'>[]): string | null {
  const enviadas = recomendacoesDaAnalise.filter((r) => r.enviadoEm).length
  return enviadas > 0 ? `Esta análise tem ${enviadas} recomendação(ões) já enviada(s) ao produtor e fica no histórico.` : null
}
