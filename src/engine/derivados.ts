import type { CamadaSolo } from '@/domain/types'
import type { Passo } from './tipos'

/** Fator de conversão de K: mg/dm³ ÷ 391 = cmolc/dm³ (massa equivalente do K). */
export const FATOR_K_MG_PARA_CMOLC = 391

const algumNulo = (...v: (number | null)[]) => v.some((x) => x === null || Number.isNaN(x))

export interface Derivados {
  SB: number | null
  T: number | null
  t: number | null
  V: number | null
  m: number | null
  passos: Passo[]
  /** Participação de cada cátion na CTC a pH 7 (T), em %. */
  saturacao: Record<'K' | 'Ca' | 'Mg' | 'Al' | 'H', number | null>
  /** Relações entre bases (adimensionais, na mesma unidade). */
  relacoes: Record<'CaMg' | 'CaK' | 'MgK', number | null>
  /** Memória de cálculo da saturação na CTC e das relações. */
  passosCTC: Passo[]
}

/** Calcula SB, CTC (T e t), V% e m% de uma camada, com memória de cálculo. */
export function calcularDerivados(c: CamadaSolo): Derivados {
  const passos: Passo[] = []

  const kCmolc = c.K === null ? null : c.K / FATOR_K_MG_PARA_CMOLC
  passos.push({
    id: 'k-cmolc',
    titulo: 'Potássio em cmolc/dm³',
    formula: 'K (cmolc/dm³) = K (mg/dm³) ÷ 391',
    entradas: { 'K (mg/dm³)': c.K },
    resultado: kCmolc,
    unidade: 'cmolc/dm³',
    explicacao: 'O laudo traz o potássio em mg/dm³. Para somar com cálcio e magnésio, ele é convertido para a mesma unidade.',
  })

  const SB = algumNulo(c.Ca, c.Mg, kCmolc) ? null : c.Ca! + c.Mg! + kCmolc!
  passos.push({
    id: 'sb',
    titulo: 'Soma de bases (SB)',
    formula: 'SB = Ca + Mg + K',
    entradas: { Ca: c.Ca, Mg: c.Mg, K: kCmolc },
    resultado: SB,
    unidade: 'cmolc/dm³',
    explicacao: 'É o total de nutrientes básicos (cálcio, magnésio e potássio) que o solo tem disponível.',
  })

  const T = algumNulo(SB, c.HAl) ? null : SB! + c.HAl!
  passos.push({
    id: 'ctc-t',
    titulo: 'CTC a pH 7 (T)',
    formula: 'T = SB + (H+Al)',
    entradas: { SB, 'H+Al': c.HAl },
    resultado: T,
    unidade: 'cmolc/dm³',
    explicacao: 'É o tamanho da "caixa d’água" de nutrientes do solo: quanto ele consegue segurar.',
  })

  const t = algumNulo(SB, c.Al) ? null : SB! + c.Al!
  passos.push({
    id: 'ctc-efetiva',
    titulo: 'CTC efetiva (t)',
    formula: 't = SB + Al',
    entradas: { SB, Al: c.Al },
    resultado: t,
    unidade: 'cmolc/dm³',
    explicacao: 'Parte da CTC ocupada hoje por bases e por alumínio.',
  })

  const V = algumNulo(SB, T) || T === 0 ? null : (100 * SB!) / T!
  passos.push({
    id: 'v',
    titulo: 'Saturação por bases (V%)',
    formula: 'V% = 100 × SB ÷ T',
    entradas: { SB, T },
    resultado: V,
    unidade: '%',
    explicacao: 'Mostra quanto da "caixa d’água" está cheia de nutrientes bons. É a base do cálculo de calcário.',
  })

  const m = algumNulo(SB, c.Al) || SB! + c.Al! === 0 ? null : (100 * c.Al!) / (SB! + c.Al!)
  passos.push({
    id: 'm',
    titulo: 'Saturação por alumínio (m%)',
    formula: 'm% = 100 × Al ÷ (SB + Al)',
    entradas: { Al: c.Al, SB },
    resultado: m,
    unidade: '%',
    explicacao: 'Mostra quanto alumínio tóxico há em relação às bases. Alumínio alto prejudica a raiz.',
  })

  // Saturação de cada cátion na CTC e relações entre bases (como a planilha do Salmo mostra).
  const H = algumNulo(c.HAl, c.Al) ? null : Math.max(0, c.HAl! - c.Al!)
  const pct = (x: number | null) => (x === null || T === null || T === 0 ? null : (100 * x) / T)
  const razao = (a: number | null, b: number | null) => (a === null || b === null || b === 0 ? null : a / b)
  const saturacao = { K: pct(kCmolc), Ca: pct(c.Ca), Mg: pct(c.Mg), Al: pct(c.Al), H: pct(H) }
  const relacoes = { CaMg: razao(c.Ca, c.Mg), CaK: razao(c.Ca, kCmolc), MgK: razao(c.Mg, kCmolc) }
  const NOME: Record<string, string> = { K: 'potássio', Ca: 'cálcio', Mg: 'magnésio', Al: 'alumínio', H: 'hidrogênio' }
  const passosCTC: Passo[] = (Object.keys(saturacao) as (keyof typeof saturacao)[]).map((k) => ({
    id: `sat-${k}`,
    titulo: `${k} na CTC`,
    formula: k === 'H' ? 'H na CTC = 100 × (H+Al − Al) ÷ T' : `${k} na CTC = 100 × ${k} ÷ T`,
    entradas: { [k === 'H' ? 'H' : k]: k === 'K' ? kCmolc : k === 'H' ? H : c[k], T },
    resultado: saturacao[k],
    unidade: '%',
    explicacao: `Quanto da "caixa d’água" (CTC) está ocupado pelo ${NOME[k]}.`,
  }))
  passosCTC.push(
    { id: 'rel-CaMg', titulo: 'Relação Ca/Mg', formula: 'Ca ÷ Mg', entradas: { Ca: c.Ca, Mg: c.Mg }, resultado: relacoes.CaMg, unidade: '', explicacao: 'Equilíbrio entre cálcio e magnésio no solo.' },
    { id: 'rel-CaK', titulo: 'Relação Ca/K', formula: 'Ca ÷ K', entradas: { Ca: c.Ca, K: kCmolc }, resultado: relacoes.CaK, unidade: '', explicacao: 'Equilíbrio entre cálcio e potássio no solo.' },
    { id: 'rel-MgK', titulo: 'Relação Mg/K', formula: 'Mg ÷ K', entradas: { Mg: c.Mg, K: kCmolc }, resultado: relacoes.MgK, unidade: '', explicacao: 'Equilíbrio entre magnésio e potássio no solo.' },
  )

  return { SB, T, t, V, m, passos, saturacao, relacoes, passosCTC }
}
