import { describe, expect, it } from 'vitest'
import { validarTalhao } from './NovoTalhao'

const base = { nome: 'T1', areaHa: 2, entreLinhas: 3.5, entrePlantas: 0.7, especie: 'arabica' as const, variedade: '', anoPlantio: 2020, fase: 'producao' as const, irrigado: false, produtividade: 30 }

describe('validarTalhao', () => {
  it('aceita um talhão completo', () => expect(validarTalhao(base, 2026)).toEqual({}))
  it('exige produtividade em produção, mas não em formação', () => {
    expect(validarTalhao({ ...base, produtividade: null }, 2026)).toHaveProperty('produtividade')
    expect(validarTalhao({ ...base, fase: 'formacao', produtividade: null }, 2026)).toEqual({})
  })
  it('rejeita área zero, espaçamento vazio e ano no futuro', () => {
    const e = validarTalhao({ ...base, areaHa: 0, entrePlantas: null, anoPlantio: 2030 }, 2026)
    expect(Object.keys(e).sort()).toEqual(['anoPlantio', 'areaHa', 'entrePlantas'])
  })
})
