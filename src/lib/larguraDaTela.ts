/**
 * A largura do conteúdo por tipo de tela, como no UaiTreino (plano-web-desktop, 02/10).
 * - leitura: formulários e cadastros curtos (até 720 px no PC). Linha de leitura curta, campos perto do rótulo.
 * - larga: listas, painéis, laudo e recomendação (até 1200 px no PC).
 * - cheia: tabelas que precisam da tela toda (plano da safra).
 * Abaixo de 1024 px as três são a mesma coluna: a tela toda no celular, 560 px centrados no tablet em pé.
 */
export type LarguraDaTela = 'leitura' | 'larga' | 'cheia'

const LEITURA = [
  /^\/produtores\/novo$/,
  /^\/produtores\/[^/]+\/editar$/,
  /^\/fazendas\/[^/]+\/talhoes\/novo$/,
  /^\/talhoes\/[^/]+\/editar$/,
  /^\/produtos\/novo$/,
  /^\/produtos\/[^/]+$/,
  /^\/empresa$/,
  /^\/mais$/,
]

const CHEIA = [/^\/produtores\/[^/]+\/plano$/]

export function larguraDaTela(caminho: string): LarguraDaTela {
  const c = caminho.length > 1 ? caminho.replace(/\/+$/, '') : caminho
  if (CHEIA.some((r) => r.test(c))) return 'cheia'
  if (LEITURA.some((r) => r.test(c))) return 'leitura'
  return 'larga'
}

/** Classes escritas por inteiro (o Tailwind só gera a classe que aparece no código). */
export const CLASSE_DA_LARGURA: Record<LarguraDaTela, string> = {
  leitura: 'max-w-[560px] lg:max-w-[720px]',
  larga: 'max-w-[560px] lg:max-w-[1200px]',
  cheia: 'max-w-[560px] lg:max-w-none',
}
