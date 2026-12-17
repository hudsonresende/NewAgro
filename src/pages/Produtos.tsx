import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Permitido, useSessao } from '@/auth/sessao'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoNumerico, CampoSelecao, CampoTexto } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import type { Produto } from '@/domain/types'

const NOMES: Record<string, string> = { N: 'N', P2O5: 'P₂O₅', K2O: 'K₂O', Ca: 'Ca', Mg: 'Mg', S: 'S', B: 'B', Zn: 'Zn' }

export function validarProduto(p: { nome: string; tipo: Produto['tipo']; N: number | null; P2O5: number | null; K2O: number | null; prnt: number | null }): string[] {
  const e: string[] = []
  if (p.nome.trim().length < 2) e.push('Informe o nome do produto.')
  for (const k of ['N', 'P2O5', 'K2O'] as const) {
    const v = p[k]
    if (v !== null && !(v > 0 && v <= 100)) e.push(`Garantia de ${NOMES[k]} deve estar entre 0 e 100%.`)
  }
  if (p.tipo === 'adubo' && p.N === null && p.P2O5 === null && p.K2O === null) e.push('Informe ao menos uma garantia (N, P₂O₅ ou K₂O).')
  if (p.tipo === 'corretivo' && !(p.prnt && p.prnt > 0 && p.prnt <= 200)) e.push('Informe o PRNT do corretivo.')
  return e
}

export function Produtos() {
  const { empresa } = useSessao()
  const [versao, setVersao] = useState(0)
  const { dados: produtos = [] } = useConsulta(() => repositorio.listarProdutos(empresa.id), [empresa.id, versao])
  const [f, setF] = useState({ nome: '', tipo: 'adubo' as Produto['tipo'], N: null as number | null, P2O5: null as number | null, K2O: null as number | null, prnt: null as number | null })
  const [erros, setErros] = useState<string[]>([])

  async function salvar() {
    const e = validarProduto(f)
    setErros(e)
    if (e.length) return
    const garantias: Produto['garantias'] = {}
    if (f.N !== null) garantias.N = f.N
    if (f.P2O5 !== null) garantias.P2O5 = f.P2O5
    if (f.K2O !== null) garantias.K2O = f.K2O
    await repositorio.salvarProduto({ id: crypto.randomUUID(), empresaId: empresa.id, nome: f.nome.trim(), tipo: f.tipo, garantias, prnt: f.prnt ?? undefined })
    setF({ nome: '', tipo: 'adubo', N: null, P2O5: null, K2O: null, prnt: null })
    setVersao(versao + 1)
  }

  return (
    <>
      <PageHeader titulo="Produtos" descricao="Adubos e corretivos usados para converter a dose em produto. Confira as garantias no rótulo." />
      <Card className="mb-4 divide-y divide-borda">
        {produtos.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div>
              <p className="font-medium">{p.nome}</p>
              <p className="text-sm text-texto-suave">
                {Object.entries(p.garantias)
                  .map(([k, v]) => `${v}% ${NOMES[k] ?? k}`)
                  .join(' · ')}
                {p.prnt ? ` · PRNT ${p.prnt}%` : ''}
              </p>
            </div>
            {p.empresaId === null ? <Badge>plataforma</Badge> : <Badge variant="terra">da empresa</Badge>}
          </div>
        ))}
      </Card>

      <Permitido acao="criar" recurso="produto">
        <Card>
          <CardHeader>
            <CardTitle>Novo produto</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 md:grid-cols-6">
            <CampoTexto className="col-span-2" rotulo="Nome" valor={f.nome} aoMudar={(v) => setF({ ...f, nome: v })} />
            <CampoSelecao
              rotulo="Tipo"
              valor={f.tipo}
              opcoes={[
                ['adubo', 'Adubo'],
                ['corretivo', 'Corretivo'],
                ['gesso', 'Gesso'],
              ]}
              aoMudar={(v) => setF({ ...f, tipo: v as Produto['tipo'] })}
            />
            <CampoNumerico rotulo="N" unidade="%" valor={f.N} aoMudar={(v) => setF({ ...f, N: v })} />
            <CampoNumerico rotulo="P₂O₅" unidade="%" valor={f.P2O5} aoMudar={(v) => setF({ ...f, P2O5: v })} />
            <CampoNumerico rotulo="K₂O" unidade="%" valor={f.K2O} aoMudar={(v) => setF({ ...f, K2O: v })} />
            {f.tipo === 'corretivo' && <CampoNumerico rotulo="PRNT" unidade="%" valor={f.prnt} aoMudar={(v) => setF({ ...f, prnt: v })} />}
            <div className="col-span-2 flex items-end md:col-span-6">
              <Button onClick={salvar}>
                <Plus /> Adicionar produto
              </Button>
            </div>
            {erros.length > 0 && (
              <ul role="alert" className="col-span-2 list-disc pl-4 text-sm text-classe-muito-baixo md:col-span-6">
                {erros.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </Permitido>
    </>
  )
}
