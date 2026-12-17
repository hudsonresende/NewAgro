import type { ConfigMetodo } from '../tipos'

const FONTE = 'Planilhas do Salmo "Recomendação de adubações" e "Planejamento agronômico" (recebidas em 17/12/2026)'
const A_CONFERIR = 'Números copiados das planilhas do Salmo; falta ele confirmar de onde vêm.'

/**
 * Método do Salmo: calagem por V% conforme a CTC e adubação por balanço
 * (corrigir o solo até um teor alvo + repor o que cada saca exporta).
 * Laudo no padrão SP/IAC (mmolc/dm³, P resina). Todos os números vêm das planilhas dele.
 */
export const metodoSalmo: ConfigMetodo = {
  id: 'salmo-balanco',
  nome: 'Método do Salmo (balanço)',
  versao: '2026-12-17',
  regiao: 'Conforme as planilhas do Salmo',
  especies: ['arabica'],
  fonte: FONTE,
  oficial: true,
  calagem: {
    metodo: 'saturacao-bases',
    // Usado só se a CTC não cair em nenhuma faixa (não acontece: as faixas cobrem tudo).
    v2: 70,
    // Planilha: CTC em mmolc/dm³ (<50 → 85%; <60 → 80%; <70 → 75%; ≤100 → 70%; acima → 60%). Aqui em cmolc/dm³ (÷ 10).
    v2PorCTC: [
      { ctcMin: null, ctcMax: 5, v2: 85 },
      { ctcMin: 5, ctcMax: 6, v2: 80 },
      { ctcMin: 6, ctcMax: 7, v2: 75 },
      { ctcMin: 7, ctcMax: 10, maxInclusivo: true, v2: 70 },
      { ctcMin: 10, ctcMax: null, v2: 60 },
    ],
    fatorP: { superficie: 1, incorporado20cm: 1, incorporado30cm: 1 },
    usaPRNT: false,
    usaModoAplicacao: false,
    aConferir: true,
    observacao:
      'Na planilha do Salmo a CTC é H + SB (sem o Al). O sistema usa a CTC a pH 7, (H+Al) + SB. A diferença é pequena com pouco Al, mas cresce em solo ácido: confirmar com o Salmo.',
  },
  gessagem: null,
  interpretacao: [],
  tabelas: [],
  balancos: [
    {
      nutriente: 'N',
      titulo: 'Nitrogênio (N)',
      unidade: 'kg N/ha/ano',
      porSaca: { producao: 2.9, vegetacao: 4 },
      fonte: FONTE,
      aConferir: true,
      observacao: A_CONFERIR,
    },
    {
      nutriente: 'P2O5',
      titulo: 'Fósforo (P₂O₅)',
      unidade: 'kg P₂O₅/ha/ano',
      solo: {
        variavel: 'P',
        unidadeTeor: 'mg/dm³',
        alvo: null,
        alvoPorExtrator: { resina: 40, mehlich1: 25 },
        fator: 4.58,
        explicacaoFator: 'Cada 1 mg/dm³ de P na camada 0–20 cm equivale a 2 kg de P por hectare; × 2,29 para P₂O₅ = 4,58 kg de P₂O₅ por hectare.',
      },
      porSaca: { producao: 0.33, vegetacao: 0.33 },
      fonte: FONTE,
      aConferir: true,
      observacao: A_CONFERIR,
    },
    {
      nutriente: 'K2O',
      titulo: 'Potássio (K₂O)',
      unidade: 'kg K₂O/ha/ano',
      solo: {
        variavel: 'K',
        unidadeTeor: 'mmolc/dm³',
        alvo: 3,
        fator: 94.231,
        explicacaoFator: '1 mmolc/dm³ de K = 39,1 mg/dm³; na camada 0–20 cm (× 2) são 78,2 kg de K por hectare; × 1,205 para K₂O = 94,231 kg de K₂O por hectare.',
      },
      porSaca: { producao: 3.3, vegetacao: 3.2 },
      fonte: FONTE,
      aConferir: true,
      observacao: A_CONFERIR,
    },
    ...(
      [
        ['B', 'Boro (B)', 0.8],
        ['Cu', 'Cobre (Cu)', 2],
        ['Mn', 'Manganês (Mn)', 25],
        ['Zn', 'Zinco (Zn)', 4],
      ] as const
    ).map(([n, titulo, alvo]) => ({
      nutriente: n,
      titulo,
      unidade: `kg ${n}/ha`,
      solo: { variavel: n, unidadeTeor: 'mg/dm³', alvo, fator: 2, explicacaoFator: 'Cada 1 mg/dm³ que falta na camada 0–20 cm corresponde a 2 kg do nutriente por hectare.' },
      porSaca: { producao: 0, vegetacao: 0 },
      fonte: FONTE,
      aConferir: true,
      observacao: A_CONFERIR,
    })),
  ],
  parcelamento: null,
}
