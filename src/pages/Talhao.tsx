import { useState } from 'react'
import { FlaskConical, Pencil, Plus, Sprout, Trash2 } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Permitido, usePode, useSessao } from '@/auth/sessao'
import { MemoriaCalculo } from '@/components/MemoriaCalculo'
import { SaturacaoCTC } from '@/components/SaturacaoCTC'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { StatusChip } from '@/components/ui/status-chip'
import { PageHeader } from '@/components/ui/page-header'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import { calcularDerivados } from '@/engine/derivados'
import { motivoParaNaoExcluirAnalise } from '@/domain/exclusao'
import type { CamadaSolo } from '@/domain/types'
import { formatarNumero } from '@/lib/utils'

export function Talhao() {
  const { talhaoId = '' } = useParams()
  const { empresa } = useSessao()
  const pode = usePode()
  const [versao, setVersao] = useState(0)
  const { dados: ctx } = useConsulta(() => repositorio.obterContextoTalhao(empresa.id, talhaoId), [empresa.id, talhaoId])
  const { dados: analises = [] } = useConsulta(() => repositorio.listarAnalises(empresa.id, talhaoId), [empresa.id, talhaoId, versao])
  const { dados: recomendacoes = [] } = useConsulta(() => repositorio.listarRecomendacoes(empresa.id, talhaoId), [empresa.id, talhaoId, versao])

  if (!ctx) return <EstadoVazio titulo="Talhão não encontrado" />
  const { talhao, produtor } = ctx
  const plantas = talhao.espacamentoEntreLinhasM && talhao.espacamentoEntrePlantasM ? Math.round((talhao.areaHa * 10000) / (talhao.espacamentoEntreLinhasM * talhao.espacamentoEntrePlantasM)) : null
  const alvo = { empresaId: talhao.empresaId, tecnicoId: produtor.tecnicoId }
  if (!pode('ver', 'talhao', alvo)) return <EstadoVazio titulo="Sem permissão para ver este talhão" />

  return (
    <>
      <PageHeader
        titulo={talhao.nome}
        voltar={`/produtores/${produtor.id}`}
        descricao={
          <Link to={`/produtores/${produtor.id}`} className="underline">
            {produtor.nome}
          </Link>
        }
        acoes={
          <>
            <Permitido acao="editar" recurso="talhao" alvo={alvo}>
              <Link to={`/talhoes/${talhao.id}/editar`} className={buttonVariants({ variant: 'secundario', tamanho: 'lg' })}>
                <Pencil /> Editar
              </Link>
            </Permitido>
            <Permitido acao="criar" recurso="analise" alvo={alvo}>
              <Link to={`/talhoes/${talhao.id}/analise/nova`} className={buttonVariants({ tamanho: 'lg' })}>
                <Plus /> Nova análise
              </Link>
            </Permitido>
          </>
        }
      />

      <Card className="mb-4">
        <CardContent className="grid grid-cols-2 gap-3 pt-4 text-apoio lg:grid-cols-4">
          <Dado rotulo="Área" valor={`${talhao.areaHa.toLocaleString('pt-BR')} ha`} />
          <Dado rotulo="Espaçamento" valor={plantas === null ? 'não informado' : `${talhao.espacamentoEntreLinhasM} × ${talhao.espacamentoEntrePlantasM} m`} />
          <Dado rotulo="Plantas (estimado)" valor={plantas?.toLocaleString('pt-BR') ?? '–'} />
          <Dado rotulo="Produtividade esperada" valor={talhao.produtividadeEsperadaScHa ? `${talhao.produtividadeEsperadaScHa} sc/ha` : '–'} />
        </CardContent>
      </Card>

      <h2 className="mb-2 text-destaque font-semibold">Análises de solo</h2>
      {analises.length === 0 && <EstadoVazio titulo="Nenhuma análise lançada" descricao="Lance a análise de solo para gerar a recomendação." />}
      <div className="flex flex-col gap-4">
        {analises.map((a) => {
          const d = calcularDerivados(a.camada0a20)
          return (
            <Card key={a.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FlaskConical className="size-4" /> Safra {a.safra}
                </CardTitle>
                <CardDescription>
                  Coleta em {new Date(a.dataColeta).toLocaleDateString('pt-BR')} · {a.laboratorio}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="mb-2 text-apoio font-medium">Camada 0–20 cm: de onde sai cada número</p>
                <MemoriaCalculo passos={d.passos} />
                <div className="mt-3">
                  <SaturacaoCTC derivados={d} />
                </div>
                <OutrosDoLaudo camada={a.camada0a20} />
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Link to={`/talhoes/${talhao.id}/recomendacao?analise=${a.id}`} className={buttonVariants()}>
                    <Sprout /> Ver recomendação
                  </Link>
                  {recomendacoes
                    .filter((r) => r.analiseId === a.id)
                    .map((r) => {
                      const data = new Date(r.criadoEm).toLocaleDateString('pt-BR')
                      return (
                        <span key={r.id} className="inline-flex items-center gap-1">
                          <Link to={`/r/${r.id}`} className={buttonVariants({ variant: 'secundario', tamanho: 'sm' })}>
                            Relatório de {data} {r.enviadoEm ? <StatusChip tom="resolvido">enviado</StatusChip> : <StatusChip tom="espera">não enviado</StatusChip>}
                          </Link>
                          {!r.enviadoEm && pode('excluir', 'recomendacao', alvo) && (
                            <ConfirmarExclusao
                              rotulo={`Excluir relatório de ${data}`}
                              aoConfirmar={async () => {
                                await repositorio.excluirRecomendacao(empresa.id, r.id)
                                setVersao((v) => v + 1)
                              }}
                            />
                          )}
                        </span>
                      )
                    })}
                  {pode('excluir', 'analise', alvo) && !motivoParaNaoExcluirAnalise(recomendacoes.filter((r) => r.analiseId === a.id)) && (
                    <ConfirmarExclusao
                      rotulo={`Excluir análise da safra ${a.safra}`}
                      texto="Excluir análise"
                      aviso="Os relatórios não enviados desta análise saem junto."
                      aoConfirmar={async () => {
                        await repositorio.excluirAnalise(empresa.id, a.id)
                        setVersao((v) => v + 1)
                      }}
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </>
  )
}

/** Excluir em dois toques, sem caixa de diálogo do navegador: o primeiro mostra o "Confirmar". */
function ConfirmarExclusao({ rotulo, texto, aviso, aoConfirmar }: { rotulo: string; texto?: string; aviso?: string; aoConfirmar: () => void }) {
  const [confirmando, setConfirmando] = useState(false)
  if (!confirmando)
    return (
      <Button variant="fantasma" tamanho="sm" aria-label={rotulo} onClick={() => setConfirmando(true)}>
        <Trash2 /> {texto}
      </Button>
    )
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-apoio">
      {aviso && <span className="text-texto-suave">{aviso}</span>}
      <Button variant="perigo" tamanho="sm" onClick={aoConfirmar}>
        Confirmar exclusão
      </Button>
      <Button variant="secundario" tamanho="sm" onClick={() => setConfirmando(false)}>
        Cancelar
      </Button>
    </span>
  )
}

const OUTROS: [keyof CamadaSolo, string, string][] = [
  ['S', 'S', 'mg/dm³'],
  ['B', 'B', 'mg/dm³'],
  ['Cu', 'Cu', 'mg/dm³'],
  ['Fe', 'Fe', 'mg/dm³'],
  ['Mn', 'Mn', 'mg/dm³'],
  ['Zn', 'Zn', 'mg/dm³'],
  ['C', 'Carbono', 'g/dm³'],
  ['Ptotal', 'P total', 'mg/dm³'],
]

/** Enxofre, micronutrientes, carbono e P total, quando o laudo traz. */
function OutrosDoLaudo({ camada }: { camada: CamadaSolo }) {
  const itens = OUTROS.filter(([k]) => camada[k] !== null && camada[k] !== undefined)
  if (itens.length === 0) return null
  return (
    <p className="mt-2 text-apoio text-texto-suave" aria-label="Outros dados do laudo">
      {itens.map(([k, rotulo, u]) => `${rotulo} ${formatarNumero(camada[k] as number, 2)} ${u}`).join(' · ')}
    </p>
  )
}

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <p className="text-legenda text-texto-suave">{rotulo}</p>
      <p className="font-medium">{valor}</p>
    </div>
  )
}
