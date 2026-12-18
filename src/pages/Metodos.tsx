import { Copy, Pencil } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Permitido, usePode, useSessao } from '@/auth/sessao'
import { BarraAcoes } from '@/components/layout/BarraAcoes'
import { AConferir, Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoMarcar, CampoNumerico, CampoTexto } from '@/components/ui/input'
import { Definicoes } from '@/components/ui/definicoes'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { PageHeader } from '@/components/ui/page-header'
import { mudou, useAvisoAoSair } from '@/components/ui/voltar'
import { EditorInterpretacao, ResumoInterpretacao } from '@/components/EditorInterpretacao'
import { copiarMetodo, repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import type { ConfigMetodo, FaixaV2, RegraBalanco, TabelaDuasEntradas } from '@/engine/tipos'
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
      <PageHeader titulo="Métodos de recomendação" descricao="Métodos oficiais vêm da plataforma; sua empresa pode copiar e ajustar." voltar="/" />
      <Card className="divide-y divide-borda">
        {metodos.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="flex items-center gap-2 font-medium">
                {m.nome} {m.oficial ? <Badge>oficial</Badge> : <Badge variant="terra">da empresa</Badge>}
              </p>
              <p className="text-apoio text-texto-suave">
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
  if (!original) return <EstadoVazio titulo="Método não encontrado" />
  const editavel = !original.oficial && pode('editar', 'metodo', { empresaId: original.empresaId })
  return editavel ? <EditorMetodo key={original.id} original={original} /> : <VisualizarMetodo m={original} />
}

function VisualizarMetodo({ m }: { m: ConfigMetodo }) {
  return (
    <>
      <PageHeader titulo={m.nome} descricao={`${m.regiao} · ${m.fonte}`} voltar="/metodos" />
      <Card>
        <CardContent className="flex flex-col gap-6 pt-4">
          <Definicoes
            itens={[
              {
                rotulo: 'Calagem',
                valor: (
                  <div className="flex flex-col gap-1.5">
                    <p>
                      Saturação por bases{m.calagem.v2PorCTC?.length ? ', V% alvo pela CTC (T):' : `, V% alvo ${m.calagem.v2}%`}{' '}
                      {m.calagem.aConferir && <AConferir motivo={m.calagem.observacao} />}
                    </p>
                    {!!m.calagem.v2PorCTC?.length && (
                      <ul className="flex flex-wrap gap-1.5" aria-label="V% alvo por faixa de CTC">
                        {m.calagem.v2PorCTC.map((f, i) => (
                          <li key={i} className="rounded-md border border-borda bg-fundo px-2 py-0.5 tabular-nums">
                            {textoFaixaV2(f)}
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="text-texto-suave">
                      {m.calagem.usaModoAplicacao !== false
                        ? `Fator p: superfície ${m.calagem.fatorP.superficie} · 20 cm ${m.calagem.fatorP.incorporado20cm} · 30 cm ${m.calagem.fatorP.incorporado30cm}`
                        : 'Sem fator de profundidade'}
                      {m.calagem.usaPRNT === false && ' · sem correção por PRNT'}
                    </p>
                  </div>
                ),
              },
              {
                rotulo: 'Gessagem (20–40 cm)',
                valor: m.gessagem
                  ? `Ca ≤ ${m.gessagem.gatilhos.caMax} ou Al ≥ ${m.gessagem.gatilhos.alMin} ou m ≥ ${m.gessagem.gatilhos.mMin}%; dose = ${m.gessagem.fracaoDaNC * 100}% da NC`
                  : 'o método não recomenda gesso',
              },
              {
                rotulo: 'Parcelamento',
                valor: m.parcelamento ? (
                  <>
                    {m.parcelamento.percentuais.join('% + ')}% · {m.parcelamento.epoca} {m.parcelamento.aConferir && <AConferir motivo={m.parcelamento.fonte} />}
                  </>
                ) : (
                  'o método não define'
                ),
              },
            ]}
          />
          {(m.interpretacao ?? []).length > 0 && <ResumoInterpretacao itens={m.interpretacao ?? []} />}
          {(m.balancos ?? []).length > 0 && <TabelaBalancos regras={m.balancos!} />}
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
  const [parcelasTexto, setParcelasTexto] = useState(original.parcelamento?.percentuais.join(', ') ?? '')
  const [erros, setErros] = useState<string[]>([])
  const [salvo, setSalvo] = useState(false)
  // O que está salvo (muda a cada "Salvar"): a diferença para a tela é o que se perderia ao sair.
  const [gravado, setGravado] = useState(() => ({ m: structuredClone(original), parcelasTexto }))
  const { dialogo } = useAvisoAoSair(mudou(m, gravado.m) || parcelasTexto !== gravado.parcelasTexto)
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
    setGravado({ m: structuredClone(m), parcelasTexto })
    setSalvo(true)
  }

  return (
    <>
      {dialogo}
      <PageHeader titulo="Editar método" descricao={m.copiadoDe ? `Cópia de ${m.copiadoDe}` : undefined} voltar="/metodos" />
      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Identificação</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 lg:grid-cols-2">
            <CampoTexto rotulo="Nome do método" valor={m.nome} aoMudar={(v) => altera((c) => (c.nome = v))} />
            <CampoTexto rotulo="Região" valor={m.regiao} aoMudar={(v) => altera((c) => (c.regiao = v))} />
            <CampoTexto className="lg:col-span-2" rotulo="Fonte dos números" valor={m.fonte} aoMudar={(v) => altera((c) => (c.fonte = v))} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Calagem e gessagem</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <CampoMarcar rotulo="Corrige pelo PRNT" marcado={m.calagem.usaPRNT !== false} aoMudar={(v) => altera((c) => (c.calagem.usaPRNT = v))} />
              <CampoMarcar rotulo="Usa fator de profundidade (p)" marcado={m.calagem.usaModoAplicacao !== false} aoMudar={(v) => altera((c) => (c.calagem.usaModoAplicacao = v))} />
              <CampoMarcar
                rotulo="Alvo de V% conforme a CTC"
                marcado={!!m.calagem.v2PorCTC?.length}
                aoMudar={(v) => altera((c) => (c.calagem.v2PorCTC = v ? [{ ctcMin: null, ctcMax: null, v2: c.calagem.v2 }] : undefined))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {!m.calagem.v2PorCTC?.length && <CampoNumerico rotulo="V% alvo" unidade="%" valor={m.calagem.v2} aoMudar={(v) => altera((c) => (c.calagem.v2 = v ?? 0))} />}
              {m.calagem.usaModoAplicacao !== false && (
                <>
                  <CampoNumerico rotulo="p em superfície" valor={m.calagem.fatorP.superficie} aoMudar={(v) => altera((c) => (c.calagem.fatorP.superficie = v ?? 0))} />
                  <CampoNumerico rotulo="p incorporado 20 cm" valor={m.calagem.fatorP.incorporado20cm} aoMudar={(v) => altera((c) => (c.calagem.fatorP.incorporado20cm = v ?? 0))} />
                  <CampoNumerico rotulo="p incorporado 30 cm" valor={m.calagem.fatorP.incorporado30cm} aoMudar={(v) => altera((c) => (c.calagem.fatorP.incorporado30cm = v ?? 0))} />
                </>
              )}
            </div>
            {!!m.calagem.v2PorCTC?.length && (
              <section aria-label="V% alvo por CTC" className="flex flex-col gap-2 rounded-lg border border-borda p-3">
                <h3 className="text-apoio font-medium">V% alvo por faixa de CTC (T, cmolc/dm³)</h3>
                {m.calagem.v2PorCTC.map((f, k, todas) => (
                  <div key={k} className="flex flex-wrap items-end gap-2">
                    <span className="pb-2 text-apoio text-texto-suave">{f.ctcMin === null ? 'CTC abaixo de' : k === todas.length - 1 ? `CTC a partir de ${f.ctcMin}` : `CTC de ${f.ctcMin} até`}</span>
                    {k < todas.length - 1 && (
                      <CampoNumerico
                        className="w-24"
                        rotulo={<span className="sr-only">{`Fim da faixa ${k + 1} de CTC`}</span>}
                        valor={f.ctcMax}
                        placeholder="?"
                        aoMudar={(v) =>
                          altera((c) => {
                            c.calagem.v2PorCTC![k].ctcMax = v
                            c.calagem.v2PorCTC![k + 1].ctcMin = v
                          })
                        }
                      />
                    )}
                    <CampoNumerico className="w-24" rotulo={`V% da faixa ${k + 1}`} unidade="%" valor={f.v2} aoMudar={(v) => altera((c) => (c.calagem.v2PorCTC![k].v2 = v ?? 0))} />
                  </div>
                ))}
                <Button
                  variant="secundario"
                  tamanho="sm"
                  className="self-start"
                  onClick={() =>
                    altera((c) => {
                      const l = c.calagem.v2PorCTC!
                      l.push({ ctcMin: l[l.length - 1].ctcMax, ctcMax: null, v2: l[l.length - 1].v2 })
                    })
                  }
                >
                  Faixa de CTC
                </Button>
              </section>
            )}
            {m.gessagem ? (
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <CampoNumerico rotulo="Gesso se Ca ≤" unidade="cmolc/dm³" valor={m.gessagem.gatilhos.caMax} aoMudar={(v) => altera((c) => (c.gessagem!.gatilhos.caMax = v ?? 0))} />
                <CampoNumerico rotulo="ou Al ≥" unidade="cmolc/dm³" valor={m.gessagem.gatilhos.alMin} aoMudar={(v) => altera((c) => (c.gessagem!.gatilhos.alMin = v ?? 0))} />
                <CampoNumerico rotulo="ou m ≥" unidade="%" valor={m.gessagem.gatilhos.mMin} aoMudar={(v) => altera((c) => (c.gessagem!.gatilhos.mMin = v ?? 0))} />
                <CampoNumerico rotulo="Dose de gesso" unidade="% da NC" valor={Math.round(m.gessagem.fracaoDaNC * 1000) / 10} aoMudar={(v) => altera((c) => (c.gessagem!.fracaoDaNC = (v ?? 0) / 100))} />
              </div>
            ) : (
              <p className="text-apoio text-texto-suave">Este método não recomenda gesso.</p>
            )}
          </CardContent>
        </Card>

        {m.parcelamento && (
          <Card>
            <CardHeader>
              <CardTitle>Parcelamento de N e K</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 lg:grid-cols-3">
              <CampoTexto
                rotulo="Percentual de cada parcela (separe por vírgula)"
                valor={parcelasTexto}
                aoMudar={(v) => {
                  setParcelasTexto(v)
                  altera((c) => (c.parcelamento!.percentuais = v.split(/[,;\s]+/).filter(Boolean).map(Number)))
                }}
              />
              <CampoTexto rotulo="Época" valor={m.parcelamento.epoca} aoMudar={(v) => altera((c) => (c.parcelamento!.epoca = v))} />
              <div className="flex items-end pb-2">
                <CampoMarcar rotulo="Parcelamento a conferir" marcado={!!m.parcelamento.aConferir} aoMudar={(v) => altera((c) => (c.parcelamento!.aConferir = v))} />
              </div>
            </CardContent>
          </Card>
        )}

        {(m.balancos ?? []).length > 0 && <EditorBalancos regras={m.balancos!} aoMudar={(i, f) => altera((c) => f(c.balancos![i]))} />}

        <EditorInterpretacao itens={m.interpretacao ?? []} aoMudar={(ii, f) => altera((c) => f(c.interpretacao[ii]))} />

        {m.tabelas.map((t, ti) => (
          <Card key={t.id}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                {t.titulo} <span className="text-apoio font-normal text-texto-suave">({t.unidade})</span>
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
            <CardContent className="pt-4 text-apoio text-classe-muito-baixo">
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
        <Button tamanho="lg" onClick={salvar} data-salvar disabled={!(mudou(m, gravado.m) || parcelasTexto !== gravado.parcelasTexto)}>
          Salvar método
        </Button>
      </BarraAcoes>
    </>
  )
}

function TabelaEditavel({ tabela, aoMudar }: { tabela: TabelaDuasEntradas; aoMudar: (linha: number, coluna: number, v: number | null) => void }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max border-collapse text-apoio">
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
                    className="w-20 [&_input]:h-11 lg:[&_input]:h-8 [&_input]:text-center"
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
        {tabela.titulo} <span className="text-apoio font-normal text-texto-suave">({tabela.unidade})</span>
        {tabela.aConferir && <AConferir motivo={tabela.observacao} />}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-apoio">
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
      <p className="mt-1 text-legenda text-texto-suave">
        Fonte: {tabela.fonte}
        {tabela.observacao && ` · ${tabela.observacao}`}
      </p>
    </div>
  )
}

function textoFaixaV2(f: FaixaV2) {
  const ate = f.maxInclusivo ? '≤' : '<'
  return f.ctcMin === null ? `T ${ate} ${f.ctcMax}: ${f.v2}%` : f.ctcMax === null ? `T ≥ ${f.ctcMin}: ${f.v2}%` : `${f.ctcMin} ≤ T ${ate} ${f.ctcMax}: ${f.v2}%`
}

const fmtN = (v: number | null | undefined) => (v === null || v === undefined ? '–' : v.toLocaleString('pt-BR'))

function TabelaBalancos({ regras }: { regras: RegraBalanco[] }) {
  return (
    <div>
      <h3 className="mb-1 flex items-center gap-2 font-medium">
        Balanço: corrigir o solo + repor a exportação {regras.some((r) => r.aConferir) && <AConferir motivo={regras[0].observacao} />}
      </h3>
      <p className="mb-2 text-apoio text-texto-suave">dose = máx(0, alvo − teor) × fator + produção × (kg/sc produção + kg/sc vegetação)</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-apoio">
          <thead>
            <tr className="bg-marca-50 text-left">
              <th className="border border-borda px-2 py-1 font-medium">Nutriente</th>
              <th className="border border-borda px-2 py-1 font-medium">Teor alvo</th>
              <th className="border border-borda px-2 py-1 font-medium">Fator</th>
              <th className="border border-borda px-2 py-1 font-medium">kg/sc produção</th>
              <th className="border border-borda px-2 py-1 font-medium">kg/sc vegetação</th>
            </tr>
          </thead>
          <tbody>
            {regras.map((r) => (
              <tr key={r.nutriente}>
                <td className="border border-borda px-2 py-1">{r.titulo}</td>
                <td className="border border-borda px-2 py-1">
                  {!r.solo
                    ? '–'
                    : r.solo.alvoPorExtrator
                      ? `resina ${fmtN(r.solo.alvoPorExtrator.resina)} · Mehlich-1 ${fmtN(r.solo.alvoPorExtrator.mehlich1)} ${r.solo.unidadeTeor}`
                      : `${fmtN(r.solo.alvo)} ${r.solo.unidadeTeor}`}
                </td>
                <td className="border border-borda px-2 py-1">{fmtN(r.solo?.fator)}</td>
                <td className="border border-borda px-2 py-1">{fmtN(r.porSaca.producao)}</td>
                <td className="border border-borda px-2 py-1">{fmtN(r.porSaca.vegetacao)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function EditorBalancos({ regras, aoMudar }: { regras: RegraBalanco[]; aoMudar: (i: number, f: (r: RegraBalanco) => void) => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Balanço: corrigir o solo + repor a exportação</CardTitle>
        <CardDescription>dose = máx(0, alvo − teor) × fator + produção × (kg/sc produção + kg/sc vegetação)</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {regras.map((r, i) => (
          <section key={r.nutriente} aria-label={`Balanço de ${r.titulo}`} className="flex flex-wrap items-end gap-2 border-t border-borda pt-3 first:border-0 first:pt-0">
            <span className="w-32 pb-2 text-apoio font-medium">{r.titulo}</span>
            {r.solo?.alvoPorExtrator ? (
              <>
                <CampoNumerico className="w-28" rotulo="Alvo (resina)" unidade={r.solo.unidadeTeor} valor={r.solo.alvoPorExtrator.resina ?? null} aoMudar={(v) => aoMudar(i, (x) => (x.solo!.alvoPorExtrator!.resina = v ?? undefined))} />
                <CampoNumerico className="w-28" rotulo="Alvo (Mehlich-1)" unidade={r.solo.unidadeTeor} valor={r.solo.alvoPorExtrator.mehlich1 ?? null} aoMudar={(v) => aoMudar(i, (x) => (x.solo!.alvoPorExtrator!.mehlich1 = v ?? undefined))} />
              </>
            ) : (
              r.solo && <CampoNumerico className="w-28" rotulo={`Alvo de ${r.solo.variavel}`} unidade={r.solo.unidadeTeor} valor={r.solo.alvo} aoMudar={(v) => aoMudar(i, (x) => (x.solo!.alvo = v))} />
            )}
            {r.solo && <CampoNumerico className="w-24" rotulo="Fator" valor={r.solo.fator} aoMudar={(v) => aoMudar(i, (x) => (x.solo!.fator = v ?? 0))} />}
            <CampoNumerico className="w-28" rotulo="kg/sc produção" valor={r.porSaca.producao} aoMudar={(v) => aoMudar(i, (x) => (x.porSaca.producao = v ?? 0))} />
            <CampoNumerico className="w-28" rotulo="kg/sc vegetação" valor={r.porSaca.vegetacao} aoMudar={(v) => aoMudar(i, (x) => (x.porSaca.vegetacao = v ?? 0))} />
            <div className="pb-2">
              <CampoMarcar rotulo="A conferir" marcado={!!r.aConferir} aoMudar={(v) => aoMudar(i, (x) => (x.aConferir = v))} />
            </div>
          </section>
        ))}
      </CardContent>
    </Card>
  )
}
