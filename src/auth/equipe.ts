import type { Id, Usuario, Vinculo } from '@/domain/types'
import { PAPEIS_PADRAO } from './permissions'

/** Regras da equipe de uma empresa: convidar, mudar papel, carteira do assistente, remover. */

export const papelDe = (u: Usuario, empresaId: Id) => u.vinculos.find((v) => v.empresaId === empresaId)

export const membros = (usuarios: Usuario[], empresaId: Id) => usuarios.filter((u) => papelDe(u, empresaId))

const admins = (usuarios: Usuario[], empresaId: Id) => membros(usuarios, empresaId).filter((u) => papelDe(u, empresaId)!.papelId === 'admin-empresa')

const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())

export interface Convite {
  nome: string
  email: string
  papelId: Id
}

export function validarConvite(c: Convite, usuarios: Usuario[], empresaId: Id): Record<string, string> {
  const e: Record<string, string> = {}
  if (c.nome.trim().length < 3) e.nome = 'Informe o nome (mínimo 3 letras).'
  if (!emailValido(c.email)) e.email = 'Informe um e-mail válido.'
  else {
    const existente = usuarios.find((u) => u.email.toLowerCase() === c.email.trim().toLowerCase())
    if (existente && papelDe(existente, empresaId)) e.email = `${existente.nome} já faz parte da equipe.`
  }
  if (!PAPEIS_PADRAO.some((p) => p.id === c.papelId)) e.papelId = 'Escolha um papel.'
  return e
}

/**
 * Aplica o convite: se o e-mail já tem conta (em outra empresa), só ganha o vínculo; senão, cria o usuário.
 * Devolve o usuário a salvar.
 */
export function aplicarConvite(c: Convite, usuarios: Usuario[], empresaId: Id, novoId: () => Id): Usuario {
  const vinculo: Vinculo = { empresaId, papelId: c.papelId }
  const existente = usuarios.find((u) => u.email.toLowerCase() === c.email.trim().toLowerCase())
  if (existente) return { ...existente, vinculos: [...existente.vinculos, vinculo] }
  return { id: novoId(), nome: c.nome.trim(), email: c.email.trim().toLowerCase(), adminPlataforma: false, vinculos: [vinculo] }
}

/** Muda o papel (e a carteira, para assistente) de um usuário na empresa. Devolve erro ou o usuário alterado. */
export function mudarVinculo(u: Usuario, empresaId: Id, papelId: Id, carteiraDe: Id[] | undefined, usuarios: Usuario[]): { erro: string } | { usuario: Usuario } {
  const atual = papelDe(u, empresaId)
  if (!atual) return { erro: `${u.nome} não faz parte da equipe.` }
  if (atual.papelId === 'admin-empresa' && papelId !== 'admin-empresa' && admins(usuarios, empresaId).length === 1)
    return { erro: 'A empresa precisa ter pelo menos um admin.' }
  const vinculo: Vinculo = { empresaId, papelId, ...(papelId === 'assistente' ? { carteiraDe: carteiraDe ?? [] } : {}) }
  return { usuario: { ...u, vinculos: u.vinculos.map((v) => (v.empresaId === empresaId ? vinculo : v)) } }
}

/** Tira o usuário da empresa (a conta continua, com os vínculos de outras empresas). */
export function removerDaEmpresa(u: Usuario, empresaId: Id, quemRemove: Id, usuarios: Usuario[], produtoresNaCarteira = 0): { erro: string } | { usuario: Usuario } {
  if (u.id === quemRemove) return { erro: 'Você não pode remover a si mesmo.' }
  if (produtoresNaCarteira > 0) return { erro: `Passe os ${produtoresNaCarteira} produtor(es) de ${u.nome} para outro técnico antes de remover.` }
  const atual = papelDe(u, empresaId)
  if (!atual) return { erro: `${u.nome} não faz parte da equipe.` }
  if (atual.papelId === 'admin-empresa' && admins(usuarios, empresaId).length === 1) return { erro: 'A empresa precisa ter pelo menos um admin.' }
  return { usuario: { ...u, vinculos: u.vinculos.filter((v) => v.empresaId !== empresaId) } }
}

/** Papéis que podem ter carteira de produtores (ser o técnico responsável). */
export const PAPEIS_COM_CARTEIRA = ['tecnico', 'admin-empresa']

/**
 * Passa todos os produtores de um técnico para outro da mesma empresa (antes de remover alguém, férias, troca de região).
 * Devolve erro ou os produtores alterados, a salvar.
 */
export function passarCarteira<P extends { empresaId: Id; tecnicoId: Id }>(
  produtores: P[],
  deId: Id,
  paraId: Id,
  usuarios: Usuario[],
  empresaId: Id,
): { erro: string } | { produtores: P[] } {
  if (deId === paraId) return { erro: 'Escolha outra pessoa para receber a carteira.' }
  const para = usuarios.find((u) => u.id === paraId)
  const vinculo = para && papelDe(para, empresaId)
  if (!para || !vinculo || !PAPEIS_COM_CARTEIRA.includes(vinculo.papelId)) return { erro: 'Quem recebe a carteira precisa ser técnico ou admin da empresa.' }
  const daCarteira = produtores.filter((p) => p.empresaId === empresaId && p.tecnicoId === deId)
  if (daCarteira.length === 0) return { erro: 'Não há produtores nessa carteira.' }
  return { produtores: daCarteira.map((p) => ({ ...p, tecnicoId: paraId })) }
}
