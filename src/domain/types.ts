/**
 * Modelo de domínio do NewAgro.
 * Multiempresa: todo dado de negócio pertence a uma empresa (empresaId).
 */

export type Id = string

export interface Empresa {
  id: Id
  nome: string
  tipo: 'consultoria' | 'cooperativa' | 'revenda' | 'autonomo'
  /** Cor e nome usados no relatório do produtor (marca da empresa). */
  marca: { nomeExibicao: string; corPrimaria: string }
}

export interface Usuario {
  id: Id
  nome: string
  email: string
  /** Admin da plataforma enxerga a área administrativa global. */
  adminPlataforma: boolean
  vinculos: Vinculo[]
}

/** Papel de um usuário dentro de uma empresa. */
export interface Vinculo {
  empresaId: Id
  papelId: Id
  /** Para papéis com escopo "carteira" que atendem outros técnicos (ex.: assistente): ids desses técnicos. */
  carteiraDe?: Id[]
}

export interface Produtor {
  id: Id
  empresaId: Id
  nome: string
  telefone?: string
  municipio: string
  uf: string
  /** Técnico responsável pela carteira. */
  tecnicoId: Id
}

export interface Fazenda {
  id: Id
  empresaId: Id
  produtorId: Id
  nome: string
}

export type Fase = 'plantio' | 'formacao' | 'producao'
export type Especie = 'arabica' | 'conilon'

export interface Talhao {
  id: Id
  empresaId: Id
  fazendaId: Id
  nome: string
  areaHa: number
  espacamentoEntreLinhasM: number
  espacamentoEntrePlantasM: number
  especie: Especie
  variedade?: string
  anoPlantio: number
  fase: Fase
  irrigado: boolean
  produtividadeEsperadaScHa: number | null
}

/** Valores da análise de solo de uma camada, já nas unidades internas do sistema. */
export interface CamadaSolo {
  pH: number | null
  /** P Mehlich-1, mg/dm³ */
  P: number | null
  /** P remanescente, mg/L */
  Prem: number | null
  /** K, mg/dm³ */
  K: number | null
  /** cmolc/dm³ */
  Ca: number | null
  Mg: number | null
  Al: number | null
  HAl: number | null
  /** Matéria orgânica, dag/kg */
  MO: number | null
  /** Argila, % */
  argila: number | null
}

export interface AnaliseSolo {
  id: Id
  empresaId: Id
  talhaoId: Id
  safra: string
  dataColeta: string
  laboratorio?: string
  camada0a20: CamadaSolo
  camada20a40: CamadaSolo
  criadoPor: Id
  criadoEm: string
}

export interface Produto {
  id: Id
  /** null = produto padrão da plataforma, visível para todas as empresas. */
  empresaId: Id | null
  nome: string
  tipo: 'adubo' | 'corretivo' | 'gesso'
  garantias: Partial<Record<'N' | 'P2O5' | 'K2O' | 'Ca' | 'Mg' | 'S' | 'B' | 'Zn', number>>
  prnt?: number
}

/**
 * Recomendação gerada e salva. Guarda a versão do método e os parâmetros usados:
 * se o método mudar depois, a recomendação antiga continua igual (responsabilidade técnica).
 */
export interface Recomendacao {
  id: Id
  empresaId: Id
  talhaoId: Id
  analiseId: Id
  metodoId: string
  metodoVersao: string
  parametros: import('@/engine/recomendacao').ParametrosRecomendacao
  resultado: import('@/engine/recomendacao').ResultadoRecomendacao
  criadoPor: Id
  criadoEm: string
  enviadoEm?: string
}
