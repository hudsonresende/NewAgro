import type { Id } from './types'

/**
 * Link do produtor: o relatório e o plano abrem sem login, mas só com um código secreto, com prazo e que pode ser revogado.
 * Quem é da empresa e tem permissão de ver o dado abre sem código (prévia do técnico).
 */
export type TipoLink = 'recomendacao' | 'fazenda' | 'plano'

export interface LinkProdutor {
  /** Código secreto que vai na URL (?c=...). */
  codigo: string
  empresaId: Id
  tipo: TipoLink
  /** Recomendação, fazenda ou produtor, conforme o tipo. */
  alvoId: Id
  /** Safra do relatório da fazenda e do plano. */
  safra?: string
  criadoPor: Id
  criadoEm: string
  expiraEm: string
  revogadoEm?: string
}

/** Prazo padrão do link: cerca de meia safra. É regra de produto (não agronômica) e pode mudar por empresa depois. */
export const PRAZO_LINK_DIAS = 180

export type SituacaoLink = 'ok' | 'sem-codigo' | 'invalido' | 'expirado' | 'revogado'

export const AVISO_LINK: Record<Exclude<SituacaoLink, 'ok'>, string> = {
  'sem-codigo': 'Este endereço precisa do código que vem no link enviado pelo seu técnico.',
  invalido: 'Este link não é válido. Peça um novo link ao seu técnico.',
  expirado: 'Este link venceu. Peça um novo link ao seu técnico.',
  revogado: 'Este link foi cancelado pelo técnico. Peça um novo link a ele.',
}

/** Código aleatório de 128 bits em base64url (22 caracteres): impossível de adivinhar. */
export function gerarCodigo(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function novoLink(dados: Omit<LinkProdutor, 'codigo' | 'criadoEm' | 'expiraEm' | 'revogadoEm'>, agora = new Date(), prazoDias = PRAZO_LINK_DIAS): LinkProdutor {
  const expira = new Date(agora.getTime() + prazoDias * 24 * 60 * 60 * 1000)
  return { ...dados, codigo: gerarCodigo(), criadoEm: agora.toISOString(), expiraEm: expira.toISOString() }
}

/** O link (se houver) libera este relatório ou plano agora? */
export function situacaoLink(link: LinkProdutor | undefined, codigo: string | null, alvo: { tipo: TipoLink; alvoId: Id; safra?: string }, agora = new Date()): SituacaoLink {
  if (!codigo) return 'sem-codigo'
  if (!link || link.codigo !== codigo || link.tipo !== alvo.tipo || link.alvoId !== alvo.alvoId) return 'invalido'
  if (link.safra !== undefined && link.safra !== alvo.safra) return 'invalido'
  if (link.revogadoEm) return 'revogado'
  if (new Date(link.expiraEm) <= agora) return 'expirado'
  return 'ok'
}

/** Link que ainda vale para reenviar (o mais novo), ou undefined. */
export function linkAtivo(links: LinkProdutor[], alvo: { tipo: TipoLink; alvoId: Id; safra?: string }, agora = new Date()): LinkProdutor | undefined {
  return links
    .filter((l) => situacaoLink(l, l.codigo, alvo, agora) === 'ok')
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))[0]
}
