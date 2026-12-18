import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type TomDoEstado = 'resolvido' | 'espera' | 'problema' | 'neutro'

const TONS: Record<TomDoEstado, string> = {
  resolvido: 'bg-sucesso-fundo text-sucesso',
  espera: 'bg-alerta-fundo text-alerta',
  problema: 'bg-perigo-fundo text-perigo',
  neutro: 'bg-fundo text-texto-suave border border-borda',
}

/**
 * ESTADO de alguma coisa (enviado, sem análise, aplicada), como o StatusChip do UaiTreino:
 * verde = resolvido, âmbar = espera você, vermelho = problema, neutro = só informação.
 * Para ETIQUETA (fase, categoria, "da empresa", papel) use Badge. A bolinha diz que é estado, e não rótulo.
 */
export function StatusChip({ tom, children, className, title }: { tom: TomDoEstado; children: ReactNode; className?: string; title?: string }) {
  return (
    <span title={title} className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-legenda font-medium whitespace-nowrap', TONS[tom], className)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  )
}
