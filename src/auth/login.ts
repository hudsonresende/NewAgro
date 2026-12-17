import { empresas } from '@/data/mock'
import type { Id, Usuario } from '@/domain/types'
import { PAPEIS_PADRAO } from './permissions'

/** Regras da tela de entrar (login simulado do protótipo). */

/** Usuário que aparece marcado na tela de entrar: o Salmo. */
export const USUARIO_PADRAO_LOGIN: Id = 'u-salmo'

/** Quem aparece marcado: o padrão (Salmo) se existir; senão, o primeiro da lista. */
export function usuarioInicialLogin(usuarios: Usuario[], padrao: Id): Id | undefined {
  return (usuarios.find((u) => u.id === padrao) ?? usuarios[0])?.id
}

/** Lista para escolher: o padrão primeiro, os demais na ordem do cadastro. */
export function ordenarParaLogin(usuarios: Usuario[], padrao: Id): Usuario[] {
  return [...usuarios].sort((a, b) => Number(b.id === padrao) - Number(a.id === padrao))
}

/** "Papel · Empresa" de cada vínculo, para saber o que o usuário vai ver ao entrar. */
export function descreverAcesso(u: Usuario): string[] {
  const linhas = u.vinculos.map((v) => {
    const papel = PAPEIS_PADRAO.find((p) => p.id === v.papelId)?.nome ?? v.papelId
    const empresa = empresas.find((e) => e.id === v.empresaId)?.nome ?? v.empresaId
    return `${papel} · ${empresa}`
  })
  return u.adminPlataforma ? ['Admin da plataforma (vê todas as empresas)', ...linhas] : linhas
}
