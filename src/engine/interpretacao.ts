import type { CamadaSolo } from '@/domain/types'
import { calcularDerivados } from './derivados'
import type { Classe, ConfigMetodo, Interpretacao, VariavelSolo } from './tipos'

export interface ResultadoInterpretacao {
  variavel: VariavelSolo
  nome: string
  unidade: string
  valor: number | null
  /** null = sem valor na análise ou faixas ainda não cadastradas. */
  classe: Classe | null
  faixaTexto?: string
  aConferir: boolean
  cadastrada: boolean
}

export function valorDaVariavel(c: CamadaSolo, v: VariavelSolo): number | null {
  if (v === 'V' || v === 'm') return calcularDerivados(c)[v]
  return c[v]
}

export function classificar(i: Interpretacao, valor: number | null): { classe: Classe | null; faixaTexto?: string } {
  if (valor === null) return { classe: null }
  const f = i.faixas.find((x) => (x.min === null || valor >= x.min) && (x.max === null || valor < x.max))
  if (!f) return { classe: null }
  const faixaTexto = f.min === null ? `< ${f.max}` : f.max === null ? `≥ ${f.min}` : `${f.min} a ${f.max}`
  return { classe: f.classe, faixaTexto }
}

/** Interpreta a camada 0–20 cm com as faixas do método. Nada é classificado sem faixa cadastrada. */
export function interpretarSolo(metodo: ConfigMetodo, camada: CamadaSolo): ResultadoInterpretacao[] {
  return (metodo.interpretacao ?? []).map((i) => {
    const valor = valorDaVariavel(camada, i.variavel)
    const { classe, faixaTexto } = classificar(i, valor)
    return { variavel: i.variavel, nome: i.nome, unidade: i.unidade, valor, classe, faixaTexto, aConferir: !!i.aConferir, cadastrada: i.faixas.length > 0 }
  })
}

/** Faixas precisam ser contínuas e em ordem crescente, sem buracos nem sobreposição. */
export function validarInterpretacao(i: Interpretacao): string[] {
  const e: string[] = []
  if (i.faixas.length === 0) return e
  if (!i.fonte.trim()) e.push(`${i.nome}: informe a fonte das faixas.`)
  const n = i.faixas.length
  for (let k = 0; k < n; k++) {
    const f = i.faixas[k]
    if (k > 0 && f.min === null) e.push(`${i.nome}: informe onde começa a faixa ${k + 1}.`)
    if (k < n - 1 && f.max === null) e.push(`${i.nome}: informe onde termina a faixa ${k + 1}.`)
    if (f.min !== null && f.max !== null && !(f.max > f.min)) e.push(`${i.nome}: na faixa ${k + 1}, o fim deve ser maior que o início.`)
    if (k > 0 && i.faixas[k - 1].max !== f.min) e.push(`${i.nome}: a faixa ${k + 1} deve começar onde a anterior termina.`)
  }
  return e
}

/** Muda o limite entre a faixa k e a k+1 (fim de uma = início da outra). */
export function mudarCorte(i: Interpretacao, k: number, valor: number | null) {
  i.faixas[k].max = valor
  if (i.faixas[k + 1]) i.faixas[k + 1].min = valor
}

/** Acrescenta uma faixa no fim; o limite com a anterior fica para o usuário preencher. */
export function adicionarFaixa(i: Interpretacao, classe: Interpretacao['faixas'][number]['classe']) {
  if (i.faixas.length === 0) {
    i.faixas.push({ classe, min: null, max: null })
    return
  }
  i.faixas.push({ classe, min: i.faixas[i.faixas.length - 1].max, max: null })
}

/** Remove a faixa k e mantém as demais contínuas (a primeira sem início, a última sem fim). */
export function removerFaixa(i: Interpretacao, k: number) {
  i.faixas.splice(k, 1)
  const n = i.faixas.length
  if (n === 0) return
  i.faixas[0].min = null
  i.faixas[n - 1].max = null
  for (let j = 1; j < n; j++) i.faixas[j].min = i.faixas[j - 1].max
}
