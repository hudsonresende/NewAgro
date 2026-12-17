import { FlaskConical, Pencil, Plus, Sprout } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Permitido, useSessao } from '@/auth/sessao'
import { MemoriaCalculo } from '@/components/MemoriaCalculo'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState, PageHeader } from '@/components/ui/page-header'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import { calcularDerivados } from '@/engine/derivados'

export function Talhao() {
  const { talhaoId = '' } = useParams()
  const { empresa } = useSessao()
  const { dados: ctx } = useConsulta(() => repositorio.obterContextoTalhao(empresa.id, talhaoId), [empresa.id, talhaoId])
  const { dados: analises = [] } = useConsulta(() => repositorio.listarAnalises(empresa.id, talhaoId), [empresa.id, talhaoId])
  const { dados: recomendacoes = [] } = useConsulta(() => repositorio.listarRecomendacoes(empresa.id, talhaoId), [empresa.id, talhaoId])

  if (!ctx) return <EmptyState titulo="Talhão não encontrado" />
  const { talhao, produtor } = ctx
  const plantas = Math.round((talhao.areaHa * 10000) / (talhao.espacamentoEntreLinhasM * talhao.espacamentoEntrePlantasM))
  const alvo = { empresaId: talhao.empresaId, tecnicoId: produtor.tecnicoId }

  return (
    <>
      <PageHeader
        titulo={talhao.nome}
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
        <CardContent className="grid grid-cols-2 gap-3 pt-4 text-sm md:grid-cols-4">
          <Dado rotulo="Área" valor={`${talhao.areaHa.toLocaleString('pt-BR')} ha`} />
          <Dado rotulo="Espaçamento" valor={`${talhao.espacamentoEntreLinhasM} × ${talhao.espacamentoEntrePlantasM} m`} />
          <Dado rotulo="Plantas (estimado)" valor={plantas.toLocaleString('pt-BR')} />
          <Dado rotulo="Produtividade esperada" valor={talhao.produtividadeEsperadaScHa ? `${talhao.produtividadeEsperadaScHa} sc/ha` : '–'} />
        </CardContent>
      </Card>

      <h2 className="mb-2 text-lg font-semibold">Análises de solo</h2>
      {analises.length === 0 && <EmptyState titulo="Nenhuma análise lançada" descricao="Lance a análise de solo para gerar a recomendação." />}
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
                <p className="mb-2 text-sm font-medium">Camada 0–20 cm: de onde sai cada número</p>
                <MemoriaCalculo passos={d.passos} />
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Link to={`/talhoes/${talhao.id}/recomendacao?analise=${a.id}`} className={buttonVariants()}>
                    <Sprout /> Ver recomendação
                  </Link>
                  {recomendacoes
                    .filter((r) => r.analiseId === a.id)
                    .map((r) => (
                      <Link key={r.id} to={`/r/${r.id}`} className={buttonVariants({ variant: 'secundario', tamanho: 'sm' })}>
                        Relatório de {new Date(r.criadoEm).toLocaleDateString('pt-BR')} {r.enviadoEm ? <Badge variant="bom">enviado</Badge> : <Badge variant="alerta">não enviado</Badge>}
                      </Link>
                    ))}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </>
  )
}

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <p className="text-xs text-texto-suave">{rotulo}</p>
      <p className="font-medium">{valor}</p>
    </div>
  )
}
