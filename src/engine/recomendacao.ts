/**
 * Motor de recomendação de adubação (lavoura em produção).
 *
 * Recebe análise + talhão + parâmetros escolhidos pelo técnico + método (configuração)
 * e devolve itens com memória de cálculo. Quando falta um número com fonte, o item sai
 * com valor null e aConferir: true. Nada é inventado.
 */
import type { AnaliseSolo, Produto, Talhao } from '@/domain/types'
import { calcularDerivados } from './derivados'
import { interpretarSolo, type ResultadoInterpretacao } from './interpretacao'
import { consultarTabela } from './tabela'
import type { ConfigMetodo, Passo } from './tipos'

export type ModoAplicacaoCalcario = 'superficie' | 'incorporado20cm' | 'incorporado30cm'

export interface ParametrosRecomendacao {
  /** PRNT do calcário que será usado (%). */
  prnt: number
  modoCalcario: ModoAplicacaoCalcario
  /** Teor de N na folha (g/kg); null = sem análise foliar. */
  nFoliar: number | null
  /** Classe de P escolhida pelo técnico (0 muito baixo … 4 muito bom) enquanto as faixas não estão cadastradas. */
  classeP: number | null
  /** Produto usado para cada nutriente. */
  produtoN: string
  produtoK: string
  /** Produto para o fósforo; null = só a dose do nutriente. */
  produtoP?: string | null
}

export type Nutriente = 'calagem' | 'gessagem' | 'N' | 'P2O5' | 'K2O'

export interface ProdutoAplicado {
  produtoId: string
  nome: string
  kgHa: number
  kgTotal: number
  gPlanta: number
  parcelas?: { percentual: number; kgHa: number; gPlanta: number }[]
}

export interface ItemRecomendacao {
  id: Nutriente
  titulo: string
  /** Dose do nutriente ou do corretivo. */
  dose: number | null
  unidade: string
  /** Frase curta para o produtor: o que fazer. */
  resumo: string
  passos: Passo[]
  aConferir: boolean
  observacao?: string
  produto?: ProdutoAplicado
}

export interface ResultadoRecomendacao {
  metodoId: string
  metodoVersao: string
  metodoNome: string
  plantasPorHa: number
  /** Área do talhão quando a recomendação foi gerada (ha). */
  areaHa?: number
  /** V% alvo do método usado (para o gráfico do relatório). */
  v2Alvo: number
  safra: string
  /** Classes do solo (0–20 cm) pelas faixas do método. */
  interpretacao: ResultadoInterpretacao[]
  itens: ItemRecomendacao[]
  derivados0a20: ReturnType<typeof calcularDerivados>
  derivados20a40: ReturnType<typeof calcularDerivados>
}

const FATOR_P: Record<ModoAplicacaoCalcario, keyof ConfigMetodo['calagem']['fatorP']> = {
  superficie: 'superficie',
  incorporado20cm: 'incorporado20cm',
  incorporado30cm: 'incorporado30cm',
}

const arred = (v: number, casas = 2) => Math.round(v * 10 ** casas) / 10 ** casas

export function plantasPorHectare(t: Talhao): number {
  return Math.round(10000 / (t.espacamentoEntreLinhasM * t.espacamentoEntrePlantasM))
}

export function gerarRecomendacao(
  metodo: ConfigMetodo,
  analise: AnaliseSolo,
  talhao: Talhao,
  params: ParametrosRecomendacao,
  produtos: Produto[],
): ResultadoRecomendacao {
  const d1 = calcularDerivados(analise.camada0a20)
  const d2 = calcularDerivados(analise.camada20a40)
  const plantas = plantasPorHectare(talhao)
  const itens: ItemRecomendacao[] = []

  // 1. Calagem por saturação por bases
  const p = metodo.calagem.fatorP[FATOR_P[params.modoCalcario]]
  const v2 = metodo.calagem.v2
  let nc: number | null = null
  if (d1.T !== null && d1.V !== null && params.prnt > 0) {
    nc = d1.V >= v2 ? 0 : arred(((d1.T * (v2 - d1.V)) / 100) * (100 / params.prnt) * p)
  }
  itens.push({
    id: 'calagem',
    titulo: 'Calcário',
    dose: nc,
    unidade: 't/ha',
    resumo:
      nc === null
        ? 'Faltam dados da análise para calcular o calcário.'
        : nc === 0
          ? 'Não precisa de calcário: o solo já está com a saturação por bases desejada.'
          : `Aplicar ${nc.toLocaleString('pt-BR')} t/ha de calcário (PRNT ${params.prnt}%).`,
    aConferir: !!metodo.calagem.aConferir,
    observacao: metodo.calagem.observacao,
    passos: [
      ...d1.passos.filter((x) => ['sb', 'ctc-t', 'v'].includes(x.id)),
      {
        id: 'nc',
        titulo: 'Necessidade de calagem (NC)',
        formula: 'NC = T × (V₂ − V₁) ÷ 100 × (100 ÷ PRNT) × p',
        entradas: { T: d1.T, 'V₂ (alvo)': v2, 'V₁ (atual)': d1.V, PRNT: params.prnt, p },
        resultado: nc,
        unidade: 't/ha',
        explicacao: `O calcário serve para subir a saturação por bases de ${d1.V === null ? '?' : arred(d1.V, 1)}% para ${v2}%. O fator p = ${p} corresponde à forma de aplicação escolhida.`,
        fonte: metodo.fonte,
        aConferir: !!metodo.calagem.aConferir,
      },
    ],
  })

  // 2. Gessagem (gatilhos na camada 20–40 cm)
  const g = metodo.gessagem.gatilhos
  const c2 = analise.camada20a40
  const motivos = [
    c2.Ca !== null && c2.Ca <= g.caMax ? `Ca ${c2.Ca} ≤ ${g.caMax}` : null,
    c2.Al !== null && c2.Al >= g.alMin ? `Al ${c2.Al} ≥ ${g.alMin}` : null,
    d2.m !== null && d2.m >= g.mMin ? `m ${arred(d2.m, 1)}% ≥ ${g.mMin}%` : null,
  ].filter(Boolean) as string[]
  const temDados20a40 = c2.Ca !== null || c2.Al !== null
  const ng = !temDados20a40 ? null : motivos.length === 0 ? 0 : nc === null ? null : arred(nc * metodo.gessagem.fracaoDaNC)
  itens.push({
    id: 'gessagem',
    titulo: 'Gesso agrícola',
    dose: ng,
    unidade: 't/ha',
    resumo: !temDados20a40
      ? 'Sem análise da camada 20–40 cm: não dá para avaliar o gesso.'
      : motivos.length === 0
        ? 'Não precisa de gesso: a camada de 20–40 cm não mostra deficiência de cálcio nem excesso de alumínio.'
        : `Aplicar ${ng?.toLocaleString('pt-BR') ?? '?'} t/ha de gesso para levar cálcio às raízes mais fundas.`,
    aConferir: motivos.length > 0,
    observacao: motivos.length > 0 ? 'Confirmar se a NC usada é a da camada 0–20 cm.' : undefined,
    passos: [
      {
        id: 'gatilho-gesso',
        titulo: 'Precisa de gesso? (camada 20–40 cm)',
        formula: `Ca ≤ ${g.caMax} ou Al ≥ ${g.alMin} ou m ≥ ${g.mMin}%`,
        entradas: { Ca: c2.Ca, Al: c2.Al, 'm%': d2.m },
        resultado: motivos.length,
        unidade: motivos.length ? `motivo(s): ${motivos.join('; ')}` : 'nenhum motivo',
        explicacao: 'O gesso desce no perfil do solo e leva cálcio para a raiz mais funda. Só é indicado quando a camada de baixo está pobre em cálcio ou com muito alumínio.',
        fonte: metodo.fonte,
      },
      {
        id: 'ng',
        titulo: 'Dose de gesso',
        formula: `NG = ${metodo.gessagem.fracaoDaNC * 100}% × NC`,
        entradas: { NC: nc },
        resultado: ng,
        unidade: 't/ha',
        explicacao: 'A dose de gesso é uma fração da dose de calcário.',
        fonte: metodo.fonte,
        aConferir: motivos.length > 0,
      },
    ],
  })

  const prod = talhao.produtividadeEsperadaScHa
  const emProducao = talhao.fase === 'producao' && prod !== null

  // 3. Nitrogênio
  const tabN = metodo.tabelas.find((t) => t.id === 'n-producao')
  const consN = emProducao && tabN && params.nFoliar !== null ? consultarTabela(tabN, prod!, params.nFoliar) : undefined
  const doseN = consN?.valor ?? null
  itens.push(
    itemNutriente({
      id: 'N',
      titulo: 'Nitrogênio (N)',
      dose: doseN,
      unidade: 'kg N/ha/ano',
      semDado: !emProducao
        ? 'Doses para lavoura em formação ainda não cadastradas neste método.'
        : params.nFoliar === null
          ? 'Informe o N da análise foliar. Qual coluna usar sem análise foliar está a conferir com o Salmo.'
          : 'Valores fora das faixas da tabela.',
      passo: tabN && {
        id: 'tabela-n',
        titulo: tabN.titulo,
        formula: `Tabela: ${tabN.linhas.variavel} × ${tabN.colunas.variavel}`,
        entradas: { 'Produtividade (sc/ha)': prod, 'N foliar (g/kg)': params.nFoliar },
        resultado: doseN,
        unidade: tabN.unidade,
        explicacao: consN
          ? `Para ${consN.rotuloLinha} sc/ha e N na folha na faixa ${consN.rotuloColuna} g/kg, a tabela indica ${doseN} kg de N por hectare no ano. Quanto mais café se espera colher, mais nitrogênio; quanto mais N a folha já tem, menos é preciso.`
          : 'Não foi possível consultar a tabela.',
        fonte: tabN.fonte,
        aConferir: tabN.aConferir,
      },
      produtoId: params.produtoN,
      garantia: 'N',
      tabelaAConferir: tabN?.aConferir ?? true,
      observacao: tabN?.observacao,
    }),
  )

  // 4. Fósforo
  const tabP = metodo.tabelas.find((t) => t.id === 'p-producao')
  const consP = emProducao && tabP && params.classeP !== null ? consultarTabela(tabP, prod!, params.classeP + 0.5) : undefined
  const doseP = consP?.valor ?? null
  itens.push(
    itemNutriente({
      id: 'P2O5',
      titulo: 'Fósforo (P₂O₅)',
      dose: doseP,
      unidade: 'kg P₂O₅/ha/ano',
      semDado: !emProducao ? 'Doses para lavoura em formação ainda não cadastradas neste método.' : 'Escolha a classe de P do solo (as faixas por argila/P-rem ainda não estão cadastradas).',
      passo: tabP && {
        id: 'tabela-p',
        titulo: tabP.titulo,
        formula: `Tabela: ${tabP.linhas.variavel} × classe de P`,
        entradas: { 'Produtividade (sc/ha)': prod, 'P no solo (mg/dm³)': analise.camada0a20.P },
        resultado: doseP,
        unidade: tabP.unidade,
        explicacao: consP
          ? `Com P "${consP.rotuloColuna}" no solo e ${consP.rotuloLinha} sc/ha esperadas, a tabela indica ${doseP} kg de P₂O₅ por hectare. Solo mais pobre em fósforo pede mais adubo.`
          : 'Não foi possível consultar a tabela.',
        fonte: tabP.fonte,
        aConferir: true,
      },
      produtoId: params.produtoP ?? undefined,
      garantia: 'P2O5',
      parcelar: false,
      tabelaAConferir: true,
      observacao: 'A classe de P foi escolhida pelo técnico; a classificação automática por argila/P-rem será cadastrada.',
    }),
  )

  // 5. Potássio
  const tabK = metodo.tabelas.find((t) => t.id === 'k2o-producao')
  const kSolo = analise.camada0a20.K
  const consK = emProducao && tabK && kSolo !== null ? consultarTabela(tabK, prod!, kSolo) : undefined
  const doseK = consK?.valor ?? null
  itens.push(
    itemNutriente({
      id: 'K2O',
      titulo: 'Potássio (K₂O)',
      dose: doseK,
      unidade: 'kg K₂O/ha/ano',
      semDado: !emProducao
        ? 'Doses para lavoura em formação ainda não cadastradas neste método.'
        : consK
          ? `A tabela já encontra a faixa (${consK.rotuloLinha} sc/ha, K ${consK.rotuloColuna} mg/dm³), mas os números de K₂O ainda não foram conferidos na fonte.`
          : 'Faltam dados para consultar a tabela.',
      passo: tabK && {
        id: 'tabela-k',
        titulo: tabK.titulo,
        formula: `Tabela: ${tabK.linhas.variavel} × ${tabK.colunas.variavel}`,
        entradas: { 'Produtividade (sc/ha)': prod, 'K no solo (mg/dm³)': kSolo },
        resultado: doseK,
        unidade: tabK.unidade,
        explicacao: 'Quanto mais café se espera colher, mais potássio; quanto mais K o solo já tem, menos é preciso.',
        fonte: tabK.fonte,
        aConferir: true,
      },
      produtoId: params.produtoK,
      garantia: 'K2O',
      tabelaAConferir: true,
      observacao: tabK?.observacao,
    }),
  )

  return { metodoId: metodo.id, metodoVersao: metodo.versao, metodoNome: metodo.nome, plantasPorHa: plantas, areaHa: talhao.areaHa, v2Alvo: v2, safra: analise.safra, interpretacao: interpretarSolo(metodo, analise.camada0a20), itens, derivados0a20: d1, derivados20a40: d2 }

  function itemNutriente(o: {
    id: Nutriente
    titulo: string
    dose: number | null
    unidade: string
    semDado: string
    passo?: Passo
    produtoId?: string
    garantia?: 'N' | 'K2O' | 'P2O5'
    /** false = aplicar de uma vez (ex.: fósforo). */
    parcelar?: boolean
    tabelaAConferir: boolean
    observacao?: string
  }): ItemRecomendacao {
    const passos: Passo[] = o.passo ? [o.passo] : []
    let produto: ProdutoAplicado | undefined
    const prodInfo = produtos.find((x) => x.id === o.produtoId)
    const garantia = o.garantia && prodInfo?.garantias[o.garantia]
    if (o.dose !== null && prodInfo && garantia) {
      const kgHa = arred(o.dose / (garantia / 100), 0)
      const gPlanta = arred((kgHa * 1000) / plantas, 1)
      passos.push({
        id: `produto-${o.id}`,
        titulo: `Quanto de ${prodInfo.nome}`,
        formula: `kg/ha de produto = dose ÷ ${garantia}% · g/planta = kg/ha × 1000 ÷ plantas/ha`,
        entradas: { dose: o.dose, [`garantia (%)`]: garantia, 'plantas/ha': plantas },
        resultado: kgHa,
        unidade: 'kg/ha de produto',
        explicacao: `${prodInfo.nome} tem ${garantia}% de ${{ N: 'N', K2O: 'K₂O', P2O5: 'P₂O₅' }[o.garantia!]}. Para entregar ${o.dose} kg do nutriente são necessários ${kgHa} kg do produto por hectare, ou ${gPlanta} g por planta no ano.`,
      })
      const parc = metodo.parcelamento
      produto = {
        produtoId: prodInfo.id,
        nome: prodInfo.nome,
        kgHa,
        kgTotal: arred(kgHa * talhao.areaHa, 0),
        gPlanta,
        parcelas: o.parcelar === false ? undefined : parc.percentuais.map((pc) => ({ percentual: pc, kgHa: arred((kgHa * pc) / 100, 0), gPlanta: arred((gPlanta * pc) / 100, 1) })),
      }
    }
    return {
      id: o.id,
      titulo: o.titulo,
      dose: o.dose,
      unidade: o.unidade,
      resumo: o.dose === null ? o.semDado : produto ? `${o.dose} kg/ha no ano: ${produto.gPlanta.toLocaleString('pt-BR')} g de ${produto.nome} por planta.` : `${o.dose} kg/ha no ano.`,
      passos,
      aConferir: o.tabelaAConferir,
      observacao: o.observacao,
      produto,
    }
  }
}
