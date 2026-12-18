import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useTelaGrande } from '@/lib/telaGrande'
import { cn } from '@/lib/utils'
import { LinhaLista, ListaCartao } from './lista'

export interface Coluna<T> {
  titulo: string
  /** O que aparece na célula. */
  celula: (item: T) => ReactNode
  /** Valor para ordenar ao clicar no título. Sem ele, a coluna não ordena. */
  ordenar?: (item: T) => string | number
  /** Coluna secundária: só aparece a partir desta largura (o PC vai de 1024 a 1920 px ou mais). */
  aPartirDe?: 'xl' | '2xl'
  /** Alinha à direita (números). */
  numero?: boolean
}

const A_PARTIR_DE = { xl: 'hidden xl:table-cell', '2xl': 'hidden 2xl:table-cell' } as const

/**
 * Lista que vira tabela no PC (Tabela + ListCard do UaiTreino).
 * PC (1024 px ou mais): tabela com colunas, ordena clicando no título, a primeira coluna é link de verdade.
 * Celular: lista em cartão, uma linha por item, com o que a tela escolher mostrar (`linhaCelular`).
 */
export function ListaOuTabela<T>({
  rotulo,
  itens,
  chave,
  para,
  colunas,
  linhaCelular,
}: {
  /** Nome da tabela para leitor de tela e testes. */
  rotulo: string
  itens: T[]
  chave: (item: T) => string
  para: (item: T) => string
  colunas: Coluna<T>[]
  linhaCelular: (item: T) => { titulo: ReactNode; texto?: ReactNode; fim?: ReactNode }
}) {
  const pc = useTelaGrande()
  const [ordem, setOrdem] = useState<{ coluna: number; sobe: boolean } | null>(null)

  if (!pc) {
    return (
      <ListaCartao aria-label={rotulo}>
        {itens.map((i) => (
          <LinhaLista key={chave(i)} para={para(i)} {...linhaCelular(i)} />
        ))}
      </ListaCartao>
    )
  }

  const ordenados = [...itens]
  if (ordem) {
    const valor = colunas[ordem.coluna].ordenar!
    ordenados.sort((a, b) => {
      const va = valor(a)
      const vb = valor(b)
      const r = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb), 'pt-BR')
      return ordem.sobe ? r : -r
    })
  }

  return (
    <div className="overflow-x-auto rounded-cartao border border-borda bg-superficie shadow-sm">
      <table aria-label={rotulo} className="w-full text-apoio">
        <thead>
          <tr className="border-b border-borda text-left text-legenda text-texto-suave">
            {colunas.map((c, n) => {
              const ativa = ordem?.coluna === n
              return (
                <th
                  key={c.titulo}
                  scope="col"
                  aria-sort={ativa ? (ordem!.sobe ? 'ascending' : 'descending') : undefined}
                  className={cn('px-4 py-2 font-medium', c.numero && 'text-right', c.aPartirDe && A_PARTIR_DE[c.aPartirDe])}
                >
                  {c.ordenar ? (
                    <button
                      type="button"
                      onClick={() => setOrdem({ coluna: n, sobe: ativa ? !ordem!.sobe : true })}
                      className={cn('inline-flex items-center gap-1 hover:text-texto', ativa && 'text-texto')}
                    >
                      {c.titulo}
                      {ativa ? ordem!.sobe ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : <ChevronsUpDown className="size-3 opacity-50" />}
                    </button>
                  ) : (
                    c.titulo
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-borda">
          {ordenados.map((i) => (
            <tr key={chave(i)} className="hover:bg-marca-50">
              {colunas.map((c, n) => (
                <td key={c.titulo} className={cn('px-4 py-2.5', c.numero && 'text-right tabular-nums', c.aPartirDe && A_PARTIR_DE[c.aPartirDe])}>
                  {n === 0 ? (
                    <Link to={para(i)} className="font-medium hover:underline">
                      {c.celula(i)}
                    </Link>
                  ) : (
                    c.celula(i)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
