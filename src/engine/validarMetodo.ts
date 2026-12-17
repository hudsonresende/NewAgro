import { validarInterpretacao } from './interpretacao'
import type { ConfigMetodo } from './tipos'

/** Regras mínimas para um método editado pela empresa poder ser salvo. */
export function validarMetodo(m: ConfigMetodo): string[] {
  const erros: string[] = []
  if (m.nome.trim().length < 3) erros.push('Dê um nome ao método.')
  if (!m.fonte.trim()) erros.push('Informe a fonte dos números (livro, boletim, planilha).')
  if (!(m.calagem.v2 > 0 && m.calagem.v2 <= 100)) erros.push('V% alvo deve estar entre 0 e 100.')
  for (const [k, v] of Object.entries(m.calagem.fatorP)) if (!(v > 0)) erros.push(`Fator p (${k}) deve ser maior que zero.`)
  if (m.gessagem && !(m.gessagem.fracaoDaNC >= 0 && m.gessagem.fracaoDaNC <= 1)) erros.push('A dose de gesso deve ser entre 0% e 100% da NC.')
  if (m.parcelamento) {
    const soma = m.parcelamento.percentuais.reduce((a, b) => a + b, 0)
    if (m.parcelamento.percentuais.length === 0 || m.parcelamento.percentuais.some((p) => !(p > 0))) erros.push('Cada parcela precisa de um percentual maior que zero.')
    else if (Math.abs(soma - 100) > 0.01) erros.push(`As parcelas somam ${soma}%; precisam somar 100%.`)
  }
  const faixas = m.calagem.v2PorCTC ?? []
  faixas.forEach((f, k) => {
    if (!(f.v2 > 0 && f.v2 <= 100)) erros.push(`V% por CTC, faixa ${k + 1}: V% deve estar entre 0 e 100.`)
    if (k > 0 && f.ctcMin === null) erros.push(`V% por CTC: informe onde começa a faixa ${k + 1}.`)
    if (k < faixas.length - 1 && f.ctcMax === null) erros.push(`V% por CTC: informe onde termina a faixa ${k + 1}.`)
    if (k > 0 && faixas[k - 1].ctcMax !== f.ctcMin) erros.push(`V% por CTC: a faixa ${k + 1} deve começar onde a anterior termina.`)
  })
  for (const b of m.balancos ?? []) {
    const nums = [b.porSaca.producao, b.porSaca.vegetacao, b.solo?.fator ?? 0, b.solo?.alvo ?? 0, ...Object.values(b.solo?.alvoPorExtrator ?? {})]
    if (nums.some((v) => v === undefined || Number.isNaN(v) || v < 0)) erros.push(`${b.titulo}: há valores negativos ou inválidos.`)
    if (!b.fonte.trim()) erros.push(`${b.titulo}: informe a fonte.`)
  }
  for (const t of m.tabelas) {
    if (t.valores.some((linha) => linha.some((v) => v !== null && (Number.isNaN(v) || v < 0)))) erros.push(`${t.titulo}: há valores negativos ou inválidos.`)
    if (!t.aConferir && t.valores.some((linha) => linha.some((v) => v === null)))
      erros.push(`${t.titulo}: há células vazias. Preencha ou marque a tabela como "a conferir".`)
  }
  for (const i of m.interpretacao ?? []) erros.push(...validarInterpretacao(i))
  return erros
}
