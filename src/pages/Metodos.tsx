import { Copy, Pencil } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Permitido, usePode, useSessao } from '@/auth/sessao'
import { BarraAcoes } from '@/components/layout/BarraAcoes'
import { AConferir, Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoMarcar, CampoNumerico, CampoTexto } from '@/components/ui/input'
import { EmptyState, PageHeader } from '@/components/ui/page-header'
import { EditorInterpretacao, ResumoInterpretacao } from '@/components/EditorInterpretacao'
import { copiarMetodo, repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import type { ConfigMetodo, TabelaDuasEntradas } from '@/engine/tipos'
import { validarMetodo } from '@/engine/validarMetodo'

export function Metodos() {
  const { empresa } = useSessao()
  const navegar = useNavigate()
  const { dados: metodos = [] } = useConsulta(() => repositorio.listarMetodos(empresa.id), [empresa.id])

  async function copiar(m: ConfigMetodo) {
    const nova = await repositorio.salvarMetodo(copiarMetodo(m, empresa.id))
    navegar(`/metodos/${nova.id}`)
  }

  return (
    <>
      <PageHeader titulo="Métodos de recomendação" descricao="Métodos oficiais vêm da plataforma; sua empresa pode copiar e ajustar." />
      <Card className="divide-y divide-borda">
        {metodos.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="flex items-center gap-2 font-medium">
                {m.nome} {m.oficial ? <Badge>oficial</Badge> : <Badge variant="terra">da empresa</Badge>}
              </p>
              <p className="text-sm text-texto-suave">
                {m.regiao} · versão {m.versao}
              </p>
            </div>
            <div className="flex gap-2">
              <Link to={`/metodos/${m.id}`} className={buttonVariants({ variant: 'fantasma', tamanho: 'sm' })}>
                {m.oficial ? 'Ver' : <><Pencil /> Editar</>}
              </Link>
              <Permitido acao="criar" recurso="metodo">
                <Button variant="secundario" tamanho="sm" onClick={() => copiar(m)}>
                  <Copy /> Copiar
                </Button>
              </Permitido>
            </div>
          </div>
        ))}
      </Card>
    </>
  )
}

export function MetodoDetalhe() {
  const { metodoId = '' } = useParams()
  const { empresa } = useSessao()
  const pode = usePode()
  const { dados: original, carregando } = useConsulta(() => repositorio.obterMetodo(empresa.id, metodoId), [empresa.id, metodoId])
  if (carregando) return null
  if (!original) return <EmptyState titulo="Método não encontrado" />
  const editavel = !original.oficial && pode('editar', 'metodo', { empresaId: original.empresaId })
  return editavel ? <EditorMetodo key={original.id} original={original} /> : <VisualizarMetodo m={original} />
}

function VisualizarMetodo({ m }: { m: ConfigMetodo }) {
  return (
    <>
      <PageHeader titulo={m.nome} descricao={`${m.regiao} · ${m.fonte}`} />
      <Card>
        <CardContent className="flex flex-col gap-6 pt-4">
          <div className="grid gap-2 text-sm md:grid-cols-2">
            <p>
              <strong>Calagem:</strong> saturação por bases, V% alvo {m.calagem.v2}% · p: superfície {m.calagem.fatorP.superficie}, 20 cm {m.calagem.fatorP.incorporado20cm}, 30 cm {m.calagem.fatorP.incorporado30cm}
            </p>
            <p>
              <strong>Gessagem (20–40 cm):</strong> Ca ≤ {m.gessagem.gatilhos.caMax} ou Al ≥ {m.gessagem.gatilhos.alMin} ou m ≥ {m.gessagem.gatilhos.mMin}%; dose = {m.gessagem.fracaoDaNC * 100}% da NC
            </p>
            <p>
              <strong>Parcelamento:</strong> {m.parcelamento.percentuais.join('% + ')}% · {m.parcelamento.epoca} {m.parcelamento.aConferir && <AConferir motivo={m.parcelamento.fonte} />}
            </p>
          </div>
          <ResumoInterpretacao itens={m.interpretacao ?? []} />
          {m.tabelas.map((t) => (
            <Tabela key={t.id} tabela={t} />
          ))}
        </CardContent>
      </Card>
    </>
  )
}

function EditorMetodo({ original }: { original: ConfigMetodo }) {
  const [m, setM] = useState<ConfigMetodo>(() => structuredClone(original))
  const [parcelasTexto, setParcelasTexto] = useState(original.parcelamento.percentuais.join(', '))
  const [erros, setErros] = useState<string[]>([])
  const [salvo, setSalvo] = useState(false)
  const altera = (f: (c: ConfigMetodo) => void) => {
    const c = structuredClone(m)
    f(c)
    setM(c)
    setSalvo(false)
  }

  async function salvar() {
    const e = validarMetodo(m)
    setErros(e)
    if (e.length) return
    await repositorio.salvarMetodo(m)
    setSalvo(true)
  }

  return (
    <>
      <PageHeader titulo="Editar método" descricao={m.copiadoDe ? `Cópia de ${m.copiadoDe}` : undefined} />
      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Identificação</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            <CampoTexto rotulo="Nome do método" valor={m.nome} aoMudar={(v) => altera((c) => (c.nome = v))} />
            <CampoTexto rotulo="Região" valor={m.regiao} aoMudar={(v) => altera((c) => (c.regiao = v))} />
            <CampoTexto className="md:col-span-2" rotulo="Fonte dos números" valor={m.fonte} aoMudar={(v) => altera((c) => (c.fonte = v))} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Calagem e gessagem</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <CampoNumerico rotulo="V% alvo" unidade="%" valor={m.calagem.v2} aoMudar={(v) => altera((c) => (c.calagem.v2 = v ?? 0))} />
            <CampoNumerico rotulo="p em superfície" valor={m.calagem.fatorP.superficie} aoMudar={(v) => altera((c) => (c.calagem.fatorP.superficie = v ?? 0))} />
            <CampoNumerico rotulo="p incorporado 20 cm" valor={m.calagem.fatorP.incorporado20cm} aoMudar={(v) => altera((c) => (c.calagem.fatorP.incorporado20cm = v ?? 0))} />
            <CampoNumerico rotulo="p incorporado 30 cm" valor={m.calagem.fatorP.incorporado30cm} aoMudar={(v) => altera((c) => (c.calagem.fatorP.incorporado30cm = v ?? 0))} />
            <CampoNumerico rotulo="Gesso se Ca ≤" unidade="cmolc/dm³" valor={m.gessagem.gatilhos.caMax} aoMudar={(v) => altera((c) => (c.gessagem.gatilhos.caMax = v ?? 0))} />
            <CampoNumerico rotulo="ou Al ≥" unidade="cmolc/dm³" valor={m.gessagem.gatilhos.alMin} aoMudar={(v) => altera((c) => (c.gessagem.gatilhos.alMin = v ?? 0))} />
            <CampoNumerico rotulo="ou m ≥" unidade="%" valor={m.gessagem.gatilhos.mMin} aoMudar={(v) => altera((c) => (c.gessagem.gatilhos.mMin = v ?? 0))} />
            <CampoNumerico rotulo="Dose de gesso" unidade="% da NC" valor={Math.round(m.gessagem.fracaoDaNC * 1000) / 10} aoMudar={(v) => altera((c) => (c.gessagem.fracaoDaNC = (v ?? 0) / 100))} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Parcelamento de N e K</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-3">
            <CampoTexto
              rotulo="Percentual de cada parcela (separe por vírgula)"
              valor={parcelasTexto}
              aoMudar={(v) => {
                setParcelasTexto(v)
                altera((c) => (c.parcelamento.percentuais = v.split(/[,;\s]+/).filter(Boolean).map(Number)))
              }}
            />
            <CampoTexto rotulo="Época" valor={m.parcelamento.epoca} aoMudar={(v) => altera((c) => (c.parcelamento.epoca = v))} />
            <div className="flex items-end pb-2">
              <CampoMarcar rotulo="Parcelamento a conferir" marcado={!!m.parcelamento.aConferir} aoMudar={(v) => altera((c) => (c.parcelamento.aConferir = v))} />
            </div>
          </CardContent>
        </Card>

        <EditorInterpretacao itens={m.interpretacao ?? []} aoMudar={(ii, f) => altera((c) => f(c.interpretacao[ii]))} />

        {m.tabelas.map((t, ti) => (
          <Card key={t.id}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                {t.titulo} <span className="text-sm font-normal text-texto-suave">({t.unidade})</span>
              </CardTitle>
              <CardDescription>Deixe a célula vazia quando o número ainda não tem fonte.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <TabelaEditavel tabela={t} aoMudar={(li, ci, v) => altera((c) => (c.tabelas[ti].valores[li][ci] = v))} />
              <CampoMarcar rotulo="Tabela a conferir" marcado={!!t.aConferir} aoMudar={(v) => altera((c) => (c.tabelas[ti].aConferir = v))} />
              <CampoTexto rotulo="Fonte da tabela" valor={t.fonte} aoMudar={(v) => altera((c) => (c.tabelas[ti].fonte = v))} />
            </CardContent>
          </Card>
        ))}

        {erros.length > 0 && (
          <Card className="border-classe-muito-baixo" role="alert">
            <CardContent className="pt-4 text-sm text-classe-muito-baixo">
              <ul className="list-disc pl-4">
                {erros.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
      <BarraAcoes info="As recomendações já geradas guardam a versão antiga." aviso={salvo ? <span className="text-marca-700">Método salvo.</span> : undefined}>
        <Button tamanho="lg" onClick={salvar}>
          Salvar método
        </Button>
      </BarraAcoes>
    </>
  )
}

function TabelaEditavel({ tabela, aoMudar }: { tabela: TabelaDuasEntradas; aoMudar: (linha: number, coluna: number, v: number | null) => void }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max border-collapse text-sm">
        <thead>
          <tr className="bg-marca-50">
            <th className="border border-borda px-2 py-1 text-left font-medium">{tabela.linhas.variavel}</th>
            {tabela.colunas.faixas.map((f) => (
              <th key={f.rotulo} className="border border-borda px-2 py-1 font-medium">
                {f.rotulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tabela.linhas.faixas.map((f, i) => (
            <tr key={f.rotulo}>
              <td className="border border-borda px-2 py-1">{f.rotulo}</td>
              {tabela.valores[i].map((v, j) => (
                <td key={j} className="border border-borda p-1">
                  <CampoNumerico
                    rotulo={<span className="sr-only">{`${tabela.titulo}, ${f.rotulo} × ${tabela.colunas.faixas[j].rotulo}`}</span>}
                    valor={v}
                    aoMudar={(n) => aoMudar(i, j, n)}
                    className="w-20 [&_input]:h-8 [&_input]:text-center"
                    placeholder="?"
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Tabela({ tabela }: { tabela: TabelaDuasEntradas }) {
  return (
    <div>
      <h3 className="mb-1 flex items-center gap-2 font-medium">
        {tabela.titulo} <span className="text-sm font-normal text-texto-suave">({tabela.unidade})</span>
        {tabela.aConferir && <AConferir motivo={tabela.observacao} />}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-sm">
          <thead>
            <tr className="bg-marca-50">
              <th className="border border-borda px-2 py-1 text-left font-medium">
                {tabela.linhas.variavel} \ {tabela.colunas.variavel}
              </th>
              {tabela.colunas.faixas.map((f) => (
                <th key={f.rotulo} className="border border-borda px-2 py-1 font-medium">
                  {f.rotulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tabela.linhas.faixas.map((f, i) => (
              <tr key={f.rotulo}>
                <td className="border border-borda px-2 py-1">{f.rotulo}</td>
                {tabela.valores[i].map((v, j) => (
                  <td key={j} className="border border-borda px-2 py-1 text-center">
                    {v === null ? <span className="text-alerta">?</span> : v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-texto-suave">
        Fonte: {tabela.fonte}
        {tabela.observacao && ` · ${tabela.observacao}`}
      </p>
    </div>
  )
}
