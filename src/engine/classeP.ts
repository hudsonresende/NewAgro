/**
 * Classe do P no solo pela argila ou pelo P-rem (ex.: Tabela 4 da 5ª Aproximação).
 * Índice 0 muito baixo … 4 muito bom, que é a coluna da tabela de P₂O₅.
 */
import type { AnaliseSolo } from '@/domain/types'
import type { ConfigMetodo, LimitesClasseP, Passo } from './tipos'

export const ROTULOS_CLASSE_P = ['Muito baixo', 'Baixo', 'Médio', 'Bom', 'Muito bom'] as const

export type ClassePAutomatica =
  | { classe: number; rotulo: string; base: 'P-rem' | 'argila'; faixa: LimitesClasseP; passo: Passo }
  | { classe: null; motivo: string }

const naFaixa = (f: LimitesClasseP, v: number) => (f.min === null || v >= f.min) && (f.max === null || v < f.max || (!!f.maxInclusivo && v === f.max))

/** P abaixo do 1º limite = muito baixo; até o 2º baixo; até o 3º médio; até o 4º bom; acima = muito bom. */
export function classeDoP(p: number, limites: LimitesClasseP['limites']): number {
  if (p < limites[0]) return 0
  for (let i = 1; i < 4; i++) if (p <= limites.at(i)!) return i
  return 4
}

export function classificarP(metodo: ConfigMetodo, analise: AnaliseSolo): ClassePAutomatica {
  const cfg = metodo.classificacaoP
  if (!cfg) return { classe: null, motivo: 'O método não tem classificação automática de P.' }
  const c = analise.camada0a20
  const extrator = analise.extratorP ?? 'mehlich1'
  if (extrator !== cfg.extrator)
    return { classe: null, motivo: `Os limites de P do método são para ${cfg.extrator === 'mehlich1' ? 'Mehlich-1' : 'resina'}, e o laudo usa ${extrator === 'mehlich1' ? 'Mehlich-1' : 'resina'}.` }
  if (c.P === null) return { classe: null, motivo: 'O laudo não tem o P.' }
  const base: 'P-rem' | 'argila' | null = c.Prem !== null ? 'P-rem' : c.argila !== null ? 'argila' : null
  if (base === null) return { classe: null, motivo: 'O laudo não tem P-rem nem argila para classificar o P.' }
  const ref = base === 'P-rem' ? c.Prem! : c.argila!
  const faixa = (base === 'P-rem' ? cfg.porPrem : cfg.porArgila).find((f) => naFaixa(f, ref))
  if (!faixa) return { classe: null, motivo: `${base === 'P-rem' ? 'O P-rem' : 'A argila'} do laudo (${ref}) está fora das faixas da tabela.` }
  const classe = classeDoP(c.P, faixa.limites)
  const rotulo = ROTULOS_CLASSE_P.at(classe)!
  const [a, b, m, g] = faixa.limites
  const unidadeRef = base === 'P-rem' ? 'mg/L' : '%'
  return {
    classe,
    rotulo,
    base,
    faixa,
    passo: {
      id: 'classe-p',
      titulo: 'Classe de P no solo',
      formula: `${base} ${faixa.rotulo}: muito baixo < ${a} · baixo até ${b} · médio até ${m} · bom até ${g} · muito bom > ${g} (mg/dm³)`,
      entradas: { 'P no solo (mg/dm³)': c.P, [`${base} (${unidadeRef})`]: ref },
      resultado: classe,
      resultadoTexto: rotulo,
      unidade: '',
      explicacao: `O mesmo teor de P vale mais ou menos conforme o solo segura o fósforo. Com ${base} de ${ref.toLocaleString('pt-BR')} ${unidadeRef}, ${c.P.toLocaleString('pt-BR')} mg/dm³ de P é "${rotulo.toLowerCase()}".`,
      fonte: cfg.fonte,
      aConferir: cfg.aConferir,
    },
  }
}
