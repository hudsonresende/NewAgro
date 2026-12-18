import type { Derivados } from '@/engine/derivados'
import { formatarNumero } from '@/lib/utils'

/** Saturação de cada cátion na CTC e relações entre bases, numa faixa compacta. */
export function SaturacaoCTC({ derivados }: { derivados: Derivados }) {
  const s = derivados.saturacao
  const r = derivados.relacoes
  const itens: [string, string][] = [
    ['K', `${formatarNumero(s.K, 1)}%`],
    ['Ca', `${formatarNumero(s.Ca, 1)}%`],
    ['Mg', `${formatarNumero(s.Mg, 1)}%`],
    ['Al', `${formatarNumero(s.Al, 1)}%`],
    ['H', `${formatarNumero(s.H, 1)}%`],
    ['Ca/Mg', formatarNumero(r.CaMg, 1)],
    ['Ca/K', formatarNumero(r.CaK, 1)],
    ['Mg/K', formatarNumero(r.MgK, 1)],
  ]
  return (
    <div>
      <p className="mb-1 text-legenda font-medium text-texto-suave">Saturação na CTC (T) e relações</p>
      <dl className="grid grid-cols-4 gap-1 text-center text-apoio sm:grid-cols-8" aria-label="Saturação na CTC e relações">
        {itens.map(([rotulo, valor]) => (
          <div key={rotulo} className="rounded-md border border-borda px-1 py-1">
            <dt className="text-legenda text-texto-suave">{rotulo}</dt>
            <dd className="font-medium">{valor}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
