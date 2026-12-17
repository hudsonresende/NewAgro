import { ChevronRight, MapPin } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState, PageHeader } from '@/components/ui/page-header'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'

const FASE: Record<string, string> = { plantio: 'Plantio', formacao: 'Formação', producao: 'Produção' }

export function Produtores() {
  const { empresa } = useSessao()
  const pode = usePode()
  const { dados = [], carregando } = useConsulta(() => repositorio.listarProdutores(empresa.id), [empresa.id])
  const visiveis = dados.filter((p) => pode('ver', 'produtor', { empresaId: p.empresaId, tecnicoId: p.tecnicoId }))

  return (
    <>
      <PageHeader titulo="Produtores" descricao="Sua carteira de produtores" />
      {!carregando && visiveis.length === 0 && <EmptyState titulo="Nenhum produtor visível" descricao="Seu papel não dá acesso a produtores desta empresa." />}
      <Card className="divide-y divide-borda">
        {visiveis.map((p) => (
          <Link key={p.id} to={`/produtores/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-marca-50">
            <div>
              <p className="font-medium">{p.nome}</p>
              <p className="flex items-center gap-1 text-sm text-texto-suave">
                <MapPin className="size-3" /> {p.municipio}/{p.uf}
              </p>
            </div>
            <ChevronRight className="size-4 text-texto-suave" />
          </Link>
        ))}
      </Card>
    </>
  )
}

export function ProdutorDetalhe() {
  const { produtorId = '' } = useParams()
  const { empresa } = useSessao()
  const { dados: produtor } = useConsulta(() => repositorio.obterProdutor(empresa.id, produtorId), [empresa.id, produtorId])
  const { dados: fazendas = [] } = useConsulta(() => repositorio.listarFazendas(empresa.id, produtorId), [empresa.id, produtorId])
  const { dados: talhoes = [] } = useConsulta(() => repositorio.listarTalhoes(empresa.id), [empresa.id])

  if (!produtor) return <EmptyState titulo="Produtor não encontrado" />

  return (
    <>
      <PageHeader titulo={produtor.nome} descricao={`${produtor.municipio}/${produtor.uf}`} />
      <div className="flex flex-col gap-4">
        {fazendas.map((f) => (
          <Card key={f.id}>
            <CardHeader>
              <CardTitle>{f.nome}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {talhoes
                .filter((t) => t.fazendaId === f.id)
                .map((t) => (
                  <Link key={t.id} to={`/talhoes/${t.id}`} className="flex items-center justify-between rounded-lg border border-borda px-3 py-2 hover:bg-marca-50">
                    <div>
                      <p className="font-medium">{t.nome}</p>
                      <p className="text-sm text-texto-suave">
                        {t.areaHa.toLocaleString('pt-BR')} ha · {t.especie === 'arabica' ? 'Arábica' : 'Conilon'} · plantio {t.anoPlantio}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge>{FASE[t.fase]}</Badge>
                      {t.irrigado && <Badge variant="alto">Irrigado</Badge>}
                      <ChevronRight className="size-4 text-texto-suave" />
                    </div>
                  </Link>
                ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  )
}
