import { describe, expect, it } from 'vitest'
import { calcularDerivados } from '@/engine/derivados'
import { modeloLaudo, paraInterno, teorEm } from './laudo'

const sp = modeloLaudo('sp-mmolc-resina')

describe('laudo SP/IAC (mmolc, resina) → unidades internas', () => {
  // Talhão 01 da planilha do Salmo: K 3,7; Ca 99; Mg 26; H 30; Al 1 (mmolc/dm³); P 47 (resina); MO 34 g/dm³
  const c = paraInterno(sp, { pH: 5.5, MO: 34, P: 47, K: 3.7, Ca: 99, Mg: 26, H: 30, Al: 1, B: 0.38, Cu: 4.8, Fe: 41, Mn: 4.2, Zn: 3.8, S: 43 })

  it('converte mmolc para cmolc e K para mg/dm³', () => {
    expect(c.Ca).toBe(9.9)
    expect(c.Mg).toBe(2.6)
    expect(c.Al).toBe(0.1)
    expect(c.K).toBeCloseTo(144.67, 2) // 3,7 × 39,1
    expect(c.MO).toBe(3.4)
  })

  it('carbono e P total do laudo ficam guardados como digitados (não entram no cálculo)', () => {
    const v = paraInterno(sp, { C: 20, Ptotal: 1906 })
    expect(v.C).toBe(20)
    expect(v.Ptotal).toBe(1906)
  })

  it('H+Al = H + Al = 31 mmolc = 3,1 cmolc', () => expect(c.HAl).toBe(3.1))

  it('micronutrientes passam como estão (mg/dm³)', () => {
    expect([c.B, c.Cu, c.Mn, c.Zn, c.S]).toEqual([0.38, 4.8, 4.2, 3.8, 43])
  })

  it('SB = 12,87 cmolc (128,7 mmolc, igual à planilha); T usa H+Al = 15,97', () => {
    const d = calcularDerivados(c)
    expect(d.SB).toBeCloseTo(12.87, 6)
    // a planilha usa CTC = H + SB = 158,7 mmolc; o sistema usa (H+Al) + SB = 159,7 mmolc
    expect(d.T).toBeCloseTo(15.97, 6)
  })

  it('teor de K volta para mmolc quando a regra do método pede', () => {
    expect(teorEm(c, 'K', 'mmolc/dm³')).toBeCloseTo(3.7, 6)
  })

  it('campo vazio fica null, e sem H ou Al não há H+Al', () => {
    const v = paraInterno(sp, { K: 2, H: 20 })
    expect(v.Ca).toBeNull()
    expect(v.HAl).toBeNull()
  })
})

describe('laudo padrão MG', () => {
  it('não converte nada', () => {
    const mg = modeloLaudo()
    expect(paraInterno(mg, { K: 85, Ca: 2.1, HAl: 4.2 })).toMatchObject({ K: 85, Ca: 2.1, HAl: 4.2 })
  })
})
