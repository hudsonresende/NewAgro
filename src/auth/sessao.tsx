/**
 * Sessão simulada do protótipo: login só escolhendo o usuário (sem senha), troca de usuário e de empresa.
 * No sistema real, isso vem da autenticação; a interface (useSessao/usePode) continua a mesma.
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { empresas } from '@/data/mock'
import { usuariosAtuais } from '@/data/repositorio'
import type { Empresa, Id, Usuario } from '@/domain/types'
import { PAPEIS_PADRAO, pode, type Acao, type AlvoAcesso, type ContextoAcesso, type Recurso } from './permissions'

const CHAVE_LOGIN = 'newagro:usuario-logado'

/** Quem abre um link público (relatório, plano) sem estar logado: sem vínculo, não pode nada. */
const VISITANTE: Usuario = { id: 'visitante', nome: 'Visitante', email: '', adminPlataforma: false, vinculos: [] }

function lerLogin(): Id | null {
  try {
    return globalThis.localStorage?.getItem(CHAVE_LOGIN) ?? null
  } catch {
    return null
  }
}

function gravarLogin(id: Id | null) {
  try {
    if (id) globalThis.localStorage?.setItem(CHAVE_LOGIN, id)
    else globalThis.localStorage?.removeItem(CHAVE_LOGIN)
  } catch {
    /* sem localStorage: login só em memória */
  }
}

interface Sessao {
  /** Há alguém logado? Sem login, `usuario` é o visitante (sem permissões). */
  logado: boolean
  usuario: Usuario
  empresa: Empresa
  empresasDoUsuario: Empresa[]
  /** Entra como o usuário escolhido na tela de login. */
  entrar: (id: Id) => void
  sair: () => void
  trocarUsuario: (id: Id) => void
  trocarEmpresa: (id: Id) => void
  acesso: ContextoAcesso
  /** Todos os usuários com algum vínculo (para o seletor da simulação e listas de técnicos). */
  usuarios: Usuario[]
  /** Releia os usuários depois de convidar, mudar papel ou remover. */
  recarregarUsuarios: () => void
}

const SessaoContext = createContext<Sessao | null>(null)

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [usuarios, setUsuarios] = useState(() => usuariosAtuais())
  const [usuarioId, setUsuarioId] = useState<Id | null>(() => {
    const id = lerLogin()
    return id && usuarios.some((u) => u.id === id) ? id : null
  })
  const [empresaId, setEmpresaId] = useState<Id>(() => usuarios.find((u) => u.id === usuarioId)?.vinculos[0]?.empresaId ?? 'e1')

  const valor = useMemo<Sessao>(() => {
    const usuario = usuarios.find((u) => u.id === usuarioId) ?? VISITANTE
    const empresasDoUsuario = empresas.filter((e) => usuario.vinculos.some((v) => v.empresaId === e.id))
    const empresa = empresasDoUsuario.find((e) => e.id === empresaId) ?? empresasDoUsuario[0] ?? empresas[0]
    const trocarUsuario = (id: Id) => {
      const novo = usuarios.find((u) => u.id === id)
      if (!novo) return
      setUsuarioId(id)
      setEmpresaId(novo.vinculos[0]?.empresaId ?? 'e1')
      gravarLogin(id)
    }
    return {
      logado: usuario !== VISITANTE,
      usuario,
      empresa,
      empresasDoUsuario,
      entrar: trocarUsuario,
      sair: () => {
        setUsuarioId(null)
        gravarLogin(null)
      },
      trocarUsuario,
      trocarEmpresa: setEmpresaId,
      acesso: { usuario, empresaId: empresa.id, papeis: PAPEIS_PADRAO },
      usuarios: usuarios.filter((u) => u.vinculos.length > 0 || u.adminPlataforma),
      recarregarUsuarios: () => setUsuarios(usuariosAtuais()),
    }
  }, [usuarioId, empresaId, usuarios])

  return <SessaoContext.Provider value={valor}>{children}</SessaoContext.Provider>
}

export function useSessao() {
  const s = useContext(SessaoContext)
  if (!s) throw new Error('useSessao fora de SessaoProvider')
  return s
}

export function usePode() {
  const { acesso } = useSessao()
  return (acao: Acao, recurso: Recurso, alvo?: AlvoAcesso) => pode(acesso, acao, recurso, alvo)
}

export function Permitido({ acao, recurso, alvo, children }: { acao: Acao; recurso: Recurso; alvo?: AlvoAcesso; children: ReactNode }) {
  const p = usePode()
  return p(acao, recurso, alvo) ? <>{children}</> : null
}
