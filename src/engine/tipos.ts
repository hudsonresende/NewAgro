/**
 * Tipos do motor de cálculo.
 *
 * O motor é código fixo; o MÉTODO (5ª Aproximação, planilha do Salmo, ...) é configuração.
 * Cada etapa do cálculo devolve um Passo com entrada, regra e resultado: é a "memória de cálculo",
 * que vira a tela "de onde sai cada número" para técnico e produtor.
 */

export interface Passo {
  id: string
  titulo: string
  /** Fórmula legível, ex.: "SB = Ca + Mg + K/391" */
  formula: string
  entradas: Record<string, number | null>
  resultado: number | null
  unidade: string
  /** Texto simples para o produtor. */
  explicacao: string
  /** Fonte da regra ou do número (livro, tabela, página). */
  fonte?: string
  /** true quando algum número da regra ainda precisa ser conferido na fonte. */
  aConferir?: boolean
}

/** Faixa numérica de um eixo de tabela. min inclusivo, max exclusivo; null = sem limite. */
export interface Faixa {
  rotulo: string
  min: number | null
  max: number | null
}

/** Tabela genérica de duas entradas (linhas × colunas), usada para N, P, K, micros, formação... */
export interface TabelaDuasEntradas {
  id: string
  titulo: string
  unidade: string
  linhas: { variavel: string; faixas: Faixa[] }
  colunas: { variavel: string; faixas: Faixa[] }
  /** valores[linha][coluna]; null = a conferir. */
  valores: (number | null)[][]
  fonte: string
  observacao?: string
  aConferir?: boolean
}

export const CLASSES = ['muito-baixo', 'baixo', 'medio', 'bom', 'alto'] as const
export type Classe = (typeof CLASSES)[number]
export const ROTULO_CLASSE: Record<Classe, string> = { 'muito-baixo': 'Muito baixo', baixo: 'Baixo', medio: 'Médio', bom: 'Bom', alto: 'Alto' }

/** Variáveis do solo que podem ser interpretadas (camada 0–20 cm). */
export type VariavelSolo = 'P' | 'K' | 'Ca' | 'Mg' | 'MO' | 'V' | 'm'

/** Faixas de interpretação de uma variável. min inclusivo, max exclusivo; null = sem limite. */
export interface Interpretacao {
  variavel: VariavelSolo
  nome: string
  unidade: string
  faixas: { classe: Classe; min: number | null; max: number | null }[]
  fonte: string
  aConferir?: boolean
  observacao?: string
}

export interface ConfigMetodo {
  id: string
  nome: string
  versao: string
  regiao: string
  especies: ('arabica' | 'conilon')[]
  fonte: string
  /** Métodos oficiais vêm da plataforma e não podem ser editados, só copiados. */
  oficial: boolean
  /** Empresa dona da cópia; ausente nos métodos oficiais. */
  empresaId?: string
  /** De qual método esta cópia saiu. */
  copiadoDe?: string
  calagem: {
    metodo: 'saturacao-bases'
    /** V% desejado */
    v2: number
    /** fator p por modo de aplicação */
    fatorP: { superficie: number; incorporado20cm: number; incorporado30cm: number }
    aConferir?: boolean
    observacao?: string
  }
  gessagem: {
    /** Gatilhos na camada 20–40 cm (qualquer um dispara). */
    gatilhos: { caMax: number; alMin: number; mMin: number }
    /** Dose como fração da necessidade de calagem. */
    fracaoDaNC: number
  }
  /** Classes de cada nutriente. Lista vazia de faixas = ainda não cadastrado. */
  interpretacao: Interpretacao[]
  tabelas: TabelaDuasEntradas[]
  parcelamento: {
    /** % da dose anual em cada parcela (N e K₂O). */
    percentuais: number[]
    epoca: string
    fonte: string
    aConferir?: boolean
  }
}
