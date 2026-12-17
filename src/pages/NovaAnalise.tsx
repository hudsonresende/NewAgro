import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useSessao } from '@/auth/sessao'
import { BarraAcoes } from '@/components/layout/BarraAcoes'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoNumerico, Input } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { repositorio } from '@/data/repositorio'
import type { CamadaSolo } from '@/domain/types'
import { ClassesSolo } from '@/components/ClassesSolo'
import { calcularDerivados } from '@/engine/derivados'
import { interpretarSolo } from '@/engine/interpretacao'
import { quintaAproximacaoMG } from '@/engine/metodos/quinta-aproximacao-mg'
import { formatarNumero } from '@/lib/utils'

const vazia: CamadaSolo = { pH: null, P: null, Prem: null, K: null, Ca: null, Mg: null, Al: null, HAl: null, MO: null, argila: null }

const CAMPOS: { chave: keyof CamadaSolo; rotulo: string; unidade: string }[] = [
  { chave: 'pH', rotulo: 'pH (água)', unidade: '' },
  { chave: 'P', rotulo: 'P Mehlich-1', unidade: 'mg/dm³' },
  { chave: 'Prem', rotulo: 'P-rem', unidade: 'mg/L' },
  { chave: 'K', rotulo: 'K', unidade: 'mg/dm³' },
  { chave: 'Ca', rotulo: 'Ca', unidade: 'cmolc/dm³' },
  { chave: 'Mg', rotulo: 'Mg', unidade: 'cmolc/dm³' },
  { chave: 'Al', rotulo: 'Al', unidade: 'cmolc/dm³' },
  { chave: 'HAl', rotulo: 'H+Al', unidade: 'cmolc/dm³' },
  { chave: 'MO', rotulo: 'MO', unidade: 'dag/kg' },
  { chave: 'argila', rotulo: 'Argila', unidade: '%' },
]

export function NovaAnalise() {
  const { talhaoId = '' } = useParams()
  const { empresa, usuario } = useSessao()
  const navegar = useNavigate()
  const [safra, setSafra] = useState('2026/27')
  const [c1, setC1] = useState<CamadaSolo>(vazia)
  const [c2, setC2] = useState<CamadaSolo>(vazia)

  async function salvar() {
    const id = crypto.randomUUID()
    await repositorio.salvarAnalise({
      id,
      empresaId: empresa.id,
      talhaoId,
      safra,
      dataColeta: new Date().toISOString().slice(0, 10),
      camada0a20: c1,
      camada20a40: c2,
      criadoPor: usuario.id,
      criadoEm: new Date().toISOString(),
    })
    navegar(`/talhoes/${talhaoId}/recomendacao?analise=${id}`)
  }

  return (
    <>
      <PageHeader titulo="Nova análise de solo" descricao="Os índices são calculados enquanto você digita." />
      <label className="mb-4 flex max-w-40 flex-col gap-1 text-xs font-medium text-texto-suave">
        Safra
        <Input value={safra} onChange={(e) => setSafra(e.target.value)} />
      </label>
      <div className="grid gap-4 lg:grid-cols-2">
        <Camada titulo="Camada 0–20 cm" valor={c1} aoMudar={setC1} interpretar />
        <Camada titulo="Camada 20–40 cm" valor={c2} aoMudar={setC2} />
      </div>
      <BarraAcoes info="Os índices são recalculados a cada valor digitado.">
        <Button tamanho="lg" onClick={salvar}>
          Salvar e ver recomendação
        </Button>
      </BarraAcoes>
    </>
  )
}

function Camada({ titulo, valor, aoMudar, interpretar }: { titulo: string; valor: CamadaSolo; aoMudar: (c: CamadaSolo) => void; interpretar?: boolean }) {
  const d = calcularDerivados(valor)
  return (
    <Card role="group" aria-label={titulo}>
      <CardHeader>
        <CardTitle>{titulo}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {CAMPOS.map((c) => (
            <CampoNumerico key={c.chave} rotulo={c.rotulo} unidade={c.unidade} valor={valor[c.chave]} aoMudar={(v) => aoMudar({ ...valor, [c.chave]: v })} />
          ))}
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2 rounded-lg bg-marca-50 p-3 text-center text-sm">
          <Indice rotulo="SB" valor={d.SB} />
          <Indice rotulo="T" valor={d.T} />
          <Indice rotulo="V%" valor={d.V} casas={1} />
          <Indice rotulo="m%" valor={d.m} casas={1} />
        </div>
        {/* Interpretação pelas faixas do método padrão; a recomendação usa o método escolhido. */}
        {interpretar && (
          <div className="mt-3">
            <ClassesSolo itens={interpretarSolo(quintaAproximacaoMG, valor)} compacto />
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function Indice({ rotulo, valor, casas = 2 }: { rotulo: string; valor: number | null; casas?: number }) {
  return (
    <div>
      <p className="text-xs text-texto-suave">{rotulo}</p>
      <p className="font-semibold text-marca-700">{formatarNumero(valor, casas)}</p>
    </div>
  )
}
