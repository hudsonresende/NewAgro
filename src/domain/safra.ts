/**
 * Ano-safra do café: operações de agosto a maio (definido com o Salmo em 17/12/2026).
 * Junho e julho (colheita) ainda contam na safra que está terminando.
 * Ex.: dezembro de 2026 → "2026/27"; julho de 2027 → "2026/27"; agosto de 2027 → "2027/28".
 */
export const MES_INICIO_SAFRA = 8 // agosto (1 = janeiro)

export function safraDe(data: Date): string {
  const ano = data.getMonth() + 1 >= MES_INICIO_SAFRA ? data.getFullYear() : data.getFullYear() - 1
  return `${ano}/${String((ano + 1) % 100).padStart(2, '0')}`
}

export const SAFRA_ATUAL = safraDe(new Date())

/** Ano em que a safra começa: "2026/27" → 2026. */
export function anoInicioSafra(safra: string): number {
  return Number(safra.slice(0, 4))
}

/** Safra que começa n anos depois (n negativo = antes): somarSafras("2026/27", 1) = "2027/28". */
export function somarSafras(safra: string, n: number): string {
  const ano = anoInicioSafra(safra) + n
  return `${ano}/${String((ano + 1) % 100).padStart(2, '0')}`
}

/**
 * Mesma data n anos depois (AAAA-MM-DD). 29 de fevereiro vira 28 quando o ano de destino não é bissexto.
 */
export function somarAnos(data: string, n: number): string {
  const [a, m, d] = data.split('-').map(Number)
  const ano = a + n
  const ultimoDia = new Date(Date.UTC(ano, m, 0)).getUTCDate()
  return `${ano}-${String(m).padStart(2, '0')}-${String(Math.min(d, ultimoDia)).padStart(2, '0')}`
}

/** Safras que o seletor do plano oferece: a anterior, a atual e a próxima, mais as que já têm operações. Em ordem. */
export function safrasDoSeletor(atual: string, comOperacoes: string[]): string[] {
  return [...new Set([somarSafras(atual, -1), atual, somarSafras(atual, 1), ...comOperacoes])].sort()
}
