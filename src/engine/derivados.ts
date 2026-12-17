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

  return { SB, T, t, V, m, passos }
}
