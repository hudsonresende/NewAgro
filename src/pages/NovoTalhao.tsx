import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { BarraAcoes } from '@/components/layout/BarraAcoes'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { CampoCalculado, CampoMarcar, CampoNumerico, CampoSelecao, CampoTexto } from '@/components/ui/input'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { PageHeader } from '@/components/ui/page-header'
import { mudou, useAvisoAoSair } from '@/components/ui/voltar'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import type { Especie, Fase, Talhao } from '@/domain/types'

interface Form {
  nome: string
  areaHa: number | null
  entreLinhas: number | null
  entrePlantas: number | null
  especie: Especie
  variedade: string
  anoPlantio: number | null
  fase: Fase
  irrigado: boolean
  produtividade: number | null
}

export function validarTalhao(f: Form, anoAtual = new Date().getFullYear()): Record<string, string> {
  const e: Record<string, string> = {}
  if (f.nome.trim().length < 2) e.nome = 'Informe o nome do talhão.'
  if (!f.areaHa || f.areaHa <= 0) e.areaHa = 'Área deve ser maior que zero.'
  // Espaçamento e ano de plantio são opcionais (a planilha do Salmo não tem): o espaçamento só serve para g/planta.
  // Se um espaçamento for informado, o outro também precisa ser, para dar plantas por hectare.
  const temEspacamento = f.entreLinhas !== null || f.entrePlantas !== null
  if (temEspacamento && (f.entreLinhas === null || f.entreLinhas <= 0)) e.entreLinhas = 'Informe o espaçamento entre linhas (ou deixe os dois em branco).'
  if (temEspacamento && (f.entrePlantas === null || f.entrePlantas <= 0)) e.entrePlantas = 'Informe o espaçamento entre plantas (ou deixe os dois em branco).'
  if (f.anoPlantio !== null && (f.anoPlantio < 1900 || f.anoPlantio > anoAtual + 1)) e.anoPlantio = `Ano entre 1900 e ${anoAtual + 1}.`
  // Opcional: a produção esperada também pode ser informada a cada safra, na recomendação.
  if (f.produtividade !== null && f.produtividade <= 0) e.produtividade = 'A produtividade deve ser maior que zero.'
  return e
}

const FORM_VAZIO: Form = {
  nome: '',
  areaHa: null,
  entreLinhas: null,
  entrePlantas: null,
  especie: 'arabica',
  variedade: '',
  anoPlantio: null,
  fase: 'producao',
  irrigado: false,
  produtividade: null,
}

const paraForm = (t: Talhao): Form => ({
  nome: t.nome,
  areaHa: t.areaHa,
  entreLinhas: t.espacamentoEntreLinhasM,
  entrePlantas: t.espacamentoEntrePlantasM,
  especie: t.especie,
  variedade: t.variedade ?? '',
  anoPlantio: t.anoPlantio,
  fase: t.fase,
  irrigado: t.irrigado,
  produtividade: t.produtividadeEsperadaScHa,
})

export function NovoTalhao() {
  const { fazendaId = '' } = useParams()
  const { empresa } = useSessao()
  const pode = usePode()
  const { dados: fazenda, carregando } = useConsulta(() => repositorio.obterFazenda(empresa.id, fazendaId), [empresa.id, fazendaId])
  const { dados: produtor } = useConsulta(
    async () => (fazenda ? repositorio.obterProdutor(empresa.id, fazenda.produtorId) : undefined),
    [empresa.id, fazenda?.produtorId],
  )
  if (carregando) return null
  if (!fazenda || !produtor) return <EstadoVazio titulo="Fazenda não encontrada" />
  if (!pode('criar', 'talhao', { empresaId: fazenda.empresaId, tecnicoId: produtor.tecnicoId })) return <EstadoVazio titulo="Sem permissão para cadastrar talhões aqui" />
  return (
    <FormTalhao
      titulo="Novo talhão"
      descricao={`${fazenda.nome} · ${produtor.nome}`}
      voltar={`/produtores/${produtor.id}`}
      inicial={FORM_VAZIO}
      base={{ id: crypto.randomUUID(), empresaId: empresa.id, fazendaId }}
    />
  )
}

export function EditarTalhao() {
  const { talhaoId = '' } = useParams()
  const { empresa } = useSessao()
  const pode = usePode()
  const { dados: ctx, carregando } = useConsulta(() => repositorio.obterContextoTalhao(empresa.id, talhaoId), [empresa.id, talhaoId])
  if (carregando) return null
  if (!ctx) return <EstadoVazio titulo="Talhão não encontrado" />
  const { talhao, fazenda, produtor } = ctx
  if (!pode('editar', 'talhao', { empresaId: talhao.empresaId, tecnicoId: produtor.tecnicoId })) return <EstadoVazio titulo="Sem permissão para editar este talhão" />
  return <FormTalhao key={talhao.id} titulo="Editar talhão" descricao={`${fazenda.nome} · ${produtor.nome}`} voltar={`/talhoes/${talhao.id}`} inicial={paraForm(talhao)} base={talhao} />
}

function FormTalhao({
  titulo,
  descricao,
  voltar,
  inicial,
  base,
}: {
  titulo: string
  descricao: string
  voltar: string
  inicial: Form
  base: Pick<Talhao, 'id' | 'empresaId' | 'fazendaId'>
}) {
  const navegar = useNavigate()
  const [f, setF] = useState<Form>(inicial)
  const [erros, setErros] = useState<Record<string, string>>({})
  const { dialogo, liberar } = useAvisoAoSair(mudou(f, inicial))
  const plantasHa = f.entreLinhas && f.entrePlantas ? Math.round(10000 / (f.entreLinhas * f.entrePlantas)) : null

  async function salvar() {
    const e = validarTalhao(f)
    setErros(e)
    if (Object.keys(e).length) return
    await repositorio.salvarTalhao({
      id: base.id,
      empresaId: base.empresaId,
      fazendaId: base.fazendaId,
      nome: f.nome.trim(),
      areaHa: f.areaHa!,
      espacamentoEntreLinhasM: f.entreLinhas,
      espacamentoEntrePlantasM: f.entrePlantas,
      especie: f.especie,
      variedade: f.variedade.trim() || undefined,
      anoPlantio: f.anoPlantio,
      fase: f.fase,
      irrigado: f.irrigado,
      produtividadeEsperadaScHa: f.produtividade,
    })
    liberar()
    navegar(`/talhoes/${base.id}`, { replace: true })
  }

  return (
    <>
      {dialogo}
      <PageHeader titulo={titulo} descricao={descricao} voltar={voltar} />
      <Card>
        <CardContent className="grid gap-3 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <CampoTexto rotulo="Nome do talhão" valor={f.nome} aoMudar={(v) => setF({ ...f, nome: v })} erro={erros.nome} autoFocus />
          <div>
            <CampoNumerico rotulo="Área" unidade="ha" valor={f.areaHa} aoMudar={(v) => setF({ ...f, areaHa: v })} />
            <Erro msg={erros.areaHa} />
          </div>
          <CampoSelecao
            rotulo="Espécie"
            valor={f.especie}
            opcoes={[
              ['arabica', 'Arábica'],
              ['conilon', 'Conilon'],
            ]}
            aoMudar={(v) => setF({ ...f, especie: v as Especie })}
          />
          <div>
            <CampoNumerico rotulo="Espaçamento entre linhas" unidade="m, opcional" valor={f.entreLinhas} aoMudar={(v) => setF({ ...f, entreLinhas: v })} />
            <Erro msg={erros.entreLinhas} />
          </div>
          <div>
            <CampoNumerico rotulo="Espaçamento entre plantas" unidade="m, opcional" valor={f.entrePlantas} aoMudar={(v) => setF({ ...f, entrePlantas: v })} />
            <Erro msg={erros.entrePlantas} />
          </div>
          <CampoCalculado rotulo="Plantas por hectare" valor={plantasHa?.toLocaleString('pt-BR') ?? '–'} dica="calculado pelo espaçamento" />
          <CampoTexto rotulo="Variedade (opcional)" valor={f.variedade} aoMudar={(v) => setF({ ...f, variedade: v })} />
          <div>
            <CampoNumerico rotulo="Ano de plantio (opcional)" valor={f.anoPlantio} aoMudar={(v) => setF({ ...f, anoPlantio: v })} />
            <Erro msg={erros.anoPlantio} />
          </div>
          <CampoSelecao
            rotulo="Fase"
            valor={f.fase}
            opcoes={[
              ['plantio', 'Plantio'],
              ['formacao', 'Formação'],
              ['producao', 'Produção'],
              ['esqueletada', 'Esqueletada'],
            ]}
            aoMudar={(v) => setF({ ...f, fase: v as Fase })}
          />
          <div>
            <CampoNumerico rotulo="Produtividade esperada (opcional)" unidade="sc/ha" valor={f.produtividade} aoMudar={(v) => setF({ ...f, produtividade: v })} />
            <Erro msg={erros.produtividade} />
          </div>
          <div className="flex h-10 items-center self-end">
            <CampoMarcar rotulo="Lavoura irrigada" marcado={f.irrigado} aoMudar={(v) => setF({ ...f, irrigado: v })} />
          </div>
        </CardContent>
      </Card>
      <BarraAcoes aviso={Object.keys(erros).length ? <span className="text-classe-muito-baixo">Corrija os campos marcados.</span> : undefined}>
        {/* Edição: o Salvar só acende quando algo mudou. Talhão novo nasce aceso. */}
        <Button tamanho="lg" onClick={salvar} data-salvar disabled={titulo !== 'Novo talhão' && !mudou(f, inicial)}>
          Salvar talhão
        </Button>
      </BarraAcoes>
    </>
  )
}

function Erro({ msg }: { msg?: string }) {
  return msg ? <span className="text-legenda text-classe-muito-baixo">{msg}</span> : null
}
