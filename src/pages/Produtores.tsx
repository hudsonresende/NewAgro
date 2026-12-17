import { ChevronRight, MapPin, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Permitido, usePode, useSessao } from '@/auth/sessao'
import { BarraAcoes } from '@/components/layout/BarraAcoes'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoTexto, Input } from '@/components/ui/input'
import { EmptyState, PageHeader } from '@/components/ui/page-header'
import { usuarios } from '@/data/mock'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import { SAFRA_ATUAL } from '@/domain/safra'

const FASE: Record<string, string> = { plantio: 'Plantio', formacao: 'Formação', producao: 'Produção' }

export function Produtores() {
  const { empresa } = useSessao()
  const pode = usePode()
  const [busca, setBusca] = useState('')
  const { dados = [], carregando } = useConsulta(() => repositorio.listarProdutores(empresa.id), [empresa.id])
  const visiveis = dados
    .filter((p) => pode('ver', 'produtor', { empresaId: p.empresaId, tecnicoId: p.tecnicoId }))
    .filter((p) => !busca || `${p.nome} ${p.municipio}`.toLowerCase().includes(busca.toLowerCase()))

  return (
    <>
      <PageHeader
        titulo="Produtores"
        descricao="Sua carteira de produtores"
        acoes={
          <Permitido acao="criar" recurso="produtor">
            <Link to="/produtores/novo" className={buttonVariants()}>
              <Plus /> Novo produtor
            </Link>
          </Permitido>
        }
      />
      <Input className="mb-3" placeholder="Filtrar por nome ou município" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Filtrar produtores" />
      {!carregando && visiveis.length === 0 && <EmptyState titulo="Nenhum produtor encontrado" descricao="Confira o filtro ou cadastre um novo produtor." />}
      {visiveis.length > 0 && (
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
      )}
    </>
  )
}

export function NovoProdutor() {
  const { empresa, usuario } = useSessao()
  const pode = usePode()
  const navegar = useNavigate()
  const [f, setF] = useState({ nome: '', telefone: '', municipio: '', uf: '', tecnicoId: usuario.id })
  const [erros, setErros] = useState<Record<string, string>>({})
  // Quem tem escopo de empresa escolhe o técnico responsável; o técnico cadastra na própria carteira.
  const escolheTecnico = pode('criar', 'produtor', { empresaId: empresa.id, tecnicoId: '__outro__' })
  const tecnicos = usuarios.filter((u) => u.vinculos.some((v) => v.empresaId === empresa.id && v.papelId === 'tecnico'))

  if (!pode('criar', 'produtor')) return <EmptyState titulo="Sem permissão para cadastrar produtores" />

  async function salvar() {
    const e: Record<string, string> = {}
    if (f.nome.trim().length < 3) e.nome = 'Informe o nome (mínimo 3 letras).'
    if (!f.municipio.trim()) e.municipio = 'Informe o município.'
    if (!/^[A-Za-z]{2}$/.test(f.uf.trim())) e.uf = 'Use a sigla com 2 letras (ex.: MG).'
    setErros(e)
    if (Object.keys(e).length) return
    const id = crypto.randomUUID()
    await repositorio.salvarProdutor({
      id,
      empresaId: empresa.id,
      nome: f.nome.trim(),
      telefone: f.telefone.trim() || undefined,
      municipio: f.municipio.trim(),
      uf: f.uf.trim().toUpperCase(),
      tecnicoId: escolheTecnico ? f.tecnicoId : usuario.id,
    })
    navegar(`/produtores/${id}`)
  }

  return (
    <>
      <PageHeader titulo="Novo produtor" />
      <Card>
        <CardContent className="grid gap-3 pt-4 md:grid-cols-2">
          <CampoTexto rotulo="Nome" valor={f.nome} aoMudar={(v) => setF({ ...f, nome: v })} erro={erros.nome} autoFocus />
          <CampoTexto rotulo="Telefone (WhatsApp)" valor={f.telefone} aoMudar={(v) => setF({ ...f, telefone: v })} inputMode="tel" />
          <CampoTexto rotulo="Município" valor={f.municipio} aoMudar={(v) => setF({ ...f, municipio: v })} erro={erros.municipio} />
          <CampoTexto rotulo="UF" valor={f.uf} aoMudar={(v) => setF({ ...f, uf: v })} erro={erros.uf} maxLength={2} />
          {escolheTecnico && (
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-texto-suave">Técnico responsável</span>
              <select className="h-10 rounded-lg border border-borda bg-superficie px-2 text-sm" value={f.tecnicoId} onChange={(e) => setF({ ...f, tecnicoId: e.target.value })}>
                {[usuario, ...tecnicos.filter((t) => t.id !== usuario.id)].map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome}
                  </option>
                ))}
              </select>
            </label>
          )}
        </CardContent>
      </Card>
      <BarraAcoes>
        <Button tamanho="lg" onClick={salvar}>
          Salvar produtor
        </Button>
      </BarraAcoes>
    </>
  )
}

export function ProdutorDetalhe() {
  const { produtorId = '' } = useParams()
  const { empresa } = useSessao()
  const [versao, setVersao] = useState(0)
  const [novaFazenda, setNovaFazenda] = useState('')
  const { dados: produtor, carregando } = useConsulta(() => repositorio.obterProdutor(empresa.id, produtorId), [empresa.id, produtorId])
  const { dados: fazendas = [] } = useConsulta(() => repositorio.listarFazendas(empresa.id, produtorId), [empresa.id, produtorId, versao])
  const { dados: talhoes = [] } = useConsulta(() => repositorio.listarTalhoes(empresa.id), [empresa.id, versao])
  const { dados: analises = [] } = useConsulta(() => repositorio.listarAnalises(empresa.id), [empresa.id])

  if (carregando) return null
  if (!produtor) return <EmptyState titulo="Produtor não encontrado" />
  const alvo = { empresaId: produtor.empresaId, tecnicoId: produtor.tecnicoId }

  async function criarFazenda() {
    if (novaFazenda.trim().length < 2) return
    await repositorio.salvarFazenda({ id: crypto.randomUUID(), empresaId: empresa.id, produtorId, nome: novaFazenda.trim() })
    setNovaFazenda('')
    setVersao(versao + 1)
  }

  return (
    <>
      <PageHeader
        titulo={produtor.nome}
        descricao={`${produtor.municipio}/${produtor.uf}${produtor.telefone ? ` · ${produtor.telefone}` : ''}`}
      />
      <div className="flex flex-col gap-4">
        {fazendas.length === 0 && <EmptyState titulo="Nenhuma fazenda cadastrada" descricao="Cadastre a primeira fazenda abaixo." />}
        {fazendas.map((f) => (
          <Card key={f.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>{f.nome}</CardTitle>
                <Permitido acao="criar" recurso="talhao" alvo={alvo}>
                  <Link to={`/fazendas/${f.id}/talhoes/novo`} className={buttonVariants({ variant: 'secundario', tamanho: 'sm' })}>
                    <Plus /> Talhão
                  </Link>
                </Permitido>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {talhoes.filter((t) => t.fazendaId === f.id).length === 0 && <p className="text-sm text-texto-suave">Nenhum talhão nesta fazenda.</p>}
              {talhoes
                .filter((t) => t.fazendaId === f.id)
                .map((t) => {
                  const temAnalise = analises.some((a) => a.talhaoId === t.id && a.safra === SAFRA_ATUAL)
                  return (
                    <Link key={t.id} to={`/talhoes/${t.id}`} className="flex items-center justify-between gap-2 rounded-lg border border-borda px-3 py-2 hover:bg-marca-50">
                      <div>
                        <p className="font-medium">{t.nome}</p>
                        <p className="text-sm text-texto-suave">
                          {t.areaHa.toLocaleString('pt-BR')} ha · {t.especie === 'arabica' ? 'Arábica' : 'Conilon'} · plantio {t.anoPlantio}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-1">
                        <Badge>{FASE[t.fase]}</Badge>
                        {t.irrigado && <Badge variant="alto">Irrigado</Badge>}
                        {!temAnalise && <Badge variant="alerta">sem análise {SAFRA_ATUAL}</Badge>}
                        <ChevronRight className="size-4 text-texto-suave" />
                      </div>
                    </Link>
                  )
                })}
            </CardContent>
          </Card>
        ))}

        <Permitido acao="criar" recurso="fazenda" alvo={alvo}>
          <Card>
            <CardContent className="flex flex-col gap-2 pt-4 sm:flex-row sm:items-end">
              <CampoTexto
                className="flex-1"
                rotulo="Nova fazenda"
                placeholder="Nome da fazenda ou sítio"
                valor={novaFazenda}
                aoMudar={setNovaFazenda}
                onKeyDown={(e) => e.key === 'Enter' && criarFazenda()}
              />
              <Button variant="secundario" onClick={criarFazenda} disabled={novaFazenda.trim().length < 2}>
                <Plus /> Adicionar fazenda
              </Button>
            </CardContent>
          </Card>
        </Permitido>
      </div>
    </>
  )
}
