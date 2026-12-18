import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'

/**
 * Lista do celular (ListCard/ListRow do UaiTreino): um contorno só em volta de várias linhas, com divisória
 * entre elas, no lugar de um cartão por item. Linha com 56 px no mínimo (alvo de toque).
 */
export function ListaCartao({ children, className, ...props }: { children: ReactNode; className?: string; 'aria-label'?: string }) {
  return (
    <ul className={cn('divide-y divide-borda overflow-hidden rounded-cartao border border-borda bg-superficie shadow-sm', className)} {...props}>
      {children}
    </ul>
  )
}

/** Uma linha. Com `para`, a linha inteira é um link de verdade (abre em nova aba, botão do meio do mouse). */
export function LinhaLista({ para, titulo, texto, fim }: { para?: string; titulo: ReactNode; texto?: ReactNode; fim?: ReactNode }) {
  const miolo = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{titulo}</span>
        {texto && <span className="block text-apoio text-texto-suave">{texto}</span>}
      </span>
      {fim && <span className="flex shrink-0 items-center gap-1">{fim}</span>}
      {para && <ChevronRight className="size-4 shrink-0 text-texto-suave" aria-hidden />}
    </>
  )
  return (
    <li>
      {para ? (
        <Link to={para} className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-marca-50">
          {miolo}
        </Link>
      ) : (
        <div className="flex min-h-14 items-center gap-3 px-4 py-3">{miolo}</div>
      )}
    </li>
  )
}
