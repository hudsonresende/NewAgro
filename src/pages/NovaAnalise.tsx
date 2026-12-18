import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { BarraAcoes } from '@/components/layout/BarraAcoes'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoNumerico, CampoSelecao, Input } from '@/components/ui/input'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { PageHeader } from '@/components/ui/page-header'
import { DialogoConfirmar, useAvisoAoSair } from '@/components/ui/voltar'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import { MODELOS_LAUDO, modeloLaudo, naUnidadeDoLaudo, paraInterno, type Digitado, type ModeloLaudo } from '@/domain/laudo'
import { SAFRA_ATUAL } from '@/domain/safra'
import type { CamadaSolo } from '@/domain/types'
import { ClassesSolo } from '@/components/ClassesSolo'
import { SaturacaoCTC } from '@/components/SaturacaoCTC'
import { calcularDerivados } from '@/engine/derivados'
import { interpretarSolo } from '@/engine/interpretacao'
import { quintaAproximacaoMG } from '@/engine/metodos/quinta-aproximacao-mg'
import { lembrarModelo, modeloSalvo } from '@/lib/preferencias'
import { formatarNumero } from '@/lib/utils'

export function NovaAnalise() {
  const { talhaoId = '' } = useParams()
  const { empresa, usuario } = useSessao()
  const pode = usePode()
  const navegar = useNavigate()
  const { dados: ctx, carregando } = useConsulta(() => repositorio.obterContextoTalhao(empresa.id, talhaoId), [empresa.id, talhaoId])
  const [safra, setSafra] = useState(SAFRA_ATUAL)
  // O modelo de laudo é escolhido uma vez e lembrado neste aparelho.
  const [modeloId, setModeloId] = useState(() => modeloLaudo(modeloSalvo()).id)
  const modelo = modeloLaudo(modeloId)
  const [d1, setD1] = useState<Digitado>({})
  const [d2, setD2] = useState<Digitado>({})
  const c1 = paraInterno(modelo, d1)
  const c2 = paraInterno(modelo, d2)
  const preenchido = temValor(d1) || temValor(d2)
  const { dialogo, liberar } = useAvisoAoSair(preenchido)
  // Trocar o modelo apaga o que foi digitado (as unidades mudam): pergunta antes.
  const [trocaPendente, setTrocaPendente] = useState<string | null>(null)

  function trocarModelo(id: string) {
    setModeloId(id)
    setD1({})
    setD2({})
    lembrarModelo(id)
  }
  function pedirTroca(id: string) {
    if (preenchido) setTrocaPendente(id)
    else trocarModelo(id)
  }

  async function salvar() {
    const id = crypto.randomUUID()
    await repositorio.salvarAnalise({
      id,
      empresaId: empresa.id,
      talhaoId,
      safra,
      dataColeta: new Date().toISOString().slice(0, 10),
      modeloLaudoId: modelo.id,
      extratorP: modelo.extratorP,
      camada0a20: c1,
      camada20a40: c2,
      criadoPor: usuario.id,
      criadoEm: new Date().toISOString(),
    })
    liberar()
    navegar(`/talhoes/${talhaoId}/recomendacao?analise=${id}`, { replace: true })
  }

  if (carregando) return null
  if (!ctx) return <EstadoVazio titulo="Talhão não encontrado" />
  if (!pode('criar', 'analise', { empresaId: ctx.talhao.empresaId, tecnicoId: ctx.produtor.tecnicoId }))
    return <EstadoVazio titulo="Sem permissão para lançar análises neste talhão" />

  return (
    <>
      {dialogo}
      {trocaPendente && (
        <DialogoConfirmar
          titulo="Trocar o modelo do laudo?"
          texto="Os valores já digitados serão apagados, porque cada modelo usa outras unidades."
          confirmar="Trocar e apagar"
          cancelar="Manter o modelo"
          aoConfirmar={() => {
            trocarModelo(trocaPendente)
            setTrocaPendente(null)
          }}
          aoCancelar={() => setTrocaPendente(null)}
        />
      )}
      <PageHeader titulo="Nova análise de solo" descricao="Os índices são calculados enquanto você digita." voltar={`/talhoes/${talhaoId}`} />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="flex w-28 flex-col gap-1 text-legenda font-medium text-texto-suave">
          Safra
          <Input value={safra} onChange={(e) => setSafra(e.target.value)} />
        </label>
        <CampoSelecao
          className="min-w-64"
          rotulo="Modelo do laudo"
          valor={modelo.id}
          opcoes={MODELOS_LAUDO.map((m) => [m.id, m.nome] as [string, string])}
          aoMudar={pedirTroca}
        />
        <p className="pb-2 text-legenda text-texto-suave">{modelo.descricao}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Camada titulo="Camada 0–20 cm" modelo={modelo} digitado={d1} interno={c1} aoMudar={setD1} interpretar />
        <Camada titulo="Camada 20–40 cm" modelo={modelo} digitado={d2} interno={c2} aoMudar={setD2} />
      </div>
      <BarraAcoes info="Os índices são recalculados a cada valor digitado.">
        <Button tamanho="lg" data-salvar onClick={salvar}>
          Salvar e ver recomendação
        </Button>
      </BarraAcoes>
    </>
  )
}

function Camada({
  titulo,
  modelo,
  digitado,
  interno,
  aoMudar,
  interpretar,
}: {
  titulo: string
  modelo: ModeloLaudo
  digitado: Digitado
  interno: CamadaSolo
  aoMudar: (d: Digitado) => void
  interpretar?: boolean
}) {
  const d = calcularDerivados(interno)
  const u = (v: number | null) => naUnidadeDoLaudo(modelo, v)
  const mmolc = modelo.unidadeIndices === 'mmolc/dm³'
  return (
    <Card role="group" aria-label={titulo}>
      <CardHeader>
        <CardTitle>{titulo}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {modelo.campos.map((c) => (
            <CampoNumerico key={c.chave} rotulo={c.rotulo} unidade={c.unidade} valor={digitado[c.chave] ?? null} aoMudar={(v) => aoMudar({ ...digitado, [c.chave]: v })} />
          ))}
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2 rounded-lg bg-marca-50 p-3 text-center text-apoio">
          <Indice rotulo="SB" valor={u(d.SB)} casas={mmolc ? 1 : 2} />
          <Indice rotulo="T" valor={u(d.T)} casas={mmolc ? 1 : 2} />
          <Indice rotulo="V%" valor={d.V} casas={1} />
          <Indice rotulo="m%" valor={d.m} casas={1} />
        </div>
        <p className="mt-1 text-legenda text-texto-suave">
          SB e T em {modelo.unidadeIndices}
          {modelo.hSeparado && ' · H+Al = H + Al'}
        </p>
        <div className="mt-3">
          <SaturacaoCTC derivados={d} />
        </div>
        {/* Interpretação pelas faixas do método padrão; a recomendação usa o método escolhido. */}
        {interpretar && modelo.extratorP === 'mehlich1' && (
          <div className="mt-3">
            <ClassesSolo itens={interpretarSolo(quintaAproximacaoMG, interno)} compacto />
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function Indice({ rotulo, valor, casas = 2 }: { rotulo: string; valor: number | null; casas?: number }) {
  return (
    <div>
      <p className="text-legenda text-texto-suave">{rotulo}</p>
      <p className="font-semibold text-marca-700">{formatarNumero(valor, casas)}</p>
    </div>
  )
}

const temValor = (d: Digitado) => Object.values(d).some((v) => v !== null && v !== undefined)
