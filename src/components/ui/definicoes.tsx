import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Lista "rótulo: valor", um item por linha. Padrão para resumir configurações (ex.: regras de um método).
 * Celular: rótulo em cima do valor. PC: rótulo numa coluna fixa à esquerda, valor alinhado à direita dele.
 */
export function Definicoes({ itens, className }: { itens: { rotulo: ReactNode; valor: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn('grid gap-x-6 gap-y-3 text-apoio lg:grid-cols-[11rem_1fr]', className)}>
      {itens.map((it, i) => (
        <div key={i} className="contents">
          <dt className="font-medium">{it.rotulo}</dt>
          <dd className="-mt-2 lg:mt-0">{it.valor}</dd>
        </div>
      ))}
    </dl>
  )
}
