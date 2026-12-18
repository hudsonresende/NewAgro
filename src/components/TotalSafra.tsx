import { ShoppingCart } from 'lucide-react'
import type { TotalFazenda } from '@/engine/totalFazenda'

const fmt = (v: number, unidade: 'kg' | 't') => `${v.toLocaleString('pt-BR', { maximumFractionDigits: unidade === 't' ? 2 : 0 })} ${unidade}`

/** Quanto comprar na safra para a fazenda: soma da recomendação mais recente de cada talhão. */
export function TotalSafra({ total }: { total: TotalFazenda }) {
  if (total.usadas.length === 0) return null
  return (
    <section aria-label={`Compras da safra ${total.safra}`} className="rounded-lg bg-marca-50 p-3 text-apoio">
      <h3 className="mb-2 flex items-center gap-2 font-medium">
        <ShoppingCart className="size-4" /> Para comprar na safra {total.safra}
      </h3>
      {total.linhas.length === 0 ? (
        <p className="text-texto-suave">As recomendações desta safra ainda não têm produto escolhido.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {total.linhas.map((l) => (
            <li key={l.chave}>
              <details>
                <summary className="flex cursor-pointer items-center justify-between gap-2">
                  <span>{l.nome}</span>
                  <strong>{fmt(l.total, l.unidade)}</strong>
                </summary>
                <ul className="mt-1 mb-2 border-l border-borda pl-3 text-texto-suave">
                  {l.porTalhao.map((p) => (
                    <li key={p.talhaoId} className="flex justify-between gap-2">
                      <span>{p.talhaoNome}</span>
                      <span>{fmt(p.quantidade, l.unidade)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      )}
      {total.semRecomendacao.length > 0 && (
        <p className="mt-2 text-alerta" role="note">
          Total parcial: falta recomendação em {total.semRecomendacao.map((t) => t.nome).join(', ')}.
        </p>
      )}
    </section>
  )
}
