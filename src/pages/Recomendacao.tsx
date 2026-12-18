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
import { CamposParametros, ConverterEmProduto, parametrosIniciais } from '@/components/ParametrosRecomendacao'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { PageHeader } from '@/components/ui/page-header'
import { mudou, useAvisoAoSair } from '@/components/ui/voltar'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import { classificarP } from '@/engine/classeP'
import { gerarRecomendacao, type ItemRecomendacao, type ParametrosRecomendacao } from '@/engine/recomendacao'
import { formatarNumero } from '@/lib/utils'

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

  const [params, setParams] = useState<ParametrosRecomendacao>(parametrosIniciais)
  // Parâmetros ajustados e ainda sem relatório gerado: pergunta antes de sair.
  const [paramsIniciais] = useState(params)
  const { dialogo, liberar } = useAvisoAoSair(metodoEscolhido !== null || mudou(params, paramsIniciais))

  const metodo = metodos.find((m) => m.id === metodoId) ?? metodos[0]
  const resultado = useMemo(
    () => (ctx && analise && metodo ? gerarRecomendacao(metodo, analise, ctx.talhao, params, produtos) : undefined),
    [ctx, analise, params, produtos, metodo],
  )

  if (!ctx || !analise || !resultado || !metodo) return <EstadoVazio titulo="Carregando…" />
  const alvo = { empresaId: ctx.talhao.empresaId, tecnicoId: ctx.produtor.tecnicoId }
  const autoP = classificarP(metodo, analise)
  const classePAuto = autoP.classe === null ? null : `${autoP.rotulo.toLowerCase()} (pelo ${autoP.base})`
  if (!pode('ver', 'recomendacao', alvo)) return <EstadoVazio titulo="Sem permissão para ver esta recomendação" />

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
    liberar()
    navegar(`/r/${id}`)
  }

  return (
    <>
      {dialogo}
      <PageHeader
        titulo={`Recomendação · ${ctx.talhao.nome}`}
        voltar={`/talhoes/${talhaoId}`}
        descricao={`${ctx.produtor.nome} · safra ${analise.safra} · ${metodo.nome}`}
      />

      {/* Só o que muda a dose; os produtos ficam recolhidos abaixo do resultado (no celular, o resultado aparece sem rolar) */}
      <Card className="mb-4">
        <CardContent className="grid grid-cols-2 gap-3 pt-4 lg:grid-cols-4">
          <CamposParametros
            metodo={metodo}
            metodos={metodos}
            aoMudarMetodo={setMetodoId}
            params={params}
            setParams={setParams}
            produtos={produtos}
            prodCadastro={ctx.talhao.produtividadeEsperadaScHa}
            teorP={analise.camada0a20.P}
            classePAuto={classePAuto}
            parte="principais"
          />
        </CardContent>
      </Card>

      {ctx.talhao.fase === 'esqueletada' && (
        <Card className="mb-4" role="note" aria-label="Talhão esqueletado">
          <CardContent className="flex flex-wrap items-center gap-2 pt-4 text-apoio">
            <AConferir motivo="Pergunta 26 para o Salmo" />
            Talhão esqueletado nesta safra. O método ainda não diz como a dose muda: informe a produção esperada (pode ser zero) e confira com o Salmo.
          </CardContent>
        </Card>
      )}

      {/* Resumo: o que aplicar */}
      <Card className="mb-4">
        <CardHeader>
          <CardTitle>O que aplicar</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-max text-apoio">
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
          <p className="mt-2 text-legenda text-texto-suave">
            {ctx.talhao.areaHa.toLocaleString('pt-BR')} ha · {resultado.plantasPorHa === null ? 'sem espaçamento (sem g/planta)' : `${resultado.plantasPorHa.toLocaleString('pt-BR')} plantas/ha`}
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

      <ConverterEmProduto
        metodo={metodo}
        metodos={metodos}
        aoMudarMetodo={setMetodoId}
        params={params}
        setParams={setParams}
        produtos={produtos}
        prodCadastro={ctx.talhao.produtividadeEsperadaScHa}
        teorP={analise.camada0a20.P}
        classePAuto={classePAuto}
      />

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

      {/* Cada item: de onde sai */}
      <div className="grid gap-3 lg:grid-cols-2">
        {resultado.itens.map((i) => (
          <CartaoItem key={i.id} item={i} />
        ))}
      </div>

      {pode('criar', 'recomendacao', alvo) && (
        <BarraAcoes info="Ajuste os parâmetros acima; o relatório usa os valores da tela.">
          <Button tamanho="lg" data-salvar onClick={gerarRelatorio}>
            <FileText /> Gerar relatório do produtor
          </Button>
        </BarraAcoes>
      )}
    </>
  )
}

export function CartaoItem({ item }: { item: ItemRecomendacao }) {
  const [aberto, setAberto] = useState(false)
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          {item.titulo}
          {item.aConferir && <AConferir motivo={item.observacao} />}
        </CardTitle>
        <p className="text-apoio">{item.resumo}</p>
      </CardHeader>
      <CardContent>
        <button className="flex items-center gap-1 text-apoio font-medium text-marca-700" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
          De onde sai esse número <ChevronDown className={`size-4 transition-transform ${aberto ? 'rotate-180' : ''}`} />
        </button>
        {aberto && (
          <div className="mt-2 flex flex-col gap-2">
            <MemoriaCalculo passos={item.passos} />
            {item.observacao && <p className="text-legenda text-alerta">{item.observacao}</p>}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

