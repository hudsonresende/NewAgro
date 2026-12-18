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
  /** Resultado em palavras, quando não é um número (ex.: a classe de P). Substitui o número na tela. */
  resultadoTexto?: string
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

/** Limites de P disponível (mg/dm³) para uma faixa de argila ou de P-rem. */
export interface LimitesClasseP {
  rotulo: string
  /** Faixa da variável de referência (argila em % ou P-rem em mg/L). min inclusivo, max exclusivo; null = sem limite. */
  min: number | null
  max: number | null
  /** true = o max entra nesta faixa (última faixa da tabela). */
  maxInclusivo?: boolean
  /** P abaixo de [0] = muito baixo; até [1] baixo; até [2] médio; até [3] bom; acima de [3] = muito bom. */
  limites: [number, number, number, number]
}

/** Classificação automática do P do solo (índice 0 muito baixo … 4 muito bom), por P-rem ou por argila. */
export interface ClassificacaoP {
  /** Extrator do P a que os limites se referem; laudo com outro extrator não é classificado. */
  extrator: 'mehlich1' | 'resina'
  porPrem: LimitesClasseP[]
  porArgila: LimitesClasseP[]
  fonte: string
  aConferir?: boolean
  observacao?: string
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
    /** V% desejado (usado quando não há faixas por CTC). */
    v2: number
    /** V% desejado conforme a CTC a pH 7 (T, cmolc/dm³). Quando existe, substitui v2. */
    v2PorCTC?: FaixaV2[]
    /** fator p por modo de aplicação */
    fatorP: { superficie: number; incorporado20cm: number; incorporado30cm: number }
    /** false = o método não corrige pelo PRNT (equivale a PRNT 100%). Padrão: true. */
    usaPRNT?: boolean
    /** false = o método não usa fator de profundidade (p = 1, incorporado 0–20 cm). Padrão: true. */
    usaModoAplicacao?: boolean
    aConferir?: boolean
    observacao?: string
  }
  /** null = o método não recomenda gesso. */
  gessagem: {
    /** Gatilhos na camada 20–40 cm (qualquer um dispara). */
    gatilhos: { caMax: number; alMin: number; mMin: number }
    /** Dose como fração da necessidade de calagem. */
    fracaoDaNC: number
  } | null
  /** Classes de cada nutriente. Lista vazia de faixas = ainda não cadastrado. */
  interpretacao: Interpretacao[]
  tabelas: TabelaDuasEntradas[]
  /** Classes de P pelo P-rem ou pela argila; a classe é a coluna da tabela "p-producao". O técnico pode trocar. */
  classificacaoP?: ClassificacaoP
  /** Regras de balanço (repor o solo até um teor alvo + repor o que a lavoura exporta). Têm prioridade sobre as tabelas. */
  balancos?: RegraBalanco[]
  /** null = o método não define parcelamento. */
  parcelamento: {
    /** % da dose anual em cada parcela (N e K₂O). */
    percentuais: number[]
    epoca: string
    fonte: string
    aConferir?: boolean
  } | null
}

/** V% alvo para uma faixa de CTC. ctcMin inclusivo; ctcMax exclusivo, salvo maxInclusivo. null = sem limite. */
export interface FaixaV2 {
  ctcMin: number | null
  ctcMax: number | null
  maxInclusivo?: boolean
  v2: number
}

export type NutrienteBalanco = 'N' | 'P2O5' | 'K2O' | 'B' | 'Cu' | 'Mn' | 'Zn'
export type VariavelBalanco = 'P' | 'K' | 'B' | 'Cu' | 'Mn' | 'Zn'

/**
 * dose = max(0, alvo − teor) × fator  +  produção × (kg por saca de produção + kg por saca de vegetação)
 * A parte "solo" é opcional (N não tem); a parte por saca pode ser zero (micronutrientes).
 */
export interface RegraBalanco {
  nutriente: NutrienteBalanco
  titulo: string
  unidade: string
  solo?: {
    variavel: VariavelBalanco
    /** Unidade do teor e do alvo na regra (o sistema converte o laudo para ela). */
    unidadeTeor: string
    /** Alvo único, ou por extrator (P resina × Mehlich-1). */
    alvo: number | null
    alvoPorExtrator?: Partial<Record<'mehlich1' | 'resina', number>>
    /** kg do nutriente por hectare para cada unidade de teor que falta. */
    fator: number
    explicacaoFator: string
  }
  porSaca: { producao: number; vegetacao: number }
  fonte: string
  aConferir?: boolean
  observacao?: string
}
