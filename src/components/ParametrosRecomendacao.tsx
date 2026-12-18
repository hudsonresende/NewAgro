import { CampoNumerico, CampoSelecao } from '@/components/ui/input'
import type { Produto } from '@/domain/types'
import type { Garantia, Micronutriente, ParametrosRecomendacao } from '@/engine/recomendacao'
import type { ConfigMetodo } from '@/engine/tipos'
import { lembrarProdutos, produtosSalvos } from '@/lib/preferencias'
import { formatarNumero } from '@/lib/utils'
import { PARAMETROS_INICIAIS } from '@/engine/recomendacao'
import { ROTULOS_CLASSE_P } from '@/engine/classeP'

/** Parâmetros iniciais da tela, com os produtos escolhidos por último neste aparelho. */
export function parametrosIniciais(): ParametrosRecomendacao {
  return {
    ...PARAMETROS_INICIAIS,
    ...produtosSalvos(),
  } as ParametrosRecomendacao
}


/**
 * Parâmetros da recomendação: mostra apenas o que o método usa.
 * parte "principais": método, produção e o que muda a dose. parte "produtos": conversão da dose em produto comercial.
 */
export function CamposParametros({
  parte = 'tudo',
  ocultarProducao,
  metodo,
  metodos,
  aoMudarMetodo,
  params,
  setParams,
  produtos,
  prodCadastro,
  teorP,
  classePAuto,
}: {
  metodo: ConfigMetodo
  metodos: ConfigMetodo[]
  aoMudarMetodo: (id: string) => void
  params: ParametrosRecomendacao
  setParams: (p: ParametrosRecomendacao) => void
  produtos: Produto[]
  prodCadastro: number | null
  teorP: number | null
  /** Classe de P que o método dá sozinho (texto para a opção "Automática"); null = não classifica. */
  classePAuto?: string | null
  parte?: 'principais' | 'produtos' | 'tudo'
  /** Na tabela por talhão a produção é digitada na linha de cada talhão. */
  ocultarProducao?: boolean
}) {
  const usaPRNT = metodo.calagem.usaPRNT !== false
  const usaModo = metodo.calagem.usaModoAplicacao !== false
  const porBalanco = (n: string) => !!metodo.balancos?.some((b) => b.nutriente === n)
  const micros = (['B', 'Cu', 'Mn', 'Zn'] as Micronutriente[]).filter((n) => porBalanco(n))
  const comGarantia = (g: Garantia) => produtos.filter((p) => p.garantias[g]).map((p) => [p.id, `${p.nome} (${p.garantias[g]}%)`] as [string, string])
  const mudarProduto = (novo: ParametrosRecomendacao) => {
    setParams(novo)
    lembrarProdutos(novo)
  }
  const principais = parte !== 'produtos'
  const comProdutos = parte !== 'principais'
  return (
    <>
      {principais && (
        <>
          <CampoSelecao rotulo="Método" valor={metodo.id} opcoes={metodos.map((m) => [m.id, m.nome] as [string, string])} aoMudar={aoMudarMetodo} />
          {!ocultarProducao && (
            <CampoNumerico
              rotulo="Produção esperada nesta safra"
              unidade="sc/ha"
              placeholder={prodCadastro === null ? 'informe' : String(prodCadastro)}
              valor={params.produtividade === undefined ? prodCadastro : params.produtividade}
              aoMudar={(v) => setParams({ ...params, produtividade: v })}
            />
          )}
          {usaPRNT && <CampoNumerico rotulo="PRNT do calcário" unidade="%" valor={params.prnt} aoMudar={(v) => setParams({ ...params, prnt: v ?? 0 })} />}
          {usaModo && (
            <CampoSelecao
              rotulo="Aplicação do calcário"
              valor={params.modoCalcario}
              opcoes={[
                ['superficie', 'Em superfície (p = 0,5)'],
                ['incorporado20cm', 'Incorporado 20 cm (p = 1)'],
                ['incorporado30cm', 'Incorporado 30 cm (p = 1,5)'],
              ]}
              aoMudar={(v) =>
                setParams({
                  ...params,
                  modoCalcario: v as ParametrosRecomendacao['modoCalcario'],
                })
              }
            />
          )}
          {!porBalanco('N') && (
            <CampoNumerico rotulo="N na folha" unidade="g/kg" placeholder="sem análise foliar" valor={params.nFoliar} aoMudar={(v) => setParams({ ...params, nFoliar: v })} />
          )}
          {!porBalanco('P2O5') && (
            <CampoSelecao
              rotulo={`Classe de P (P = ${formatarNumero(teorP, 0)} mg/dm³)`}
              valor={params.classeP === null ? '' : String(params.classeP)}
              opcoes={[['', classePAuto ? `Automática: ${classePAuto}` : 'Escolher…'], ...ROTULOS_CLASSE_P.map((c, i) => [String(i), c] as [string, string])]}
              aoMudar={(v) => setParams({ ...params, classeP: v === '' ? null : Number(v) })}
            />
          )}
        </>
      )}
      {comProdutos && (
        <>
          <CampoSelecao rotulo="Produto para N" valor={params.produtoN} opcoes={comGarantia('N')} aoMudar={(v) => mudarProduto({ ...params, produtoN: v })} />
          <CampoSelecao
            rotulo="Produto para P₂O₅"
            valor={params.produtoP ?? ''}
            opcoes={[['', 'Sem produto (só a dose)'], ...comGarantia('P2O5')]}
            aoMudar={(v) => mudarProduto({ ...params, produtoP: v || null })}
          />
          <CampoSelecao rotulo="Produto para K₂O" valor={params.produtoK} opcoes={comGarantia('K2O')} aoMudar={(v) => mudarProduto({ ...params, produtoK: v })} />
          {micros.map((n) => (
            <CampoSelecao
              key={n}
              rotulo={`Produto para ${n}`}
              valor={params.produtosMicro?.[n] ?? ''}
              opcoes={[['', 'Sem produto (só a dose)'], ...comGarantia(n)]}
              aoMudar={(v) =>
                mudarProduto({
                  ...params,
                  produtosMicro: { ...params.produtosMicro, [n]: v || null },
                })
              }
            />
          ))}
        </>
      )}
    </>
  )
}

/**
 * Conversão da dose em produto comercial, recolhida: o resultado vem primeiro na tela (no celular, sem rolar).
 * O resumo mostra o que está escolhido; abre para trocar.
 */
export function ConverterEmProduto(props: Omit<Parameters<typeof CamposParametros>[0], 'parte'>) {
  const { params, produtos } = props
  const nome = (id?: string | null) => produtos.find((p) => p.id === id)?.nome
  const escolhidos = [nome(params.produtoN), nome(params.produtoP), nome(params.produtoK), ...Object.values(params.produtosMicro ?? {}).map(nome)].filter(Boolean)
  return (
    <details className="mb-4 rounded-xl border border-borda bg-superficie" aria-label="Converter em produto">
      <summary className="cursor-pointer px-4 py-3 text-apoio">
        <span className="font-medium">Converter em produto</span>
        <span className="block text-texto-suave">{escolhidos.length ? escolhidos.join(' · ') : 'Nenhum produto escolhido: só a dose do nutriente'}</span>
      </summary>
      <div className="grid grid-cols-2 gap-3 px-4 pb-4 lg:grid-cols-4">
        <CamposParametros {...props} parte="produtos" />
      </div>
    </details>
  )
}
