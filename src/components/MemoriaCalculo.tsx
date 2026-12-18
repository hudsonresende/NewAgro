import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { AConferir } from '@/components/ui/badge'
import type { Passo } from '@/engine/tipos'
import { formatarNumero } from '@/lib/utils'

/** Mostra "de onde sai cada número": fórmula, entradas, resultado e explicação simples. */
export function MemoriaCalculo({ passos }: { passos: Passo[] }) {
  return (
    <ol className="flex flex-col gap-2">
      {passos.map((p) => (
        <ItemPasso key={p.id} passo={p} />
      ))}
    </ol>
  )
}

function ItemPasso({ passo }: { passo: Passo }) {
  const [aberto, setAberto] = useState(false)
  return (
    <li className="rounded-lg border border-borda">
      <button className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
        <span className="text-apoio font-medium">{passo.titulo}</span>
        <span className="flex items-center gap-2 text-apoio">
          {passo.aConferir && <AConferir />}
          <strong>{passo.resultadoTexto ?? formatarNumero(passo.resultado)}</strong>
          <span className="text-texto-suave">{passo.unidade}</span>
          <ChevronDown className={`size-4 transition-transform ${aberto ? 'rotate-180' : ''}`} />
        </span>
      </button>
      {aberto && (
        <div className="flex flex-col gap-2 border-t border-borda bg-fundo px-3 py-2 text-apoio">
          <code className="rounded bg-superficie px-2 py-1">{passo.formula}</code>
          <p className="text-texto-suave">
            {Object.entries(passo.entradas)
              .map(([k, v]) => `${k} = ${formatarNumero(v)}`)
              .join(' · ')}
          </p>
          <p>{passo.explicacao}</p>
          {passo.fonte && <p className="text-legenda text-texto-suave">Fonte: {passo.fonte}</p>}
        </div>
      )}
    </li>
  )
}
