import { describe, expect, it } from 'vitest'
import { safraDe } from './safra'

// Mês em Date é 0-based: new Date(2026, 7, 1) = 1º de agosto de 2026.
describe('safraDe (agosto a maio)', () => {
  it('agosto abre a safra', () => expect(safraDe(new Date(2026, 7, 1))).toBe('2026/27'))
  it('dezembro está na safra que começou em agosto', () => expect(safraDe(new Date(2026, 11, 17))).toBe('2026/27'))
  it('maio fecha a safra', () => expect(safraDe(new Date(2027, 4, 31))).toBe('2026/27'))
  it('junho e julho (colheita) ainda contam na safra que termina', () => {
    expect(safraDe(new Date(2027, 5, 15))).toBe('2026/27')
    expect(safraDe(new Date(2027, 6, 31))).toBe('2026/27')
  })
  it('virada de século no sufixo', () => expect(safraDe(new Date(2099, 8, 1))).toBe('2099/00'))
})
