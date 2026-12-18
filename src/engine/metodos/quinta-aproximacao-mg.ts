import { metodoSalmo } from './salmo'
/**
 * 5ª Aproximação – MG (Guimarães et al., 1999), café arábica.
 *
 * REGRA DO PROJETO: só entram números com fonte (ver conhecimento/agro-salmo-contexto.md, seção 7).
 * O que ainda não foi conferido fica como null / aConferir: true e aparece assim na tela.
 */
import type { ConfigMetodo } from '../tipos'

const FONTE_N = 'Guimarães et al. (1999), 5ª Aproximação MG – tabela de N para arábica em produção'
const FONTE_P =
  'Guimarães et al. (1999), 5ª Aproximação MG – conferido na Tabela 4 de Embrapa Café (2022), Boas práticas agrícolas aplicadas à lavoura cafeeira para MG, p. 44'
const FONTE_K =
  'Guimarães et al. (1999), 5ª Aproximação MG – conferido na Tabela 3 de Embrapa Café (2022), Boas práticas agrícolas aplicadas à lavoura cafeeira para MG, p. 43'

export const quintaAproximacaoMG: ConfigMetodo = {
  id: 'quinta-aproximacao-mg',
  nome: '5ª Aproximação – MG',
  versao: '1999',
  regiao: 'Minas Gerais',
  especies: ['arabica'],
  fonte: 'Comissão de Fertilidade do Solo do Estado de Minas Gerais, 1999',
  oficial: true,
  calagem: {
    metodo: 'saturacao-bases',
    // V% alvo de 60% (alguns autores usam 50%): confirmar com o Salmo.
    v2: 60,
    fatorP: { superficie: 0.5, incorporado20cm: 1.0, incorporado30cm: 1.5 },
    aConferir: true,
    observacao: 'V% alvo de 60% a confirmar com o Salmo (alguns autores usam 50%).',
  },
  gessagem: {
    gatilhos: { caMax: 0.4, alMin: 0.5, mMin: 30 },
    fracaoDaNC: 0.25,
  },
  interpretacao: [
    {
      variavel: 'K',
      nome: 'Potássio',
      unidade: 'mg/dm³',
      faixas: [
        { classe: 'baixo', min: null, max: 60 },
        { classe: 'medio', min: 60, max: 120 },
        { classe: 'bom', min: 120, max: 200 },
        { classe: 'alto', min: 200, max: null },
      ],
      fonte: FONTE_K,
      observacao: 'Na fonte as classes se chamam Baixa, Média, Boa e Muito boa (aqui, Alto = Muito boa).',
    },
    // As demais ainda não têm faixas com fonte no projeto: ficam vazias até serem cadastradas.
    { variavel: 'P', nome: 'Fósforo', unidade: 'mg/dm³', faixas: [], fonte: '', aConferir: true, observacao: 'As classes de P dependem de argila ou P-rem: estão na classificação de P do método (Tabela 4) e aparecem na recomendação.' },
    { variavel: 'Ca', nome: 'Cálcio', unidade: 'cmolc/dm³', faixas: [], fonte: '', aConferir: true },
    { variavel: 'Mg', nome: 'Magnésio', unidade: 'cmolc/dm³', faixas: [], fonte: '', aConferir: true },
    { variavel: 'MO', nome: 'Matéria orgânica', unidade: 'dag/kg', faixas: [], fonte: '', aConferir: true },
    { variavel: 'V', nome: 'Saturação por bases', unidade: '%', faixas: [], fonte: '', aConferir: true },
    { variavel: 'm', nome: 'Saturação por alumínio', unidade: '%', faixas: [], fonte: '', aConferir: true },
  ],
  // Tabela 4 (p. 44) da Embrapa Café (2022), fonte Guimarães et al. (1999): limites de P disponível por argila ou P-rem.
  // Cada lista: P abaixo do 1º = muito baixo; até o 2º baixo; até o 3º médio; até o 4º bom; acima = muito bom.
  classificacaoP: {
    extrator: 'mehlich1',
    porPrem: [
      { rotulo: '0–4 mg/L', min: 0, max: 4, limites: [2.3, 3.2, 4.5, 6.8] },
      { rotulo: '4–10 mg/L', min: 4, max: 10, limites: [3.0, 4.5, 6.2, 9.4] },
      { rotulo: '10–19 mg/L', min: 10, max: 19, limites: [4.5, 6.2, 8.5, 13.1] },
      { rotulo: '19–30 mg/L', min: 19, max: 30, limites: [6.0, 8.5, 11.9, 18.0] },
      { rotulo: '30–44 mg/L', min: 30, max: 44, limites: [8.3, 11.9, 16.4, 24.8] },
      { rotulo: '44–60 mg/L', min: 44, max: 60, maxInclusivo: true, limites: [11.3, 16.4, 22.5, 33.8] },
    ],
    porArgila: [
      { rotulo: '0–15%', min: 0, max: 15, limites: [7.5, 15.0, 22.5, 33.8] },
      { rotulo: '15–35%', min: 15, max: 35, limites: [5.0, 9.0, 15.0, 22.5] },
      { rotulo: '35–60%', min: 35, max: 60, limites: [3.0, 6.0, 9.0, 13.5] },
      { rotulo: '60–100%', min: 60, max: 100, maxInclusivo: true, limites: [1.9, 4.0, 6.0, 9.0] },
    ],
    fonte: FONTE_P,
    observacao:
      'Usa o P-rem quando o laudo traz; senão, a argila (escolha do sistema, a confirmar com o Salmo). O cabeçalho da fonte diz "Teor de P-rem no solo (mg/dm³)", mas os valores são do P disponível (Mehlich-1).',
  },
  tabelas: [
    {
      id: 'n-producao',
      titulo: 'Nitrogênio – lavoura em produção',
      unidade: 'kg N/ha/ano',
      linhas: {
        variavel: 'Produtividade esperada (sc/ha)',
        faixas: [
          { rotulo: '< 20', min: null, max: 20 },
          { rotulo: '20–30', min: 20, max: 30 },
          { rotulo: '30–40', min: 30, max: 40 },
          { rotulo: '40–50', min: 40, max: 50 },
          { rotulo: '50–60', min: 50, max: 60 },
          { rotulo: '> 60', min: 60, max: null },
        ],
      },
      colunas: {
        variavel: 'N na folha (g/kg)',
        faixas: [
          { rotulo: '< 25', min: null, max: 25.5 },
          { rotulo: '26–30', min: 25.5, max: 30.5 },
          { rotulo: '31–35', min: 30.5, max: 35.5 },
        ],
      },
      valores: [
        [200, 140, 80],
        [250, 175, 110],
        [300, 220, 140],
        [350, 260, 170],
        [400, 300, 200],
        [450, 340, 230],
      ],
      fonte: FONTE_N,
      observacao:
        'Os limites exatos entre faixas (ex.: 25 a 26 g/kg na folha) e qual coluna usar sem análise foliar estão a conferir com o Salmo. A Tabela 3 da Embrapa Café (2022) traz só uma coluna de N, igual à de N na folha abaixo de 25 g/kg.',
      aConferir: true,
    },
    {
      id: 'p-producao',
      titulo: 'Fósforo – lavoura em produção',
      unidade: 'kg P₂O₅/ha/ano',
      linhas: {
        variavel: 'Produtividade esperada (sc/ha)',
        faixas: [
          { rotulo: '< 20', min: null, max: 20 },
          { rotulo: '21–30', min: 20, max: 30 },
          { rotulo: '31–40', min: 30, max: 40 },
          { rotulo: '41–50', min: 40, max: 50 },
          { rotulo: '51–60', min: 50, max: 60 },
          { rotulo: '> 60', min: 60, max: null },
        ],
      },
      colunas: {
        // A classe de P vem de classificacaoP (argila ou P-rem), ou da escolha do técnico.
        variavel: 'Classe de P no solo (índice: 0 muito baixo … 4 muito bom)',
        faixas: [
          { rotulo: 'Muito baixo', min: 0, max: 1 },
          { rotulo: 'Baixo', min: 1, max: 2 },
          { rotulo: 'Médio', min: 2, max: 3 },
          { rotulo: 'Bom', min: 3, max: 4 },
          { rotulo: 'Muito bom', min: 4, max: 5 },
        ],
      },
      valores: [
        [30, 20, 10, 0, 0],
        [40, 30, 20, 0, 0],
        [50, 40, 25, 0, 0],
        [60, 50, 30, 15, 0],
        // Corrigido em 18/12/2026 pela Tabela 4 (p. 44): antes 55 e 60 na coluna "Baixo".
        [70, 60, 35, 18, 0],
        [80, 70, 40, 20, 0],
      ],
      fonte: FONTE_P,
      observacao:
        '"---" na fonte = sem dose (0). A classe de P sai do P-rem ou da argila (Tabela 4); o técnico pode trocar.',
    },
    {
      id: 'k2o-producao',
      titulo: 'Potássio – lavoura em produção',
      unidade: 'kg K₂O/ha/ano',
      linhas: {
        variavel: 'Produtividade esperada (sc/ha)',
        faixas: [
          { rotulo: '< 20', min: null, max: 20 },
          { rotulo: '20–30', min: 20, max: 30 },
          { rotulo: '30–40', min: 30, max: 40 },
          { rotulo: '40–50', min: 40, max: 50 },
          { rotulo: '50–60', min: 50, max: 60 },
          { rotulo: '> 60', min: 60, max: null },
        ],
      },
      colunas: {
        variavel: 'K no solo (mg/dm³)',
        faixas: [
          { rotulo: '< 60', min: null, max: 60 },
          { rotulo: '60–120', min: 60, max: 120 },
          { rotulo: '120–200', min: 120, max: 200 },
          { rotulo: '> 200', min: 200, max: null },
        ],
      },
      // Conferido em 18/12/2026 no print da Tabela 3 (p. 43) enviado pelo Hudson. "---" na fonte = sem dose (0).
      valores: [
        [200, 150, 100, 0],
        [250, 190, 125, 0],
        [300, 225, 150, 0],
        [350, 260, 175, 50],
        [400, 300, 200, 75],
        [450, 340, 225, 100],
      ],
      fonte: FONTE_K,
      observacao: '"---" na fonte (K acima de 200 mg/dm³ e produtividade até 40 sc/ha) = sem dose de K₂O.',
    },
  ],
  parcelamento: {
    percentuais: [40, 30, 30],
    epoca: 'Durante o período chuvoso, a cada 50–60 dias',
    fonte: 'Exemplo citado na pesquisa (N e K em 3 ou 4 parcelas)',
    aConferir: true,
  },
}

export const METODOS_OFICIAIS: ConfigMetodo[] = [quintaAproximacaoMG, metodoSalmo]
