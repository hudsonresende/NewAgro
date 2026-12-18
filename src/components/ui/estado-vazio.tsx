import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * Lugar vazio (EstadoVazio do UaiTreino): ícone grande, uma frase e, quando houver, a ação que resolve.
 * Nada de caixa tracejada só com texto.
 */
export function EstadoVazio({ icone: Icone, titulo, descricao, acao }: { icone?: LucideIcon; titulo: string; descricao?: string; acao?: ReactNode }) {
  return (
    <div className="mt-4 flex flex-col items-center gap-2 rounded-cartao border border-borda bg-superficie px-6 py-10 text-center">
      {Icone && (
        <span className="mb-1 flex size-12 items-center justify-center rounded-full bg-marca-50 text-marca-700">
          <Icone className="size-6" aria-hidden />
        </span>
      )}
      <p className="font-medium">{titulo}</p>
      {descricao && <p className="max-w-sm text-apoio text-texto-suave">{descricao}</p>}
      {acao && <div className="mt-2">{acao}</div>}
    </div>
  )
}
