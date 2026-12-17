/** Preferências guardadas neste aparelho (localStorage). */
const CHAVE_MODELO = 'newagro:modeloLaudo'

/** Último modelo de laudo usado neste aparelho. */
export const modeloSalvo = () => {
  try {
    return globalThis.localStorage?.getItem(CHAVE_MODELO) ?? undefined
  } catch {
    return undefined
  }
}

/** O modelo de laudo é escolhido uma vez e lembrado neste aparelho. */
export function lembrarModelo(id: string) {
  try {
    globalThis.localStorage?.setItem(CHAVE_MODELO, id)
  } catch {
    /* sem localStorage */
  }
}
