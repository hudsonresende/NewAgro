import { Package, Plus, Save } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Permitido, usePode, useSessao } from '@/auth/sessao'
import { BarraAcoes } from '@/components/layout/BarraAcoes'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoNumerico, CampoSelecao, CampoTexto, Input } from '@/components/ui/input'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { ListaOuTabela } from '@/components/ui/tabela'
import { PageHeader } from '@/components/ui/page-header'
import { mudou, useAvisoAoSair } from '@/components/ui/voltar'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import type { Produto } from '@/domain/types'
import { CLASSES_INSUMO, GRUPOS_MISTURA, exigeReceituario, reais } from '@/engine/planoSafra'

const NOMES: Record<string, string> = { N: 'N', P2O5: 'P₂O₅', K2O: 'K₂O', Ca: 'Ca', Mg: 'Mg', S: 'S', B: 'B', Cu: 'Cu', Mn: 'Mn', Zn: 'Zn' }
const GARANTIAS = ['N', 'P2O5', 'K2O', 'B', 'Cu', 'Mn', 'Zn'] as const
type ChaveGarantia = (typeof GARANTIAS)[number]
type FormProduto = {
  nome: string
  tipo: Produto['tipo']
  prnt: number | null
  classe?: string
  ingredienteAtivo?: string
  unidade?: 'kg' | 'L'
  formulacao?: string
  dosePadraoHa?: number | null
  precoUnitario?: number | null
} & Partial<Record<ChaveGarantia, number | null>>
const VAZIO: FormProduto = { nome: '', tipo: 'adubo', prnt: null }
const SIGLAS = GRUPOS_MISTURA.flatMap((g) => g.siglas)

export function validarProduto(p: FormProduto): string[] {
  const e: string[] = []
  if (p.nome.trim().length < 2) e.push('Informe o nome do produto.')
  for (const k of GARANTIAS) {
    const v = p[k] ?? null
    if (v !== null && !(v > 0 && v <= 100)) e.push(`Garantia de ${NOMES[k]} deve estar entre 0 e 100%.`)
  }
  if (p.tipo === 'adubo' && GARANTIAS.every((k) => (p[k] ?? null) === null)) e.push('Informe ao menos uma garantia (N, P₂O₅, K₂O ou micronutriente).')
  if (p.tipo === 'corretivo' && !(p.prnt && p.prnt > 0 && p.prnt <= 200)) e.push('Informe o PRNT do corretivo.')
  if (p.tipo === 'insumo' && !p.classe) e.push('Informe a classe do insumo.')
  if ((p.dosePadraoHa ?? null) !== null && !(p.dosePadraoHa! > 0)) e.push('A dose por hectare deve ser maior que zero.')
  if ((p.precoUnitario ?? null) !== null && !(p.precoUnitario! >= 0)) e.push('O preço não pode ser negativo.')
  return e
}

/** No celular, Produtos fica dentro de "Mais"; no PC, no menu lateral. */
const VOLTAR_MAIS = { celular: '/mais', pc: '/' }

const unidadeDe = (p: Pick<Produto, 'unidade'>) => p.unidade ?? 'kg'

/** Uma linha de resumo do produto: garantias ou classe, ingrediente ativo, formulação, dose e preço. */
/** Composição: garantias, PRNT, ingrediente ativo e formulação (sem dose e preço, que têm coluna própria no PC). */
export function composicaoProduto(p: Produto): string {
  return [...Object.entries(p.garantias).map(([k, v]) => `${v}% ${NOMES[k] ?? k}`), p.prnt ? `PRNT ${p.prnt}%` : '', p.ingredienteAtivo ?? '', p.formulacao ?? ''].filter(Boolean).join(' · ')
}

function Etiquetas({ p }: { p: Produto }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {exigeReceituario(p) && <Badge variant="alerta">receituário</Badge>}
      {p.empresaId === null ? <Badge>plataforma</Badge> : <Badge variant="terra">da empresa</Badge>}
    </span>
  )
}

export function resumoProduto(p: Produto): string {
  const partes = [
    ...Object.entries(p.garantias).map(([k, v]) => `${v}% ${NOMES[k] ?? k}`),
    p.prnt ? `PRNT ${p.prnt}%` : '',
    p.ingredienteAtivo ?? '',
    p.formulacao ?? '',
    p.dosePadraoHa !== undefined ? `${p.dosePadraoHa.toLocaleString('pt-BR')} ${unidadeDe(p)}/ha` : '',
    p.precoUnitario !== undefined ? `${reais(p.precoUnitario)}/${unidadeDe(p)}` : '',
  ]
  return partes.filter(Boolean).join(' · ')
}

/** Grupo da lista: a classe do insumo, ou o tipo (adubo, corretivo, gesso). */
export function grupoDoProduto(p: Produto): string {
  if (p.tipo === 'insumo') return p.classe ?? 'Outro'
  return { adubo: 'Adubos', corretivo: 'Corretivos', gesso: 'Gesso' }[p.tipo]
}

/** Filtra pelo texto (nome, classe ou ingrediente ativo) e pelo grupo; agrupa em ordem alfabética. */
export function filtrarProdutos(produtos: Produto[], busca: string, grupo: string): [string, Produto[]][] {
  const termo = busca.trim().toLocaleLowerCase('pt-BR')
  const grupos = new Map<string, Produto[]>()
  for (const p of produtos) {
    const g = grupoDoProduto(p)
    if (grupo && g !== grupo) continue
    if (termo && !`${p.nome} ${p.classe ?? ''} ${p.ingredienteAtivo ?? ''}`.toLocaleLowerCase('pt-BR').includes(termo)) continue
    grupos.set(g, [...(grupos.get(g) ?? []), p])
  }
  return [...grupos.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
    .map(([g, lista]) => [g, lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))])
}

export function Produtos() {
  const { empresa } = useSessao()
  const { dados: produtos = [], carregando } = useConsulta(() => repositorio.listarProdutos(empresa.id), [empresa.id])
  const [busca, setBusca] = useState('')
  const [grupo, setGrupo] = useState('')
  const grupos = [...new Set(produtos.map(grupoDoProduto))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const visiveis = filtrarProdutos(produtos, busca, grupo)
  const total = visiveis.reduce((s, [, l]) => s + l.length, 0)

  return (
    <>
      <PageHeader
        titulo="Produtos"
        descricao={`${produtos.length} produtos: adubos, corretivos e insumos do plano da safra. Toque num produto para ver ou editar.`}
        voltar={VOLTAR_MAIS}
        acoes={
          <Permitido acao="criar" recurso="produto">
            <Link to="/produtos/novo" className={buttonVariants()}>
              <Plus /> Novo produto
            </Link>
          </Permitido>
        }
      />
      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <Input className="sm:flex-1" placeholder="Buscar por nome, classe ou ingrediente ativo" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar produtos" />
        <CampoSelecao
          className="sm:w-56"
          rotulo={<span className="sr-only">Grupo</span>}
          valor={grupo}
          opcoes={[['', 'Todas as classes'], ...grupos.map((g) => [g, g] as [string, string])]}
          aoMudar={setGrupo}
        />
      </div>
      {!carregando && total === 0 && <EstadoVazio icone={Package} titulo="Nenhum produto encontrado" descricao="Confira a busca ou cadastre um novo produto." />}
      <div className="flex flex-col gap-4">
        {visiveis.map(([g, lista]) => (
          <section key={g} aria-label={g}>
            <h2 className="mb-1 text-apoio font-semibold text-texto-suave">
              {g} <span className="font-normal">({lista.length})</span>
            </h2>
            <ListaOuTabela
              rotulo={g}
              itens={lista}
              chave={(p) => p.id}
              para={(p) => `/produtos/${p.id}`}
              colunas={[
                { titulo: 'Produto', celula: (p) => p.nome, ordenar: (p) => p.nome },
                { titulo: 'Composição', celula: (p) => composicaoProduto(p) || '–' },
                { titulo: 'Dose/ha', celula: (p) => (p.dosePadraoHa !== undefined ? `${p.dosePadraoHa.toLocaleString('pt-BR')} ${unidadeDe(p)}` : '–'), ordenar: (p) => p.dosePadraoHa ?? -1, numero: true },
                { titulo: 'Preço', celula: (p) => (p.precoUnitario !== undefined ? `${reais(p.precoUnitario)}/${unidadeDe(p)}` : '–'), ordenar: (p) => p.precoUnitario ?? -1, numero: true },
                { titulo: 'Origem', celula: (p) => <Etiquetas p={p} /> },
              ]}
              linhaCelular={(p) => ({ titulo: p.nome, texto: resumoProduto(p), fim: <Etiquetas p={p} /> })}
            />
          </section>
        ))}
      </div>
    </>
  )
}

/** Produto → formulário (números ausentes viram campo vazio). */
function paraForm(p: Produto): FormProduto {
  const f: FormProduto = {
    nome: p.nome,
    tipo: p.tipo,
    prnt: p.prnt ?? null,
    classe: p.classe,
    ingredienteAtivo: p.ingredienteAtivo ?? '',
    unidade: p.unidade,
    formulacao: p.formulacao,
    dosePadraoHa: p.dosePadraoHa ?? null,
    precoUnitario: p.precoUnitario ?? null,
  }
  for (const k of GARANTIAS) f[k] = p.garantias[k] ?? null
  return f
}

/** Formulário → produto, mantendo id e empresa. */
export function deForm(f: FormProduto, base: Pick<Produto, 'id' | 'empresaId'>): Produto {
  const garantias: Produto['garantias'] = {}
  if (f.tipo !== 'insumo')
    for (const k of GARANTIAS) {
      const v = f[k] ?? null
      if (v !== null) garantias[k] = v
    }
  return {
    id: base.id,
    empresaId: base.empresaId,
    nome: f.nome.trim(),
    tipo: f.tipo,
    garantias,
    prnt: f.tipo === 'corretivo' ? (f.prnt ?? undefined) : undefined,
    classe: f.tipo === 'insumo' ? f.classe : undefined,
    ingredienteAtivo: f.tipo === 'insumo' ? f.ingredienteAtivo?.trim() || undefined : undefined,
    unidade: f.unidade ?? (f.tipo === 'insumo' ? 'L' : 'kg'),
    formulacao: f.tipo === 'insumo' ? f.formulacao || undefined : undefined,
    dosePadraoHa: f.dosePadraoHa ?? undefined,
    precoUnitario: f.precoUnitario ?? undefined,
  }
}

export function NovoProduto() {
  const { empresa } = useSessao()
  const pode = usePode()
  if (!pode('criar', 'produto')) return <EstadoVazio titulo="Sem permissão para cadastrar produtos" />
  return <FormularioProduto titulo="Novo produto" inicial={VAZIO} base={{ id: crypto.randomUUID(), empresaId: empresa.id }} editavel novo />
}

export function ProdutoDetalhe() {
  const { produtoId = '' } = useParams()
  const { empresa, usuario } = useSessao()
  const pode = usePode()
  const { dados: produtos = [], carregando } = useConsulta(() => repositorio.listarProdutos(empresa.id), [empresa.id])
  if (carregando) return null
  const produto = produtos.find((p) => p.id === produtoId)
  if (!produto) return <EstadoVazio titulo="Produto não encontrado" />
  // Produto da plataforma: só o admin da plataforma altera (vale para todas as empresas).
  const editavel = produto.empresaId === null ? usuario.adminPlataforma : pode('editar', 'produto', { empresaId: produto.empresaId })
  return <FormularioProduto key={produto.id} titulo={produto.nome} inicial={paraForm(produto)} base={produto} editavel={editavel} />
}

function FormularioProduto({ titulo, inicial, base, editavel, novo = false }: { titulo: string; inicial: FormProduto; base: Pick<Produto, 'id' | 'empresaId'>; editavel: boolean; novo?: boolean }) {
  const navegar = useNavigate()
  const [f, setF] = useState<FormProduto>(inicial)
  const [gravado, setGravado] = useState(inicial)
  const [erros, setErros] = useState<string[]>([])
  const [salvo, setSalvo] = useState(false)
  const { dialogo, liberar } = useAvisoAoSair(editavel && mudou(f, gravado))
  const un = f.unidade ?? (f.tipo === 'insumo' ? 'L' : 'kg')
  const muda = (novo: Partial<FormProduto>) => {
    setF({ ...f, ...novo })
    setSalvo(false)
  }

  async function salvar() {
    const e = validarProduto(f)
    setErros(e)
    if (e.length) return
    await repositorio.salvarProduto(deForm(f, base))
    if (novo) {
      liberar()
      return navegar('/produtos', { replace: true })
    }
    setGravado(f)
    setSalvo(true)
  }

  return (
    <>
      {dialogo}
      <PageHeader
        titulo={titulo}
        descricao={novo ? 'Confira garantias, dose e preço no rótulo e na nota.' : base.empresaId === null ? 'Produto da plataforma (vale para todas as empresas)' : 'Produto da empresa'}
        voltar="/produtos"
      />
      {!editavel && <p className="mb-3 text-apoio text-texto-suave">Só leitura: seu papel não altera este produto.</p>}
      <Card>
        <CardHeader>
          <CardTitle>{novo ? 'Dados do produto' : 'Cadastro'}</CardTitle>
        </CardHeader>
        <CardContent>
          <fieldset disabled={!editavel} className="grid grid-cols-2 gap-3 lg:grid-cols-6">
            <CampoTexto className="col-span-2" rotulo="Nome" valor={f.nome} aoMudar={(v) => muda({ nome: v })} />
            <CampoSelecao
              rotulo="Tipo"
              valor={f.tipo}
              opcoes={[
                ['adubo', 'Adubo'],
                ['corretivo', 'Corretivo'],
                ['gesso', 'Gesso'],
                ['insumo', 'Insumo (defensivo, foliar, adjuvante…)'],
              ]}
              aoMudar={(v) => muda({ tipo: v as Produto['tipo'] })}
            />
            {f.tipo === 'insumo' ? (
              <>
                <CampoSelecao rotulo="Classe" valor={f.classe ?? ''} opcoes={[['', 'Escolher…'], ...CLASSES_INSUMO.map((c) => [c, c] as [string, string])]} aoMudar={(v) => muda({ classe: v || undefined })} />
                <CampoTexto className="col-span-2" rotulo="Ingrediente ativo" valor={f.ingredienteAtivo ?? ''} aoMudar={(v) => muda({ ingredienteAtivo: v })} />
                <CampoSelecao rotulo="Formulação" valor={f.formulacao ?? ''} opcoes={[['', 'Sem / não sei'], ...SIGLAS.map((s) => [s, s] as [string, string])]} aoMudar={(v) => muda({ formulacao: v || undefined })} />
              </>
            ) : (
              GARANTIAS.map((k) => <CampoNumerico key={k} rotulo={NOMES[k]} unidade="%" valor={f[k] ?? null} aoMudar={(v) => muda({ [k]: v })} />)
            )}
            <CampoSelecao
              rotulo="Unidade"
              valor={un}
              opcoes={[
                ['kg', 'kg'],
                ['L', 'L'],
              ]}
              aoMudar={(v) => muda({ unidade: v as 'kg' | 'L' })}
            />
            <CampoNumerico rotulo="Dose usual" unidade={`${un}/ha`} valor={f.dosePadraoHa ?? null} aoMudar={(v) => muda({ dosePadraoHa: v })} />
            <CampoNumerico rotulo="Preço médio" unidade={`R$/${un}`} casas={2} valor={f.precoUnitario ?? null} aoMudar={(v) => muda({ precoUnitario: v })} />
            {f.tipo === 'corretivo' && <CampoNumerico rotulo="PRNT" unidade="%" valor={f.prnt} aoMudar={(v) => muda({ prnt: v })} />}
          </fieldset>
          {erros.length > 0 && (
            <ul role="alert" className="mt-3 list-disc pl-4 text-apoio text-classe-muito-baixo">
              {erros.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      {editavel && (
        <BarraAcoes aviso={salvo ? <span className="text-marca-700">Produto salvo.</span> : undefined}>
          <Button tamanho="lg" onClick={salvar} data-salvar disabled={!novo && !mudou(f, gravado)}>
            {novo ? (
              <>
                <Plus /> Adicionar produto
              </>
            ) : (
              <>
                <Save /> Salvar alterações
              </>
            )}
          </Button>
        </BarraAcoes>
      )}
    </>
  )
}
