/**
 * Recomendação pela média das amostras de uma propriedade, como a planilha "Recomendação de adubações"
 * do Salmo faz: o calcário é a média das necessidades de cada amostra, e os nutrientes saem do teor médio
 * do laudo (média simples das amostras, ignorando campos vazios). Uma dose única para todos os talhões.
 * Nenhum número agronômico novo: só média e o mesmo motor.
 */
import type { AnaliseSolo, CamadaSolo, Produto, Talhao } from '@/domain/types'
import { gerarRecomendacao, type ItemRecomendacao, type ParametrosRecomendacao, type ResultadoRecomendacao } from './recomendacao'
import type { ConfigMetodo, Passo } from './tipos'

export interface AmostraTalhao {
  talhao: Talhao
  analise: AnaliseSolo
}

export interface RecomendacaoPropriedade {
  /** Laudo médio usado para os nutrientes. */
  analiseMedia: AnaliseSolo
  /** Resultado para a área somada (o que a tela mostra). */
  resultado: ResultadoRecomendacao
  /** Resultado aplicado a cada talhão (mesmas doses por hectare, área e plantas do talhão). */
  porTalhao: { talhao: Talhao; analise: AnaliseSolo; resultado: ResultadoRecomendacao }[]
  /** Laudos com extratores de P diferentes não podem ser combinados. */
  extratoresMisturados: boolean
}

const arred = (v: number, casas = 2) => Math.round(v * 10 ** casas) / 10 ** casas

function mediaCamada(camadas: CamadaSolo[]): CamadaSolo {
  const chaves = new Set(camadas.flatMap((c) => Object.keys(c))) as Set<keyof CamadaSolo>
  const m: Record<string, number | null> = {}
  for (const k of chaves) {
    const v = camadas.map((c) => c[k]).filter((x): x is number => typeof x === 'number' && !Number.isNaN(x))
    m[k] = v.length ? arred(v.reduce((a, b) => a + b, 0) / v.length, 6) : null
  }
  return m as unknown as CamadaSolo
}

/** Média simples de cada valor do laudo entre as amostras (campo vazio fica de fora, como a média do Excel). */
export function mediaDasAnalises(analises: AnaliseSolo[]): AnaliseSolo {
  const a0 = analises[0]
  return {
    ...a0,
    id: `media:${analises.map((a) => a.id).join('+')}`,
    talhaoId: '',
    camada0a20: mediaCamada(analises.map((a) => a.camada0a20)),
    camada20a40: mediaCamada(analises.map((a) => a.camada20a40)),
  }
}

export function recomendacaoDaPropriedade(
  metodo: ConfigMetodo,
  amostras: AmostraTalhao[],
  params: ParametrosRecomendacao,
  produtos: Produto[],
): RecomendacaoPropriedade {
  if (amostras.length === 0) throw new Error('Sem amostras para a média.')
  const extratores = new Set(amostras.map((a) => a.analise.extratorP ?? 'mehlich1'))
  const analiseMedia = mediaDasAnalises(amostras.map((a) => a.analise))

  // Calcário: média das necessidades de cada amostra (cada uma com a sua CTC e o seu V% alvo).
  const ncs = amostras.map((a) => ({ a, nc: gerarRecomendacao(metodo, a.analise, a.talhao, params, produtos).itens.find((i) => i.id === 'calagem')!.dose }))
  const validas = ncs.filter((x) => x.nc !== null)
  const media = validas.length ? arred(validas.reduce((s, x) => s + x.nc!, 0) / validas.length) : null
  const passos: Passo[] = ncs.map(({ a, nc }) => ({
    id: `nc-${a.talhao.id}`,
    titulo: `Calcário pela amostra de ${a.talhao.nome}`,
    formula: 'NC = T × (V₂ − V₁) ÷ 100 (da amostra)',
    entradas: {},
    resultado: nc,
    unidade: 't/ha',
    explicacao: nc === null ? 'Faltam dados nesta amostra; ela fica de fora da média.' : 'Necessidade de calcário calculada só com o laudo desta amostra.',
    fonte: metodo.fonte,
    aConferir: !!metodo.calagem.aConferir,
  }))
  passos.push({
    id: 'nc-media',
    titulo: 'Calcário da propriedade (média das amostras)',
    formula: `NC = (${validas.map((x) => x.nc!.toLocaleString('pt-BR')).join(' + ')}) ÷ ${validas.length}`,
    entradas: Object.fromEntries(validas.map((x) => [x.a.talhao.nome, x.nc])),
    resultado: media,
    unidade: 't/ha',
    explicacao: 'Como na planilha: uma dose única de calcário para a propriedade, a média do que cada amostra pede.',
    fonte: metodo.fonte,
    aConferir: !!metodo.calagem.aConferir,
  })
  const itemCalagem = (base: ItemRecomendacao): ItemRecomendacao => ({
    ...base,
    dose: media,
    resumo:
      media === null
        ? 'Faltam dados nas amostras para calcular o calcário.'
        : media === 0
          ? 'Não precisa de calcário: nenhuma amostra pede.'
          : `Aplicar ${media.toLocaleString('pt-BR')} t/ha de calcário em toda a propriedade (média de ${validas.length} amostra${validas.length > 1 ? 's' : ''}).`,
    passos,
  })
  const comMedia = (talhao: Talhao) => {
    const r = gerarRecomendacao(metodo, analiseMedia, talhao, params, produtos)
    return { ...r, itens: r.itens.map((i) => (i.id === 'calagem' ? itemCalagem(i) : i)) }
  }

  // Área somada; plantas por hectare equivalentes (total de plantas ÷ área total).
  const area = arred(amostras.reduce((s, a) => s + a.talhao.areaHa, 0), 4)
  // Sem espaçamento em algum talhão não há total de plantas: a propriedade fica sem g/planta.
  const comEspacamento = amostras.every((a) => a.talhao.espacamentoEntreLinhasM && a.talhao.espacamentoEntrePlantasM)
  const plantas = comEspacamento ? amostras.reduce((s, a) => s + (a.talhao.areaHa * 10000) / (a.talhao.espacamentoEntreLinhasM! * a.talhao.espacamentoEntrePlantasM!), 0) : null
  const t0 = amostras[0].talhao
  const fases = new Set(amostras.map((a) => a.talhao.fase))
  const total: Talhao = {
    ...t0,
    id: 'propriedade',
    nome: 'Propriedade',
    areaHa: area,
    espacamentoEntreLinhasM: plantas ? 1 : null,
    espacamentoEntrePlantasM: plantas ? (area * 10000) / plantas : null,
    fase: fases.size === 1 ? t0.fase : 'producao',
  }

  return {
    analiseMedia,
    resultado: comMedia(total),
    porTalhao: amostras.map((a) => ({ talhao: a.talhao, analise: a.analise, resultado: comMedia(a.talhao) })),
    extratoresMisturados: extratores.size > 1,
  }
}
