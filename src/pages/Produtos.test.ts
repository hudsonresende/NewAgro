import { describe, expect, it } from 'vitest'
import { validarProduto } from './Produtos'

const base = { nome: 'Formulado teste', tipo: 'adubo' as const, N: 20, P2O5: null, K2O: 20, prnt: null }

describe('validarProduto', () => {
  it('aceita adubo com garantias', () => expect(validarProduto(base)).toEqual([]))
  it('adubo sem nenhuma garantia é recusado', () => expect(validarProduto({ ...base, N: null, K2O: null })).toHaveLength(1))
  it('garantia acima de 100% é recusada', () => expect(validarProduto({ ...base, N: 145 })[0]).toContain('N'))
  it('corretivo exige PRNT', () => expect(validarProduto({ ...base, tipo: 'corretivo', N: null, K2O: null })).toContain('Informe o PRNT do corretivo.'))
})
