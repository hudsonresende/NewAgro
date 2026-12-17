import { ChevronDown, FileText } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { ClassesSolo } from '@/components/ClassesSolo'
import { BarraAcoes } from '@/components/layout/BarraAcoes'
import { MemoriaCalculo } from '@/components/MemoriaCalculo'
import { AConferir } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoNumerico, CampoSelecao } from '@/components/ui/input'
import { EmptyState, PageHeader } from '@/components/ui/page-header'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import { gerarRecomendacao, type ItemRecomendacao, type ParametrosRecomendacao } from '@/engine/recomendacao'
import { formatarNumero } from '@/lib/utils'

const CLASSES_P = ['Muito baixo', 'Baixo', 'Médio', 'Bom', 'Muito bom']

export function Recomendacao() {
  const { talhaoId = '' } = useParams()
  const [busca] = useSearchParams()
  const analiseId = busca.get('analise') ?? ''
  const { empresa, usuario } = useSessao()
  const pode = usePode()
  const navegar = useNavigate()

  const { dados: ctx } = useConsulta(() => repositorio.obterContextoTalhao(empresa.id, talhaoId), [empresa.id, talhaoId])
  const { dados: analise } = useConsulta(() => repositorio.obterAnalise(empresa.id, analiseId), [empresa.id, analiseId])
  const { dados: produtos = [] } = useConsulta(() => repositorio.listarProdutos(empresa.id), [empresa.id])
  const { dados: metodos = [] } = useConsulta(() => repositorio.listarMetodos(empresa.id), [empresa.id])
  const [metodoEscolhido, setMetodoId] = useState<string | null>(null)
  // Sem escolha do técnico: laudo com P resina abre no método do Salmo; Mehlich-1, na 5ª Aproximação.
  const metodoId = metodoEscolhido ?? (analise?.extratorP === 'resina' ? 'salmo-balanco' : 'quinta-aproximacao-mg')

  const [params, setParams] = useState<ParametrosRecomendacao>({
    prnt: 100,
    modoCalcario: 'superficie',
    nFoliar: null,
    classeP: null,
    produtoN: 'pr-ureia',
    produtoK: 'pr-kcl',
    produtoP: null,
  })

  const metodo = metodos.find((m) => m.id === metodoId) ?? metodos[0]
  const resultado = useMemo(
    () => (ctx && analise && metodo ? gerarRecomendacao(metodo, analise, ctx.talhao, params, produtos) : undefined),
    [ctx, analise, params, produtos, metodo],
  )

  if (!ctx || !analise || !resultado || !metodo) return <EmptyState titulo="Carregando…" />
  const usaPRNT = metodo.calagem.usaPRNT !== false
  const usaModo = metodo.calagem.usaModoAplicacao !== false
  const porBalanco = (n: string) => !!metodo.balancos?.some((b) => b.nutriente === n)
  const prodCadastro = ctx.talhao.produtividadeEsperadaScHa
  const comGarantia = (g: 'N' | 'P2O5' | 'K2O') => produtos.filter((p) => p.garantias[g]).map((p) => [p.id, `${p.nome} (${p.garantias[g]}%)`] as [string, string])
  const alvo = { empresaId: ctx.talhao.empresaId, tecnicoId: ctx.produtor.tecnicoId }

  async function gerarRelatorio() {
    const id = crypto.randomUUID()
    await repositorio.salvarRecomendacao({
      id,
      empresaId: empresa.id,
      talhaoId,
      analiseId,
      metodoId: metodo.id,
      metodoVersao: metodo.versao,
      parametros: params,
      resultado: resultado!,
      criadoPor: usuario.id,
      criadoEm: new Date().toISOString(),
    })
    navegar(`/r/${id}`)
  }

  return (
    <>
      <PageHeader
        titulo={`Recomendação · ${ctx.talhao.nome}`}
        descricao={`${ctx.produtor.nome} · safra ${analise.safra} · ${metodo.nome}`}
      />

      {/* Parâmetros: tudo numa faixa, recalcula na hora */}
      <Card className="mb-4">
        <CardContent className="grid grid-cols-2 gap-3 pt-4 md:grid-cols-4">
          <Seletor rotulo="Método" valor={metodo.id} opcoes={metodos.map((m) => [m.id, m.nome] as [string, string])} aoMudar={setMetodoId} />
          <CampoNumerico
            rotulo="Produção esperada nesta safra"
            unidade="sc/ha"
            placeholder={prodCadastro === null ? 'informe' : String(prodCadastro)}
            valor={params.produtividade === undefined ? prodCadastro : params.produtividade}
            aoMudar={(v) => setParams({ ...params, produtividade: v })}
          />
          {usaPRNT && <CampoNumerico rotulo="PRNT do calcário" unidade="%" valor={params.prnt} aoMudar={(v) => setParams({ ...params, prnt: v ?? 0 })} />}
          {usaModo && (
          <Seletor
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
            <Seletor
              rotulo={`Classe de P (P = ${formatarNumero(analise.camada0a20.P, 0)} mg/dm³)`}
              valor={params.classeP === null ? '' : String(params.classeP)}
              opcoes={[['', 'Escolher…'], ...CLASSES_P.map((c, i) => [String(i), c] as [string, string])]}
              aoMudar={(v) => setParams({ ...params, classeP: v === '' ? null : Number(v) })}
            />
          )}
          <Seletor rotulo="Produto para N" valor={params.produtoN} opcoes={comGarantia('N')} aoMudar={(v) => setParams({ ...params, produtoN: v })} />
          <Seletor
            rotulo="Produto para P₂O₅"
            valor={params.produtoP ?? ''}
            opcoes={[['', 'Sem produto (só a dose)'], ...comGarantia('P2O5')]}
            aoMudar={(v) => setParams({ ...params, produtoP: v || null })}
          />
          <Seletor rotulo="Produto para K₂O" valor={params.produtoK} opcoes={comGarantia('K2O')} aoMudar={(v) => setParams({ ...params, produtoK: v })} />
        </CardContent>
      </Card>

      {resultado.interpretacao.length > 0 && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>Como está o solo (0–20 cm)</CardTitle>
          </CardHeader>
          <CardContent>
            <ClassesSolo itens={resultado.interpretacao} />
          </CardContent>
        </Card>
      )}

      {/* Resumo: o que aplicar */}
      <Card className="mb-4">
        <CardHeader>
          <CardTitle>O que aplicar</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-max text-sm">
            <thead className="text-left text-texto-suave">
              <tr>
                <th className="py-1 pr-3 font-medium">Item</th>
                <th className="py-1 pr-3 font-medium">Dose</th>
                <th className="py-1 pr-3 font-medium">Produto</th>
                <th className="py-1 pr-3 font-medium">g/planta/ano</th>
                <th className="py-1 font-medium">Total no talhão</th>
              </tr>
            </thead>
            <tbody>
              {resultado.itens.map((i) => (
                <tr key={i.id} className="border-t border-borda">
                  <td className="py-2 pr-3 font-medium">{i.titulo}</td>
                  <td className="py-2 pr-3">{i.dose === null ? <AConferir motivo={i.resumo} /> : `${formatarNumero(i.dose, i.dose % 1 ? 2 : 0)} ${i.unidade}`}</td>
                  <td className="py-2 pr-3">{i.produto ? `${i.produto.kgHa} kg/ha de ${i.produto.nome}` : '–'}</td>
                  <td className="py-2 pr-3">{i.produto ? formatarNumero(i.produto.gPlanta, 1) : '–'}</td>
                  <td className="py-2">
                    {i.produto
                      ? `${i.produto.kgTotal.toLocaleString('pt-BR')} kg`
                      : i.dose && i.unidade === 't/ha'
                        ? `${formatarNumero(i.dose * ctx.talhao.areaHa, 2)} t`
                        : '–'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-texto-suave">
            {ctx.talhao.areaHa.toLocaleString('pt-BR')} ha · {resultado.plantasPorHa.toLocaleString('pt-BR')} plantas/ha
            {metodo.parcelamento ? (
              <>
                {' '}
                · parcelamento de N e K: {metodo.parcelamento.percentuais.join('% + ')}% ({metodo.parcelamento.epoca}){' '}
                {metodo.parcelamento.aConferir && <AConferir motivo={metodo.parcelamento.fonte} />}
              </>
            ) : (
              ' · este método não define parcelamento'
            )}
          </p>
        </CardContent>
      </Card>

      {/* Cada item: de onde sai */}
      <div className="grid gap-3 md:grid-cols-2">
        {resultado.itens.map((i) => (
          <CartaoItem key={i.id} item={i} />
        ))}
      </div>

      {pode('criar', 'recomendacao', alvo) && (
        <BarraAcoes info="Ajuste os parâmetros acima; o relatório usa os valores da tela.">
          <Button tamanho="lg" onClick={gerarRelatorio}>
            <FileText /> Gerar relatório do produtor
          </Button>
        </BarraAcoes>
      )}
    </>
  )
}

function CartaoItem({ item }: { item: ItemRecomendacao }) {
  const [aberto, setAberto] = useState(false)
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          {item.titulo}
          {item.aConferir && <AConferir motivo={item.observacao} />}
        </CardTitle>
        <p className="text-sm">{item.resumo}</p>
      </CardHeader>
      <CardContent>
        <button className="flex items-center gap-1 text-sm font-medium text-marca-700" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
          De onde sai esse número <ChevronDown className={`size-4 transition-transform ${aberto ? 'rotate-180' : ''}`} />
        </button>
        {aberto && (
          <div className="mt-2 flex flex-col gap-2">
            <MemoriaCalculo passos={item.passos} />
            {item.observacao && <p className="text-xs text-alerta">{item.observacao}</p>}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function Seletor(props: { rotulo: string; valor: string; opcoes: [string, string][]; aoMudar: (v: string) => void }) {
  return <CampoSelecao {...props} />
}
