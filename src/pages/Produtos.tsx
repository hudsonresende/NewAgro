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
import { CLASSES_INSUMO, GRUPOS_MISTURA, exigeReceituario, reais } from '@/engine/planoSafra'

const NOMES: Record<string, string> = { N: 'N', P2O5: 'P₂O₅', K2O: 'K₂O', Ca: 'Ca', Mg: 'Mg', S: 'S', B: 'B', Cu: 'Cu', Mn: 'Mn', Zn: 'Zn' }
const GARANTIAS = ['N', 'P2O5', 'K2O', 'B', 'Cu', 'Mn', 'Zn'] as const
type ChaveGarantia = (typeof GARANTIAS)[number]
type FormProduto = {
  nome: string
  tipo: Produto['tipo']
  prnt: number | null
  classe?: string
  ingredienteAtivo?: string
  unidade?: 'kg' | 'L'
  formulacao?: string
  dosePadraoHa?: number | null
  precoUnitario?: number | null
} & Partial<Record<ChaveGarantia, number | null>>
const VAZIO: FormProduto = { nome: '', tipo: 'adubo', prnt: null }
const SIGLAS = GRUPOS_MISTURA.flatMap((g) => g.siglas)

export function validarProduto(p: FormProduto): string[] {
  const e: string[] = []
  if (p.nome.trim().length < 2) e.push('Informe o nome do produto.')
  for (const k of GARANTIAS) {
    const v = p[k] ?? null
    if (v !== null && !(v > 0 && v <= 100)) e.push(`Garantia de ${NOMES[k]} deve estar entre 0 e 100%.`)
  }
  if (p.tipo === 'adubo' && GARANTIAS.every((k) => (p[k] ?? null) === null)) e.push('Informe ao menos uma garantia (N, P₂O₅, K₂O ou micronutriente).')
  if (p.tipo === 'corretivo' && !(p.prnt && p.prnt > 0 && p.prnt <= 200)) e.push('Informe o PRNT do corretivo.')
  if (p.tipo === 'insumo' && !p.classe) e.push('Informe a classe do insumo.')
  if ((p.dosePadraoHa ?? null) !== null && !(p.dosePadraoHa! > 0)) e.push('A dose por hectare deve ser maior que zero.')
  if ((p.precoUnitario ?? null) !== null && !(p.precoUnitario! >= 0)) e.push('O preço não pode ser negativo.')
  return e
}

export function Produtos() {
  const { empresa } = useSessao()
  const [versao, setVersao] = useState(0)
  const { dados: produtos = [] } = useConsulta(() => repositorio.listarProdutos(empresa.id), [empresa.id, versao])
  const [f, setF] = useState<FormProduto>(VAZIO)
  const [erros, setErros] = useState<string[]>([])

  async function salvar() {
    const e = validarProduto(f)
    setErros(e)
    if (e.length) return
    const garantias: Produto['garantias'] = {}
    for (const k of GARANTIAS) {
      const v = f[k] ?? null
      if (v !== null) garantias[k] = v
    }
    await repositorio.salvarProduto({
      id: crypto.randomUUID(),
      empresaId: empresa.id,
      nome: f.nome.trim(),
      tipo: f.tipo,
      garantias,
      prnt: f.prnt ?? undefined,
      classe: f.tipo === 'insumo' ? f.classe : undefined,
      ingredienteAtivo: f.ingredienteAtivo?.trim() || undefined,
      unidade: f.unidade ?? (f.tipo === 'insumo' ? 'L' : 'kg'),
      formulacao: f.formulacao || undefined,
      dosePadraoHa: f.dosePadraoHa ?? undefined,
      precoUnitario: f.precoUnitario ?? undefined,
    })
    setF(VAZIO)
    setVersao(versao + 1)
  }

  return (
    <>
      <PageHeader titulo="Produtos" descricao="Adubos, corretivos e insumos do plano da safra. Confira garantias, dose e preço no rótulo e na nota." />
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
                {p.classe && `${p.classe}${p.ingredienteAtivo ? ` · ${p.ingredienteAtivo}` : ''}${p.formulacao ? ` · ${p.formulacao}` : ''}`}
                {p.dosePadraoHa !== undefined && ` · ${p.dosePadraoHa.toLocaleString('pt-BR')} ${p.unidade ?? 'kg'}/ha`}
                {p.precoUnitario !== undefined && ` · ${reais(p.precoUnitario)}/${p.unidade ?? 'kg'}`}
              </p>
            </div>
            <div className="flex gap-1">
              {exigeReceituario(p) && <Badge variant="alerta">receituário</Badge>}
              {p.empresaId === null ? <Badge>plataforma</Badge> : <Badge variant="terra">da empresa</Badge>}
            </div>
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
                ['insumo', 'Insumo (defensivo, foliar, adjuvante…)'],
              ]}
              aoMudar={(v) => setF({ ...f, tipo: v as Produto['tipo'] })}
            />
            {f.tipo === 'insumo' ? (
              <>
                <CampoSelecao rotulo="Classe" valor={f.classe ?? ''} opcoes={[['', 'Escolher…'], ...CLASSES_INSUMO.map((c) => [c, c] as [string, string])]} aoMudar={(v) => setF({ ...f, classe: v || undefined })} />
                <CampoTexto className="col-span-2" rotulo="Ingrediente ativo" valor={f.ingredienteAtivo ?? ''} aoMudar={(v) => setF({ ...f, ingredienteAtivo: v })} />
                <CampoSelecao rotulo="Formulação" valor={f.formulacao ?? ''} opcoes={[['', 'Sem / não sei'], ...SIGLAS.map((s) => [s, s] as [string, string])]} aoMudar={(v) => setF({ ...f, formulacao: v || undefined })} />
              </>
            ) : (
              GARANTIAS.map((k) => <CampoNumerico key={k} rotulo={NOMES[k]} unidade="%" valor={f[k] ?? null} aoMudar={(v) => setF({ ...f, [k]: v })} />)
            )}
            <CampoSelecao
              rotulo="Unidade"
              valor={f.unidade ?? (f.tipo === 'insumo' ? 'L' : 'kg')}
              opcoes={[
                ['kg', 'kg'],
                ['L', 'L'],
              ]}
              aoMudar={(v) => setF({ ...f, unidade: v as 'kg' | 'L' })}
            />
            <CampoNumerico rotulo="Dose usual" unidade={`${f.unidade ?? (f.tipo === 'insumo' ? 'L' : 'kg')}/ha`} valor={f.dosePadraoHa ?? null} aoMudar={(v) => setF({ ...f, dosePadraoHa: v })} />
            <CampoNumerico rotulo="Preço médio" unidade={`R$/${f.unidade ?? (f.tipo === 'insumo' ? 'L' : 'kg')}`} valor={f.precoUnitario ?? null} aoMudar={(v) => setF({ ...f, precoUnitario: v })} />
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
