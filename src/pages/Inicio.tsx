import { ChevronRight, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'

export function Inicio() {
  const { usuario, empresa } = useSessao()
  const pode = usePode()
  const [busca, setBusca] = useState('')
  const { dados: talhoes = [] } = useConsulta(() => repositorio.listarTalhoes(empresa.id), [empresa.id])
  const { dados: produtores = [] } = useConsulta(() => repositorio.listarProdutores(empresa.id), [empresa.id])

  const visiveis = produtores.filter((p) => pode('ver', 'produtor', { empresaId: p.empresaId, tecnicoId: p.tecnicoId }))
  const resultado = busca.trim()
    ? visiveis.filter((p) => p.nome.toLowerCase().includes(busca.toLowerCase()))
    : []

  return (
    <>
      <PageHeader titulo={`Olá, ${usuario.nome}`} descricao={empresa.nome} />

      <div className="relative mb-6">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-texto-suave" />
        <Input className="h-12 pl-9 text-base" placeholder="Buscar produtor" value={busca} onChange={(e) => setBusca(e.target.value)} />
        {resultado.length > 0 && (
          <Card className="absolute inset-x-0 top-14 z-10">
            {resultado.map((p) => (
              <Link key={p.id} to={`/produtores/${p.id}`} className="flex items-center justify-between px-4 py-3 hover:bg-marca-50">
                {p.nome}
                <ChevronRight className="size-4 text-texto-suave" />
              </Link>
            ))}
          </Card>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Produtores na carteira</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{visiveis.length}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Talhões</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold">{talhoes.length}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Pendências</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant="alerta">em construção</Badge>
            <p className="mt-2 text-sm text-texto-suave">Talhões sem análise na safra e recomendações não enviadas.</p>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
