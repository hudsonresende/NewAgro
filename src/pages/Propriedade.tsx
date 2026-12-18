/**
 * Telas da propriedade (fazenda), como as planilhas do Salmo:
 * - Laudo com várias amostras: uma linha por talhão, tudo numa tela; talhão novo pode ser criado ali mesmo.
 * - Recomendação da fazenda: uma linha por talhão, cada um com a sua produção esperada (planilha 2),
 *   ou, como opção, a média da propriedade com dose única (planilha 1).
 */
import { FileText, Layers, Plus, Save } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { CamposParametros, ConverterEmProduto, parametrosIniciais } from '@/components/ParametrosRecomendacao'
import { TotalSafra } from '@/components/TotalSafra'
import { SaturacaoCTC } from '@/components/SaturacaoCTC'
import { BarraAcoes } from '@/components/layout/BarraAcoes'
import { AConferir } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoNumerico, CampoSelecao, CampoTexto } from '@/components/ui/input'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { PageHeader } from '@/components/ui/page-header'
import { DialogoConfirmar, mudou, useAvisoAoSair } from '@/components/ui/voltar'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import { CAMADA_VAZIA, MODELOS_LAUDO, modeloLaudo, naUnidadeDoLaudo, paraInterno, type Digitado } from '@/domain/laudo'
import { SAFRA_ATUAL } from '@/domain/safra'
import { ROTULO_FASE, type AnaliseSolo, type Fase, type Recomendacao, type Talhao } from '@/domain/types'
import { calcularDerivados } from '@/engine/derivados'
import { recomendacaoDaPropriedade, type AmostraTalhao } from '@/engine/mediaPropriedade'
import type { ParametrosRecomendacao } from '@/engine/recomendacao'
import { colunasDaTabela, recomendacaoPorTalhao } from '@/engine/recomendacaoFazenda'
import { totalDaFazenda } from '@/engine/totalFazenda'
import { lembrarModelo, modeloSalvo } from '@/lib/preferencias'
import { formatarNumero } from '@/lib/utils'
import { CartaoItem } from './Recomendacao'

function useFazenda(fazendaId: string, versao = 0) {
  const { empresa } = useSessao()
  const { dados: fazenda, carregando } = useConsulta(() => repositorio.obterFazenda(empresa.id, fazendaId), [empresa.id, fazendaId])
  const { dados: produtor } = useConsulta(async () => (fazenda ? repositorio.obterProdutor(empresa.id, fazenda.produtorId) : undefined), [empresa.id, fazenda?.produtorId])
  const { dados: talhoes = [] } = useConsulta(() => repositorio.listarTalhoes(empresa.id, fazendaId), [empresa.id, fazendaId, versao])
  return { fazenda, produtor, talhoes, carregando }
}

const temValor = (d: Digitado) => Object.values(d).some((v) => v !== null && v !== undefined)

/** Laudo com várias amostras: cada talhão é uma linha, como na planilha. Só a camada 0–20 cm. */
export function LaudoPropriedade() {
  const { fazendaId = '' } = useParams()
  const { empresa, usuario } = useSessao()
  const pode = usePode()
  const navegar = useNavigate()
  const [versao, setVersao] = useState(0)
  const { fazenda, produtor, talhoes, carregando } = useFazenda(fazendaId, versao)
  const [safra, setSafra] = useState(SAFRA_ATUAL)
  const [laboratorio, setLaboratorio] = useState('')
  const [modeloId, setModeloId] = useState(() => modeloLaudo(modeloSalvo()).id)
  const modelo = modeloLaudo(modeloId)
  const [digitado, setDigitado] = useState<Record<string, Digitado>>({})
  const [erro, setErro] = useState('')
  const algumPreenchido = Object.values(digitado).some(temValor)
  const { dialogo, liberar } = useAvisoAoSair(algumPreenchido)
  // Trocar o modelo apaga o que foi digitado (as unidades mudam): pergunta antes.
  const [trocaPendente, setTrocaPendente] = useState<string | null>(null)
  function trocarModelo(id: string) {
    setModeloId(id)
    setDigitado({})
    lembrarModelo(id)
  }

  if (carregando) return null
  if (!fazenda || !produtor) return <EstadoVazio titulo="Fazenda não encontrada" />
  const alvo = { empresaId: produtor.empresaId, tecnicoId: produtor.tecnicoId }
  if (!pode('criar', 'analise', alvo)) return <EstadoVazio titulo="Sem permissão para lançar análises" />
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
    liberar()
    navegar(`/fazendas/${fazendaId}/recomendacao?safra=${encodeURIComponent(safra)}`, { replace: true })
  }

  return (
    <>
      {dialogo}
      {trocaPendente && (
        <DialogoConfirmar
          titulo="Trocar o modelo do laudo?"
          texto="Os valores já digitados serão apagados, porque cada modelo usa outras unidades."
          confirmar="Trocar e apagar"
          cancelar="Manter o modelo"
          aoConfirmar={() => {
            trocarModelo(trocaPendente)
            setTrocaPendente(null)
          }}
          aoCancelar={() => setTrocaPendente(null)}
        />
      )}
      <PageHeader
        titulo={`Laudo da fazenda · ${fazenda.nome}`}
        descricao={`${produtor.nome} · uma amostra por talhão, camada 0–20 cm`}
        voltar={`/produtores/${produtor.id}`}
      />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <CampoTexto className="w-28" rotulo="Safra" valor={safra} aoMudar={setSafra} />
        <CampoSelecao
          className="min-w-64"
          rotulo="Modelo do laudo"
          valor={modelo.id}
          opcoes={MODELOS_LAUDO.map((m) => [m.id, m.nome] as [string, string])}
          aoMudar={(id) => (algumPreenchido ? setTrocaPendente(id) : trocarModelo(id))}
        />
        <CampoTexto className="min-w-48" rotulo="Laboratório (opcional)" valor={laboratorio} aoMudar={setLaboratorio} />
      </div>
      {talhoes.length === 0 && <EstadoVazio titulo="Nenhum talhão nesta fazenda" descricao="Adicione os talhões abaixo: só nome, área e fase, como na planilha." />}
      <div className="flex flex-col gap-3">
        {talhoes.map((t) => {
          const d = digitado[t.id] ?? {}
          const der = calcularDerivados(paraInterno(modelo, d))
          return (
            <Card key={t.id} role="group" aria-label={`Amostra ${t.nome}`}>
              <CardHeader className="pb-2">
                <CardTitle className="flex flex-wrap items-baseline justify-between gap-2 text-corpo">
                  {t.nome}
                  <span className="text-apoio font-normal text-texto-suave">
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
      {pode('criar', 'talhao', alvo) && <TalhaoRapido fazendaId={fazenda.id} aoCriar={() => setVersao((v) => v + 1)} />}
      <BarraAcoes info={`${preenchidos.length} de ${talhoes.length} amostras preenchidas. Talhão sem valores fica de fora.`} aviso={erro || undefined}>
        <Button tamanho="lg" data-salvar onClick={salvar}>
          <Save /> Salvar laudo e ver recomendação
        </Button>
      </BarraAcoes>
    </>
  )
}

/**
 * Talhão criado direto no laudo, como na planilha (o talhão é uma linha com nome).
 * Só nome, área e fase; espaçamento, ano de plantio e o resto ficam para depois, na edição do talhão.
 */
function TalhaoRapido({ fazendaId, aoCriar }: { fazendaId: string; aoCriar: () => void }) {
  const { empresa } = useSessao()
  const [nome, setNome] = useState('')
  const [area, setArea] = useState<number | null>(null)
  const [fase, setFase] = useState<Fase>('producao')
  const [erro, setErro] = useState('')

  async function adicionar() {
    if (nome.trim().length < 2) return setErro('Informe o nome do talhão.')
    if (!area || area <= 0) return setErro('Informe a área do talhão.')
    await repositorio.salvarTalhao({
      id: crypto.randomUUID(),
      empresaId: empresa.id,
      fazendaId,
      nome: nome.trim(),
      areaHa: area,
      espacamentoEntreLinhasM: null,
      espacamentoEntrePlantasM: null,
      especie: 'arabica',
      anoPlantio: null,
      fase,
      irrigado: false,
      produtividadeEsperadaScHa: null,
    })
    setNome('')
    setArea(null)
    setErro('')
    aoCriar()
  }

  return (
    <Card className="mt-3" role="group" aria-label="Adicionar talhão">
      <CardContent className="flex flex-wrap items-end gap-2 pt-4">
        <CampoTexto className="min-w-40 flex-1" rotulo="Novo talhão" placeholder="Ex.: Café - Terreiro" valor={nome} aoMudar={setNome} />
        <CampoNumerico className="w-24" rotulo="Área" unidade="ha" valor={area} aoMudar={setArea} />
        <CampoSelecao
          className="w-36"
          rotulo="Fase"
          valor={fase}
          opcoes={(['producao', 'esqueletada', 'formacao', 'plantio'] as Fase[]).map((f) => [f, ROTULO_FASE[f]] as [string, string])}
          aoMudar={(v) => setFase(v as Fase)}
        />
        <Button variant="secundario" onClick={adicionar}>
          <Plus /> Adicionar talhão
        </Button>
        {erro && (
          <p role="alert" className="w-full text-apoio text-classe-muito-baixo">
            {erro}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

/** A análise mais recente de cada talhão na safra. */
function amostrasDaSafra(talhoes: Talhao[], analises: AnaliseSolo[], safra: string): AmostraTalhao[] {
  return talhoes.flatMap((t) => {
    const a = analises.filter((x) => x.talhaoId === t.id && x.safra === safra).sort((x, y) => y.criadoEm.localeCompare(x.criadoEm))[0]
    return a ? [{ talhao: t, analise: a }] : []
  })
}

const doseTexto = (dose: number | null, resumo: string) => (dose === null ? <AConferir motivo={resumo} /> : formatarNumero(dose, dose % 1 ? 2 : 0))

/**
 * Recomendação da fazenda. Padrão: uma linha por talhão, cada um com a sua produção esperada e o seu laudo,
 * como a aba "Análise e recomendação de solo" da planilha 2 do Salmo. Opção: média da propriedade (planilha 1).
 * Salvar grava a recomendação de cada talhão e abre o relatório da fazenda (uma entrega só para o produtor).
 */
export function RecomendacaoPropriedade() {
  const { fazendaId = '' } = useParams()
  const [busca, setBusca] = useSearchParams()
  const safra = busca.get('safra') ?? SAFRA_ATUAL
  const modo = busca.get('modo') === 'media' ? 'media' : 'talhao'
  const { empresa, usuario } = useSessao()
  const pode = usePode()
  const navegar = useNavigate()
  const { fazenda, produtor, talhoes, carregando } = useFazenda(fazendaId)
  const { dados: analises = [] } = useConsulta(() => repositorio.listarAnalises(empresa.id), [empresa.id])
  const { dados: produtos = [] } = useConsulta(() => repositorio.listarProdutos(empresa.id), [empresa.id])
  const { dados: metodos = [] } = useConsulta(() => repositorio.listarMetodos(empresa.id), [empresa.id])
  const [metodoEscolhido, setMetodoId] = useState<string | null>(null)
  const [params, setParams] = useState<ParametrosRecomendacao>(parametrosIniciais)
  const [producoes, setProducoes] = useState<Record<string, number | null>>({})
  // Parâmetros ou produções ajustados e ainda sem relatório gerado: pergunta antes de sair.
  const [paramsIniciais] = useState(params)
  const { dialogo, liberar } = useAvisoAoSair(metodoEscolhido !== null || mudou(params, paramsIniciais) || Object.keys(producoes).length > 0)

  const amostras = useMemo(() => amostrasDaSafra(talhoes, analises, safra), [talhoes, analises, safra])
  const metodoId = metodoEscolhido ?? (amostras[0]?.analise.extratorP === 'resina' ? 'salmo-balanco' : 'quinta-aproximacao-mg')
  const metodo = metodos.find((m) => m.id === metodoId) ?? metodos[0]
  const linhas = useMemo(() => (metodo && amostras.length ? recomendacaoPorTalhao(metodo, amostras, params, producoes, produtos) : []), [metodo, amostras, params, producoes, produtos])
  const media = useMemo(
    () => (modo === 'media' && metodo && amostras.length ? recomendacaoDaPropriedade(metodo, amostras, params, produtos) : undefined),
    [modo, metodo, amostras, params, produtos],
  )

  if (carregando) return null
  if (!fazenda || !produtor) return <EstadoVazio titulo="Fazenda não encontrada" />
  const alvo = { empresaId: produtor.empresaId, tecnicoId: produtor.tecnicoId }
  if (!pode('ver', 'recomendacao', alvo)) return <EstadoVazio titulo="Sem permissão para ver esta recomendação" />
  const semAmostra = talhoes.filter((t) => !amostras.some((a) => a.talhao.id === t.id))
  const titulo = `Recomendação da fazenda · ${fazenda.nome}`
  if (!metodo || amostras.length === 0)
    return (
      <>
        <PageHeader titulo={titulo} descricao={`${produtor.nome} · safra ${safra}`} voltar={`/produtores/${produtor.id}`} />
        <EstadoVazio titulo={`Nenhuma análise na safra ${safra}`} descricao="Lance o laudo da fazenda para calcular a recomendação." />
      </>
    )
  const extratoresMisturados = new Set(amostras.map((a) => a.analise.extratorP ?? 'mehlich1')).size > 1
  const camposComuns = {
    metodo,
    metodos,
    aoMudarMetodo: setMetodoId,
    params,
    setParams,
    produtos,
    prodCadastro: amostras[0].talhao.produtividadeEsperadaScHa,
    teorP: (media?.analiseMedia ?? amostras[0].analise).camada0a20.P,
    classePAuto: metodo.classificacaoP ? 'pelo laudo de cada talhão' : null,
  }

  async function salvar(porTalhao: { talhao: Talhao; analise: AnaliseSolo; params: ParametrosRecomendacao; resultado: Recomendacao['resultado'] }[]) {
    const agora = new Date().toISOString()
    for (const p of porTalhao) {
      await repositorio.salvarRecomendacao({
        id: crypto.randomUUID(),
        empresaId: empresa.id,
        talhaoId: p.talhao.id,
        analiseId: p.analise.id,
        metodoId: metodo!.id,
        metodoVersao: metodo!.versao,
        parametros: p.params,
        resultado: p.resultado,
        criadoPor: usuario.id,
        criadoEm: agora,
      })
    }
    liberar()
    navegar(`/f/${fazendaId}?safra=${encodeURIComponent(safra)}`)
  }
  const trocarModo = (m: 'talhao' | 'media') => {
    const b = new URLSearchParams(busca)
    if (m === 'media') b.set('modo', 'media')
    else b.delete('modo')
    setBusca(b, { replace: true })
  }

  return (
    <>
      {dialogo}
      <PageHeader titulo={titulo} descricao={`${produtor.nome} · safra ${safra} · ${metodo.nome}`} voltar={`/produtores/${produtor.id}`} />

      <div role="group" aria-label="Como recomendar" className="mb-3 inline-flex rounded-lg border border-borda bg-superficie p-1 text-apoio">
        {(
          [
            ['talhao', 'Por talhão'],
            ['media', 'Média da propriedade'],
          ] as const
        ).map(([m, rotulo]) => (
          <button
            key={m}
            aria-pressed={modo === m}
            onClick={() => trocarModo(m)}
            className={`rounded-md px-3 py-1.5 font-medium ${modo === m ? 'bg-marca-700 text-sobre-cor' : 'text-texto-suave hover:bg-marca-50'}`}
          >
            {rotulo}
          </button>
        ))}
      </div>

      <Card className="mb-4">
        <CardContent className="grid grid-cols-2 gap-3 pt-4 lg:grid-cols-4">
          <CamposParametros {...camposComuns} parte="principais" ocultarProducao={modo === 'talhao'} />
        </CardContent>
      </Card>

      {extratoresMisturados && (
        <Card className="mb-4" role="alert">
          <CardContent className="pt-4 text-apoio text-classe-muito-baixo">
            Há laudos com P por resina e por Mehlich-1 nesta safra.{' '}
            {modo === 'media' ? 'Eles não podem entrar na mesma média: lance todos no mesmo modelo.' : 'Confira se o método escolhido serve para todos os talhões.'}
          </CardContent>
        </Card>
      )}

      {modo === 'talhao' ? (
        <PorTalhao linhas={linhas} talhoes={talhoes} safra={safra} producoes={producoes} setProducoes={setProducoes} />
      ) : (
        media && <PelaMedia rec={media} />
      )}

      <ConverterEmProduto {...camposComuns} />

      {semAmostra.length > 0 && (
        <p className="mb-4 text-apoio text-texto-suave">
          Sem análise na safra {safra} (fora da recomendação): {semAmostra.map((t) => t.nome).join(', ')}.
        </p>
      )}

      {modo === 'talhao' ? (
        <div className="flex flex-col gap-2">
          {linhas.map((l) => (
            <details key={l.talhao.id} className="rounded-xl border border-borda bg-superficie">
              <summary className="cursor-pointer px-4 py-3 text-apoio font-medium">De onde sai cada número · {l.talhao.nome}</summary>
              <div className="grid gap-3 px-4 pb-4 lg:grid-cols-2">
                {l.resultado.itens.map((i) => (
                  <CartaoItem key={i.id} item={i} />
                ))}
              </div>
            </details>
          ))}
        </div>
      ) : (
        media && (
          <div className="grid gap-3 lg:grid-cols-2">
            {media.resultado.itens.map((i) => (
              <CartaoItem key={i.id} item={i} />
            ))}
          </div>
        )
      )}

      {pode('criar', 'recomendacao', alvo) && modo === 'talhao' && (
        <BarraAcoes info="Grava a recomendação de cada talhão e abre o relatório da fazenda para enviar ao produtor.">
          <Button tamanho="lg" data-salvar onClick={() => salvar(linhas)}>
            <FileText /> Gerar relatório da fazenda
          </Button>
        </BarraAcoes>
      )}
      {pode('criar', 'recomendacao', alvo) && modo === 'media' && media && !media.extratoresMisturados && (
        <BarraAcoes info="Grava a dose média em cada talhão e abre o relatório da fazenda.">
          <Button
            tamanho="lg"
            data-salvar
            onClick={() =>
              salvar(
                media.porTalhao.map((p) => ({
                  ...p,
                  params,
                  resultado: { ...p.resultado, media: { amostras: amostras.length, talhoes: amostras.map((a) => a.talhao.nome) } },
                })),
              )
            }
          >
            <Layers /> Usar a média em todos os talhões
          </Button>
        </BarraAcoes>
      )}
      {!pode('criar', 'recomendacao', alvo) && (
        <Link to={`/produtores/${produtor.id}`} className={buttonVariants({ variant: 'secundario' })}>
          Voltar
        </Link>
      )}
    </>
  )
}

/** Tabela da fazenda: uma linha por talhão, com a produção digitada na própria linha e o resultado ao lado. */
function PorTalhao({
  linhas,
  talhoes,
  safra,
  producoes,
  setProducoes,
}: {
  linhas: ReturnType<typeof recomendacaoPorTalhao>
  talhoes: Talhao[]
  safra: string
  producoes: Record<string, number | null>
  setProducoes: (p: Record<string, number | null>) => void
}) {
  const colunas = colunasDaTabela(linhas)
  // Prévia do que comprar, antes de salvar: a mesma soma do total da safra.
  const previa = totalDaFazenda(
    talhoes,
    linhas.map((l) => ({ id: l.talhao.id, empresaId: l.talhao.empresaId, talhaoId: l.talhao.id, analiseId: l.analise.id, metodoId: '', metodoVersao: '', parametros: l.params, resultado: l.resultado, criadoPor: '', criadoEm: '' })),
    safra,
  )
  return (
    <>
      <Card className="mb-4">
        <CardHeader>
          <CardTitle>O que aplicar em cada talhão (por hectare)</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-max text-apoio" aria-label="Recomendação por talhão">
            <thead className="text-left align-bottom text-texto-suave">
              <tr>
                <th className="sticky left-0 z-[1] bg-superficie py-1 pr-3 font-medium">Talhão</th>
                <th className="py-1 pr-3 font-medium">
                  Produção
                  <span className="block text-legenda font-normal">sc/ha</span>
                </th>
                {colunas.map((c) => (
                  <th key={c.id} className="py-1 pr-3 font-medium">
                    {c.titulo}
                    <span className="block text-legenda font-normal">{c.unidade}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.talhao.id} className="border-t border-borda">
                  <th scope="row" className="sticky left-0 z-[1] bg-superficie py-2 pr-3 text-left font-medium">
                    {l.talhao.nome}
                    <span className="block text-legenda font-normal text-texto-suave">{l.talhao.areaHa.toLocaleString('pt-BR')} ha</span>
                  </th>
                  <td className="py-2 pr-3">
                    <CampoNumerico
                      className="w-20"
                      ocultarRotulo
                      rotulo={`Produção esperada ${l.talhao.nome}`}
                      unidade="sc/ha"
                      placeholder={l.talhao.produtividadeEsperadaScHa === null ? 'informe' : String(l.talhao.produtividadeEsperadaScHa)}
                      valor={l.talhao.id in producoes ? producoes[l.talhao.id] : l.talhao.produtividadeEsperadaScHa}
                      aoMudar={(v) => setProducoes({ ...producoes, [l.talhao.id]: v })}
                    />
                  </td>
                  {colunas.map((c) => {
                    const i = l.resultado.itens.find((x) => x.id === c.id)
                    return (
                      <td key={c.id} className="py-2 pr-3">
                        {i ? doseTexto(i.dose, i.resumo) : ''}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
      <div className="mb-4">
        <TotalSafra total={previa} />
      </div>
    </>
  )
}

/** Média da propriedade: dose única de calcário e nutrientes, como a planilha 1 do Salmo. */
function PelaMedia({ rec }: { rec: ReturnType<typeof recomendacaoDaPropriedade> }) {
  const r = rec.resultado
  const area = r.areaHa ?? 0
  const modeloMedia = modeloLaudo(rec.analiseMedia.modeloLaudoId)
  return (
    <>
      <Card className="mb-4">
        <CardHeader>
          <CardTitle>O que aplicar em toda a propriedade</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-max text-apoio">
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

      <Card className="mb-4">
        <CardHeader>
          <CardTitle>Laudo médio ({rec.porTalhao.length} amostras)</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-apoio">Média de: {rec.porTalhao.map((a) => a.talhao.nome).join(', ')}.</p>
          <p className="text-apoio text-texto-suave">
            SB {formatarNumero(naUnidadeDoLaudo(modeloMedia, r.derivados0a20.SB), 2)} · T {formatarNumero(naUnidadeDoLaudo(modeloMedia, r.derivados0a20.T), 2)} {modeloMedia.unidadeIndices} · V{' '}
            {formatarNumero(r.derivados0a20.V, 1)}%
          </p>
          <SaturacaoCTC derivados={r.derivados0a20} />
        </CardContent>
      </Card>
    </>
  )
}
