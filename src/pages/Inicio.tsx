import { AlertCircle, ChevronRight, FileWarning, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { StatusChip } from '@/components/ui/status-chip'
import { PageHeader } from '@/components/ui/page-header'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import { SAFRA_ATUAL } from '@/domain/safra'

/** Tudo o que o início precisa, numa consulta só, já filtrado pela carteira do usuário. */
async function carregarPainel(empresaId: string, podeVer: (tecnicoId: string) => boolean) {
  const [produtores, fazendas, talhoes, analises, recomendacoes] = await Promise.all([
    repositorio.listarProdutores(empresaId),
    repositorio.listarFazendas(empresaId),
    repositorio.listarTalhoes(empresaId),
    repositorio.listarAnalises(empresaId),
    repositorio.listarRecomendacoes(empresaId),
  ])
  const visiveis = produtores.filter((p) => podeVer(p.tecnicoId))
  const idsProdutores = new Set(visiveis.map((p) => p.id))
  const fazendaDe = new Map(fazendas.map((f) => [f.id, f]))
  const produtorDe = new Map(produtores.map((p) => [p.id, p]))
  const meusTalhoes = talhoes
    .filter((t) => idsProdutores.has(fazendaDe.get(t.fazendaId)?.produtorId ?? ''))
    .map((t) => ({ talhao: t, produtor: produtorDe.get(fazendaDe.get(t.fazendaId)!.produtorId)! }))
  const semAnalise = meusTalhoes.filter(({ talhao }) => !analises.some((a) => a.talhaoId === talhao.id && a.safra === SAFRA_ATUAL))
  const idsTalhoes = new Set(meusTalhoes.map((x) => x.talhao.id))
  const naoEnviadas = recomendacoes
    .filter((r) => idsTalhoes.has(r.talhaoId) && !r.enviadoEm)
    .map((r) => ({ rec: r, ...meusTalhoes.find((x) => x.talhao.id === r.talhaoId)! }))
  return { produtores: visiveis, talhoes: meusTalhoes, semAnalise, naoEnviadas }
}

export function Inicio() {
  const { usuario, empresa } = useSessao()
  const pode = usePode()
  const [busca, setBusca] = useState('')
  const { dados } = useConsulta(() => carregarPainel(empresa.id, (tecnicoId) => pode('ver', 'produtor', { empresaId: empresa.id, tecnicoId })), [empresa.id, usuario.id])

  const resultado = busca.trim() && dados ? dados.produtores.filter((p) => p.nome.toLowerCase().includes(busca.toLowerCase())) : []

  return (
    <>
      <PageHeader titulo={`Olá, ${usuario.nome}`} descricao={`${empresa.nome} · safra ${SAFRA_ATUAL}`} />

      <div className="relative mb-6">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-texto-suave" />
        <Input className="h-12 pl-9 text-corpo" placeholder="Buscar produtor" aria-label="Buscar produtor" value={busca} onChange={(e) => setBusca(e.target.value)} />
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

      <div className="mb-6 grid grid-cols-3 gap-3">
        <Numero rotulo="Produtores" valor={dados?.produtores.length} />
        <Numero rotulo="Talhões" valor={dados?.talhoes.length} />
        <Numero rotulo="Pendências" valor={dados ? dados.semAnalise.length + dados.naoEnviadas.length : undefined} destaque />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="size-4 text-alerta" /> Talhões sem análise na safra {SAFRA_ATUAL}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            {dados?.semAnalise.length === 0 && <p className="text-apoio text-texto-suave">Nenhum. Todos os talhões têm análise nesta safra.</p>}
            {dados?.semAnalise.map(({ talhao, produtor }) => (
              <Link key={talhao.id} to={`/talhoes/${talhao.id}`} className="flex items-center justify-between rounded-lg px-2 py-2 hover:bg-marca-50">
                <span>
                  <span className="font-medium">{talhao.nome}</span>
                  <span className="block text-apoio text-texto-suave">{produtor.nome}</span>
                </span>
                <ChevronRight className="size-4 text-texto-suave" />
              </Link>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileWarning className="size-4 text-alerta" /> Relatórios não enviados
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            {dados?.naoEnviadas.length === 0 && <p className="text-apoio text-texto-suave">Nenhum relatório esperando envio.</p>}
            {dados?.naoEnviadas.map(({ rec, talhao, produtor }) => (
              <Link key={rec.id} to={`/r/${rec.id}`} className="flex items-center justify-between rounded-lg px-2 py-2 hover:bg-marca-50">
                <span>
                  <span className="font-medium">{talhao.nome}</span>
                  <span className="block text-apoio text-texto-suave">
                    {produtor.nome} · gerado em {new Date(rec.criadoEm).toLocaleDateString('pt-BR')}
                  </span>
                </span>
                <StatusChip tom="espera">enviar</StatusChip>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  )
}

function Numero({ rotulo, valor, destaque }: { rotulo: string; valor?: number; destaque?: boolean }) {
  return (
    <Card>
      <CardContent className="pt-4">
        <p className="text-legenda text-texto-suave">{rotulo}</p>
        <p className={`text-titulo font-semibold ${destaque && valor ? 'text-alerta' : ''}`} data-testid={`numero-${rotulo}`}>
          {valor ?? '–'}
        </p>
      </CardContent>
    </Card>
  )
}
