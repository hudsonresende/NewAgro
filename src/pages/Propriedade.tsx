/**
 * Telas da propriedade (fazenda), como a planilha do Salmo:
 * - Laudo com várias amostras: uma linha por talhão, tudo numa tela.
 * - Recomendação pela média: dose única de calcário e NPK para a propriedade.
 */
import { Layers, Save } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { CamposParametros } from '@/components/ParametrosRecomendacao'
import { SaturacaoCTC } from '@/components/SaturacaoCTC'
import { BarraAcoes } from '@/components/layout/BarraAcoes'
import { AConferir } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoNumerico, CampoSelecao, CampoTexto } from '@/components/ui/input'
import { EmptyState, PageHeader } from '@/components/ui/page-header'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import { CAMADA_VAZIA, MODELOS_LAUDO, modeloLaudo, naUnidadeDoLaudo, paraInterno, type Digitado } from '@/domain/laudo'
import { SAFRA_ATUAL } from '@/domain/safra'
import type { AnaliseSolo, Talhao } from '@/domain/types'
import { calcularDerivados } from '@/engine/derivados'
import { recomendacaoDaPropriedade, type AmostraTalhao } from '@/engine/mediaPropriedade'
import { PARAMETROS_INICIAIS, type ParametrosRecomendacao } from '@/engine/recomendacao'
import { lembrarModelo, modeloSalvo } from '@/lib/preferencias'
import { formatarNumero } from '@/lib/utils'
import { CartaoItem } from './Recomendacao'

function useFazenda(fazendaId: string) {
  const { empresa } = useSessao()
  const { dados: fazenda, carregando } = useConsulta(() => repositorio.obterFazenda(empresa.id, fazendaId), [empresa.id, fazendaId])
  const { dados: produtor } = useConsulta(async () => (fazenda ? repositorio.obterProdutor(empresa.id, fazenda.produtorId) : undefined), [empresa.id, fazenda?.produtorId])
  const { dados: talhoes = [] } = useConsulta(() => repositorio.listarTalhoes(empresa.id, fazendaId), [empresa.id, fazendaId])
  return { fazenda, produtor, talhoes, carregando }
}

const temValor = (d: Digitado) => Object.values(d).some((v) => v !== null && v !== undefined)

/** Laudo com várias amostras: cada talhão é uma linha, como na planilha. Só a camada 0–20 cm. */
export function LaudoPropriedade() {
  const { fazendaId = '' } = useParams()
  const { empresa, usuario } = useSessao()
  const pode = usePode()
  const navegar = useNavigate()
  const { fazenda, produtor, talhoes, carregando } = useFazenda(fazendaId)
  const [safra, setSafra] = useState(SAFRA_ATUAL)
  const [laboratorio, setLaboratorio] = useState('')
  const [modeloId, setModeloId] = useState(() => modeloLaudo(modeloSalvo()).id)
  const modelo = modeloLaudo(modeloId)
  const [digitado, setDigitado] = useState<Record<string, Digitado>>({})
  const [erro, setErro] = useState('')

  if (carregando) return null
  if (!fazenda || !produtor) return <EmptyState titulo="Fazenda não encontrada" />
  const alvo = { empresaId: produtor.empresaId, tecnicoId: produtor.tecnicoId }
  if (!pode('criar', 'analise', alvo)) return <EmptyState titulo="Sem permissão para lançar análises" />
  const preenchidos = talhoes.filter((t) => temValor(digitado[t.id] ?? {}))

  async function salvar() {
    if (preenchidos.length === 0) return setErro('Preencha ao menos uma amostra.')
    const agora = new Date().toISOString()
    for (const t of preenchidos) {
      await repositorio.salvarAnalise({
        id: crypto.randomUUID(),
        empresaId: empresa.id,
        talhaoId: t.id,
        safra,
        dataColeta: agora.slice(0, 10),
        laboratorio: laboratorio.trim() || undefined,
        modeloLaudoId: modelo.id,
        extratorP: modelo.extratorP,
        camada0a20: paraInterno(modelo, digitado[t.id]),
        camada20a40: { ...CAMADA_VAZIA },
        criadoPor: usuario.id,
        criadoEm: agora,
      })
    }
    navegar(`/fazendas/${fazendaId}/recomendacao?safra=${encodeURIComponent(safra)}`)
  }

  return (
    <>
      <PageHeader titulo={`Laudo da fazenda · ${fazenda.nome}`} descricao={`${produtor.nome} · uma amostra por talhão, camada 0–20 cm`} />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <CampoTexto className="w-28" rotulo="Safra" valor={safra} aoMudar={setSafra} />
        <CampoSelecao
          className="min-w-64"
          rotulo="Modelo do laudo"
          valor={modelo.id}
          opcoes={MODELOS_LAUDO.map((m) => [m.id, m.nome] as [string, string])}
          aoMudar={(id) => {
            setModeloId(id)
            setDigitado({})
            lembrarModelo(id)
          }}
        />
        <CampoTexto className="min-w-48" rotulo="Laboratório (opcional)" valor={laboratorio} aoMudar={setLaboratorio} />
      </div>
      {talhoes.length === 0 && <EmptyState titulo="Nenhum talhão nesta fazenda" descricao="Cadastre os talhões antes de lançar o laudo." />}
      <div className="flex flex-col gap-3">
        {talhoes.map((t) => {
          const d = digitado[t.id] ?? {}
          const der = calcularDerivados(paraInterno(modelo, d))
          return (
            <Card key={t.id} role="group" aria-label={`Amostra ${t.nome}`}>
              <CardHeader className="pb-2">
                <CardTitle className="flex flex-wrap items-baseline justify-between gap-2 text-base">
                  {t.nome}
                  <span className="text-sm font-normal text-texto-suave">
                    T {formatarNumero(naUnidadeDoLaudo(modelo, der.T), 1)} · V {formatarNumero(der.V, 1)}%
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
                  {modelo.campos.map((c) => (
                    <CampoNumerico
                      key={c.chave}
                      rotulo={c.rotulo}
                      unidade={c.unidade}
                      valor={d[c.chave] ?? null}
                      aoMudar={(v) => setDigitado({ ...digitado, [t.id]: { ...d, [c.chave]: v } })}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
      <BarraAcoes info={`${preenchidos.length} de ${talhoes.length} amostras preenchidas. Talhão sem valores fica de fora.`} aviso={erro || undefined}>
        <Button tamanho="lg" onClick={salvar}>
          <Save /> Salvar laudo e ver recomendação
        </Button>
      </BarraAcoes>
    </>
  )
}

/** A análise mais recente de cada talhão na safra. */
function amostrasDaSafra(talhoes: Talhao[], analises: AnaliseSolo[], safra: string): AmostraTalhao[] {
  return talhoes.flatMap((t) => {
    const a = analises.filter((x) => x.talhaoId === t.id && x.safra === safra).sort((x, y) => y.criadoEm.localeCompare(x.criadoEm))[0]
    return a ? [{ talhao: t, analise: a }] : []
  })
}

/** Recomendação pela média das amostras: dose única para a propriedade, como a planilha 1 do Salmo. */
export function RecomendacaoPropriedade() {
  const { fazendaId = '' } = useParams()
  const [busca] = useSearchParams()
  const safra = busca.get('safra') ?? SAFRA_ATUAL
  const { empresa, usuario } = useSessao()
  const pode = usePode()
  const navegar = useNavigate()
  const { fazenda, produtor, talhoes, carregando } = useFazenda(fazendaId)
  const { dados: analises = [] } = useConsulta(() => repositorio.listarAnalises(empresa.id), [empresa.id])
  const { dados: produtos = [] } = useConsulta(() => repositorio.listarProdutos(empresa.id), [empresa.id])
  const { dados: metodos = [] } = useConsulta(() => repositorio.listarMetodos(empresa.id), [empresa.id])
  const [metodoEscolhido, setMetodoId] = useState<string | null>(null)
  const [params, setParams] = useState<ParametrosRecomendacao>(PARAMETROS_INICIAIS)

  const amostras = useMemo(() => amostrasDaSafra(talhoes, analises, safra), [talhoes, analises, safra])
  const metodoId = metodoEscolhido ?? (amostras[0]?.analise.extratorP === 'resina' ? 'salmo-balanco' : 'quinta-aproximacao-mg')
  const metodo = metodos.find((m) => m.id === metodoId) ?? metodos[0]
  const rec = useMemo(() => (metodo && amostras.length ? recomendacaoDaPropriedade(metodo, amostras, params, produtos) : undefined), [metodo, amostras, params, produtos])

  if (carregando) return null
  if (!fazenda || !produtor) return <EmptyState titulo="Fazenda não encontrada" />
  const alvo = { empresaId: produtor.empresaId, tecnicoId: produtor.tecnicoId }
  const semAmostra = talhoes.filter((t) => !amostras.some((a) => a.talhao.id === t.id))
  const titulo = `Recomendação pela média · ${fazenda.nome}`
  if (!rec || !metodo)
    return (
      <>
        <PageHeader titulo={titulo} descricao={`${produtor.nome} · safra ${safra}`} />
        <EmptyState titulo={`Nenhuma análise na safra ${safra}`} descricao="Lance o laudo da fazenda para calcular a média." />
      </>
    )
  const r = rec.resultado
  const area = r.areaHa ?? 0
  const prodCadastro = amostras[0].talhao.produtividadeEsperadaScHa
  const modeloMedia = modeloLaudo(rec.analiseMedia.modeloLaudoId)

  async function aplicarEmTodos() {
    const agora = new Date().toISOString()
    const media = { amostras: amostras.length, talhoes: amostras.map((a) => a.talhao.nome) }
    for (const p of rec!.porTalhao) {
      await repositorio.salvarRecomendacao({
        id: crypto.randomUUID(),
        empresaId: empresa.id,
        talhaoId: p.talhao.id,
        analiseId: p.analise.id,
        metodoId: metodo!.id,
        metodoVersao: metodo!.versao,
        parametros: params,
        resultado: { ...p.resultado, media },
        criadoPor: usuario.id,
        criadoEm: agora,
      })
    }
    navegar(`/produtores/${produtor!.id}`)
  }

  return (
    <>
      <PageHeader titulo={titulo} descricao={`${produtor.nome} · safra ${safra} · ${metodo.nome}`} />

      <Card className="mb-4">
        <CardContent className="grid grid-cols-2 gap-3 pt-4 md:grid-cols-4">
          <CamposParametros
            metodo={metodo}
            metodos={metodos}
            aoMudarMetodo={setMetodoId}
            params={params}
            setParams={setParams}
            produtos={produtos}
            prodCadastro={prodCadastro}
            teorP={rec.analiseMedia.camada0a20.P}
          />
        </CardContent>
      </Card>

      {rec.extratoresMisturados && (
        <Card className="mb-4" role="alert">
          <CardContent className="pt-4 text-sm text-classe-muito-baixo">
            Há laudos com P por resina e por Mehlich-1 nesta safra. Eles não podem entrar na mesma média: lance todos no mesmo modelo.
          </CardContent>
        </Card>
      )}

      <Card className="mb-4">
        <CardHeader>
          <CardTitle>Laudo médio ({amostras.length} amostras)</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm">
            Média de: {amostras.map((a) => a.talhao.nome).join(', ')}.
            {semAmostra.length > 0 && <span className="text-texto-suave"> Sem análise na safra (fora da média): {semAmostra.map((t) => t.nome).join(', ')}.</span>}
          </p>
          <p className="text-sm text-texto-suave">
            SB {formatarNumero(naUnidadeDoLaudo(modeloMedia, r.derivados0a20.SB), 2)} · T {formatarNumero(naUnidadeDoLaudo(modeloMedia, r.derivados0a20.T), 2)} {modeloMedia.unidadeIndices} · V{' '}
            {formatarNumero(r.derivados0a20.V, 1)}%
          </p>
          <SaturacaoCTC derivados={r.derivados0a20} />
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardHeader>
          <CardTitle>O que aplicar em toda a propriedade</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-max text-sm">
            <thead className="text-left text-texto-suave">
              <tr>
                <th className="py-1 pr-3 font-medium">Item</th>
                <th className="py-1 pr-3 font-medium">Dose</th>
                <th className="py-1 pr-3 font-medium">Produto</th>
                <th className="py-1 font-medium">Total ({area.toLocaleString('pt-BR')} ha)</th>
              </tr>
            </thead>
            <tbody>
              {r.itens.map((i) => (
                <tr key={i.id} className="border-t border-borda">
                  <td className="py-2 pr-3 font-medium">{i.titulo}</td>
                  <td className="py-2 pr-3">{i.dose === null ? <AConferir motivo={i.resumo} /> : `${formatarNumero(i.dose, i.dose % 1 ? 2 : 0)} ${i.unidade}`}</td>
                  <td className="py-2 pr-3">{i.produto ? `${i.produto.kgHa.toLocaleString('pt-BR')} kg/ha de ${i.produto.nome}` : '–'}</td>
                  <td className="py-2">
                    {i.produto ? `${i.produto.kgTotal.toLocaleString('pt-BR')} kg` : i.dose && i.unidade === 't/ha' ? `${formatarNumero(i.dose * area, 2)} t` : '–'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        {r.itens.map((i) => (
          <CartaoItem key={i.id} item={i} />
        ))}
      </div>

      <p className="mt-4 text-sm text-texto-suave">
        Prefere por talhão?{' '}
        {amostras.map((a, n) => (
          <span key={a.talhao.id}>
            {n > 0 && ' · '}
            <Link className="underline" to={`/talhoes/${a.talhao.id}/recomendacao?analise=${a.analise.id}`}>
              {a.talhao.nome}
            </Link>
          </span>
        ))}
      </p>

      {pode('criar', 'recomendacao', alvo) && !rec.extratoresMisturados && (
        <BarraAcoes info="Grava esta dose em cada talhão: o total da safra e os relatórios passam a usar a média.">
          <Button tamanho="lg" onClick={aplicarEmTodos}>
            <Layers /> Usar a média em todos os talhões
          </Button>
        </BarraAcoes>
      )}
      {!pode('criar', 'recomendacao', alvo) && <Link to={`/produtores/${produtor.id}`} className={buttonVariants({ variant: 'secundario' })}>Voltar</Link>}
    </>
  )
}
