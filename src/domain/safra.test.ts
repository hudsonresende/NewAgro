import { describe, expect, it } from 'vitest'
import { safraDe, safrasDoSeletor, somarAnos, somarSafras } from './safra'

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

describe('navegar entre safras', () => {
  it('safra seguinte e anterior', () => {
    expect(somarSafras('2026/27', 1)).toBe('2027/28')
    expect(somarSafras('2026/27', -1)).toBe('2025/26')
    expect(somarSafras('2099/00', 1)).toBe('2100/01')
  })
  it('mesma data um ano depois; 29/02 vira 28/02', () => {
    expect(somarAnos('2026-08-01', 1)).toBe('2027-08-01')
    expect(somarAnos('2028-02-29', 1)).toBe('2029-02-28')
    expect(somarAnos('2027-02-28', 1)).toBe('2028-02-28')
  })
  it('seletor: anterior, atual e próxima, mais as safras que já têm plano, em ordem', () => {
    expect(safrasDoSeletor('2026/27', [])).toEqual(['2025/26', '2026/27', '2027/28'])
    expect(safrasDoSeletor('2026/27', ['2023/24', '2026/27'])).toEqual(['2023/24', '2025/26', '2026/27', '2027/28'])
  })
})
