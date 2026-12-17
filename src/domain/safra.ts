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
