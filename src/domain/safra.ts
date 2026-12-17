/** Safra de café corrente (jul–jun). Ex.: em dezembro de 2026 → "2026/27". */
export function safraDe(data: Date): string {
  const ano = data.getMonth() >= 6 ? data.getFullYear() : data.getFullYear() - 1
  return `${ano}/${String((ano + 1) % 100).padStart(2, '0')}`
}

export const SAFRA_ATUAL = safraDe(new Date())
