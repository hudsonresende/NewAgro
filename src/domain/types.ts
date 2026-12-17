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

/** esqueletada = lavoura podada (esqueletamento) nesta safra, como na planilha do Salmo. */
export type Fase = 'plantio' | 'formacao' | 'producao' | 'esqueletada'
export const ROTULO_FASE: Record<Fase, string> = { plantio: 'Plantio', formacao: 'Formação', producao: 'Produção', esqueletada: 'Esqueletada' }
export type Especie = 'arabica' | 'conilon'

export interface Talhao {
  id: Id
  empresaId: Id
  fazendaId: Id
  nome: string
  areaHa: number
  /** Espaçamento (m). null = não informado: o talhão pode ser criado direto no laudo, só com nome, área e fase. Sem ele não há g/planta. */
  espacamentoEntreLinhasM: number | null
  espacamentoEntrePlantasM: number | null
  especie: Especie
  variedade?: string
  /** null = não informado. */
  anoPlantio: number | null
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
  /** Enxofre e micronutrientes, mg/dm³ (opcionais: nem todo laudo traz). */
  S?: number | null
  B?: number | null
  Cu?: number | null
  Fe?: number | null
  Mn?: number | null
  Zn?: number | null
  /** Carbono orgânico, g/dm³, e P total, mg/dm³: vêm no laudo, não entram no cálculo. */
  C?: number | null
  Ptotal?: number | null
}

/** Extrator de fósforo do laudo. Resina e Mehlich-1 não são comparáveis entre si. */
export type ExtratorP = 'mehlich1' | 'resina'

export interface AnaliseSolo {
  id: Id
  empresaId: Id
  talhaoId: Id
  safra: string
  dataColeta: string
  laboratorio?: string
  /** Modelo de laudo usado na digitação (unidades e extratores). Ausente = padrão MG. */
  modeloLaudoId?: string
  /** Extrator do P desta análise. Ausente = Mehlich-1. */
  extratorP?: ExtratorP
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
  garantias: Partial<Record<'N' | 'P2O5' | 'K2O' | 'Ca' | 'Mg' | 'S' | 'B' | 'Cu' | 'Mn' | 'Zn', number>>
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
