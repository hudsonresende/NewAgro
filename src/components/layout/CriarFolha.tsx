import { ChevronRight, FlaskConical, MapPinned, UserPlus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { Folha } from '@/components/ui/folha'
import { Input } from '@/components/ui/input'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'

type Passo = 'inicio' | 'analise' | 'talhao'

/**
 * O "+" do app (o "Criar" do UaiTreino): o que o técnico mais cria, sem antes navegar até o lugar.
 * Nova análise pede o talhão; novo talhão pede a fazenda; a lista já vem filtrada pela carteira e pelas permissões.
 */
export function CriarFolha({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const [passo, setPasso] = useState<Passo>('inicio')
  const fechar = () => {
    setPasso('inicio')
    aoFechar()
  }
  const titulo = passo === 'analise' ? 'Nova análise: escolha o talhão' : passo === 'talhao' ? 'Novo talhão: escolha a fazenda' : 'Criar'
  return (
    <Folha aberta={aberta} aoFechar={fechar} titulo={titulo}>
      {aberta && passo === 'inicio' && <Opcoes aoEscolher={setPasso} aoIr={fechar} />}
      {aberta && passo !== 'inicio' && <Escolher tipo={passo} aoIr={fechar} />}
    </Folha>
  )
}

function useLugares() {
  const { empresa, usuario } = useSessao()
  const pode = usePode()
  return useConsulta(async () => {
    const [produtores, fazendas, talhoes] = await Promise.all([repositorio.listarProdutores(empresa.id), repositorio.listarFazendas(empresa.id), repositorio.listarTalhoes(empresa.id)])
    const produtorDe = new Map(produtores.map((p) => [p.id, p]))
    const fazendasVis = fazendas
      .map((f) => ({ fazenda: f, produtor: produtorDe.get(f.produtorId) }))
      .filter((x): x is { fazenda: typeof x.fazenda; produtor: NonNullable<typeof x.produtor> } => !!x.produtor && pode('ver', 'produtor', { empresaId: empresa.id, tecnicoId: x.produtor.tecnicoId }))
    const fazendaDe = new Map(fazendasVis.map((x) => [x.fazenda.id, x]))
    const talhoesVis = talhoes.filter((t) => fazendaDe.has(t.fazendaId)).map((t) => ({ talhao: t, ...fazendaDe.get(t.fazendaId)! }))
    return {
      podeProdutor: pode('criar', 'produtor'),
      fazendas: fazendasVis.filter((x) => pode('criar', 'talhao', { empresaId: empresa.id, tecnicoId: x.produtor.tecnicoId })),
      talhoes: talhoesVis.filter((x) => pode('criar', 'analise', { empresaId: empresa.id, tecnicoId: x.produtor.tecnicoId })),
    }
  }, [empresa.id, usuario.id])
}

function Opcoes({ aoEscolher, aoIr }: { aoEscolher: (p: Passo) => void; aoIr: () => void }) {
  const navegar = useNavigate()
  const { dados } = useLugares()
  if (!dados) return null
  const nada = !dados.podeProdutor && dados.talhoes.length === 0 && dados.fazendas.length === 0
  return (
    <ul className="divide-y divide-borda">
      {dados.talhoes.length > 0 && <Linha icone={<FlaskConical />} titulo="Nova análise de solo" texto="Lançar o laudo de um talhão" aoClicar={() => aoEscolher('analise')} />}
      {dados.podeProdutor && (
        <Linha
          icone={<UserPlus />}
          titulo="Novo produtor"
          texto="Cadastrar na sua carteira"
          aoClicar={() => {
            aoIr()
            navegar('/produtores/novo')
          }}
        />
      )}
      {dados.fazendas.length > 0 && <Linha icone={<MapPinned />} titulo="Novo talhão" texto="Numa fazenda já cadastrada" aoClicar={() => aoEscolher('talhao')} />}
      {nada && <li className="px-5 py-4 text-apoio text-texto-suave">Você não tem permissão para criar cadastros nesta empresa.</li>}
    </ul>
  )
}

function Escolher({ tipo, aoIr }: { tipo: 'analise' | 'talhao'; aoIr: () => void }) {
  const navegar = useNavigate()
  const { dados } = useLugares()
  const [busca, setBusca] = useState('')
  if (!dados) return null
  const b = busca.trim().toLowerCase()
  const itens =
    tipo === 'analise'
      ? dados.talhoes.map((x) => ({ id: x.talhao.id, titulo: x.talhao.nome, texto: `${x.produtor.nome} · ${x.fazenda.nome}`, para: `/talhoes/${x.talhao.id}/analise/nova` }))
      : dados.fazendas.map((x) => ({ id: x.fazenda.id, titulo: x.fazenda.nome, texto: x.produtor.nome, para: `/fazendas/${x.fazenda.id}/talhoes/novo` }))
  const filtrados = b ? itens.filter((i) => `${i.titulo} ${i.texto}`.toLowerCase().includes(b)) : itens
  return (
    <div>
      <div className="px-5 pt-3 pb-2">
        <Input placeholder="Filtrar por nome ou produtor" aria-label="Filtrar" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>
      <ul className="divide-y divide-borda">
        {filtrados.map((i) => (
          <Linha
            key={i.id}
            titulo={i.titulo}
            texto={i.texto}
            aoClicar={() => {
              aoIr()
              navegar(i.para)
            }}
          />
        ))}
        {filtrados.length === 0 && <li className="px-5 py-4 text-apoio text-texto-suave">Nada encontrado com esse filtro.</li>}
      </ul>
    </div>
  )
}

function Linha({ icone, titulo, texto, aoClicar }: { icone?: ReactNode; titulo: string; texto: string; aoClicar: () => void }) {
  return (
    <li>
      <button type="button" onClick={aoClicar} className="flex min-h-14 w-full items-center gap-3 px-5 py-3 text-left hover:bg-marca-50">
        {icone && <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-marca-50 text-marca-700 [&_svg]:size-5">{icone}</span>}
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{titulo}</span>
          <span className="block truncate text-apoio text-texto-suave">{texto}</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-texto-suave" />
      </button>
    </li>
  )
}
