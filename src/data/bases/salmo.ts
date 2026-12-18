/**
 * Base do Salmo: o caso das duas planilhas que ele enviou em 17/12/2026, para começar do zero com dados reais.
 * Fonte de cada número: arquivos do projeto, conhecimento/fontes/planilha-planejamento-valdir.md e
 * planilha-recomendacao-jose-orlando.md (cópia célula a célula dos .xlsx em salmo/).
 *
 * O que as planilhas NÃO têm e o cadastro pede (a conferir com o Salmo, pergunta 41 do documento de contexto):
 * - município/UF dos produtores e nome das propriedades;
 * - área de cada talhão do laudo. A planilha do Valdir só diz 26 ha em produção e 10 ha esqueletados:
 *   os 26 ha foram divididos igualmente entre os 4 talhões do laudo (6,5 ha cada) e os 10 ha viraram o talhão "Esqueletada";
 * - área do talhão do José Orlando (10 ha, a mesma da simulação anterior);
 * - data da coleta do solo (ficou o início da safra) e data da compra do estoque (saldo da aba Estoque, no início da safra).
 * Nomes dos produtores: só o primeiro nome (o protótipo pode ser aberto por link).
 */
import { modeloLaudo, paraInterno, type Digitado } from '@/domain/laudo'
import type { AnaliseSolo, EntradaEstoque, Empresa, Fazenda, OperacaoPlano, Produto, Produtor, Talhao, Usuario } from '@/domain/types'

const E = 'e1'
const SAFRA = '2026/27'
const INICIO_SAFRA = '2026-08-01'
const CRIADO = '2026-12-17T12:00:00Z'

export const empresas: Empresa[] = [
  { id: E, nome: 'Consultoria do Salmo', tipo: 'consultoria', marca: { nomeExibicao: 'Consultoria do Salmo', corPrimaria: '#2f6b3a' } },
]

export const usuarios: Usuario[] = [
  /** Salmo: técnico de campo e dono da consultoria; primeiro testador. Admin da empresa (faz tudo que o técnico faz). */
  { id: 'u-salmo', nome: 'Salmo', email: 'salmo@newagro.test', adminPlataforma: false, vinculos: [{ empresaId: E, papelId: 'admin-empresa' }] },
  { id: 'u-admin', nome: 'Admin da plataforma', email: 'admin@newagro.test', adminPlataforma: true, vinculos: [{ empresaId: E, papelId: 'admin-empresa' }] },
]

/** Quem abre o protótipo sem escolher usuário. */
export const usuarioPadraoId = 'u-salmo'

export const produtores: Produtor[] = [
  { id: 'p-valdir', empresaId: E, nome: 'Valdir Aparecido', municipio: '', uf: '', tecnicoId: 'u-salmo' },
  { id: 'p-jose-orlando', empresaId: E, nome: 'José Orlando Fernandes', municipio: '', uf: '', tecnicoId: 'u-salmo' },
]

export const fazendas: Fazenda[] = [
  { id: 'f-valdir', empresaId: E, produtorId: 'p-valdir', nome: 'Propriedade do Valdir' },
  { id: 'f-jose-orlando', empresaId: E, produtorId: 'p-jose-orlando', nome: 'Propriedade do José Orlando' },
]

const talhao = (id: string, fazendaId: string, nome: string, areaHa: number, fase: Talhao['fase'], produtividadeEsperadaScHa: number | null = null): Talhao => ({
  id,
  empresaId: E,
  fazendaId,
  nome,
  areaHa,
  espacamentoEntreLinhasM: null,
  espacamentoEntrePlantasM: null,
  especie: 'arabica',
  anoPlantio: null,
  fase,
  irrigado: false,
  produtividadeEsperadaScHa,
})

/** Valdir: 4 talhões do laudo (26 ha em produção divididos igualmente, a conferir) + 10 ha esqueletados. */
const PRODUCAO_VALDIR = ['t-terreiro', 't-chegada', 't-campinho', 't-gloria']
export const talhoes: Talhao[] = [
  talhao('t-terreiro', 'f-valdir', 'Café - Terreiro', 6.5, 'producao'),
  talhao('t-chegada', 'f-valdir', 'Café - Chegada', 6.5, 'producao'),
  talhao('t-campinho', 'f-valdir', 'Café - Campinho', 6.5, 'producao'),
  talhao('t-gloria', 'f-valdir', 'Café - Glória', 6.5, 'producao'),
  talhao('t-esqueletada', 'f-valdir', 'Esqueletada', 10, 'esqueletada'),
  // Planilha do José Orlando: produção esperada de 40 sc/ha (C29)
  talhao('t-talhao-01', 'f-jose-orlando', 'Café - Talhão 01', 10, 'producao', 40),
]

/** Laudos como estão nas planilhas (padrão SP/IAC: mmolc/dm³, P resina), convertidos para as unidades internas. */
const SP = modeloLaudo('sp-mmolc-resina')
const laudo = (id: string, talhaoId: string, d: Digitado): AnaliseSolo => ({
  id,
  empresaId: E,
  talhaoId,
  safra: SAFRA,
  dataColeta: INICIO_SAFRA,
  modeloLaudoId: SP.id,
  extratorP: SP.extratorP,
  camada0a20: paraInterno(SP, d),
  camada20a40: paraInterno(SP, {}),
  criadoPor: 'u-salmo',
  criadoEm: CRIADO,
})

export const analises: AnaliseSolo[] = [
  // Planilha do Valdir, aba "Análise e recomendação de solo", linhas 5 a 8
  laudo('a-terreiro', 't-terreiro', { pH: 5.5, MO: 28, C: 16, P: 58, K: 2.1, Ca: 20, Mg: 7, H: 29, Al: 0, B: 0.3, Cu: 5.1, Fe: 35.4, Mn: 31.7, Zn: 6.8, S: 29.8 }),
  laudo('a-chegada', 't-chegada', { pH: 5.3, MO: 34, C: 20, P: 48, K: 2.2, Ca: 15, Mg: 5, H: 34, Al: 0, B: 0.4, Cu: 4, Fe: 31.7, Mn: 11, Zn: 5.9, S: 33.6 }),
  laudo('a-campinho', 't-campinho', { pH: 5.3, MO: 41, C: 24, P: 78, K: 1.1, Ca: 17, Mg: 6, H: 40, Al: 0, B: 0.2, Cu: 4.4, Fe: 25.6, Mn: 8.5, Zn: 13.1, S: 29.4 }),
  laudo('a-gloria', 't-gloria', { pH: 5.4, MO: 29, C: 17, P: 47, K: 2.2, Ca: 17, Mg: 6, H: 28, Al: 0, B: 0.3, Cu: 2.5, Fe: 30.1, Mn: 17, Zn: 6, S: 38.6 }),
  // Planilha do José Orlando, linha 5
  laudo('a-talhao-01', 't-talhao-01', { pH: 5.5, MO: 34, C: 20, P: 47, K: 3.7, Ca: 99, Mg: 26, H: 30, Al: 1, B: 0.38, Cu: 4.8, Fe: 41, Mn: 4.2, Zn: 3.8, S: 43, Ptotal: 1906 }),
]

/**
 * Produtos: aba "Estoque" da planilha do Valdir (classe, ingrediente ativo, unidade, formulação, dose/ha e preço médio R$/kg ou L).
 * Ureia e KCl: produtos padrão da plataforma, para converter N e K₂O em adubo (conferir com o rótulo).
 */
export const produtos: Produto[] = [
  { id: 'pr-ureia', empresaId: null, nome: 'Ureia', tipo: 'adubo', garantias: { N: 45 } },
  { id: 'pr-kcl', empresaId: null, nome: 'Cloreto de potássio (KCl)', tipo: 'adubo', garantias: { K2O: 60 } },
  { id: 'pr-oberon', empresaId: E, nome: "Oberon", tipo: 'insumo', garantias: {}, classe: "Acaricida", ingredienteAtivo: "Espiromesifeno (240 g/L)", unidade: 'L', formulacao: 'SC', dosePadraoHa: 0.5, precoUnitario: 193.9828571429 },
  { id: 'pr-essencial-ph', empresaId: E, nome: "Essencial pH", tipo: 'insumo', garantias: {}, classe: "Adjuvante", unidade: 'L', dosePadraoHa: 0.15, precoUnitario: 64.5577777778 },
  { id: 'pr-helper-neutrum', empresaId: E, nome: "Helper neutrum", tipo: 'insumo', garantias: {}, classe: "Adjuvante", unidade: 'L', dosePadraoHa: 0.15, precoUnitario: 96.1 },
  { id: 'pr-boveria-pleno', empresaId: E, nome: "Boveria Pleno", tipo: 'insumo', garantias: {}, classe: "Biológico", ingredienteAtivo: "Beauveria bassiana IBCB66", unidade: 'kg', formulacao: 'WP', dosePadraoHa: 0.5, precoUnitario: 102.165 },
  { id: 'pr-cpnutri-cab', empresaId: E, nome: "CPNutri CaB", tipo: 'insumo', garantias: {}, classe: "Fert. Foliar", unidade: 'L', dosePadraoHa: 2, precoUnitario: 16.263 },
  { id: 'pr-dacafe-cerrado', empresaId: E, nome: "DaCafé Cerrado", tipo: 'insumo', garantias: {}, classe: "Fert. Foliar", unidade: 'L', dosePadraoHa: 3, precoUnitario: 18.4175 },
  { id: 'pr-euproof', empresaId: E, nome: "Euproof", tipo: 'insumo', garantias: {}, classe: "Fert. Foliar", unidade: 'L', dosePadraoHa: 2, precoUnitario: 17.2757142857 },
  { id: 'pr-kafe-pos-colheita', empresaId: E, nome: "Kafé - Pós colheita", tipo: 'insumo', garantias: {}, classe: "Fert. Foliar", unidade: 'L', dosePadraoHa: 5, precoUnitario: 36.0588888889 },
  { id: 'pr-kafe-florada', empresaId: E, nome: "Kafé - Florada", tipo: 'insumo', garantias: {}, classe: "Fert. Foliar", unidade: 'L', dosePadraoHa: 2.5, precoUnitario: 36.0588888889 },
  { id: 'pr-kafe-expansao', empresaId: E, nome: "Kafé - Expansão", tipo: 'insumo', garantias: {}, classe: "Fert. Foliar", unidade: 'L', dosePadraoHa: 5, precoUnitario: 35.8744444444 },
  { id: 'pr-kafe-granacao', empresaId: E, nome: "Kafé - Granação", tipo: 'insumo', garantias: {}, classe: "Fert. Foliar", unidade: 'L', dosePadraoHa: 5, precoUnitario: 28.73 },
  { id: 'pr-kafe-maturacao', empresaId: E, nome: "Kafé - Maturação", tipo: 'insumo', garantias: {}, classe: "Fert. Foliar", unidade: 'L', dosePadraoHa: 5, precoUnitario: 36.9508333333 },
  { id: 'pr-stoller-ferro', empresaId: E, nome: "Stoller Ferro", tipo: 'insumo', garantias: {}, classe: "Fert. Foliar", unidade: 'L', dosePadraoHa: 1, precoUnitario: 13.4505 },
  { id: 'pr-cantus', empresaId: E, nome: "Cantus", tipo: 'insumo', garantias: {}, classe: "Fungicida", ingredienteAtivo: "Boscalida (500 g/Kg)", unidade: 'kg', formulacao: 'WG', dosePadraoHa: 0.15, precoUnitario: 490.67 },
  { id: 'pr-miravis-duo', empresaId: E, nome: "Miravis Duo", tipo: 'insumo', garantias: {}, classe: "Fungicida", ingredienteAtivo: "Difenoconazol (125 g/L) + Pidiflumetofem (75 g/L)", unidade: 'L', formulacao: 'SC', dosePadraoHa: 0.6, precoUnitario: 174.02615 },
  { id: 'pr-nativo-plus', empresaId: E, nome: "Nativo Plus", tipo: 'insumo', garantias: {}, classe: "Fungicida", ingredienteAtivo: "Tebuconazol (90 g/L) + Trifloxistrobina (75 g/L) + Oxicloreto de cobre (420 g/L)", unidade: 'L', formulacao: 'SC', dosePadraoHa: 1, precoUnitario: 113.98 },
  { id: 'pr-priori-top', empresaId: E, nome: "Priori Top", tipo: 'insumo', garantias: {}, classe: "Fungicida", ingredienteAtivo: "Azoxistrobina (200 g/L) + Difenoconazol (125 g/L)", unidade: 'L', formulacao: 'SC', dosePadraoHa: 0.4, precoUnitario: 136.6137866667 },
  { id: 'pr-priori-xtra', empresaId: E, nome: "Priori Xtra", tipo: 'insumo', garantias: {}, classe: "Fungicida", ingredienteAtivo: "Azoxistrobina (200 g/L) + Ciproconazol (80 g/L)", unidade: 'L', formulacao: 'SC', dosePadraoHa: 0.75, precoUnitario: 84.2104066667 },
  { id: 'pr-sphere-max', empresaId: E, nome: "Sphere Max", tipo: 'insumo', garantias: {}, classe: "Fungicida", ingredienteAtivo: "Trifloxistrobina (375 g/L) + Ciproconazol (160 g/L)", unidade: 'L', formulacao: 'SC', dosePadraoHa: 0.6, precoUnitario: 194.6 },
  { id: 'pr-alion', empresaId: E, nome: "Alion", tipo: 'insumo', garantias: {}, classe: "Herbicida", ingredienteAtivo: "Indaziflan (500 g/L)", unidade: 'L', formulacao: 'SC', dosePadraoHa: 0.2, precoUnitario: 1991 },
  { id: 'pr-zapp-q-i', empresaId: E, nome: "Zapp Q.I.", tipo: 'insumo', garantias: {}, classe: "Herbicida", ingredienteAtivo: "Glifosato - Sal de Potássio (620 g/L)", unidade: 'L', formulacao: 'SL', dosePadraoHa: 2, precoUnitario: 20.33564 },
  { id: 'pr-cartarys', empresaId: E, nome: "Cartarys", tipo: 'insumo', garantias: {}, classe: "Inseticida", ingredienteAtivo: "Cloridato de cartape (500 g/Kg)", unidade: 'kg', formulacao: 'SP', dosePadraoHa: 1, precoUnitario: 112 },
  { id: 'pr-curbix', empresaId: E, nome: "Curbix", tipo: 'insumo', garantias: {}, classe: "Inseticida", ingredienteAtivo: "Etiprole (200 g/L)", unidade: 'L', formulacao: 'SC', dosePadraoHa: 2, precoUnitario: 77.284 },
  { id: 'pr-curyom', empresaId: E, nome: "Curyom", tipo: 'insumo', garantias: {}, classe: "Inseticida", ingredienteAtivo: "Profenofós (500 g/L) + Lufelurom (50 g/L)", unidade: 'L', formulacao: 'EC', dosePadraoHa: 0.8, precoUnitario: 62.8319133333 },
  { id: 'pr-fastac', empresaId: E, nome: "Fastac", tipo: 'insumo', garantias: {}, classe: "Inseticida", ingredienteAtivo: "Alfa-Cipermetrina (100 g/L)", unidade: 'L', formulacao: 'SC', dosePadraoHa: 0.25, precoUnitario: 64 },
  { id: 'pr-influx', empresaId: E, nome: "Influx", tipo: 'insumo', garantias: {}, classe: "Inseticida", ingredienteAtivo: "Benzoato de emamectina (50 g/Kg) + Lufelurom (400 g/Kg)", unidade: 'kg', formulacao: 'WG', dosePadraoHa: 0.2, precoUnitario: 909.03 },
  { id: 'pr-joiner', empresaId: E, nome: "Joiner", tipo: 'insumo', garantias: {}, classe: "Inseticida", ingredienteAtivo: "Isocicloseram (200 g/L)", unidade: 'L', formulacao: 'SC', dosePadraoHa: 0.3, precoUnitario: 1398.46632 },
  { id: 'pr-maxsan', empresaId: E, nome: "Maxsan", tipo: 'insumo', garantias: {}, classe: "Inseticida", ingredienteAtivo: "Dinotefuram (100 g/L) + Piriproxifem (25 g/L)", unidade: 'L', formulacao: 'EW', dosePadraoHa: 1, precoUnitario: 162 },
  { id: 'pr-piriproxifem', empresaId: E, nome: "Piriproxifem", tipo: 'insumo', garantias: {}, classe: "Inseticida", ingredienteAtivo: "Piriproxifem (200 g/L)", unidade: 'L', formulacao: 'EC', dosePadraoHa: 0.5, precoUnitario: 86.666 },
  { id: 'pr-polytrin', empresaId: E, nome: "Polytrin", tipo: 'insumo', garantias: {}, classe: "Inseticida", ingredienteAtivo: "Profenofós (400 g/L) + Cipermetrina (40 g/L)", unidade: 'L', formulacao: 'EC', dosePadraoHa: 0.6, precoUnitario: 50.4 },
  { id: 'pr-rimon-supra', empresaId: E, nome: "Rimon Supra", tipo: 'insumo', garantias: {}, classe: "Inseticida", ingredienteAtivo: "Novalurom (100 g/L)", unidade: 'L', formulacao: 'SC', dosePadraoHa: 0.3, precoUnitario: 137.6 },
  { id: 'pr-sperto', empresaId: E, nome: "Sperto", tipo: 'insumo', garantias: {}, classe: "Inseticida", ingredienteAtivo: "Acetamiprido (250 g/Kg) + Bifentrina (250 g/Kg)", unidade: 'kg', formulacao: 'WG', dosePadraoHa: 1, precoUnitario: 122.2866666667 },
  { id: 'pr-ochima', empresaId: E, nome: "Ochima", tipo: 'insumo', garantias: {}, classe: "Óleo mineral", unidade: 'L', dosePadraoHa: 0.4, precoUnitario: 41.1065 },
  { id: 'pr-aureo', empresaId: E, nome: "Aureo", tipo: 'insumo', garantias: {}, classe: "Óleo vegetal", unidade: 'L', dosePadraoHa: 0.5, precoUnitario: 17.0275 },
  { id: 'pr-actara', empresaId: E, nome: "Actara", tipo: 'insumo', garantias: {}, classe: "Trat. Solo", ingredienteAtivo: "Tiametoxam (250 g/Kg)", formulacao: 'WG', dosePadraoHa: 1, precoUnitario: 170.8344210526 },
  { id: 'pr-prospera-fluid', empresaId: E, nome: "Prospera Fluid", tipo: 'insumo', garantias: {}, classe: "Trat. Solo", unidade: 'L', dosePadraoHa: 5, precoUnitario: 36.2944444444 },
  { id: 'pr-stoller-boro', empresaId: E, nome: "Stoller Boro", tipo: 'insumo', garantias: {}, classe: "Trat. Solo", unidade: 'L', dosePadraoHa: 2, precoUnitario: 28.6935714286 },
  { id: 'pr-stoller-magnesio', empresaId: E, nome: "Stoller Magnésio", tipo: 'insumo', garantias: {}, classe: "Trat. Solo", unidade: 'L', dosePadraoHa: 2, precoUnitario: 23.3321428571 },
  { id: 'pr-verdadero', empresaId: E, nome: "Verdadero", tipo: 'insumo', garantias: {}, classe: "Trat. Solo", ingredienteAtivo: "Tiametoxam (300 g/Kg) + Ciproconazol (300 g/Kg)", unidade: 'kg', formulacao: 'WG', dosePadraoHa: 1, precoUnitario: 209.61352 },
]

/** Volume em estoque (aba "Estoque", coluna I). */
const ESTOQUE: [string, number][] = [
  ['pr-oberon', 36.5],
  ['pr-essencial-ph', 45],
  ['pr-helper-neutrum', 5],
  ['pr-boveria-pleno', 20],
  ['pr-cpnutri-cab', 100],
  ['pr-dacafe-cerrado', 180],
  ['pr-euproof', 140],
  ['pr-kafe-pos-colheita', 180],
  ['pr-kafe-florada', 180],
  ['pr-kafe-expansao', 180],
  ['pr-kafe-granacao', 180],
  ['pr-kafe-maturacao', 120],
  ['pr-stoller-ferro', 60],
  ['pr-cantus', 10.8],
  ['pr-miravis-duo', 40],
  ['pr-nativo-plus', 35],
  ['pr-priori-top', 15],
  ['pr-priori-xtra', 60],
  ['pr-sphere-max', 20],
  ['pr-alion', 2],
  ['pr-zapp-q-i', 80],
  ['pr-cartarys', 7],
  ['pr-curbix', 50],
  ['pr-curyom', 60],
  ['pr-fastac', 6],
  ['pr-influx', 1],
  ['pr-joiner', 10],
  ['pr-maxsan', 35],
  ['pr-piriproxifem', 40],
  ['pr-polytrin', 30],
  ['pr-rimon-supra', 7],
  ['pr-sperto', 30],
  ['pr-ochima', 20],
  ['pr-aureo', 160],
  ['pr-actara', 35],
  ['pr-prospera-fluid', 360],
  ['pr-stoller-boro', 140],
  ['pr-stoller-magnesio', 140],
  ['pr-verdadero', 35],
]
export const estoque: EntradaEstoque[] = ESTOQUE.map(([produtoId, quantidade]) => ({
  id: `es-${produtoId}`,
  empresaId: E,
  produtorId: 'p-valdir',
  produtoId,
  quantidade,
  data: INICIO_SAFRA,
  criadoPor: 'u-salmo',
}))

/**
 * Plano da safra: aba "P. A. - Planejado" (estágio, operação, data, % da área, produtos e dose/ha).
 * Aplicadas: as operações que aparecem na aba "Planejamento agronômico" (o que está sendo executado), de agosto a dezembro;
 * lá a "1° Pulverização" se chama só "Pulverização". Custo do que foi aplicado = R$ 56.841,84, como na planilha.
 */
type LinhaPlano = ['Produção' | 'Esqueletada', string, string, number, boolean, [string, number][]]
const PLANO: LinhaPlano[] = [
  ['Produção', "Pós colheita", '2026-08-01', 100, true, [['pr-essencial-ph', 0.15], ['pr-oberon', 0.5], ['pr-nativo-plus', 1], ['pr-curyom', 0.8], ['pr-aureo', 0.5], ['pr-kafe-pos-colheita', 5]]],
  ['Esqueletada', "Pós colheita", '2026-08-01', 100, true, [['pr-essencial-ph', 0.15], ['pr-oberon', 0.5], ['pr-nativo-plus', 1], ['pr-curyom', 0.8], ['pr-aureo', 0.5], ['pr-kafe-pos-colheita', 5]]],
  ['Produção', "Pré florada", '2026-09-01', 100, true, [['pr-essencial-ph', 0.15], ['pr-miravis-duo', 0.6], ['pr-polytrin', 0.6], ['pr-piriproxifem', 0.5], ['pr-aureo', 0.5], ['pr-cpnutri-cab', 2], ['pr-kafe-florada', 2.5]]],
  ['Esqueletada', "Pré florada", '2026-09-01', 100, true, [['pr-essencial-ph', 0.15], ['pr-miravis-duo', 0.6], ['pr-polytrin', 0.6], ['pr-piriproxifem', 0.5], ['pr-aureo', 0.5], ['pr-kafe-florada', 2.5]]],
  ['Produção', "Pós folhada", '2026-10-01', 100, true, [['pr-essencial-ph', 0.15], ['pr-miravis-duo', 0.6], ['pr-polytrin', 0.6], ['pr-piriproxifem', 0.5], ['pr-aureo', 0.5], ['pr-cpnutri-cab', 2], ['pr-kafe-florada', 2.5]]],
  ['Esqueletada', "Pós folhada", '2026-10-01', 100, true, [['pr-essencial-ph', 0.15], ['pr-miravis-duo', 0.6], ['pr-polytrin', 0.6], ['pr-piriproxifem', 0.5], ['pr-aureo', 0.5], ['pr-kafe-florada', 2.5]]],
  ['Produção', "1° Trat. Solo", '2026-10-01', 100, false, [['pr-verdadero', 1], ['pr-prospera-fluid', 5], ['pr-stoller-boro', 2], ['pr-stoller-magnesio', 2]]],
  ['Esqueletada', "1° Trat. Solo", '2026-10-01', 100, false, [['pr-verdadero', 1], ['pr-prospera-fluid', 5], ['pr-stoller-boro', 2], ['pr-stoller-magnesio', 2]]],
  ['Produção', "1° Pulverização", '2026-12-01', 100, true, [['pr-essencial-ph', 0.15], ['pr-cantus', 0.15], ['pr-sphere-max', 0.6], ['pr-curbix', 2], ['pr-aureo', 0.5], ['pr-kafe-expansao', 5]]],
  ['Esqueletada', "1° Pulverização", '2026-12-01', 100, true, [['pr-essencial-ph', 0.15], ['pr-cantus', 0.15], ['pr-sphere-max', 0.6], ['pr-aureo', 0.5], ['pr-kafe-expansao', 5]]],
  ['Produção', "1° Aplic. Herbicida", '2026-12-01', 60, false, [['pr-essencial-ph', 0.15], ['pr-zapp-q-i', 2], ['pr-ochima', 0.4]]],
  ['Esqueletada', "1° Aplic. Herbicida", '2026-12-01', 60, false, [['pr-essencial-ph', 0.15], ['pr-zapp-q-i', 2], ['pr-alion', 0.2], ['pr-aureo', 0.5]]],
  ['Produção', "2° Pulverização", '2027-01-01', 100, false, [['pr-essencial-ph', 0.15], ['pr-sperto', 1], ['pr-oberon', 0.5], ['pr-curyom', 0.8], ['pr-aureo', 0.5], ['pr-dacafe-cerrado', 3]]],
  ['Esqueletada', "2° Pulverização", '2027-01-01', 100, false, [['pr-essencial-ph', 0.15], ['pr-oberon', 0.5], ['pr-curyom', 0.8], ['pr-aureo', 0.5], ['pr-dacafe-cerrado', 3]]],
  ['Produção', "3° Pulverização", '2027-02-01', 100, false, [['pr-essencial-ph', 0.15], ['pr-boveria-pleno', 0.5], ['pr-priori-xtra', 0.75], ['pr-aureo', 0.5], ['pr-stoller-ferro', 1], ['pr-kafe-granacao', 5]]],
  ['Esqueletada', "3° Pulverização", '2027-02-01', 100, false, [['pr-essencial-ph', 0.15], ['pr-boveria-pleno', 0.5], ['pr-priori-xtra', 0.75], ['pr-aureo', 0.5], ['pr-stoller-ferro', 1], ['pr-kafe-granacao', 5]]],
  ['Produção', "2° Trat. Solo", '2027-02-01', 100, false, [['pr-actara', 1], ['pr-prospera-fluid', 5], ['pr-stoller-boro', 2], ['pr-stoller-magnesio', 2]]],
  ['Esqueletada', "2° Trat. Solo", '2027-02-01', 100, false, [['pr-actara', 1], ['pr-prospera-fluid', 5], ['pr-stoller-boro', 2], ['pr-stoller-magnesio', 2]]],
  ['Produção', "4° Pulverização", '2027-03-01', 100, false, [['pr-helper-neutrum', 0.15], ['pr-kafe-maturacao', 5], ['pr-priori-xtra', 0.75], ['pr-joiner', 0.3], ['pr-maxsan', 1], ['pr-aureo', 0.5]]],
  ['Esqueletada', "4° Pulverização", '2027-03-01', 100, false, [['pr-helper-neutrum', 0.15], ['pr-priori-xtra', 0.75], ['pr-joiner', 0.3], ['pr-maxsan', 1], ['pr-aureo', 0.5], ['pr-dacafe-cerrado', 3]]],
  ['Produção', "Pré colheita", '2027-05-01', 100, false, [['pr-essencial-ph', 0.15], ['pr-cantus', 0.15], ['pr-priori-top', 0.4], ['pr-euproof', 2], ['pr-aureo', 0.5], ['pr-dacafe-cerrado', 3]]],
  ['Esqueletada', "Pré colheita", '2027-05-01', 100, false, [['pr-essencial-ph', 0.15], ['pr-cantus', 0.15], ['pr-priori-top', 0.4], ['pr-euproof', 2], ['pr-aureo', 0.5]]],
  ['Produção', "2° Aplic. Herbicida", '2027-05-01', 100, false, [['pr-essencial-ph', 0.15], ['pr-zapp-q-i', 2], ['pr-ochima', 0.4]]],
  ['Esqueletada', "2° Aplic. Herbicida", '2027-05-01', 100, false, [['pr-essencial-ph', 0.15], ['pr-zapp-q-i', 2], ['pr-aureo', 0.5]]],
]
export const operacoes: OperacaoPlano[] = PLANO.map(([estagio, nome, data, percentualArea, aplicada, itens], i) => ({
  id: `op-${String(i + 1).padStart(2, '0')}`,
  empresaId: E,
  produtorId: 'p-valdir',
  safra: SAFRA,
  nome,
  dataSugerida: data,
  talhaoIds: estagio === 'Produção' ? PRODUCAO_VALDIR : ['t-esqueletada'],
  percentualArea,
  itens: itens.map(([produtoId, doseHa]) => ({ produtoId, doseHa })),
  aplicadaEm: aplicada ? data : undefined,
  criadoPor: 'u-salmo',
  criadoEm: CRIADO,
}))
