import { Plus, Trash2 } from 'lucide-react'
import { AConferir, Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoMarcar, CampoNumerico, CampoSelecao, CampoTexto } from '@/components/ui/input'
import { adicionarFaixa, mudarCorte, removerFaixa } from '@/engine/interpretacao'
import { CLASSES, ROTULO_CLASSE, type Classe, type Interpretacao } from '@/engine/tipos'

const OPCOES_CLASSE = CLASSES.map((c) => [c, ROTULO_CLASSE[c]] as [string, string])

function proximaClasse(i: Interpretacao): Classe {
  const ultima = i.faixas[i.faixas.length - 1]?.classe
  if (!ultima) return 'baixo'
  return CLASSES[Math.min(CLASSES.indexOf(ultima) + 1, CLASSES.length - 1)]
}

/** Edita as faixas de interpretação do solo de um método. Cada corte é o fim de uma faixa e o início da próxima. */
export function EditorInterpretacao({ itens, aoMudar }: { itens: Interpretacao[]; aoMudar: (indice: number, f: (i: Interpretacao) => void) => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Interpretação do solo (0–20 cm)</CardTitle>
        <CardDescription>Cada faixa vai de onde a anterior termina até o valor informado. Sem faixa cadastrada, o app mostra só o valor, sem classe.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {itens.map((it, ii) => (
          <section key={it.variavel} aria-label={`Faixas de ${it.nome}`} className="flex flex-col gap-2 rounded-lg border border-borda p-3">
            <h3 className="flex flex-wrap items-center gap-2 font-medium">
              {it.nome} <span className="text-apoio font-normal text-texto-suave">({it.unidade})</span>
              {it.aConferir && <AConferir motivo={it.observacao} />}
            </h3>
            {it.faixas.length === 0 && <p className="text-apoio text-texto-suave">Nenhuma faixa cadastrada.</p>}
            {it.faixas.map((f, k) => {
              const ultima = k === it.faixas.length - 1
              return (
                <div key={k} className="flex flex-wrap items-end gap-2">
                  <CampoSelecao className="w-36" rotulo={`Faixa ${k + 1}`} valor={f.classe} opcoes={OPCOES_CLASSE} aoMudar={(v) => aoMudar(ii, (c) => (c.faixas[k].classe = v as Classe))} />
                  {ultima ? (
                    <span className="pb-2 text-apoio text-texto-suave">{f.min === null ? 'qualquer valor' : `a partir de ${f.min}`}</span>
                  ) : (
                    <>
                      <span className="pb-2 text-apoio text-texto-suave">{f.min === null ? 'abaixo de' : `de ${f.min} até abaixo de`}</span>
                      <CampoNumerico className="w-24" rotulo={<span className="sr-only">{`${it.nome}: fim da faixa ${k + 1}`}</span>} valor={f.max} aoMudar={(v) => aoMudar(ii, (c) => mudarCorte(c, k, v))} placeholder="?" />
                    </>
                  )}
                  <Button variant="fantasma" tamanho="sm" className="mb-1" aria-label={`Remover faixa ${k + 1} de ${it.nome}`} onClick={() => aoMudar(ii, (c) => removerFaixa(c, k))}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              )
            })}
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secundario" tamanho="sm" onClick={() => aoMudar(ii, (c) => adicionarFaixa(c, proximaClasse(c)))}>
                <Plus className="size-4" /> Faixa de {it.nome}
              </Button>
              <CampoMarcar rotulo="A conferir" marcado={!!it.aConferir} aoMudar={(v) => aoMudar(ii, (c) => (c.aConferir = v))} />
            </div>
            {it.faixas.length > 0 && <CampoTexto rotulo={`Fonte das faixas de ${it.nome}`} valor={it.fonte} aoMudar={(v) => aoMudar(ii, (c) => (c.fonte = v))} />}
          </section>
        ))}
      </CardContent>
    </Card>
  )
}

/** Versão só leitura: uma linha por variável com as faixas em cores. */
export function ResumoInterpretacao({ itens }: { itens: Interpretacao[] }) {
  return (
    <div>
      <h3 className="mb-1 font-medium">Interpretação do solo (0–20 cm)</h3>
      <ul className="flex flex-col gap-2 text-apoio">
        {itens.map((it) => (
          <li key={it.variavel} className="grid grid-cols-[7.5rem_1fr] items-start gap-2 lg:grid-cols-[11rem_1fr]">
            <span>{it.nome}</span>
            <span className="flex flex-wrap items-center gap-1.5">
              {it.faixas.length === 0 ? (
                <span className="text-texto-suave">sem faixa cadastrada</span>
              ) : (
                it.faixas.map((f, k) => (
                  <Badge key={k} variant={f.classe}>
                    {ROTULO_CLASSE[f.classe]} {f.min === null ? `< ${f.max ?? '∞'}` : f.max === null ? `≥ ${f.min}` : `${f.min}–${f.max}`}
                  </Badge>
                ))
              )}
              {it.aConferir && <AConferir motivo={it.observacao} />}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
