import { describe, expect, it } from 'vitest'
import { validarProduto } from './Produtos'

const base = { nome: 'Formulado teste', tipo: 'adubo' as const, N: 20, P2O5: null, K2O: 20, prnt: null }

describe('validarProduto', () => {
  it('aceita adubo com garantias', () => expect(validarProduto(base)).toEqual([]))
  it('adubo sem nenhuma garantia é recusado', () => expect(validarProduto({ ...base, N: null, K2O: null })).toHaveLength(1))
  it('garantia acima de 100% é recusada', () => expect(validarProduto({ ...base, N: 145 })[0]).toContain('N'))
  it('aceita produto só com micronutriente', () => expect(validarProduto({ nome: 'Fonte de boro', tipo: 'adubo', prnt: null, B: 10 })).toEqual([]))
  it('garantia de micronutriente acima de 100% é recusada', () => expect(validarProduto({ nome: 'Fonte de zinco', tipo: 'adubo', prnt: null, Zn: 120 })[0]).toContain('Zn'))
  it('corretivo exige PRNT', () => expect(validarProduto({ ...base, tipo: 'corretivo', N: null, K2O: null })).toContain('Informe o PRNT do corretivo.'))
})
