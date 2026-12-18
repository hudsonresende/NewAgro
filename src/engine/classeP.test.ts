import { describe, expect, it } from 'vitest'
import { analises } from '@/data/bases/testes'
import { classeDoP, classificarP } from './classeP'
import { quintaAproximacaoMG } from './metodos/quinta-aproximacao-mg'
import { metodoSalmo } from './metodos/salmo'

// Limites da Tabela 4 (Embrapa Café 2022, p. 44), conferidos à mão.
const a1 = analises.find((a) => a.id === 'a1')!
const comCamada = (c: Partial<typeof a1.camada0a20>, extra: Partial<typeof a1> = {}) => ({ ...a1, ...extra, camada0a20: { ...a1.camada0a20, ...c } })

describe('classeDoP', () => {
  const lim: [number, number, number, number] = [6.0, 8.5, 11.9, 18.0] // P-rem 19–30
  it.each([
    [5.9, 0], // < 6,0 muito baixo
    [6.0, 1], // 6,1–8,5 baixo (6,0 cai na classe de cima)
    [8.5, 1],
    [8.6, 2], // 8,6–11,9 médio
    [11.9, 2],
    [18.0, 3], // 12,0–18,0 bom
    [18.1, 4], // > 18,0 muito bom
  ])('P %s → classe %s', (p, classe) => expect(classeDoP(p, lim)).toBe(classe))
})

describe('classificarP (5ª Aproximação)', () => {
  it('usa o P-rem quando o laudo traz: P 8 com P-rem 25 (faixa 19–30, baixo até 8,5) = baixo', () => {
    const r = classificarP(quintaAproximacaoMG, a1)
    expect(r.classe).toBe(1)
    expect(r.classe !== null && r.base).toBe('P-rem')
    expect(r.classe !== null && r.passo.resultadoTexto).toBe('Baixo')
  })

  it('sem P-rem usa a argila: P 8 com 45% (faixa 35–60, médio de 6,1 a 9,0) = médio', () => {
    const r = classificarP(quintaAproximacaoMG, comCamada({ Prem: null }))
    expect(r.classe).toBe(2)
    expect(r.classe !== null && r.base).toBe('argila')
  })

  it('topo da tabela entra na última faixa: argila 100% e P 9,5 (> 9,0) = muito bom', () => {
    expect(classificarP(quintaAproximacaoMG, comCamada({ Prem: null, argila: 100, P: 9.5 })).classe).toBe(4)
  })

  it('não classifica sem P-rem nem argila, com P resina ou fora da tabela', () => {
    expect(classificarP(quintaAproximacaoMG, comCamada({ Prem: null, argila: null })).classe).toBeNull()
    expect(classificarP(quintaAproximacaoMG, comCamada({}, { extratorP: 'resina' })).classe).toBeNull()
    expect(classificarP(quintaAproximacaoMG, comCamada({ Prem: 65 })).classe).toBeNull()
  })

  it('método sem classificação de P não classifica', () => {
    expect(classificarP(metodoSalmo, a1).classe).toBeNull()
  })
})
