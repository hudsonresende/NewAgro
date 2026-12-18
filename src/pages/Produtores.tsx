import { Users, CalendarDays, Check, ChevronRight, FileText, FlaskConical, Layers, MapPin, Pencil, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Permitido, usePode, useSessao } from '@/auth/sessao'
import { BarraAcoes } from '@/components/layout/BarraAcoes'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoSelecao, CampoTexto, Input } from '@/components/ui/input'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { StatusChip } from '@/components/ui/status-chip'
import { ListaOuTabela, type Coluna } from '@/components/ui/tabela'
import { PageHeader } from '@/components/ui/page-header'
import { mudou, useAvisoAoSair } from '@/components/ui/voltar'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import { SAFRA_ATUAL } from '@/domain/safra'
import { ROTULO_FASE, type Fazenda, type Produtor } from '@/domain/types'
import { TotalSafra } from '@/components/TotalSafra'
import { totalDaFazenda } from '@/engine/totalFazenda'


/** Resumo da carteira para a lista: fazendas, talhões e talhões sem análise na safra atual, por produtor. */
async function carregarCarteira(empresaId: string) {
  const [produtores, fazendas, talhoes, analises] = await Promise.all([
    repositorio.listarProdutores(empresaId),
    repositorio.listarFazendas(empresaId),
    repositorio.listarTalhoes(empresaId),
    repositorio.listarAnalises(empresaId),
  ])
  const produtorDaFazenda = new Map(fazendas.map((f) => [f.id, f.produtorId]))
  const comAnalise = new Set(analises.filter((a) => a.safra === SAFRA_ATUAL).map((a) => a.talhaoId))
  return produtores.map((p) => {
    const meus = talhoes.filter((t) => produtorDaFazenda.get(t.fazendaId) === p.id)
    return {
      produtor: p,
      fazendas: fazendas.filter((f) => f.produtorId === p.id).length,
      talhoes: meus.length,
      semAnalise: meus.filter((t) => !comAnalise.has(t.id)).length,
    }
  })
}

function SituacaoDaSafra({ semAnalise, talhoes }: { semAnalise: number; talhoes: number }) {
  if (talhoes === 0) return <StatusChip tom="neutro">sem talhões</StatusChip>
  if (semAnalise === 0) return <StatusChip tom="resolvido">análises em dia</StatusChip>
  return <StatusChip tom="espera">{semAnalise === 1 ? '1 talhão sem análise' : `${semAnalise} talhões sem análise`}</StatusChip>
}

export function Produtores() {
  const { empresa, usuarios } = useSessao()
  const pode = usePode()
  const [busca, setBusca] = useState('')
  const { dados = [], carregando } = useConsulta(() => carregarCarteira(empresa.id), [empresa.id])
  const visiveis = dados
    .filter(({ produtor: p }) => pode('ver', 'produtor', { empresaId: p.empresaId, tecnicoId: p.tecnicoId }))
    .filter(({ produtor: p }) => !busca || `${p.nome} ${p.municipio}`.toLowerCase().includes(busca.toLowerCase()))
  // A coluna Técnico só aparece para quem vê a carteira de mais de um técnico (admin da empresa).
  const variosTecnicos = new Set(visiveis.map((x) => x.produtor.tecnicoId)).size > 1
  const nomeTecnico = (id: string) => usuarios.find((u) => u.id === id)?.nome ?? '–'
  type Linha = (typeof visiveis)[number]
  const colunas: Coluna<Linha>[] = [
    { titulo: 'Produtor', celula: (x) => x.produtor.nome, ordenar: (x) => x.produtor.nome },
    { titulo: 'Município', celula: (x) => localDoProdutor(x.produtor) || '–', ordenar: (x) => localDoProdutor(x.produtor) },
    { titulo: 'Fazendas', celula: (x) => x.fazendas, ordenar: (x) => x.fazendas, numero: true },
    { titulo: 'Talhões', celula: (x) => x.talhoes, ordenar: (x) => x.talhoes, numero: true },
    { titulo: `Safra ${SAFRA_ATUAL}`, celula: (x) => <SituacaoDaSafra {...x} />, ordenar: (x) => x.semAnalise },
    ...(variosTecnicos ? [{ titulo: 'Técnico', celula: (x: Linha) => nomeTecnico(x.produtor.tecnicoId), ordenar: (x: Linha) => nomeTecnico(x.produtor.tecnicoId), aPartirDe: 'xl' as const }] : []),
  ]

  return (
    <>
      <PageHeader
        titulo="Produtores"
        descricao="Sua carteira de produtores"
        voltar="/"
        acoes={
          <Permitido acao="criar" recurso="produtor">
            <Link to="/produtores/novo" className={buttonVariants()}>
              <Plus /> Novo produtor
            </Link>
          </Permitido>
        }
      />
      <Input className="mb-3" placeholder="Filtrar por nome ou município" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Filtrar produtores" />
      {!carregando && visiveis.length === 0 && (
        <EstadoVazio
          icone={Users}
          titulo={busca ? 'Nenhum produtor com esse filtro' : 'Nenhum produtor na carteira'}
          descricao={busca ? 'Confira o nome ou o município digitado.' : 'Cadastre o primeiro produtor para lançar análises e recomendações.'}
          acao={
            !busca && (
              <Permitido acao="criar" recurso="produtor">
                <Link to="/produtores/novo" className={buttonVariants()}>
                  <Plus /> Novo produtor
                </Link>
              </Permitido>
            )
          }
        />
      )}
      {visiveis.length > 0 && (
        <ListaOuTabela
          rotulo="Produtores"
          itens={visiveis}
          chave={(x) => x.produtor.id}
          para={(x) => `/produtores/${x.produtor.id}`}
          colunas={colunas}
          linhaCelular={(x) => ({
            titulo: x.produtor.nome,
            texto: localDoProdutor(x.produtor) && (
              <span className="flex items-center gap-1">
                <MapPin className="size-3" /> {localDoProdutor(x.produtor)}
              </span>
            ),
            fim: x.semAnalise > 0 ? <SituacaoDaSafra {...x} /> : undefined,
          })}
        />
      )}
    </>
  )
}

/** "Município/UF", sem barra sobrando quando falta um dos dois (a base do Salmo ainda não tem o município). */
export function localDoProdutor(p: Pick<Produtor, 'municipio' | 'uf'>): string {
  return [p.municipio.trim(), p.uf.trim()].filter(Boolean).join('/')
}

export function validarProdutor(f: { nome: string; municipio: string; uf: string }): Record<string, string> {
  const e: Record<string, string> = {}
  if (f.nome.trim().length < 3) e.nome = 'Informe o nome (mínimo 3 letras).'
  if (!f.municipio.trim()) e.municipio = 'Informe o município.'
  if (!/^[A-Za-z]{2}$/.test(f.uf.trim())) e.uf = 'Use a sigla com 2 letras (ex.: MG).'
  return e
}

export function NovoProdutor() {
  const { empresa, usuario } = useSessao()
  const pode = usePode()
  if (!pode('criar', 'produtor')) return <EstadoVazio titulo="Sem permissão para cadastrar produtores" />
  return <FormProdutor titulo="Novo produtor" inicial={{ id: crypto.randomUUID(), empresaId: empresa.id, nome: '', municipio: '', uf: '', tecnicoId: usuario.id }} />
}

export function EditarProdutor() {
  const { produtorId = '' } = useParams()
  const { empresa } = useSessao()
  const pode = usePode()
  const { dados: produtor, carregando } = useConsulta(() => repositorio.obterProdutor(empresa.id, produtorId), [empresa.id, produtorId])
  if (carregando) return null
  if (!produtor) return <EstadoVazio titulo="Produtor não encontrado" />
  if (!pode('editar', 'produtor', { empresaId: produtor.empresaId, tecnicoId: produtor.tecnicoId })) return <EstadoVazio titulo="Sem permissão para editar este produtor" />
  return <FormProdutor key={produtor.id} titulo="Editar produtor" inicial={produtor} />
}

function FormProdutor({ titulo, inicial }: { titulo: string; inicial: Produtor }) {
  const { empresa, usuario, usuarios } = useSessao()
  const pode = usePode()
  const navegar = useNavigate()
  const [original] = useState({ nome: inicial.nome, telefone: inicial.telefone ?? '', municipio: inicial.municipio, uf: inicial.uf, tecnicoId: inicial.tecnicoId })
  const [f, setF] = useState(original)
  const [erros, setErros] = useState<Record<string, string>>({})
  const { dialogo, liberar } = useAvisoAoSair(mudou(f, original))
  const novo = titulo === 'Novo produtor'
  // Quem tem escopo de empresa escolhe o técnico responsável; o técnico cadastra na própria carteira.
  const escolheTecnico = pode('criar', 'produtor', { empresaId: empresa.id, tecnicoId: '__outro__' })
  const tecnicos = usuarios.filter((u) => u.vinculos.some((v) => v.empresaId === empresa.id && v.papelId === 'tecnico'))
  const opcoesTecnico = [usuario, ...tecnicos.filter((t) => t.id !== usuario.id)]

  async function salvar() {
    const e = validarProdutor(f)
    setErros(e)
    if (Object.keys(e).length) return
    await repositorio.salvarProdutor({
      ...inicial,
      nome: f.nome.trim(),
      telefone: f.telefone.trim() || undefined,
      municipio: f.municipio.trim(),
      uf: f.uf.trim().toUpperCase(),
      tecnicoId: escolheTecnico ? f.tecnicoId : inicial.tecnicoId,
    })
    liberar()
    navegar(`/produtores/${inicial.id}`, { replace: true })
  }

  return (
    <>
      {dialogo}
      <PageHeader titulo={titulo} voltar={novo ? '/produtores' : `/produtores/${inicial.id}`} />
      <Card>
        <CardContent className="grid gap-3 pt-4 lg:grid-cols-2">
          <CampoTexto rotulo="Nome" valor={f.nome} aoMudar={(v) => setF({ ...f, nome: v })} erro={erros.nome} autoFocus />
          <CampoTexto rotulo="Telefone (WhatsApp)" valor={f.telefone} aoMudar={(v) => setF({ ...f, telefone: v })} inputMode="tel" />
          <CampoTexto rotulo="Município" valor={f.municipio} aoMudar={(v) => setF({ ...f, municipio: v })} erro={erros.municipio} />
          <CampoTexto rotulo="UF" valor={f.uf} aoMudar={(v) => setF({ ...f, uf: v })} erro={erros.uf} maxLength={2} />
          {escolheTecnico && (
            <CampoSelecao
              rotulo="Técnico responsável"
              valor={f.tecnicoId}
              opcoes={(opcoesTecnico.some((t) => t.id === f.tecnicoId) ? opcoesTecnico : [...opcoesTecnico, ...usuarios.filter((u) => u.id === f.tecnicoId)]).map((t) => [t.id, t.nome] as [string, string])}
              aoMudar={(v) => setF({ ...f, tecnicoId: v })}
            />
          )}
        </CardContent>
      </Card>
      <BarraAcoes>
        {/* Edição: o Salvar só acende quando algo mudou (padrão do UaiTreino). Cadastro novo nasce aceso. */}
        <Button tamanho="lg" onClick={salvar} data-salvar disabled={!novo && !mudou(f, original)}>
          Salvar produtor
        </Button>
      </BarraAcoes>
    </>
  )
}

export function ProdutorDetalhe() {
  const { produtorId = '' } = useParams()
  const { empresa } = useSessao()
  const pode = usePode()
  const [versao, setVersao] = useState(0)
  const [novaFazenda, setNovaFazenda] = useState('')
  const { dados: produtor, carregando } = useConsulta(() => repositorio.obterProdutor(empresa.id, produtorId), [empresa.id, produtorId])
  const { dados: fazendas = [] } = useConsulta(() => repositorio.listarFazendas(empresa.id, produtorId), [empresa.id, produtorId, versao])
  const { dados: talhoes = [] } = useConsulta(() => repositorio.listarTalhoes(empresa.id), [empresa.id, versao])
  const { dados: analises = [] } = useConsulta(() => repositorio.listarAnalises(empresa.id), [empresa.id])
  const { dados: recomendacoes = [] } = useConsulta(() => repositorio.listarRecomendacoes(empresa.id), [empresa.id])
  const { dialogo } = useAvisoAoSair(novaFazenda.trim() !== '')

  if (carregando) return null
  if (!produtor) return <EstadoVazio titulo="Produtor não encontrado" />
  const alvo = { empresaId: produtor.empresaId, tecnicoId: produtor.tecnicoId }
  if (!pode('ver', 'produtor', alvo)) return <EstadoVazio titulo="Sem permissão para ver este produtor" />

  async function criarFazenda() {
    if (novaFazenda.trim().length < 2) return
    await repositorio.salvarFazenda({ id: crypto.randomUUID(), empresaId: empresa.id, produtorId, nome: novaFazenda.trim() })
    setNovaFazenda('')
    setVersao(versao + 1)
  }

  return (
    <>
      {dialogo}
      <PageHeader
        titulo={produtor.nome}
        voltar="/produtores"
        descricao={[localDoProdutor(produtor), produtor.telefone].filter(Boolean).join(' · ') || undefined}
        acoes={
          <>
            <Permitido acao="ver" recurso="plano" alvo={alvo}>
              <Link to={`/produtores/${produtor.id}/plano`} className={buttonVariants({ variant: 'secundario' })}>
                <CalendarDays /> Plano da safra
              </Link>
            </Permitido>
            <Permitido acao="editar" recurso="produtor" alvo={alvo}>
              <Link to={`/produtores/${produtor.id}/editar`} className={buttonVariants({ variant: 'secundario' })}>
                <Pencil /> Editar
              </Link>
            </Permitido>
          </>
        }
      />
      <div className="flex flex-col gap-4">
        {fazendas.length === 0 && <EstadoVazio titulo="Nenhuma fazenda cadastrada" descricao="Cadastre a primeira fazenda abaixo." />}
        {fazendas.map((f) => (
          <Card key={f.id}>
            <CardHeader>
              <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                <NomeFazenda fazenda={f} alvo={alvo} aoSalvar={() => setVersao((v) => v + 1)} />
                <div className="flex flex-wrap gap-2 lg:justify-end">
                  <Permitido acao="criar" recurso="analise" alvo={alvo}>
                    <Link to={`/fazendas/${f.id}/laudo`} className={buttonVariants({ variant: 'secundario', tamanho: 'sm' })}>
                      <FlaskConical /> Laudo da fazenda
                    </Link>
                  </Permitido>
                  {analises.some((a) => a.safra === SAFRA_ATUAL && talhoes.some((t) => t.id === a.talhaoId && t.fazendaId === f.id)) && (
                    <Link to={`/fazendas/${f.id}/recomendacao`} className={buttonVariants({ variant: 'secundario', tamanho: 'sm' })}>
                      <Layers /> Recomendação da fazenda
                    </Link>
                  )}
                  {recomendacoes.some((r) => r.resultado.safra === SAFRA_ATUAL && talhoes.some((t) => t.id === r.talhaoId && t.fazendaId === f.id)) && (
                    <Link to={`/f/${f.id}?safra=${encodeURIComponent(SAFRA_ATUAL)}`} className={buttonVariants({ variant: 'secundario', tamanho: 'sm' })}>
                      <FileText /> Relatório da fazenda
                    </Link>
                  )}
                  <Permitido acao="criar" recurso="talhao" alvo={alvo}>
                    <Link to={`/fazendas/${f.id}/talhoes/novo`} className={buttonVariants({ variant: 'secundario', tamanho: 'sm' })}>
                      <Plus /> Talhão
                    </Link>
                  </Permitido>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {talhoes.filter((t) => t.fazendaId === f.id).length === 0 && <p className="text-apoio text-texto-suave">Nenhum talhão nesta fazenda.</p>}
              {talhoes
                .filter((t) => t.fazendaId === f.id)
                .map((t) => {
                  const temAnalise = analises.some((a) => a.talhaoId === t.id && a.safra === SAFRA_ATUAL)
                  return (
                    <Link key={t.id} to={`/talhoes/${t.id}`} className="flex items-center justify-between gap-2 rounded-lg border border-borda px-3 py-2 hover:bg-marca-50">
                      <div>
                        <p className="font-medium">{t.nome}</p>
                        <p className="text-apoio text-texto-suave">
                          {t.areaHa.toLocaleString('pt-BR')} ha · {t.especie === 'arabica' ? 'Arábica' : 'Conilon'}
                          {t.anoPlantio && ` · plantio ${t.anoPlantio}`}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-1">
                        <Badge>{ROTULO_FASE[t.fase]}</Badge>
                        {t.irrigado && <Badge variant="alto">Irrigado</Badge>}
                        {!temAnalise && <StatusChip tom="espera">sem análise {SAFRA_ATUAL}</StatusChip>}
                        <ChevronRight className="size-4 text-texto-suave" />
                      </div>
                    </Link>
                  )
                })}
              <TotalSafra
                total={totalDaFazenda(
                  talhoes.filter((t) => t.fazendaId === f.id),
                  recomendacoes,
                  SAFRA_ATUAL,
                )}
              />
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

function NomeFazenda({ fazenda, alvo, aoSalvar }: { fazenda: Fazenda; alvo: { empresaId: string; tecnicoId: string }; aoSalvar: () => void }) {
  const pode = usePode()
  const [editando, setEditando] = useState(false)
  const [nome, setNome] = useState(fazenda.nome)
  if (!editando)
    return (
      <div className="flex items-center gap-1">
        <CardTitle>{fazenda.nome}</CardTitle>
        {pode('editar', 'fazenda', alvo) && (
          <Button variant="fantasma" tamanho="sm" aria-label={`Renomear ${fazenda.nome}`} onClick={() => setEditando(true)}>
            <Pencil className="size-4" />
          </Button>
        )}
      </div>
    )
  async function salvar() {
    if (nome.trim().length < 2) return
    await repositorio.salvarFazenda({ ...fazenda, nome: nome.trim() })
    setEditando(false)
    aoSalvar()
  }
  return (
    <form
      className="flex flex-1 items-center gap-1"
      onSubmit={(e) => {
        e.preventDefault()
        void salvar()
      }}
    >
      <Input aria-label="Nome da fazenda" value={nome} onChange={(e) => setNome(e.target.value)} autoFocus className="h-11 lg:h-9" />
      <Button type="submit" variant="secundario" tamanho="sm" aria-label="Salvar nome da fazenda">
        <Check className="size-4" />
      </Button>
      <Button
        type="button"
        variant="fantasma"
        tamanho="sm"
        aria-label="Cancelar"
        onClick={() => {
          setNome(fazenda.nome)
          setEditando(false)
        }}
      >
        <X className="size-4" />
      </Button>
    </form>
  )
}
