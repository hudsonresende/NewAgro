/**
 * Plano da safra do produtor (planilha "Planejamento agronômico" do Salmo):
 * operações com vários produtos, execução, estoque e custos por talhão e por hectare.
 */
import { CheckCircle2, Copy, FileText, Pencil, Plus, RotateCcw, ShieldAlert, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoMarcar, CampoNumerico, CampoSelecao, CampoTexto } from '@/components/ui/input'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { StatusChip } from '@/components/ui/status-chip'
import { PageHeader } from '@/components/ui/page-header'
import { DialogoConfirmar, mudou, useAvisoAoSair } from '@/components/ui/voltar'
import { repositorio } from '@/data/repositorio'
import { SAFRA_ATUAL } from '@/domain/safra'
import { ROTULO_FASE, type OperacaoPlano, type Produto, type Talhao } from '@/domain/types'
import { reais, validarOperacao, type RascunhoOperacao, type ResumoOperacao } from '@/engine/planoSafra'
import { usePlano } from '@/data/usePlano'
import { dataBR, formatarNumero, qtd } from '@/lib/utils'

/** Nomes de operação usados na planilha do Salmo (sugestões; o técnico pode digitar outro). */
const SUGESTOES_OPERACAO = ['Pós colheita', 'Pré florada', 'Pós florada', 'Pulverização', 'Adubação de solo', 'Herbicida', 'Calagem', 'Gessagem']

const rascunhoVazio = (): RascunhoOperacao => ({ nome: '', dataSugerida: '', percentualArea: 100, talhaoIds: [], itens: [{ produtoId: '', doseHa: null }] })

export function PlanoSafra() {
  const { produtorId = '' } = useParams()
  const [busca] = useSearchParams()
  const safra = busca.get('safra') ?? SAFRA_ATUAL
  const { empresa, usuario } = useSessao()
  const pode = usePode()
  const [versao, setVersao] = useState(0)
  const recarregar = () => setVersao((v) => v + 1)
  const { produtor, carregando, talhoes, produtos, entradas, resumo } = usePlano(produtorId, safra, versao)
  const [rascunho, setRascunho] = useState<RascunhoOperacao>(rascunhoVazio)
  /** Como o formulário estava ao abrir (vazio ou a operação em edição): o que mudou desde então ainda não foi salvo. */
  const [rascunhoBase, setRascunhoBase] = useState<RascunhoOperacao>(rascunhoVazio)
  const [erros, setErros] = useState<string[]>([])
  const [entrada, setEntrada] = useState<{ id?: string; produtoId: string; quantidade: number | null }>({ produtoId: '', quantidade: null })
  const formSujo = mudou(rascunho, rascunhoBase)
  const { dialogo } = useAvisoAoSair(formSujo || !!entrada.produtoId || entrada.quantidade !== null)
  /** Ação que apagaria o que está no formulário ou uma operação: espera a confirmação. */
  const [confirmar, setConfirmar] = useState<{ titulo: string; texto: string; botao: string; acao: () => void } | null>(null)

  if (carregando) return null
  if (!produtor) return <EstadoVazio titulo="Produtor não encontrado" />
  const alvo = { empresaId: produtor.empresaId, tecnicoId: produtor.tecnicoId }
  if (!pode('ver', 'plano', alvo)) return <EstadoVazio titulo="Sem permissão para ver o plano da safra" />
  const podeEditar = pode('editar', 'plano', alvo)
  const podeCriar = pode('criar', 'plano', alvo)
  /** Lançar o que foi aplicado é separado de planejar: o assistente lança, mas não planeja. */
  const podeAplicar = pode('editar', 'aplicacao', alvo)
  const podeEditarEstoque = pode('editar', 'estoque', alvo)
  const unidade = (p: Produto) => p.unidade ?? 'kg'
  const opcoesProduto: [string, string][] = [['', 'Escolher produto…'], ...produtos.map((p) => [p.id, `${p.nome}${p.classe ? ` (${p.classe})` : ''}`] as [string, string])]

  async function salvarOperacao() {
    const e = validarOperacao(rascunho)
    setErros(e)
    if (e.length) return
    const anterior = resumo.operacoes.find((o) => o.operacao.id === rascunho.id)?.operacao
    await repositorio.salvarOperacao({
      id: rascunho.id ?? crypto.randomUUID(),
      empresaId: empresa.id,
      produtorId,
      safra,
      nome: rascunho.nome.trim(),
      dataSugerida: rascunho.dataSugerida,
      talhaoIds: rascunho.talhaoIds,
      percentualArea: rascunho.percentualArea!,
      itens: rascunho.itens.filter((i) => i.produtoId).map((i) => ({ produtoId: i.produtoId, doseHa: i.doseHa! })),
      aplicadaEm: anterior?.aplicadaEm,
      criadoPor: anterior?.criadoPor ?? usuario.id,
      criadoEm: anterior?.criadoEm ?? new Date().toISOString(),
    })
    limparForm()
    recarregar()
  }

  function limparForm() {
    setRascunho(rascunhoVazio())
    setRascunhoBase(rascunhoVazio())
    setErros([])
  }

  /** Executa já, ou pergunta antes se o formulário tem algo que ainda não foi salvo. */
  function semPerderRascunho(acao: () => void) {
    if (!formSujo) return acao()
    setConfirmar({
      titulo: 'Descartar o que está no formulário?',
      texto: `A operação ${rascunho.nome.trim() ? `"${rascunho.nome.trim()}" ` : ''}tem alterações que ainda não foram salvas.`,
      botao: 'Descartar',
      acao,
    })
  }

  function preencher(o: OperacaoPlano, copia: boolean) {
    const novo: RascunhoOperacao = {
      id: copia ? undefined : o.id,
      nome: o.nome,
      dataSugerida: o.dataSugerida,
      percentualArea: o.percentualArea,
      talhaoIds: copia ? [] : o.talhaoIds,
      itens: o.itens.map((i) => ({ ...i })),
    }
    semPerderRascunho(() => {
      setErros([])
      setRascunho(novo)
      // Editar: o formulário parte da operação salva. Duplicar: parte do vazio (a cópia ainda não existe).
      setRascunhoBase(copia ? rascunhoVazio() : novo)
      document.getElementById('form-operacao')?.scrollIntoView({ behavior: 'smooth' })
    })
  }

  async function marcarAplicada(o: OperacaoPlano, aplicada: boolean) {
    await repositorio.salvarOperacao({ ...o, aplicadaEm: aplicada ? new Date().toISOString().slice(0, 10) : undefined })
    recarregar()
  }

  function excluir(o: OperacaoPlano) {
    setConfirmar({
      titulo: `Excluir a operação "${o.nome}"?`,
      texto: `Ela sai do plano da safra com os ${o.itens.length} produto(s) dela. Não dá para desfazer.`,
      botao: 'Excluir operação',
      acao: async () => {
        await repositorio.excluirOperacao(empresa.id, o.id)
        if (rascunho.id === o.id) limparForm()
        recarregar()
      },
    })
  }

  async function lancarEntrada() {
    if (!entrada.produtoId || !(entrada.quantidade && entrada.quantidade > 0)) return
    const anterior = entradas.find((x) => x.id === entrada.id)
    await repositorio.salvarEntradaEstoque({
      id: entrada.id ?? crypto.randomUUID(),
      empresaId: empresa.id,
      produtorId,
      produtoId: entrada.produtoId,
      quantidade: entrada.quantidade,
      data: anterior?.data ?? new Date().toISOString().slice(0, 10),
      criadoPor: anterior?.criadoPor ?? usuario.id,
    })
    setEntrada({ produtoId: '', quantidade: null })
    recarregar()
  }

  const fases = [...new Set(talhoes.map((t) => t.fase))]
  const aComprar = resumo.estoque.filter((e) => e.comprar > 0)
  const comReceituario = resumo.operacoes.filter((o) => o.receituario)

  return (
    <>
      {dialogo}
      {confirmar && (
        <DialogoConfirmar
          titulo={confirmar.titulo}
          texto={confirmar.texto}
          confirmar={confirmar.botao}
          cancelar="Manter"
          aoConfirmar={() => {
            confirmar.acao()
            setConfirmar(null)
          }}
          aoCancelar={() => setConfirmar(null)}
        />
      )}
      <PageHeader
        titulo={`Plano da safra ${safra}`}
        voltar={`/produtores/${produtor.id}`}
        descricao={
          <Link to={`/produtores/${produtor.id}`} className="underline">
            {produtor.nome}
          </Link>
        }
        acoes={
          resumo.operacoes.length > 0 && (
            <Link to={`/plano/${produtor.id}?safra=${encodeURIComponent(safra)}`} className={buttonVariants({ variant: 'secundario' })}>
              <FileText /> Plano para o produtor
            </Link>
          )
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumo do plano">
        <Resumo rotulo="Custo da safra" valor={reais(resumo.custoTotal)} />
        <Resumo rotulo="Custo por hectare" valor={resumo.custoHa === null ? '–' : `${reais(resumo.custoHa)}/ha`} detalhe={`${formatarNumero(resumo.areaPlano, 2)} ha no plano`} />
        <Resumo rotulo="Operações aplicadas" valor={`${resumo.aplicadas} de ${resumo.operacoes.length}`} detalhe={`${reais(resumo.custoAplicado)} já aplicados`} />
        <Resumo rotulo="Produtos a comprar" valor={String(aComprar.length)} detalhe={aComprar.length ? 'veja o estoque abaixo' : 'o estoque cobre o plano'} />
      </div>

      {comReceituario.length > 0 && (
        <Card className="mb-4 border-alerta" role="note" aria-label="Receituário agronômico">
          <CardContent className="flex gap-2 pt-4 text-apoio">
            <ShieldAlert className="size-5 shrink-0 text-alerta" />
            <p>
              {comReceituario.length} operação(ões) usam agrotóxicos. A legislação de agrotóxicos exige <strong>receituário agronômico</strong> emitido e assinado por profissional
              habilitado antes da compra e da aplicação. O plano não substitui a receita.
            </p>
          </CardContent>
        </Card>
      )}

      <h2 className="mb-2 text-destaque font-semibold">Operações</h2>
      {resumo.operacoes.length === 0 && <EstadoVazio titulo="Nenhuma operação planejada" descricao="Monte a primeira operação no formulário abaixo." />}
      <div className="mb-6 flex flex-col gap-3">
        {resumo.operacoes.map((o) => (
          <CartaoOperacao
            key={o.operacao.id}
            resumo={o}
            talhoes={talhoes}
            podeEditar={podeEditar}
            podeAplicar={podeAplicar}
            podeCriar={podeCriar}
            podeExcluir={pode('excluir', 'plano', alvo)}
            aoAplicar={(v) => marcarAplicada(o.operacao, v)}
            aoEditar={() => preencher(o.operacao, false)}
            aoDuplicar={() => preencher(o.operacao, true)}
            aoExcluir={() => excluir(o.operacao)}
          />
        ))}
      </div>

      {(podeCriar || (rascunho.id && podeEditar)) && (
        <Card id="form-operacao" className="mb-6" role="group" aria-label="Operação">
          <CardHeader>
            <CardTitle>{rascunho.id ? 'Editar operação' : 'Nova operação'}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <CampoTexto className="col-span-2" rotulo="Operação" list="sugestoes-operacao" valor={rascunho.nome} aoMudar={(v) => setRascunho({ ...rascunho, nome: v })} />
              <datalist id="sugestoes-operacao">
                {SUGESTOES_OPERACAO.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
              <CampoTexto rotulo="Data sugerida" type="date" valor={rascunho.dataSugerida} aoMudar={(v) => setRascunho({ ...rascunho, dataSugerida: v })} />
              <CampoNumerico rotulo="% da área" unidade="%" valor={rascunho.percentualArea} aoMudar={(v) => setRascunho({ ...rascunho, percentualArea: v })} />
            </div>
            <fieldset>
              <legend className="mb-1 text-legenda font-medium text-texto-suave">Talhões</legend>
              <div className="mb-2 flex flex-wrap gap-2">
                {fases.map((f) => (
                  <Button
                    key={f}
                    variant="secundario"
                    tamanho="sm"
                    onClick={() => setRascunho({ ...rascunho, talhaoIds: talhoes.filter((t) => t.fase === f).map((t) => t.id) })}
                  >
                    Todos em {ROTULO_FASE[f].toLowerCase()}
                  </Button>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
                {talhoes.map((t) => (
                  <CampoMarcar
                    key={t.id}
                    rotulo={`${t.nome} (${t.areaHa.toLocaleString('pt-BR')} ha · ${ROTULO_FASE[t.fase]})`}
                    marcado={rascunho.talhaoIds.includes(t.id)}
                    aoMudar={(v) => setRascunho({ ...rascunho, talhaoIds: v ? [...rascunho.talhaoIds, t.id] : rascunho.talhaoIds.filter((x) => x !== t.id) })}
                  />
                ))}
              </div>
            </fieldset>
            <div className="flex flex-col gap-2">
              <p className="text-legenda font-medium text-texto-suave">Produtos da calda</p>
              {rascunho.itens.map((item, n) => {
                const p = produtos.find((x) => x.id === item.produtoId)
                return (
                  <div key={n} role="group" aria-label={`Produto ${n + 1}`} className="grid grid-cols-[1fr_8rem_auto] items-end gap-2">
                    <CampoSelecao
                      rotulo="Produto"
                      valor={item.produtoId}
                      opcoes={opcoesProduto}
                      aoMudar={(id) => {
                        const escolhido = produtos.find((x) => x.id === id)
                        const itens = [...rascunho.itens]
                        itens[n] = { produtoId: id, doseHa: item.doseHa ?? escolhido?.dosePadraoHa ?? null }
                        setRascunho({ ...rascunho, itens })
                      }}
                    />
                    <CampoNumerico
                      rotulo="Dose"
                      unidade={`${p ? unidade(p) : 'kg'}/ha`}
                      valor={item.doseHa}
                      aoMudar={(v) => {
                        const itens = [...rascunho.itens]
                        itens[n] = { ...item, doseHa: v }
                        setRascunho({ ...rascunho, itens })
                      }}
                    />
                    <Button
                      variant="fantasma"
                      tamanho="sm"
                      aria-label={`Tirar produto ${n + 1}`}
                      onClick={() => setRascunho({ ...rascunho, itens: rascunho.itens.filter((_, i) => i !== n) })}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )
              })}
              <div>
                <Button variant="secundario" tamanho="sm" onClick={() => setRascunho({ ...rascunho, itens: [...rascunho.itens, { produtoId: '', doseHa: null }] })}>
                  <Plus /> Adicionar produto
                </Button>
              </div>
            </div>
            {erros.length > 0 && (
              <ul role="alert" className="list-disc pl-4 text-apoio text-classe-muito-baixo">
                {erros.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              <Button onClick={salvarOperacao}>{rascunho.id ? 'Salvar alterações' : 'Salvar operação'}</Button>
              {(rascunho.id || formSujo) && (
                <Button variant="fantasma" onClick={() => semPerderRascunho(limparForm)}>
                  Cancelar
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <h2 className="mb-2 text-destaque font-semibold">Estoque</h2>
      <Card className="mb-6">
        <CardContent className="overflow-x-auto pt-4">
          {resumo.estoque.length === 0 ? (
            <p className="text-apoio text-texto-suave">Sem produtos no plano nem no estoque.</p>
          ) : (
            <table className="w-full min-w-max text-apoio" aria-label="Estoque">
              <thead className="text-left text-texto-suave">
                <tr>
                  <th className="py-1 pr-3 font-medium">Produto</th>
                  <th className="py-1 pr-3 font-medium">Em estoque</th>
                  <th className="py-1 pr-3 font-medium">Planejado</th>
                  <th className="py-1 pr-3 font-medium">Aplicado</th>
                  <th className="py-1 pr-3 font-medium">Saldo hoje</th>
                  <th className="py-1 pr-3 font-medium">Sobra após o plano</th>
                  <th className="py-1 font-medium">Comprar</th>
                </tr>
              </thead>
              <tbody>
                {resumo.estoque.map((e) => (
                  <tr key={e.produto.id} className="border-t border-borda">
                    <td className="py-2 pr-3 font-medium">
                      {e.produto.nome} <span className="font-normal text-texto-suave">{e.produto.classe}</span>
                    </td>
                    <td className="py-2 pr-3">{qtd(e.emEstoque, unidade(e.produto))}</td>
                    <td className="py-2 pr-3">{qtd(e.planejado, unidade(e.produto))}</td>
                    <td className="py-2 pr-3">{qtd(e.aplicado, unidade(e.produto))}</td>
                    <td className="py-2 pr-3">{qtd(e.saldoHoje, unidade(e.produto))}</td>
                    <td className="py-2 pr-3">{qtd(e.disponivelAposPlano, unidade(e.produto))}</td>
                    <td className="py-2">{e.comprar > 0 ? <StatusChip tom="espera">{qtd(e.comprar, unidade(e.produto))}</StatusChip> : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {entradas.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer text-apoio font-medium text-marca-700">Entradas lançadas ({entradas.length})</summary>
              <ul className="mt-2 flex flex-col gap-1 text-apoio" aria-label="Entradas lançadas">
                {[...entradas]
                  .sort((a, b) => b.data.localeCompare(a.data))
                  .map((x) => {
                    const prod = produtos.find((p) => p.id === x.produtoId)
                    return (
                      <li key={x.id} className="flex flex-wrap items-center gap-2">
                        <span>
                          {dataBR(x.data)} · {prod?.nome ?? 'Produto removido'} · {qtd(x.quantidade, prod ? unidade(prod) : 'kg')}
                        </span>
                        {podeEditarEstoque && (
                          <Button variant="fantasma" tamanho="sm" aria-label={`Corrigir entrada de ${prod?.nome ?? 'produto'} em ${dataBR(x.data)}`} onClick={() => setEntrada({ id: x.id, produtoId: x.produtoId, quantidade: x.quantidade })}>
                            <Pencil /> Corrigir
                          </Button>
                        )}
                      </li>
                    )
                  })}
              </ul>
            </details>
          )}
          {(pode('criar', 'estoque', alvo) || (entrada.id && podeEditarEstoque)) && (
            <div role="group" aria-label="Entrada no estoque" className="mt-4 grid grid-cols-[1fr_8rem] items-end gap-2 sm:grid-cols-[1fr_10rem_auto]">
              <CampoSelecao rotulo="Produto que chegou" valor={entrada.produtoId} opcoes={opcoesProduto} aoMudar={(v) => setEntrada({ ...entrada, produtoId: v })} />
              <CampoNumerico
                rotulo="Quantidade"
                unidade={produtos.find((p) => p.id === entrada.produtoId)?.unidade ?? 'kg'}
                valor={entrada.quantidade}
                aoMudar={(v) => setEntrada({ ...entrada, quantidade: v })}
              />
              <Button className="col-span-2 sm:col-span-1" variant="secundario" onClick={lancarEntrada} disabled={!entrada.produtoId || !(entrada.quantidade && entrada.quantidade > 0)}>
                {entrada.id ? (
                  <>
                    <Pencil /> Salvar correção
                  </>
                ) : (
                  <>
                    <Plus /> Lançar entrada
                  </>
                )}
              </Button>
              {entrada.id && (
                <Button className="col-span-2 sm:col-span-1" variant="fantasma" onClick={() => setEntrada({ produtoId: '', quantidade: null })}>
                  Cancelar correção
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {resumo.porTalhao.length > 0 && (
        <>
          <h2 className="mb-2 text-destaque font-semibold">Custo por talhão</h2>
          <Card>
            <CardContent className="overflow-x-auto pt-4">
              <table className="w-full min-w-max text-apoio" aria-label="Custo por talhão">
                <thead className="text-left text-texto-suave">
                  <tr>
                    <th className="py-1 pr-3 font-medium">Talhão</th>
                    <th className="py-1 pr-3 font-medium">Área</th>
                    <th className="py-1 pr-3 font-medium">Custo</th>
                    <th className="py-1 font-medium">R$/ha</th>
                  </tr>
                </thead>
                <tbody>
                  {resumo.porTalhao.map((p) => (
                    <tr key={p.talhao.id} className="border-t border-borda">
                      <td className="py-2 pr-3 font-medium">{p.talhao.nome}</td>
                      <td className="py-2 pr-3">{p.talhao.areaHa.toLocaleString('pt-BR')} ha</td>
                      <td className="py-2 pr-3">{reais(p.custo)}</td>
                      <td className="py-2">{reais(p.custoHa)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-legenda text-texto-suave">Custo dos insumos com preço cadastrado. Mão de obra e máquinas ainda não entram.</p>
            </CardContent>
          </Card>
        </>
      )}
    </>
  )
}

function Resumo({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe?: string }) {
  return (
    <Card>
      <CardContent className="pt-4">
        <p className="text-legenda text-texto-suave">{rotulo}</p>
        <p className="text-destaque font-semibold text-marca-700">{valor}</p>
        {detalhe && <p className="text-legenda text-texto-suave">{detalhe}</p>}
      </CardContent>
    </Card>
  )
}

function CartaoOperacao({
  resumo: o,
  talhoes,
  podeEditar,
  podeAplicar,
  podeCriar,
  podeExcluir,
  aoAplicar,
  aoEditar,
  aoDuplicar,
  aoExcluir,
}: {
  resumo: ResumoOperacao
  talhoes: Talhao[]
  podeEditar: boolean
  podeAplicar: boolean
  podeCriar: boolean
  podeExcluir: boolean
  aoAplicar: (aplicada: boolean) => void
  aoEditar: () => void
  aoDuplicar: () => void
  aoExcluir: () => void
}) {
  const op = o.operacao
  const nomes = talhoes.filter((t) => op.talhaoIds.includes(t.id)).map((t) => t.nome)
  return (
    <Card role="article" aria-label={`${op.nome} · ${dataBR(op.dataSugerida)} · ${nomes.join(', ')}`}>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex flex-wrap items-center gap-2">
              {op.nome}
              {op.aplicadaEm ? <StatusChip tom="resolvido">aplicada em {dataBR(op.aplicadaEm)}</StatusChip> : <StatusChip tom="neutro">planejada</StatusChip>}
              {o.receituario && <Badge variant="alerta">receituário</Badge>}
            </CardTitle>
            <p className="text-apoio text-texto-suave">
              {dataBR(op.dataSugerida)} · {nomes.join(', ')} · {o.area.toLocaleString('pt-BR')} ha{op.percentualArea !== 100 && ` (${op.percentualArea}% da área)`}
            </p>
          </div>
          <p className="text-right">
            <span className="block text-destaque font-semibold">{reais(o.custo)}</span>
            <span className="text-legenda text-texto-suave">{o.area > 0 ? `${reais(o.custo / o.area)}/ha` : ''}</span>
          </p>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="overflow-x-auto">
          <table className="w-full min-w-max text-apoio">
            <thead className="text-left text-texto-suave">
              <tr>
                <th className="py-1 pr-3 font-medium">Produto</th>
                <th className="py-1 pr-3 font-medium">Dose/ha</th>
                <th className="py-1 pr-3 font-medium">Quantidade</th>
                <th className="py-1 pr-3 font-medium">R$/ha</th>
                <th className="py-1 font-medium">R$</th>
              </tr>
            </thead>
            <tbody>
              {o.linhas.map((l) => (
                <tr key={l.produto.id} className="border-t border-borda">
                  <td className="py-2 pr-3">
                    <span className="font-medium">{l.produto.nome}</span> <span className="text-texto-suave">{l.produto.classe}</span>
                  </td>
                  <td className="py-2 pr-3">{qtd(l.doseHa, l.produto.unidade ?? 'kg')}</td>
                  <td className="py-2 pr-3">{qtd(l.quantidade, l.produto.unidade ?? 'kg')}</td>
                  <td className="py-2 pr-3">{reais(l.custoHa)}</td>
                  <td className="py-2">{l.custo === null ? <StatusChip tom="espera">sem preço</StatusChip> : reais(l.custo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <details className="text-apoio">
          <summary className="cursor-pointer font-medium text-marca-700">Ordem de mistura no tanque</summary>
          <OrdemMistura resumo={o} />
        </details>
        <div className="flex flex-wrap gap-2">
          {podeAplicar &&
            (op.aplicadaEm ? (
              <Button variant="fantasma" tamanho="sm" onClick={() => aoAplicar(false)}>
                <RotateCcw /> Desfazer aplicação
              </Button>
            ) : (
              <Button tamanho="sm" onClick={() => aoAplicar(true)}>
                <CheckCircle2 /> Marcar como aplicada
              </Button>
            ))}
          {podeEditar && (
            <Button variant="secundario" tamanho="sm" onClick={aoEditar}>
              <Pencil /> Editar
            </Button>
          )}
          {podeCriar && (
            <Button variant="secundario" tamanho="sm" onClick={aoDuplicar}>
              <Copy /> Duplicar para outros talhões
            </Button>
          )}
          {podeExcluir && (
            <Button variant="fantasma" tamanho="sm" onClick={aoExcluir} aria-label={`Excluir ${op.nome}`}>
              <Trash2 /> Excluir
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

/** Ordem de adição no tanque, pela tabela de formulações da planilha do Salmo. */
export function OrdemMistura({ resumo }: { resumo: ResumoOperacao }) {
  return (
    <ol className="mt-2 list-decimal pl-5" aria-label="Ordem de mistura">
      <li>Água: 70% da capacidade do tanque</li>
      {resumo.ordemMistura.map((m) => (
        <li key={m.produto.id}>
          {m.produto.nome} <span className="text-texto-suave">({m.grupo ? m.grupo.nome : 'grupo não definido: informe a formulação no cadastro'})</span>
        </li>
      ))}
      <li>Água: completar o tanque</li>
    </ol>
  )
}
