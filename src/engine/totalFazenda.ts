import type { Recomendacao, Talhao } from '@/domain/types'

export interface ParcelaTotal {
  talhaoId: string
  talhaoNome: string
  quantidade: number
}

export interface LinhaTotal {
  /** produtoId, ou 'calcario' / 'gesso'. */
  chave: string
  nome: string
  /** kg para produtos; t para calcário e gesso. */
  unidade: 'kg' | 't'
  total: number
  porTalhao: ParcelaTotal[]
}

export interface TotalFazenda {
  safra: string
  linhas: LinhaTotal[]
  /** Talhões sem recomendação na safra: o total não está completo. */
  semRecomendacao: Talhao[]
  /** Recomendação usada em cada talhão (a mais recente da safra). */
  usadas: Recomendacao[]
}

const arred = (v: number, casas: number) => Math.round(v * 10 ** casas) / 10 ** casas

/** A recomendação mais recente de cada talhão na safra. */
export function ultimasDaSafra(recomendacoes: Recomendacao[], safra: string): Map<string, Recomendacao> {
  const m = new Map<string, Recomendacao>()
  for (const r of recomendacoes) {
    if (r.resultado.safra !== safra) continue
    const atual = m.get(r.talhaoId)
    if (!atual || r.criadoEm > atual.criadoEm) m.set(r.talhaoId, r)
  }
  return m
}

/**
 * Soma o que comprar na safra para uma fazenda: produtos (kg) e corretivos (t),
 * a partir da recomendação mais recente de cada talhão. É só soma; nenhum número novo.
 */
export function totalDaFazenda(talhoes: Talhao[], recomendacoes: Recomendacao[], safra: string): TotalFazenda {
  const ultimas = ultimasDaSafra(recomendacoes, safra)
  const linhas = new Map<string, LinhaTotal>()
  const somar = (chave: string, nome: string, unidade: 'kg' | 't', t: Talhao, quantidade: number) => {
    if (!(quantidade > 0)) return
    const l = linhas.get(chave) ?? { chave, nome, unidade, total: 0, porTalhao: [] }
    l.total += quantidade
    l.porTalhao.push({ talhaoId: t.id, talhaoNome: t.nome, quantidade })
    linhas.set(chave, l)
  }

  for (const t of talhoes) {
    const r = ultimas.get(t.id)
    if (!r) continue
    const area = r.resultado.areaHa ?? t.areaHa
    for (const item of r.resultado.itens) {
      if (item.id === 'calagem' && item.dose) somar('calcario', 'Calcário', 't', t, arred(item.dose * area, 2))
      else if (item.id === 'gessagem' && item.dose) somar('gesso', 'Gesso agrícola', 't', t, arred(item.dose * area, 2))
      else if (item.produto) somar(item.produto.produtoId, item.produto.nome, 'kg', t, item.produto.kgTotal)
    }
  }

  const ordem = (l: LinhaTotal) => (l.unidade === 't' ? 0 : 1)
  return {
    safra,
    linhas: [...linhas.values()].map((l) => ({ ...l, total: arred(l.total, l.unidade === 't' ? 2 : 0) })).sort((a, b) => ordem(a) - ordem(b) || a.nome.localeCompare(b.nome, 'pt-BR')),
    semRecomendacao: talhoes.filter((t) => !ultimas.has(t.id)),
    usadas: [...ultimas.values()],
  }
}
