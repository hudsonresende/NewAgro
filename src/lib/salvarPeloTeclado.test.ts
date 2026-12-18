import { describe, expect, it } from 'vitest'
import { ehAtalhoDeSalvar } from './salvarPeloTeclado'

const tecla = (key: string, extra: Partial<KeyboardEvent> = {}) => ({ key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...extra })

describe('salvar pelo teclado', () => {
  it('Ctrl/⌘ + Enter e Ctrl/⌘ + S são o atalho; Enter sozinho não', () => {
    expect(ehAtalhoDeSalvar(tecla('Enter', { ctrlKey: true }))).toBe(true)
    expect(ehAtalhoDeSalvar(tecla('Enter', { metaKey: true }))).toBe(true)
    expect(ehAtalhoDeSalvar(tecla('s', { ctrlKey: true }))).toBe(true)
    expect(ehAtalhoDeSalvar(tecla('Enter'))).toBe(false)
    expect(ehAtalhoDeSalvar(tecla('S', { ctrlKey: true, shiftKey: true }))).toBe(false)
    expect(ehAtalhoDeSalvar(tecla('Enter', { ctrlKey: true, altKey: true }))).toBe(false)
  })
  // Qual botão é apertado (o da janela, não o apagado) é conferido no e2e/padroes-uaitreino.e2e.ts, com o navegador.
})
