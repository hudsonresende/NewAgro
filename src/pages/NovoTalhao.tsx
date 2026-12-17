import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { BarraAcoes } from '@/components/layout/BarraAcoes'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { CampoMarcar, CampoNumerico, CampoSelecao, CampoTexto } from '@/components/ui/input'
import { EmptyState, PageHeader } from '@/components/ui/page-header'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import type { Especie, Fase } from '@/domain/types'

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
  if (!f.entreLinhas || f.entreLinhas <= 0) e.entreLinhas = 'Informe o espaçamento entre linhas.'
  if (!f.entrePlantas || f.entrePlantas <= 0) e.entrePlantas = 'Informe o espaçamento entre plantas.'
  if (!f.anoPlantio || f.anoPlantio < 1900 || f.anoPlantio > anoAtual + 1) e.anoPlantio = `Ano entre 1900 e ${anoAtual + 1}.`
  if (f.fase === 'producao' && (!f.produtividade || f.produtividade <= 0)) e.produtividade = 'Em produção, informe a produtividade esperada.'
  return e
}

export function NovoTalhao() {
  const { fazendaId = '' } = useParams()
  const { empresa } = useSessao()
  const pode = usePode()
  const navegar = useNavigate()
  const { dados: fazenda, carregando } = useConsulta(() => repositorio.obterFazenda(empresa.id, fazendaId), [empresa.id, fazendaId])
  const { dados: produtor } = useConsulta(
    async () => (fazenda ? repositorio.obterProdutor(empresa.id, fazenda.produtorId) : undefined),
    [empresa.id, fazenda?.produtorId],
  )
  const [f, setF] = useState<Form>({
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
  })
  const [erros, setErros] = useState<Record<string, string>>({})

  if (carregando) return null
  if (!fazenda || !produtor) return <EmptyState titulo="Fazenda não encontrada" />
  if (!pode('criar', 'talhao', { empresaId: fazenda.empresaId, tecnicoId: produtor.tecnicoId })) return <EmptyState titulo="Sem permissão para cadastrar talhões aqui" />

  const plantasHa = f.entreLinhas && f.entrePlantas ? Math.round(10000 / (f.entreLinhas * f.entrePlantas)) : null

  async function salvar() {
    const e = validarTalhao(f)
    setErros(e)
    if (Object.keys(e).length) return
    const id = crypto.randomUUID()
    await repositorio.salvarTalhao({
      id,
      empresaId: empresa.id,
      fazendaId,
      nome: f.nome.trim(),
      areaHa: f.areaHa!,
      espacamentoEntreLinhasM: f.entreLinhas!,
      espacamentoEntrePlantasM: f.entrePlantas!,
      especie: f.especie,
      variedade: f.variedade.trim() || undefined,
      anoPlantio: f.anoPlantio!,
      fase: f.fase,
      irrigado: f.irrigado,
      produtividadeEsperadaScHa: f.produtividade,
    })
    navegar(`/talhoes/${id}`)
  }

  return (
    <>
      <PageHeader titulo="Novo talhão" descricao={`${fazenda.nome} · ${produtor.nome}`} />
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
            <CampoNumerico rotulo="Espaçamento entre linhas" unidade="m" valor={f.entreLinhas} aoMudar={(v) => setF({ ...f, entreLinhas: v })} />
            <Erro msg={erros.entreLinhas} />
          </div>
          <div>
            <CampoNumerico rotulo="Espaçamento entre plantas" unidade="m" valor={f.entrePlantas} aoMudar={(v) => setF({ ...f, entrePlantas: v })} />
            <Erro msg={erros.entrePlantas} />
          </div>
          <div className="flex flex-col justify-end text-sm text-texto-suave">
            Plantas por hectare: <strong className="text-texto">{plantasHa?.toLocaleString('pt-BR') ?? '–'}</strong>
          </div>
          <CampoTexto rotulo="Variedade (opcional)" valor={f.variedade} aoMudar={(v) => setF({ ...f, variedade: v })} />
          <div>
            <CampoNumerico rotulo="Ano de plantio" valor={f.anoPlantio} aoMudar={(v) => setF({ ...f, anoPlantio: v })} />
            <Erro msg={erros.anoPlantio} />
          </div>
          <CampoSelecao
            rotulo="Fase"
            valor={f.fase}
            opcoes={[
              ['plantio', 'Plantio'],
              ['formacao', 'Formação'],
              ['producao', 'Produção'],
            ]}
            aoMudar={(v) => setF({ ...f, fase: v as Fase })}
          />
          <div>
            <CampoNumerico rotulo="Produtividade esperada" unidade="sc/ha" valor={f.produtividade} aoMudar={(v) => setF({ ...f, produtividade: v })} />
            <Erro msg={erros.produtividade} />
          </div>
          <div className="flex items-end pb-2">
            <CampoMarcar rotulo="Lavoura irrigada" marcado={f.irrigado} aoMudar={(v) => setF({ ...f, irrigado: v })} />
          </div>
        </CardContent>
      </Card>
      <BarraAcoes aviso={Object.keys(erros).length ? <span className="text-classe-muito-baixo">Corrija os campos marcados.</span> : undefined}>
        <Button tamanho="lg" onClick={salvar}>
          Salvar talhão
        </Button>
      </BarraAcoes>
    </>
  )
}

function Erro({ msg }: { msg?: string }) {
  return msg ? <span className="text-xs text-classe-muito-baixo">{msg}</span> : null
}
