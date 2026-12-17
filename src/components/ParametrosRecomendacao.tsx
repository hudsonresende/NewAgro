import { CampoNumerico, CampoSelecao } from '@/components/ui/input'
import type { Produto } from '@/domain/types'
import type { Garantia, Micronutriente, ParametrosRecomendacao } from '@/engine/recomendacao'
import type { ConfigMetodo } from '@/engine/tipos'
import { formatarNumero } from '@/lib/utils'

const CLASSES_P = ['Muito baixo', 'Baixo', 'Médio', 'Bom', 'Muito bom']

/** Parâmetros da recomendação numa faixa só: mostra apenas o que o método usa. */
export function CamposParametros({
  metodo,
  metodos,
  aoMudarMetodo,
  params,
  setParams,
  produtos,
  prodCadastro,
  teorP,
}: {
  metodo: ConfigMetodo
  metodos: ConfigMetodo[]
  aoMudarMetodo: (id: string) => void
  params: ParametrosRecomendacao
  setParams: (p: ParametrosRecomendacao) => void
  produtos: Produto[]
  prodCadastro: number | null
  teorP: number | null
}) {
  const usaPRNT = metodo.calagem.usaPRNT !== false
  const usaModo = metodo.calagem.usaModoAplicacao !== false
  const porBalanco = (n: string) => !!metodo.balancos?.some((b) => b.nutriente === n)
  const micros = (['B', 'Cu', 'Mn', 'Zn'] as Micronutriente[]).filter((n) => porBalanco(n))
  const comGarantia = (g: Garantia) => produtos.filter((p) => p.garantias[g]).map((p) => [p.id, `${p.nome} (${p.garantias[g]}%)`] as [string, string])
  return (
    <>
      <CampoSelecao rotulo="Método" valor={metodo.id} opcoes={metodos.map((m) => [m.id, m.nome] as [string, string])} aoMudar={aoMudarMetodo} />
      <CampoNumerico
        rotulo="Produção esperada nesta safra"
        unidade="sc/ha"
        placeholder={prodCadastro === null ? 'informe' : String(prodCadastro)}
        valor={params.produtividade === undefined ? prodCadastro : params.produtividade}
        aoMudar={(v) => setParams({ ...params, produtividade: v })}
      />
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
          aoMudar={(v) => setParams({ ...params, modoCalcario: v as ParametrosRecomendacao['modoCalcario'] })}
        />
      )}
      {!porBalanco('N') && (
        <CampoNumerico rotulo="N na folha" unidade="g/kg" placeholder="sem análise foliar" valor={params.nFoliar} aoMudar={(v) => setParams({ ...params, nFoliar: v })} />
      )}
      {!porBalanco('P2O5') && (
        <CampoSelecao
          rotulo={`Classe de P (P = ${formatarNumero(teorP, 0)} mg/dm³)`}
          valor={params.classeP === null ? '' : String(params.classeP)}
          opcoes={[['', 'Escolher…'], ...CLASSES_P.map((c, i) => [String(i), c] as [string, string])]}
          aoMudar={(v) => setParams({ ...params, classeP: v === '' ? null : Number(v) })}
        />
      )}
      <CampoSelecao rotulo="Produto para N" valor={params.produtoN} opcoes={comGarantia('N')} aoMudar={(v) => setParams({ ...params, produtoN: v })} />
      <CampoSelecao
        rotulo="Produto para P₂O₅"
        valor={params.produtoP ?? ''}
        opcoes={[['', 'Sem produto (só a dose)'], ...comGarantia('P2O5')]}
        aoMudar={(v) => setParams({ ...params, produtoP: v || null })}
      />
      <CampoSelecao rotulo="Produto para K₂O" valor={params.produtoK} opcoes={comGarantia('K2O')} aoMudar={(v) => setParams({ ...params, produtoK: v })} />
      {micros.map((n) => (
        <CampoSelecao
          key={n}
          rotulo={`Produto para ${n}`}
          valor={params.produtosMicro?.[n] ?? ''}
          opcoes={[['', 'Sem produto (só a dose)'], ...comGarantia(n)]}
          aoMudar={(v) => setParams({ ...params, produtosMicro: { ...params.produtosMicro, [n]: v || null } })}
        />
      ))}
    </>
  )
}
