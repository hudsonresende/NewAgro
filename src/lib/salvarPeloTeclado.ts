/**
 * Salvar pelo teclado no PC, como no UaiTreino (lib/salvarPeloTeclado de lá).
 * Ctrl/⌘ + Enter (ou Ctrl/⌘ + S) aperta o botão marcado com `data-salvar`: o da janela aberta por cima, se houver;
 * senão, o da tela. Enter sozinho não salva: num campo de observação ele é quebra de linha.
 * Marcar o botão é o contrato: tela nova com ação principal ganha o atalho escrevendo `data-salvar` nele.
 */
export function ehAtalhoDeSalvar(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>): boolean {
  return (e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'Enter' || (e.key.toLowerCase() === 's' && !e.shiftKey))
}

/** O botão que o atalho aperta, ou null. Botão apagado (nada mudou) não é apertado. */
export function botaoDeSalvar(raiz: ParentNode = document): HTMLButtonElement | null {
  const janelas = [...raiz.querySelectorAll<HTMLElement>('dialog[open], [role="dialog"], [role="alertdialog"]')]
  const onde: ParentNode = janelas.length ? janelas[janelas.length - 1] : raiz
  return [...onde.querySelectorAll<HTMLButtonElement>('button[data-salvar]')].find((b) => !b.disabled) ?? null
}
