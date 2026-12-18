/**
 * BASE DE TESTES: dados fictícios usados pelos testes (unitários e ponta a ponta).
 * Nomes, lugares e valores de análise são inventados; não representam produtores nem laudos reais.
 * O protótipo abre na base do Salmo (salmo.ts); esta só entra nos testes (ver src/data/mock.ts).
 */
import type { AnaliseSolo, EntradaEstoque, Empresa, Fazenda, OperacaoPlano, Produto, Produtor, Talhao, Usuario } from '@/domain/types'

export const empresas: Empresa[] = [
  { id: 'e1', nome: 'Consultoria Exemplo', tipo: 'consultoria', marca: { nomeExibicao: 'Consultoria Exemplo', corPrimaria: '#2f6b3a' } },
  { id: 'e2', nome: 'Cooperativa Modelo', tipo: 'cooperativa', marca: { nomeExibicao: 'Coop Modelo', corPrimaria: '#2e6da4' } },
]

export const usuarios: Usuario[] = [
  /** Salmo: técnico de campo e dono da consultoria; primeiro testador. Admin da empresa (faz tudo que o técnico faz). */
  { id: 'u-salmo', nome: 'Salmo', email: 'salmo@newagro.test', adminPlataforma: false, vinculos: [{ empresaId: 'e1', papelId: 'admin-empresa' }] },
  { id: 'u-admin', nome: 'Admin da plataforma', email: 'admin@newagro.test', adminPlataforma: true, vinculos: [{ empresaId: 'e1', papelId: 'admin-empresa' }, { empresaId: 'e2', papelId: 'admin-empresa' }] },
  { id: 'u-tec1', nome: 'Técnico A', email: 'tecnico.a@newagro.test', adminPlataforma: false, vinculos: [{ empresaId: 'e1', papelId: 'tecnico' }] },
  { id: 'u-tec2', nome: 'Técnico B', email: 'tecnico.b@newagro.test', adminPlataforma: false, vinculos: [{ empresaId: 'e1', papelId: 'tecnico' }] },
  { id: 'u-assist', nome: 'Assistente C', email: 'assistente.c@newagro.test', adminPlataforma: false, vinculos: [{ empresaId: 'e1', papelId: 'assistente', carteiraDe: ['u-tec1'] }] },
  { id: 'u-coop', nome: 'Gestor D', email: 'gestor.d@newagro.test', adminPlataforma: false, vinculos: [{ empresaId: 'e2', papelId: 'admin-empresa' }] },
]

/** Quem abre o protótipo sem escolher usuário. */
export const usuarioPadraoId = 'u-tec1'

export const produtores: Produtor[] = [
  { id: 'p1', empresaId: 'e1', nome: 'João Exemplo', municipio: 'Cidade A', uf: 'MG', tecnicoId: 'u-tec1', telefone: '(00) 90000-0001' },
  { id: 'p2', empresaId: 'e1', nome: 'Maria Exemplo', municipio: 'Cidade B', uf: 'MG', tecnicoId: 'u-tec1', telefone: '(00) 90000-0002' },
  { id: 'p3', empresaId: 'e1', nome: 'Sítio Teste Ltda.', municipio: 'Cidade C', uf: 'MG', tecnicoId: 'u-tec2' },
  { id: 'p4', empresaId: 'e2', nome: 'Pedro Modelo', municipio: 'Cidade D', uf: 'ES', tecnicoId: 'u-coop' },
]

export const fazendas: Fazenda[] = [
  { id: 'f1', empresaId: 'e1', produtorId: 'p1', nome: 'Fazenda Boa Vista (fictícia)' },
  { id: 'f2', empresaId: 'e1', produtorId: 'p2', nome: 'Sítio Recanto (fictício)' },
  { id: 'f3', empresaId: 'e1', produtorId: 'p3', nome: 'Fazenda Teste (fictícia)' },
  { id: 'f4', empresaId: 'e2', produtorId: 'p4', nome: 'Sítio Modelo (fictício)' },
]

export const talhoes: Talhao[] = [
  { id: 't1', empresaId: 'e1', fazendaId: 'f1', nome: 'Talhão 1 – Baixada', areaHa: 4.5, espacamentoEntreLinhasM: 3.5, espacamentoEntrePlantasM: 0.7, especie: 'arabica', variedade: 'Catuaí', anoPlantio: 2016, fase: 'producao', irrigado: false, produtividadeEsperadaScHa: 35 },
  { id: 't2', empresaId: 'e1', fazendaId: 'f1', nome: 'Talhão 2 – Encosta', areaHa: 3.2, espacamentoEntreLinhasM: 3.8, espacamentoEntrePlantasM: 0.6, especie: 'arabica', variedade: 'Mundo Novo', anoPlantio: 2024, fase: 'formacao', irrigado: false, produtividadeEsperadaScHa: null },
  { id: 't3', empresaId: 'e1', fazendaId: 'f2', nome: 'Talhão Único', areaHa: 6, espacamentoEntreLinhasM: 3.5, espacamentoEntrePlantasM: 0.8, especie: 'arabica', variedade: 'Catuaí', anoPlantio: 2012, fase: 'producao', irrigado: true, produtividadeEsperadaScHa: 45 },
  { id: 't4', empresaId: 'e1', fazendaId: 'f3', nome: 'Talhão A', areaHa: 10, espacamentoEntreLinhasM: 3.5, espacamentoEntrePlantasM: 0.7, especie: 'arabica', anoPlantio: 2018, fase: 'producao', irrigado: false, produtividadeEsperadaScHa: 30 },
  { id: 't5', empresaId: 'e2', fazendaId: 'f4', nome: 'Talhão Conilon', areaHa: 5, espacamentoEntreLinhasM: 3, espacamentoEntrePlantasM: 1, especie: 'conilon', anoPlantio: 2015, fase: 'producao', irrigado: true, produtividadeEsperadaScHa: 80 },
]

const camadaVazia = { pH: null, P: null, Prem: null, K: null, Ca: null, Mg: null, Al: null, HAl: null, MO: null, argila: null }

export const analises: AnaliseSolo[] = [
  {
    id: 'a1', empresaId: 'e1', talhaoId: 't1', safra: '2026/27', dataColeta: '2026-08-20', laboratorio: 'Laboratório fictício',
    camada0a20: { pH: 5.2, P: 8, Prem: 25, K: 85, Ca: 2.1, Mg: 0.6, Al: 0.3, HAl: 4.2, MO: 2.8, argila: 45 },
    camada20a40: { ...camadaVazia, Ca: 0.4, Mg: 0.2, Al: 0.6, HAl: 4.5, K: 50 },
    criadoPor: 'u-tec1', criadoEm: '2026-09-01T10:00:00Z',
  },
]

/** Garantias usuais de mercado; conferir com o rótulo do produto real ao cadastrar. */
export const produtos: Produto[] = [
  { id: 'pr-ureia', empresaId: null, nome: 'Ureia', tipo: 'adubo', garantias: { N: 45 } },
  { id: 'pr-kcl', empresaId: null, nome: 'Cloreto de potássio (KCl)', tipo: 'adubo', garantias: { K2O: 60 } },
]

export const operacoes: OperacaoPlano[] = []
export const estoque: EntradaEstoque[] = []
