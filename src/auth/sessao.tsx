/**
 * Sessão simulada do protótipo: troca de usuário e de empresa sem login real.
 * No sistema real, isso vem da autenticação; a interface (useSessao/usePode) continua a mesma.
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { empresas, usuarioPadraoId } from '@/data/mock'
import { usuariosAtuais } from '@/data/repositorio'
import type { Empresa, Id, Usuario } from '@/domain/types'
import { PAPEIS_PADRAO, pode, type Acao, type AlvoAcesso, type ContextoAcesso, type Recurso } from './permissions'

interface Sessao {
  usuario: Usuario
  empresa: Empresa
  empresasDoUsuario: Empresa[]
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
  const [usuarioId, setUsuarioId] = useState<Id>(usuarioPadraoId)
  const [empresaId, setEmpresaId] = useState<Id>('e1')
  const [usuarios, setUsuarios] = useState(() => usuariosAtuais())

  const valor = useMemo<Sessao>(() => {
    const usuario = usuarios.find((u) => u.id === usuarioId)!
    const empresasDoUsuario = empresas.filter((e) => usuario.vinculos.some((v) => v.empresaId === e.id))
    const empresa = empresasDoUsuario.find((e) => e.id === empresaId) ?? empresasDoUsuario[0]
    return {
      usuario,
      empresa,
      empresasDoUsuario,
      trocarUsuario: (id) => {
        const novo = usuarios.find((u) => u.id === id)!
        setUsuarioId(id)
        setEmpresaId(novo.vinculos[0].empresaId)
      },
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
