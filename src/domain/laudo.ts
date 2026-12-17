/**
 * Modelos de laudo: cada laboratório traz unidades e extratores próprios.
 * O técnico digita como está no papel; o sistema converte para as unidades internas
 * (cmolc/dm³ para Ca, Mg, Al e H+Al; mg/dm³ para K; dag/kg para MO).
 *
 * Conversões usadas (químicas, não agronômicas):
 * - 1 cmolc/dm³ = 10 mmolc/dm³
 * - K: 1 mmolc/dm³ = 39,1 mg/dm³ (massa equivalente do K); 1 cmolc/dm³ = 391 mg/dm³
 * - MO: g/dm³ ÷ 10 = dag/kg (considerando densidade 1)
 */
import type { CamadaSolo, ExtratorP } from './types'

export type ChaveDigitada = keyof CamadaSolo | 'H'

export interface CampoLaudo {
  chave: ChaveDigitada
  rotulo: string
  unidade: string
  /** Multiplica o valor digitado para chegar à unidade interna. */
  fator: number
}

export interface ModeloLaudo {
  id: string
  nome: string
  descricao: string
  extratorP: ExtratorP
  /** true = laudo traz H e Al separados; H+Al é calculado. */
  hSeparado: boolean
  /** Unidade em que os índices (SB, CTC) aparecem na tela, como no laudo. */
  unidadeIndices: 'cmolc/dm³' | 'mmolc/dm³'
  campos: CampoLaudo[]
}

export const MODELOS_LAUDO: ModeloLaudo[] = [
  {
    id: 'mg-cmolc-mehlich',
    nome: 'Padrão MG (cmolc, Mehlich-1)',
    descricao: 'Ca, Mg, Al e H+Al em cmolc/dm³; K e P (Mehlich-1) em mg/dm³.',
    extratorP: 'mehlich1',
    hSeparado: false,
    unidadeIndices: 'cmolc/dm³',
    campos: [
      { chave: 'pH', rotulo: 'pH (água)', unidade: '', fator: 1 },
      { chave: 'P', rotulo: 'P Mehlich-1', unidade: 'mg/dm³', fator: 1 },
      { chave: 'Prem', rotulo: 'P-rem', unidade: 'mg/L', fator: 1 },
      { chave: 'K', rotulo: 'K', unidade: 'mg/dm³', fator: 1 },
      { chave: 'Ca', rotulo: 'Ca', unidade: 'cmolc/dm³', fator: 1 },
      { chave: 'Mg', rotulo: 'Mg', unidade: 'cmolc/dm³', fator: 1 },
      { chave: 'Al', rotulo: 'Al', unidade: 'cmolc/dm³', fator: 1 },
      { chave: 'HAl', rotulo: 'H+Al', unidade: 'cmolc/dm³', fator: 1 },
      { chave: 'MO', rotulo: 'MO', unidade: 'dag/kg', fator: 1 },
      { chave: 'argila', rotulo: 'Argila', unidade: '%', fator: 1 },
    ],
  },
  {
    id: 'sp-mmolc-resina',
    nome: 'Padrão SP/IAC (mmolc, resina)',
    descricao: 'K, Ca, Mg, H e Al em mmolc/dm³; P por resina; S, micronutrientes e P total em mg/dm³; carbono em g/dm³.',
    extratorP: 'resina',
    hSeparado: true,
    unidadeIndices: 'mmolc/dm³',
    campos: [
      { chave: 'pH', rotulo: 'pH (CaCl₂)', unidade: '', fator: 1 },
      { chave: 'MO', rotulo: 'MO', unidade: 'g/dm³', fator: 0.1 },
      { chave: 'C', rotulo: 'Carbono', unidade: 'g/dm³', fator: 1 },
      { chave: 'P', rotulo: 'P resina', unidade: 'mg/dm³', fator: 1 },
      { chave: 'K', rotulo: 'K', unidade: 'mmolc/dm³', fator: 39.1 },
      { chave: 'Ca', rotulo: 'Ca', unidade: 'mmolc/dm³', fator: 0.1 },
      { chave: 'Mg', rotulo: 'Mg', unidade: 'mmolc/dm³', fator: 0.1 },
      { chave: 'H', rotulo: 'H', unidade: 'mmolc/dm³', fator: 0.1 },
      { chave: 'Al', rotulo: 'Al', unidade: 'mmolc/dm³', fator: 0.1 },
      { chave: 'S', rotulo: 'S', unidade: 'mg/dm³', fator: 1 },
      { chave: 'B', rotulo: 'B', unidade: 'mg/dm³', fator: 1 },
      { chave: 'Cu', rotulo: 'Cu', unidade: 'mg/dm³', fator: 1 },
      { chave: 'Fe', rotulo: 'Fe', unidade: 'mg/dm³', fator: 1 },
      { chave: 'Mn', rotulo: 'Mn', unidade: 'mg/dm³', fator: 1 },
      { chave: 'Zn', rotulo: 'Zn', unidade: 'mg/dm³', fator: 1 },
      { chave: 'Ptotal', rotulo: 'P total', unidade: 'mg/dm³', fator: 1 },
    ],
  },
]

export const MODELO_PADRAO = MODELOS_LAUDO[0]
export const modeloLaudo = (id?: string) => MODELOS_LAUDO.find((m) => m.id === id) ?? MODELO_PADRAO

export type Digitado = Partial<Record<ChaveDigitada, number | null>>

export const CAMADA_VAZIA: CamadaSolo = { pH: null, P: null, Prem: null, K: null, Ca: null, Mg: null, Al: null, HAl: null, MO: null, argila: null }

const arred = (v: number) => Math.round(v * 1e6) / 1e6

/** Converte o que foi digitado no modelo do laudo para as unidades internas. */
export function paraInterno(modelo: ModeloLaudo, d: Digitado): CamadaSolo {
  const c: CamadaSolo = { ...CAMADA_VAZIA }
  for (const campo of modelo.campos) {
    if (campo.chave === 'H') continue
    const v = d[campo.chave]
    ;(c as unknown as Record<string, number | null>)[campo.chave] = v === null || v === undefined ? null : arred(v * campo.fator)
  }
  if (modelo.hSeparado) {
    const h = d.H
    const al = d.Al
    const fH = modelo.campos.find((x) => x.chave === 'H')!.fator
    const fAl = modelo.campos.find((x) => x.chave === 'Al')!.fator
    c.HAl = h === null || h === undefined || al === null || al === undefined ? null : arred(h * fH + al * fAl)
  }
  return c
}

/** Teor de uma variável da camada na unidade pedida (para regras de método que usam outra unidade). */
export function teorEm(c: CamadaSolo, variavel: 'P' | 'K' | 'S' | 'B' | 'Cu' | 'Fe' | 'Mn' | 'Zn', unidade: string): number | null {
  const v = c[variavel] ?? null
  if (v === null) return null
  if (variavel === 'K') {
    if (unidade === 'mmolc/dm³') return v / 39.1
    if (unidade === 'cmolc/dm³') return v / 391
  }
  return v
}

/** Valor interno em cmolc/dm³ mostrado na unidade do laudo. */
export const naUnidadeDoLaudo = (modelo: ModeloLaudo, cmolc: number | null) => (cmolc === null ? null : modelo.unidadeIndices === 'mmolc/dm³' ? cmolc * 10 : cmolc)
