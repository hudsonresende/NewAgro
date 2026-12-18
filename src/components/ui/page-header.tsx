import type { ReactNode } from 'react'
import { BotaoVoltar, type DestinoVoltar } from './voltar'

/** Cabeçalho da tela. voltar = para onde o botão "Voltar" leva (um nível acima na jornada). */
export function PageHeader({ titulo, descricao, acoes, voltar }: { titulo: string; descricao?: ReactNode; acoes?: ReactNode; voltar?: DestinoVoltar }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        {voltar && <BotaoVoltar para={voltar} className="mb-1" />}
        <h1 className="text-xl font-semibold md:text-2xl">{titulo}</h1>
        {descricao && <p className="mt-1 text-sm text-texto-suave">{descricao}</p>}
      </div>
      {acoes && <div className="flex gap-2">{acoes}</div>}
    </div>
  )
}

export function EmptyState({ titulo, descricao }: { titulo: string; descricao?: string }) {
  return (
    <div className="rounded-cartao border border-dashed border-borda p-8 text-center">
      <p className="font-medium">{titulo}</p>
      {descricao && <p className="mt-1 text-sm text-texto-suave">{descricao}</p>}
    </div>
  )
}
