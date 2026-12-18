import { Badge } from '@/components/ui/badge'
import type { ResultadoInterpretacao } from '@/engine/interpretacao'
import { ROTULO_CLASSE } from '@/engine/tipos'
import { formatarNumero } from '@/lib/utils'

/**
 * Mostra a classe de cada nutriente com a cor do design system.
 * Sem faixa cadastrada, mostra o valor e "sem faixa" (nunca inventa a classe).
 */
export function ClassesSolo({ itens, compacto }: { itens: ResultadoInterpretacao[]; compacto?: boolean }) {
  const visiveis = itens.filter((i) => i.valor !== null)
  if (visiveis.length === 0) return null
  return (
    <ul className={compacto ? 'flex flex-wrap gap-2' : 'grid grid-cols-2 gap-2 sm:grid-cols-3'} aria-label="Interpretação do solo">
      {visiveis.map((i) => (
        <li key={i.variavel} className="flex items-center justify-between gap-2 rounded-lg border border-borda px-2 py-1 text-apoio" title={i.faixaTexto ? `Faixa ${i.faixaTexto} ${i.unidade}` : undefined}>
          <span>
            {i.variavel === 'V' ? 'V%' : i.variavel === 'm' ? 'm%' : i.variavel} <span className="text-texto-suave">{formatarNumero(i.valor, i.variavel === 'V' || i.variavel === 'm' ? 0 : 1)}</span>
          </span>
          {i.classe ? (
            <Badge variant={i.classe}>{ROTULO_CLASSE[i.classe]}</Badge>
          ) : (
            <span className="text-legenda text-texto-suave">{i.cadastrada ? 'fora das faixas' : 'sem faixa'}</span>
          )}
        </li>
      ))}
    </ul>
  )
}
