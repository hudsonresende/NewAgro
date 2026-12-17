import { describe, expect, it } from 'vitest'
import { validarTalhao } from './NovoTalhao'

const base = { nome: 'T1', areaHa: 2, entreLinhas: 3.5, entrePlantas: 0.7, especie: 'arabica' as const, variedade: '', anoPlantio: 2020, fase: 'producao' as const, irrigado: false, produtividade: 30 }

describe('validarTalhao', () => {
  it('aceita um talhão completo', () => expect(validarTalhao(base, 2026)).toEqual({}))
  it('produtividade é opcional (pode vir a cada safra), mas não pode ser zero ou negativa', () => {
    expect(validarTalhao({ ...base, produtividade: null }, 2026)).toEqual({})
    expect(validarTalhao({ ...base, produtividade: 0 }, 2026)).toHaveProperty('produtividade')
  })
  it('rejeita área zero, só um dos espaçamentos e ano no futuro', () => {
    const e = validarTalhao({ ...base, areaHa: 0, entrePlantas: null, anoPlantio: 2030 }, 2026)
    expect(Object.keys(e).sort()).toEqual(['anoPlantio', 'areaHa', 'entrePlantas'])
  })
  it('espaçamento e ano de plantio são opcionais, como na planilha do Salmo (só nome e área)', () => {
    expect(validarTalhao({ ...base, entreLinhas: null, entrePlantas: null, anoPlantio: null }, 2026)).toEqual({})
  })
})
