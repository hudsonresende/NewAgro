import { FlaskConical, Home, Package, ShieldCheck, UserCog, Users, type LucideIcon } from 'lucide-react'

/**
 * O menu do app, como no UaiTreino (lib/navegacaoDoPc de lá).
 * - PC (1024 px ou mais): menu lateral com nomes, em grupos, com tudo à vista.
 * - Celular: barra inferior com as telas do dia a dia (abaCelular), o "+" de criar no meio e "Mais" com o resto.
 * Quem vê cada item é decidido na casca pelas permissões (`chave`); aqui fica só a estrutura, que é testável.
 */
export type ChaveItem = 'inicio' | 'produtores' | 'metodos' | 'produtos' | 'equipe' | 'plataforma'

export interface ItemMenu {
  chave: ChaveItem
  para: string
  rotulo: string
  icone: LucideIcon
  /** Aparece na barra inferior do celular; o resto vai para "Mais". */
  abaCelular: boolean
}

export interface GrupoMenu {
  /** Nulo no primeiro grupo: as telas principais não precisam de título. */
  titulo: string | null
  itens: ItemMenu[]
}

export const GRUPOS_MENU: GrupoMenu[] = [
  {
    titulo: null,
    itens: [
      { chave: 'inicio', para: '/', rotulo: 'Início', icone: Home, abaCelular: true },
      { chave: 'produtores', para: '/produtores', rotulo: 'Produtores', icone: Users, abaCelular: true },
    ],
  },
  {
    // Configurado poucas vezes; o técnico lança análise toda semana. Por isso fica fora da barra do celular.
    titulo: 'Configuração',
    itens: [
      { chave: 'metodos', para: '/metodos', rotulo: 'Métodos', icone: FlaskConical, abaCelular: false },
      { chave: 'produtos', para: '/produtos', rotulo: 'Produtos', icone: Package, abaCelular: false },
      { chave: 'equipe', para: '/equipe', rotulo: 'Equipe', icone: UserCog, abaCelular: false },
    ],
  },
  {
    titulo: 'Plataforma',
    itens: [{ chave: 'plataforma', para: '/admin', rotulo: 'Plataforma', icone: ShieldCheck, abaCelular: false }],
  },
]

/** Filtra itens pelo que o usuário pode ver e tira grupos vazios. */
export function gruposVisiveis(visivel: (chave: ChaveItem) => boolean): GrupoMenu[] {
  return GRUPOS_MENU.map((g) => ({ ...g, itens: g.itens.filter((i) => visivel(i.chave)) })).filter((g) => g.itens.length > 0)
}

/** O item do menu está ativo nesta rota? Início só na raiz; os outros também nas telas de dentro. */
export function itemAtivo(para: string, caminho: string): boolean {
  if (para === '/') return caminho === '/'
  return caminho === para || caminho.startsWith(para + '/')
}

/**
 * A seção do menu a que a tela pertence, para o caminho do cabeçalho no PC ("Produtores › Talhão 1").
 * Talhão, fazenda e plano ficam dentro de Produtores. Nulo quando a tela é o próprio item do menu.
 */
export function secaoDaTela(caminho: string): ItemMenu | null {
  const c = caminho.length > 1 ? caminho.replace(/\/+$/, '') : caminho
  const todos = GRUPOS_MENU.flatMap((g) => g.itens)
  if (todos.some((i) => i.para === c)) return null
  if (/^\/(talhoes|fazendas)\//.test(c)) return todos.find((i) => i.chave === 'produtores')!
  return todos.find((i) => i.para !== '/' && itemAtivo(i.para, c)) ?? null
}

/** Iniciais para o avatar: primeira letra do primeiro e do último nome. */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  const primeira = partes[0][0]
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : ''
  return (primeira + ultima).toUpperCase()
}
