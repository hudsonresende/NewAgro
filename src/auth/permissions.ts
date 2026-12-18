/**
 * Permissões do NewAgro.
 *
 * Permissão = recurso + ação + escopo. Papéis são conjuntos de permissões e ficam em dados
 * (configuráveis por empresa no futuro), não espalhados pelo código.
 * Telas e botões perguntam sempre a `pode()`; no backend, a mesma regra vira política de acesso no banco.
 */
import type { Id, Usuario } from '@/domain/types'

export const RECURSOS = [
  'empresa',
  'usuario',
  'produtor',
  'fazenda',
  'talhao',
  'analise',
  'recomendacao',
  'metodo',
  'produto',
  /** Plano da safra (operações, execução e custos). */
  'plano',
  /** Lançar o que foi aplicado na lavoura (marcar a operação do plano como aplicada). */
  'aplicacao',
  /** Estoque de insumos do produtor. */
  'estoque',
] as const
export type Recurso = (typeof RECURSOS)[number]

export const ACOES = ['ver', 'criar', 'editar', 'excluir', 'enviar'] as const
export type Acao = (typeof ACOES)[number]

/** carteira = só os produtores do próprio técnico; empresa = toda a empresa. */
export type Escopo = 'carteira' | 'empresa'

export interface Permissao {
  recurso: Recurso
  acao: Acao
  escopo: Escopo
}

export interface Papel {
  id: Id
  nome: string
  descricao: string
  permissoes: Permissao[]
}

const todas = (recursos: readonly Recurso[], acoes: readonly Acao[], escopo: Escopo): Permissao[] =>
  recursos.flatMap((recurso) => acoes.map((acao) => ({ recurso, acao, escopo })))

const DADOS_DE_CAMPO: Recurso[] = ['produtor', 'fazenda', 'talhao', 'analise']

/** Papéis padrão. Cada empresa poderá copiar e ajustar. */
export const PAPEIS_PADRAO: Papel[] = [
  {
    id: 'admin-empresa',
    nome: 'Admin da empresa',
    descricao: 'Gerencia usuários, métodos, produtos e marca; faz tudo que o técnico faz.',
    permissoes: todas(RECURSOS.filter((r) => r !== 'empresa'), ACOES, 'empresa').concat([
      { recurso: 'empresa', acao: 'ver', escopo: 'empresa' },
      { recurso: 'empresa', acao: 'editar', escopo: 'empresa' },
    ]),
  },
  {
    id: 'tecnico',
    nome: 'Técnico',
    descricao: 'Cadastra, lança análises e gera, ajusta e envia recomendações da própria carteira; exclui o que ainda não foi enviado.',
    permissoes: [
      ...todas(DADOS_DE_CAMPO, ['ver', 'criar', 'editar'], 'carteira'),
      // Excluir análise e recomendação vale só para o que ainda não foi enviado ao produtor (regra em domain/exclusao.ts).
      ...todas(['analise'], ['excluir'], 'carteira'),
      ...todas(['recomendacao'], ['ver', 'criar', 'editar', 'enviar', 'excluir'], 'carteira'),
      ...todas(['plano', 'estoque'], ['ver', 'criar', 'editar', 'excluir'], 'carteira'),
      ...todas(['plano'], ['enviar'], 'carteira'),
      ...todas(['aplicacao'], ['ver', 'criar', 'editar'], 'carteira'),
      ...todas(['metodo', 'produto'], ['ver'], 'empresa'),
    ],
  },
  {
    id: 'assistente',
    nome: 'Assistente',
    descricao: 'Lança análises, cadastros, o que foi aplicado e o estoque; não planeja nem envia recomendação.',
    permissoes: [
      ...todas(DADOS_DE_CAMPO, ['ver', 'criar', 'editar'], 'carteira'),
      ...todas(['recomendacao', 'metodo', 'produto', 'plano'], ['ver'], 'carteira'),
      ...todas(['aplicacao', 'estoque'], ['ver', 'criar', 'editar'], 'carteira'),
    ],
  },
  {
    id: 'leitura',
    nome: 'Leitura',
    descricao: 'Vê tudo da empresa, sem alterar.',
    permissoes: todas(RECURSOS, ['ver'], 'empresa'),
  },
]

export interface ContextoAcesso {
  usuario: Usuario
  empresaId: Id
  papeis: Papel[]
}

export interface AlvoAcesso {
  /** Empresa dona do dado. Omitido = recurso genérico da empresa atual (ex.: listar). */
  empresaId?: Id
  /** Técnico responsável pela carteira do dado, quando houver. */
  tecnicoId?: Id
}

/**
 * Única função que decide acesso.
 * Admin da plataforma NÃO tem passe livre nos dados: só vê e mexe nos dados de uma empresa onde tem vínculo,
 * como qualquer usuário (a área da plataforma é liberada à parte, por `usuario.adminPlataforma`).
 * Escopo "carteira" só libera dados cujo tecnicoId é o do usuário, de um técnico que ele atende
 * (vinculo.carteiraDe) ou sem dono definido.
 */
export function pode(ctx: ContextoAcesso, acao: Acao, recurso: Recurso, alvo: AlvoAcesso = {}): boolean {
  if (alvo.empresaId && alvo.empresaId !== ctx.empresaId) return false

  const vinculo = ctx.usuario.vinculos.find((v) => v.empresaId === ctx.empresaId)
  if (!vinculo) return false
  const papel = ctx.papeis.find((p) => p.id === vinculo.papelId)
  if (!papel) return false

  return papel.permissoes.some((p) => {
    if (p.recurso !== recurso || p.acao !== acao) return false
    if (p.escopo === 'empresa') return true
    return alvo.tecnicoId === undefined || alvo.tecnicoId === ctx.usuario.id || (vinculo.carteiraDe ?? []).includes(alvo.tecnicoId)
  })
}
