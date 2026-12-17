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

const CHAVE_PRODUTOS = 'newagro:produtosRecomendacao'
type EscolhaProdutos = { produtoN?: string; produtoK?: string; produtoP?: string | null; produtosMicro?: Partial<Record<string, string | null>> }

/** Produtos escolhidos por último na recomendação (N, P, K, micros), lembrados neste aparelho. */
export function produtosSalvos(): EscolhaProdutos {
  try {
    const s = globalThis.localStorage?.getItem(CHAVE_PRODUTOS)
    return s ? (JSON.parse(s) as EscolhaProdutos) : {}
  } catch {
    return {}
  }
}

export function lembrarProdutos(p: EscolhaProdutos) {
  try {
    const { produtoN, produtoK, produtoP, produtosMicro } = p
    globalThis.localStorage?.setItem(CHAVE_PRODUTOS, JSON.stringify({ produtoN, produtoK, produtoP, produtosMicro }))
  } catch {
    /* sem localStorage */
  }
}
