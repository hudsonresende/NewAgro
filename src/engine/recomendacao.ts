/**
 * Motor de recomendação de adubação (lavoura em produção).
 *
 * Recebe análise + talhão + parâmetros escolhidos pelo técnico + método (configuração)
 * e devolve itens com memória de cálculo. Quando falta um número com fonte, o item sai
 * com valor null e aConferir: true. Nada é inventado.
 */
import { teorEm } from '@/domain/laudo'
import type { AnaliseSolo, Produto, Talhao } from '@/domain/types'
import { classificarP, ROTULOS_CLASSE_P } from './classeP'
import { calcularDerivados } from './derivados'
import { interpretarSolo, type ResultadoInterpretacao } from './interpretacao'
import { consultarTabela } from './tabela'
import type { ConfigMetodo, FaixaV2, NutrienteBalanco, Passo, RegraBalanco } from './tipos'

export type ModoAplicacaoCalcario = 'superficie' | 'incorporado20cm' | 'incorporado30cm'

export interface ParametrosRecomendacao {
  /** PRNT do calcário que será usado (%). */
  prnt: number
  modoCalcario: ModoAplicacaoCalcario
  /** Teor de N na folha (g/kg); null = sem análise foliar. */
  nFoliar: number | null
  /** Classe de P escolhida pelo técnico (0 muito baixo … 4 muito bom); null = a do método, pela argila ou P-rem. */
  classeP: number | null
  /** Produto usado para cada nutriente. */
  produtoN: string
  produtoK: string
  /** Produto para o fósforo; null = só a dose do nutriente. */
  produtoP?: string | null
  /** Produto para cada micronutriente (B, Cu, Mn, Zn); ausente ou null = só a dose. */
  produtosMicro?: Partial<Record<Micronutriente, string | null>>
  /** Produção esperada nesta safra (sc/ha). Ausente = a do cadastro do talhão; null = não informada. */
  produtividade?: number | null
}

/** Valores iniciais da tela de recomendação. */
export const PARAMETROS_INICIAIS: ParametrosRecomendacao = {
  prnt: 100,
  modoCalcario: 'superficie',
  nFoliar: null,
  classeP: null,
  produtoN: 'pr-ureia',
  produtoK: 'pr-kcl',
  produtoP: null,
}

export type Nutriente = 'calagem' | 'gessagem' | NutrienteBalanco
export type Micronutriente = 'B' | 'Cu' | 'Mn' | 'Zn'
export type Garantia = 'N' | 'P2O5' | 'K2O' | Micronutriente
const NOME_GARANTIA: Record<Garantia, string> = { N: 'N', K2O: 'K₂O', P2O5: 'P₂O₅', B: 'B', Cu: 'Cu', Mn: 'Mn', Zn: 'Zn' }

/** V% alvo do método para a CTC da análise. */
export function v2DoMetodo(calagem: ConfigMetodo['calagem'], T: number | null): { v2: number | null; faixa?: FaixaV2 } {
  if (!calagem.v2PorCTC?.length) return { v2: calagem.v2 }
  if (T === null) return { v2: null }
  const faixa = calagem.v2PorCTC.find((f) => (f.ctcMin === null || T >= f.ctcMin) && (f.ctcMax === null || T < f.ctcMax || (!!f.maxInclusivo && T === f.ctcMax)))
  return { v2: faixa?.v2 ?? null, faixa }
}

const textoFaixa = (f: FaixaV2) =>
  f.ctcMin === null ? `CTC abaixo de ${f.ctcMax}` : f.ctcMax === null ? `CTC acima de ${f.ctcMin}` : `CTC de ${f.ctcMin} a ${f.ctcMax}${f.maxInclusivo ? ' (inclusive)' : ''}`

export interface ProdutoAplicado {
  produtoId: string
  nome: string
  kgHa: number
  kgTotal: number
  /** null = talhão sem espaçamento (sem plantas por hectare). */
  gPlanta: number | null
  parcelas?: { percentual: number; kgHa: number; gPlanta: number | null }[]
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
  /** null = talhão sem espaçamento informado. */
  plantasPorHa: number | null
  /** Área do talhão quando a recomendação foi gerada (ha). */
  areaHa?: number
  /** V% alvo do método usado (para o gráfico do relatório). */
  v2Alvo: number
  safra: string
  /** Classes do solo (0–20 cm) pelas faixas do método. */
  interpretacao: ResultadoInterpretacao[]
  itens: ItemRecomendacao[]
  /** Presente quando a dose veio da média das amostras da propriedade. */
  media?: { amostras: number; talhoes: string[] }
  derivados0a20: ReturnType<typeof calcularDerivados>
  derivados20a40: ReturnType<typeof calcularDerivados>
}

const FATOR_P: Record<ModoAplicacaoCalcario, keyof ConfigMetodo['calagem']['fatorP']> = {
  superficie: 'superficie',
  incorporado20cm: 'incorporado20cm',
  incorporado30cm: 'incorporado30cm',
}

const arred = (v: number, casas = 2) => Math.round(v * 10 ** casas) / 10 ** casas

export function plantasPorHectare(t: Talhao): number | null {
  if (!t.espacamentoEntreLinhasM || !t.espacamentoEntrePlantasM) return null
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
  const usaModo = metodo.calagem.usaModoAplicacao !== false
  const usaPRNT = metodo.calagem.usaPRNT !== false
  const p = usaModo ? metodo.calagem.fatorP[FATOR_P[params.modoCalcario]] : 1
  const prnt = usaPRNT ? params.prnt : 100
  const { v2, faixa: faixaV2 } = v2DoMetodo(metodo.calagem, d1.T)
  let nc: number | null = null
  if (d1.T !== null && d1.V !== null && v2 !== null && prnt > 0) {
    nc = d1.V >= v2 ? 0 : arred(((d1.T * (v2 - d1.V)) / 100) * (100 / prnt) * p)
  }
  const passosCalagem: Passo[] = [...d1.passos.filter((x) => ['sb', 'ctc-t', 'v'].includes(x.id))]
  if (faixaV2 || metodo.calagem.v2PorCTC?.length) {
    passosCalagem.push({
      id: 'v2-ctc',
      titulo: 'V% desejado para esta CTC',
      formula: 'V₂ pela faixa de CTC (T) do método',
      entradas: { 'T (cmolc/dm³)': d1.T },
      resultado: v2,
      unidade: '%',
      explicacao: faixaV2 ? `Com ${textoFaixa(faixaV2)} cmolc/dm³, o método pede saturação por bases de ${v2}%. Solos com CTC menor pedem V% maior.` : 'A CTC desta análise não cai em nenhuma faixa do método.',
      fonte: metodo.fonte,
      aConferir: !!metodo.calagem.aConferir,
    })
  }
  passosCalagem.push({
    id: 'nc',
    titulo: 'Necessidade de calagem (NC)',
    formula: usaPRNT || usaModo ? 'NC = T × (V₂ − V₁) ÷ 100 × (100 ÷ PRNT) × p' : 'NC = T × (V₂ − V₁) ÷ 100',
    entradas: usaPRNT || usaModo ? { T: d1.T, 'V₂ (alvo)': v2, 'V₁ (atual)': d1.V, PRNT: prnt, p } : { T: d1.T, 'V₂ (alvo)': v2, 'V₁ (atual)': d1.V },
    resultado: nc,
    unidade: 't/ha',
    explicacao:
      `O calcário serve para subir a saturação por bases de ${d1.V === null ? '?' : arred(d1.V, 1)}% para ${v2 ?? '?'}%.` +
      (usaModo ? ` O fator p = ${p} corresponde à forma de aplicação escolhida.` : ' Este método não usa fator de profundidade (considera incorporação em 0–20 cm).') +
      (usaPRNT ? '' : ' Também não corrige pelo PRNT (considera calcário com PRNT 100%).'),
    fonte: metodo.fonte,
    aConferir: !!metodo.calagem.aConferir,
  })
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
          : `Aplicar ${nc.toLocaleString('pt-BR')} t/ha de calcário${usaPRNT ? ` (PRNT ${prnt}%)` : ''}.`,
    aConferir: !!metodo.calagem.aConferir,
    observacao: metodo.calagem.observacao,
    passos: passosCalagem,
  })

  // 2. Gessagem (gatilhos na camada 20–40 cm), quando o método recomenda
  const gess = metodo.gessagem
  if (gess) {
  const g = gess.gatilhos
  const c2 = analise.camada20a40
  const motivos = [
    c2.Ca !== null && c2.Ca <= g.caMax ? `Ca ${c2.Ca} ≤ ${g.caMax}` : null,
    c2.Al !== null && c2.Al >= g.alMin ? `Al ${c2.Al} ≥ ${g.alMin}` : null,
    d2.m !== null && d2.m >= g.mMin ? `m ${arred(d2.m, 1)}% ≥ ${g.mMin}%` : null,
  ].filter(Boolean) as string[]
  const temDados20a40 = c2.Ca !== null || c2.Al !== null
  const ng = !temDados20a40 ? null : motivos.length === 0 ? 0 : nc === null ? null : arred(nc * gess.fracaoDaNC)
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
        formula: `NG = ${gess.fracaoDaNC * 100}% × NC`,
        entradas: { NC: nc },
        resultado: ng,
        unidade: 't/ha',
        explicacao: 'A dose de gesso é uma fração da dose de calcário.',
        fonte: metodo.fonte,
        aConferir: motivos.length > 0,
      },
    ],
  })
  }

  const prod = params.produtividade !== undefined ? params.produtividade : talhao.produtividadeEsperadaScHa
  const balanco = (n: NutrienteBalanco) => metodo.balancos?.find((b) => b.nutriente === n)
  const emProducao = talhao.fase === 'producao' && prod !== null
  const semTabela =
    talhao.fase === 'esqueletada'
      ? 'Doses para lavoura esqueletada ainda não cadastradas neste método (a conferir com o Salmo).'
      : 'Doses para lavoura em formação ainda não cadastradas neste método.'

  // 3. Nitrogênio
  const regraN = balanco('N')
  if (regraN) itens.push(itemBalanco(regraN, params.produtoN, 'N', true))
  else {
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
          ? semTabela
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
  }

  // 4. Fósforo
  const regraP2O5 = balanco('P2O5')
  if (regraP2O5) itens.push(itemBalanco(regraP2O5, params.produtoP ?? undefined, 'P2O5', false))
  else {
    const tabP = metodo.tabelas.find((t) => t.id === 'p-producao')
    // Classe de P: a escolhida pelo técnico vale; sem escolha, a automática (argila ou P-rem).
    const auto = classificarP(metodo, analise)
    const manual = params.classeP !== null
    const classeP = manual ? params.classeP : auto.classe
    const consP = emProducao && tabP && classeP !== null ? consultarTabela(tabP, prod!, classeP + 0.5) : undefined
    const doseP = consP?.valor ?? null
    const passoTabela: Passo | undefined = tabP && {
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
      aConferir: tabP.aConferir,
    }
    const passosP = [!manual && auto.classe !== null ? auto.passo : undefined, passoTabela].filter(Boolean) as Passo[]
    const observacaoP = manual
      ? `Classe de P escolhida pelo técnico: ${ROTULOS_CLASSE_P.at(params.classeP!)}${auto.classe !== null ? ` (pelo ${auto.base} seria ${auto.rotulo.toLowerCase()})` : ''}.`
      : auto.classe !== null
        ? `Classe de P pelo ${auto.base}: ${auto.rotulo.toLowerCase()}. O técnico pode trocar.`
        : undefined
    itens.push(
      itemNutriente({
        id: 'P2O5',
        titulo: 'Fósforo (P₂O₅)',
        dose: doseP,
        unidade: 'kg P₂O₅/ha/ano',
        semDado: !emProducao ? semTabela : `${auto.classe === null ? auto.motivo : ''} Escolha a classe de P do solo.`.trim(),
        passos: passosP,
        produtoId: params.produtoP ?? undefined,
        garantia: 'P2O5',
        parcelar: false,
        tabelaAConferir: (tabP ? !!tabP.aConferir : true) || (!manual && auto.classe !== null && !!metodo.classificacaoP?.aConferir),
        observacao: observacaoP,
      }),
    )
  }

  // 5. Potássio
  const regraK2O = balanco('K2O')
  if (regraK2O) itens.push(itemBalanco(regraK2O, params.produtoK, 'K2O', true))
  else {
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
          ? semTabela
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
          explicacao: consK && doseK !== null
            ? `Com K de ${consK.rotuloColuna} mg/dm³ no solo e ${consK.rotuloLinha} sc/ha esperadas, a tabela indica ${doseK} kg de K₂O por hectare. Quanto mais café se espera colher, mais potássio; quanto mais K o solo já tem, menos é preciso.`
            : 'Quanto mais café se espera colher, mais potássio; quanto mais K o solo já tem, menos é preciso.',
          fonte: tabK.fonte,
          aConferir: tabK.aConferir,
        },
        produtoId: params.produtoK,
        garantia: 'K2O',
        tabelaAConferir: tabK ? !!tabK.aConferir : true,
        observacao: tabK?.observacao,
      }),
    )
  }

  // 6. Micronutrientes (só pela regra de balanço)
  for (const n of ['B', 'Cu', 'Mn', 'Zn'] as const) {
    const r = balanco(n)
    if (r) itens.push(itemBalanco(r, params.produtosMicro?.[n] ?? undefined, n, false))
  }

  return { metodoId: metodo.id, metodoVersao: metodo.versao, metodoNome: metodo.nome, plantasPorHa: plantas, areaHa: talhao.areaHa, v2Alvo: v2 ?? metodo.calagem.v2, safra: analise.safra, interpretacao: interpretarSolo(metodo, analise.camada0a20), itens, derivados0a20: d1, derivados20a40: d2 }

  /** dose = max(0, alvo − teor) × fator + produção × (kg/sc produção + kg/sc vegetação) */
  function itemBalanco(r: RegraBalanco, produtoId?: string, garantia?: Garantia, parcelar = true): ItemRecomendacao {
    const passos: Passo[] = []
    let parteSolo: number | null = 0
    let faltando: string | null = null
    if (r.solo) {
      const extrator = analise.extratorP ?? 'mehlich1'
      const alvo = r.solo.alvoPorExtrator ? (r.solo.alvoPorExtrator[extrator] ?? null) : r.solo.alvo
      const teor = teorEm(analise.camada0a20, r.solo.variavel, r.solo.unidadeTeor)
      const nomeExtrator = r.solo.variavel === 'P' ? (extrator === 'resina' ? ' (resina)' : ' (Mehlich-1)') : ''
      if (alvo === null) faltando = `O método não tem teor alvo de ${r.solo.variavel} para o extrator desta análise${nomeExtrator}.`
      else if (teor === null) faltando = `Falta o ${r.solo.variavel} na análise.`
      parteSolo = alvo === null || teor === null ? null : arred(Math.max(0, alvo - teor) * r.solo.fator, 2)
      passos.push({
        id: `solo-${r.nutriente}`,
        titulo: `Corrigir o solo até o teor desejado`,
        formula: `solo = máx(0, alvo − teor) × ${r.solo.fator.toLocaleString('pt-BR')}`,
        entradas: { [`teor de ${r.solo.variavel}${nomeExtrator} (${r.solo.unidadeTeor})`]: teor === null ? null : arred(teor, 2), [`alvo (${r.solo.unidadeTeor})`]: alvo },
        resultado: parteSolo,
        unidade: r.unidade,
        explicacao:
          parteSolo === null
            ? (faltando ?? '')
            : parteSolo === 0
              ? `O solo já tem ${r.solo.variavel} no teor desejado ou acima: não precisa corrigir.`
              : `Falta ${arred(alvo! - teor!, 2).toLocaleString('pt-BR')} ${r.solo.unidadeTeor} para chegar ao teor desejado. ${r.solo.explicacaoFator}`,
        fonte: r.fonte,
        aConferir: r.aConferir,
      })
    }
    const kgPorSaca = r.porSaca.producao + r.porSaca.vegetacao
    let parteSaca: number | null = 0
    if (kgPorSaca > 0) {
      if (prod === null) faltando ??= 'Informe a produção esperada desta safra.'
      parteSaca = prod === null ? null : arred(prod * kgPorSaca, 2)
      passos.push({
        id: `exportacao-${r.nutriente}`,
        titulo: 'Repor o que a lavoura exporta e usa para crescer',
        formula: `produção × (${r.porSaca.producao.toLocaleString('pt-BR')} + ${r.porSaca.vegetacao.toLocaleString('pt-BR')})`,
        entradas: { 'produção esperada (sc/ha)': prod, 'kg por saca (produção)': r.porSaca.producao, 'kg por saca (vegetação)': r.porSaca.vegetacao },
        resultado: parteSaca,
        unidade: r.unidade,
        explicacao: `Cada saca colhida leva ${r.porSaca.producao.toLocaleString('pt-BR')} kg, e a planta usa mais ${r.porSaca.vegetacao.toLocaleString('pt-BR')} kg por saca para crescer.`,
        fonte: r.fonte,
        aConferir: r.aConferir,
      })
    }
    const dose = parteSolo === null || parteSaca === null ? null : arred(parteSolo + parteSaca, 2)
    if (r.solo && kgPorSaca > 0) {
      passos.push({
        id: `total-${r.nutriente}`,
        titulo: 'Total',
        formula: 'dose = solo + exportação',
        entradas: { solo: parteSolo, exportação: parteSaca },
        resultado: dose,
        unidade: r.unidade,
        explicacao: 'A dose do ano soma o que falta no solo com o que a lavoura vai tirar.',
        fonte: r.fonte,
        aConferir: r.aConferir,
      })
    }
    return itemNutriente({
      id: r.nutriente,
      titulo: r.titulo,
      dose,
      unidade: r.unidade,
      semDado: faltando ?? 'Faltam dados para o cálculo.',
      passos,
      produtoId,
      garantia,
      parcelar,
      tabelaAConferir: !!r.aConferir,
      observacao: r.observacao,
    })
  }

  function itemNutriente(o: {
    id: Nutriente
    titulo: string
    dose: number | null
    unidade: string
    semDado: string
    passo?: Passo
    passos?: Passo[]
    produtoId?: string
    garantia?: Garantia
    /** false = aplicar de uma vez (ex.: fósforo). */
    parcelar?: boolean
    tabelaAConferir: boolean
    observacao?: string
  }): ItemRecomendacao {
    const passos: Passo[] = o.passos ? [...o.passos] : o.passo ? [o.passo] : []
    let produto: ProdutoAplicado | undefined
    const prodInfo = produtos.find((x) => x.id === o.produtoId)
    const garantia = o.garantia && prodInfo?.garantias[o.garantia]
    if (o.dose !== null && prodInfo && garantia) {
      // Micronutrientes têm doses pequenas: produto com 1 casa decimal.
      const casas = o.dose < 10 ? 1 : 0
      const kgHa = arred(o.dose / (garantia / 100), casas)
      const gPlanta = plantas ? arred((kgHa * 1000) / plantas, 1) : null
      passos.push({
        id: `produto-${o.id}`,
        titulo: `Quanto de ${prodInfo.nome}`,
        formula: plantas ? `kg/ha de produto = dose ÷ ${garantia}% · g/planta = kg/ha × 1000 ÷ plantas/ha` : `kg/ha de produto = dose ÷ ${garantia}%`,
        entradas: plantas ? { dose: o.dose, [`garantia (%)`]: garantia, 'plantas/ha': plantas } : { dose: o.dose, [`garantia (%)`]: garantia },
        resultado: kgHa,
        unidade: 'kg/ha de produto',
        explicacao:
          `${prodInfo.nome} tem ${garantia}% de ${NOME_GARANTIA[o.garantia!]}. Para entregar ${o.dose} kg do nutriente são necessários ${kgHa} kg do produto por hectare` +
          (gPlanta === null ? '. Sem o espaçamento do talhão, não dá para calcular a dose por planta.' : `, ou ${gPlanta} g por planta no ano.`),
      })
      const parc = metodo.parcelamento
      produto = {
        produtoId: prodInfo.id,
        nome: prodInfo.nome,
        kgHa,
        kgTotal: arred(kgHa * talhao.areaHa, casas),
        gPlanta,
        parcelas: o.parcelar === false || !parc ? undefined : parc.percentuais.map((pc) => ({ percentual: pc, kgHa: arred((kgHa * pc) / 100, 0), gPlanta: gPlanta === null ? null : arred((gPlanta * pc) / 100, 1) })),
      }
    }
    return {
      id: o.id,
      titulo: o.titulo,
      dose: o.dose,
      unidade: o.unidade,
      resumo:
        o.dose === null
          ? o.semDado
          : produto
            ? produto.gPlanta === null
              ? `${o.dose.toLocaleString('pt-BR')} kg/ha no ano: ${produto.kgHa.toLocaleString('pt-BR')} kg/ha de ${produto.nome}.`
              : `${o.dose.toLocaleString('pt-BR')} kg/ha no ano: ${produto.gPlanta.toLocaleString('pt-BR')} g de ${produto.nome} por planta.`
            : `${o.dose.toLocaleString('pt-BR')} kg/ha no ano.`,
      passos,
      aConferir: o.tabelaAConferir,
      observacao: o.observacao,
      produto,
    }
  }
}
