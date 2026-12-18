/**
 * Peças do plano da safra: cartão da operação (planejado × aplicado), editor de produtos com o estoque ao lado,
 * escolha de talhões e a folha "Registrar aplicação" (jornada, ajustes 5 e 6).
 */
import { CheckCircle2, Copy, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoMarcar, CampoNumerico, CampoSelecao, CampoTexto } from '@/components/ui/input'
import { Folha } from '@/components/ui/folha'
import { StatusChip } from '@/components/ui/status-chip'
import { ROTULO_FASE, type ExecucaoOperacao, type Produto, type Talhao } from '@/domain/types'
import { reais, validarOperacao, type LinhaEstoque, type ResumoOperacao, type VersaoOperacao } from '@/engine/planoSafra'
import { dataBR, qtd } from '@/lib/utils'

export type ItemRascunho = { produtoId: string; doseHa: number | null }

const unidade = (p?: Produto) => p?.unidade ?? 'kg'

/** Produtos da calda: produto, dose e, ao lado, quanto o produtor tem no galpão. */
export function EditorItens({
  itens,
  aoMudar,
  produtos,
  estoque,
}: {
  itens: ItemRascunho[]
  aoMudar: (itens: ItemRascunho[]) => void
  produtos: Produto[]
  estoque: LinhaEstoque[]
}) {
  const opcoes: [string, string][] = [['', 'Escolher produto…'], ...produtos.map((p) => [p.id, `${p.nome}${p.classe ? ` (${p.classe})` : ''}`] as [string, string])]
  const trocar = (n: number, item: ItemRascunho) => aoMudar(itens.map((x, i) => (i === n ? item : x)))
  return (
    <div className="flex flex-col gap-2">
      <p className="text-legenda font-medium text-texto-suave">Produtos da calda</p>
      {itens.map((item, n) => {
        const p = produtos.find((x) => x.id === item.produtoId)
        const e = estoque.find((x) => x.produto.id === item.produtoId)
        return (
          <div key={n} role="group" aria-label={`Produto ${n + 1}`} className="flex flex-col gap-1">
            <div className="grid grid-cols-[minmax(0,1fr)_8rem_auto] items-end gap-2">
              <CampoSelecao
                rotulo="Produto"
                valor={item.produtoId}
                opcoes={opcoes}
                aoMudar={(id) => trocar(n, { produtoId: id, doseHa: item.doseHa ?? produtos.find((x) => x.id === id)?.dosePadraoHa ?? null })}
              />
              <CampoNumerico rotulo="Dose" unidade={`${unidade(p)}/ha`} valor={item.doseHa} aoMudar={(v) => trocar(n, { ...item, doseHa: v })} />
              <Button variant="fantasma" tamanho="sm" aria-label={`Tirar produto ${n + 1}`} onClick={() => aoMudar(itens.filter((_, i) => i !== n))}>
                <Trash2 className="size-4" />
              </Button>
            </div>
            {p && (
              <p className="text-legenda text-texto-suave" aria-label={`Estoque de ${p.nome}`}>
                {e && e.disponivel > 0 ? (
                  <>
                    No galpão: <strong className="text-texto">{qtd(e.disponivel, unidade(p))}</strong>
                    {e.previsto > 0 && ` · previsto no plano: ${qtd(e.previsto, unidade(p))}`}
                  </>
                ) : (
                  <StatusChip tom="espera">sem estoque</StatusChip>
                )}
              </p>
            )}
          </div>
        )
      })}
      <div>
        <Button variant="secundario" tamanho="sm" onClick={() => aoMudar([...itens, { produtoId: '', doseHa: null }])}>
          <Plus /> Adicionar produto
        </Button>
      </div>
    </div>
  )
}

/** Talhões da operação, com atalho "Todos em produção / esqueletada". */
export function EscolhaTalhoes({ talhoes, selecionados, aoMudar }: { talhoes: Talhao[]; selecionados: string[]; aoMudar: (ids: string[]) => void }) {
  const fases = [...new Set(talhoes.map((t) => t.fase))]
  return (
    <fieldset>
      <legend className="mb-1 text-legenda font-medium text-texto-suave">Talhões</legend>
      <div className="mb-2 flex flex-wrap gap-2">
        {fases.map((f) => (
          <Button key={f} variant="secundario" tamanho="sm" onClick={() => aoMudar(talhoes.filter((t) => t.fase === f).map((t) => t.id))}>
            Todos em {ROTULO_FASE[f].toLowerCase()}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
        {talhoes.map((t) => (
          <CampoMarcar
            key={t.id}
            rotulo={`${t.nome} (${t.areaHa.toLocaleString('pt-BR')} ha · ${ROTULO_FASE[t.fase]})`}
            marcado={selecionados.includes(t.id)}
            aoMudar={(v) => aoMudar(v ? [...selecionados, t.id] : selecionados.filter((x) => x !== t.id))}
          />
        ))}
      </div>
    </fieldset>
  )
}

const hoje = () => new Date().toISOString().slice(0, 10)

/**
 * "Registrar aplicação": abre o que foi planejado já preenchido para confirmar ou ajustar data, talhões,
 * % da área, produtos e doses. O planejado não muda; o que for diferente fica guardado à parte.
 */
export function FolhaAplicacao({
  resumo,
  talhoes,
  produtos,
  estoque,
  aoSalvar,
  aoFechar,
}: {
  resumo: ResumoOperacao
  talhoes: Talhao[]
  produtos: Produto[]
  estoque: LinhaEstoque[]
  aoSalvar: (aplicadaEm: string, realizado: ExecucaoOperacao | undefined) => void
  aoFechar: () => void
}) {
  const op = resumo.operacao
  const base = op.realizado ?? op
  const [data, setData] = useState(op.aplicadaEm ?? (op.dataSugerida <= hoje() ? hoje() : op.dataSugerida))
  const [talhaoIds, setTalhaoIds] = useState(base.talhaoIds)
  const [percentual, setPercentual] = useState<number | null>(base.percentualArea)
  const [itens, setItens] = useState<ItemRascunho[]>(base.itens.map((i) => ({ ...i })))
  const [observacao, setObservacao] = useState(op.realizado?.observacao ?? '')
  const [erros, setErros] = useState<string[]>([])

  function salvar() {
    const e = validarOperacao({ nome: op.nome, dataSugerida: data, percentualArea: percentual, talhaoIds, itens }).map((x) => x.replace('a data sugerida', 'a data da aplicação'))
    setErros(e)
    if (e.length) return
    const realizado: ExecucaoOperacao = {
      talhaoIds,
      percentualArea: percentual!,
      itens: itens.filter((i) => i.produtoId).map((i) => ({ produtoId: i.produtoId, doseHa: i.doseHa! })),
      ...(observacao.trim() ? { observacao: observacao.trim() } : {}),
    }
    const igual =
      !realizado.observacao &&
      realizado.percentualArea === op.percentualArea &&
      [...realizado.talhaoIds].sort().join() === [...op.talhaoIds].sort().join() &&
      JSON.stringify(realizado.itens) === JSON.stringify(op.itens)
    aoSalvar(data, igual ? undefined : realizado)
  }

  return (
    <Folha aberta aoFechar={aoFechar} titulo={`Registrar aplicação: ${op.nome}`}>
      <div className="flex flex-col gap-3 p-5">
        <p className="text-apoio text-texto-suave">Confira o que foi feito. Se mudou produto, dose ou área, ajuste aqui: o planejado continua guardado para comparar.</p>
        <div className="grid grid-cols-2 gap-3">
          <CampoTexto rotulo="Data da aplicação" type="date" valor={data} aoMudar={setData} />
          <CampoNumerico rotulo="% da área" unidade="%" valor={percentual} aoMudar={setPercentual} />
        </div>
        <EscolhaTalhoes talhoes={talhoes} selecionados={talhaoIds} aoMudar={setTalhaoIds} />
        <EditorItens itens={itens} aoMudar={setItens} produtos={produtos} estoque={estoque} />
        <CampoTexto rotulo="Observação (opcional)" valor={observacao} aoMudar={setObservacao} placeholder="Ex.: trocou o fungicida por falta na revenda" />
        {erros.length > 0 && (
          <ul role="alert" className="list-disc pl-4 text-apoio text-classe-muito-baixo">
            {erros.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="fantasma" onClick={aoFechar}>
            Cancelar
          </Button>
          <Button onClick={salvar}>
            <CheckCircle2 /> Confirmar aplicação
          </Button>
        </div>
      </div>
    </Folha>
  )
}

function TabelaItens({ versao, rotulo }: { versao: VersaoOperacao; rotulo: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max text-apoio" aria-label={rotulo}>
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
          {versao.linhas.map((l) => (
            <tr key={l.produto.id} className="border-t border-borda">
              <td className="py-2 pr-3">
                <span className="font-medium">{l.produto.nome}</span> <span className="text-texto-suave">{l.produto.classe}</span>
              </td>
              <td className="py-2 pr-3">{qtd(l.doseHa, unidade(l.produto))}</td>
              <td className="py-2 pr-3">{qtd(l.quantidade, unidade(l.produto))}</td>
              <td className="py-2 pr-3">{reais(l.custoHa)}</td>
              <td className="py-2">{l.custo === null ? <StatusChip tom="espera">sem preço</StatusChip> : reais(l.custo)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function CartaoOperacao({
  resumo: o,
  talhoes,
  podeEditar,
  podeAplicar,
  podeCriar,
  podeExcluir,
  aoAplicar,
  aoDesfazer,
  aoEditar,
  aoDuplicar,
  aoExcluir,
}: {
  resumo: ResumoOperacao
  talhoes: Talhao[]
  podeEditar: boolean
  /** Lançar o que foi aplicado é separado de planejar: o assistente lança, mas não planeja. */
  podeAplicar: boolean
  podeCriar: boolean
  podeExcluir: boolean
  aoAplicar: () => void
  aoDesfazer: () => void
  aoEditar: () => void
  aoDuplicar: () => void
  aoExcluir: () => void
}) {
  const op = o.operacao
  const v = o.efetiva
  const nomes = (ids: string[]) => talhoes.filter((t) => ids.includes(t.id)).map((t) => t.nome)
  const mudou = o.diferencas.length > 0
  return (
    <Card role="article" aria-label={`${op.nome} · ${dataBR(op.dataSugerida)} · ${nomes(op.talhaoIds).join(', ')}`}>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex flex-wrap items-center gap-2">
              {op.nome}
              {op.aplicadaEm ? <StatusChip tom="resolvido">aplicada em {dataBR(op.aplicadaEm)}</StatusChip> : <StatusChip tom="neutro">planejada</StatusChip>}
              {mudou && <StatusChip tom="espera">diferente do planejado</StatusChip>}
              {o.receituario && <Badge variant="alerta">receituário</Badge>}
            </CardTitle>
            <p className="text-apoio text-texto-suave">
              {dataBR(op.dataSugerida)} · {nomes(v.talhaoIds).join(', ')} · {v.area.toLocaleString('pt-BR')} ha{v.percentualArea !== 100 && ` (${v.percentualArea}% da área)`}
            </p>
          </div>
          <p className="text-right">
            <span className="block text-destaque font-semibold">{reais(v.custo)}</span>
            <span className="text-legenda text-texto-suave">{v.area > 0 ? `${reais(v.custo / v.area)}/ha` : ''}</span>
          </p>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {mudou && (
          <div role="note" aria-label="Diferenças do planejado" className="rounded-lg border border-alerta bg-alerta-fundo p-3 text-apoio">
            <p className="font-medium">O que mudou do planejado ({reais(o.custo)} planejados)</p>
            <ul className="mt-1 list-disc pl-5">
              {o.diferencas.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
            {op.realizado?.observacao && <p className="mt-1 text-texto-suave">Obs.: {op.realizado.observacao}</p>}
          </div>
        )}
        <TabelaItens versao={v} rotulo={o.aplicado ? 'Aplicado' : 'Planejado'} />
        {mudou && (
          <details className="text-apoio">
            <summary className="cursor-pointer font-medium text-marca-700">Ver o planejado</summary>
            <p className="mt-2 text-texto-suave">
              {nomes(op.talhaoIds).join(', ')} · {o.area.toLocaleString('pt-BR')} ha{op.percentualArea !== 100 && ` (${op.percentualArea}% da área)`}
            </p>
            <TabelaItens versao={o} rotulo="Planejado" />
          </details>
        )}
        <details className="text-apoio">
          <summary className="cursor-pointer font-medium text-marca-700">Ordem de mistura no tanque</summary>
          <OrdemMistura resumo={o} />
        </details>
        <div className="flex flex-wrap gap-2">
          {podeAplicar &&
            (op.aplicadaEm ? (
              <>
                <Button variant="secundario" tamanho="sm" onClick={aoAplicar}>
                  <Pencil /> Ajustar aplicação
                </Button>
                <Button variant="fantasma" tamanho="sm" onClick={aoDesfazer}>
                  <RotateCcw /> Desfazer aplicação
                </Button>
              </>
            ) : (
              <Button tamanho="sm" onClick={aoAplicar}>
                <CheckCircle2 /> Registrar aplicação
              </Button>
            ))}
          {podeEditar && (
            <Button variant="secundario" tamanho="sm" onClick={aoEditar}>
              <Pencil /> Editar o planejado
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
