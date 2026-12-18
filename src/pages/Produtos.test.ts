import { describe, expect, it } from 'vitest'
import { produtos as daBaseDoSalmo } from '@/data/bases/salmo'
import type { Produto } from '@/domain/types'
import { mudou } from '@/components/ui/voltar'
import { deForm, filtrarProdutos, grupoDoProduto, resumoProduto, validarProduto } from './Produtos'

const base = { nome: 'Formulado teste', tipo: 'adubo' as const, N: 20, P2O5: null, K2O: 20, prnt: null }

describe('validarProduto', () => {
  it('aceita adubo com garantias', () => expect(validarProduto(base)).toEqual([]))
  it('adubo sem nenhuma garantia é recusado', () => expect(validarProduto({ ...base, N: null, K2O: null })).toHaveLength(1))
  it('garantia acima de 100% é recusada', () => expect(validarProduto({ ...base, N: 145 })[0]).toContain('N'))
  it('aceita produto só com micronutriente', () => expect(validarProduto({ nome: 'Fonte de boro', tipo: 'adubo', prnt: null, B: 10 })).toEqual([]))
  it('garantia de micronutriente acima de 100% é recusada', () => expect(validarProduto({ nome: 'Fonte de zinco', tipo: 'adubo', prnt: null, Zn: 120 })[0]).toContain('Zn'))
  it('corretivo exige PRNT', () => expect(validarProduto({ ...base, tipo: 'corretivo', N: null, K2O: null })).toContain('Informe o PRNT do corretivo.'))
})

describe('lista de produtos', () => {
  it('agrupa pela classe do insumo ou pelo tipo do adubo', () => {
    expect(grupoDoProduto({ tipo: 'insumo', classe: 'Fungicida' } as Produto)).toBe('Fungicida')
    expect(grupoDoProduto({ tipo: 'adubo' } as Produto)).toBe('Adubos')
  })
  it('base do Salmo: 6 fungicidas da aba Estoque, em ordem alfabética', () => {
    const [[grupo, lista]] = filtrarProdutos(daBaseDoSalmo, '', 'Fungicida')
    expect(grupo).toBe('Fungicida')
    expect(lista.map((p) => p.nome)).toEqual(['Cantus', 'Miravis Duo', 'Nativo Plus', 'Priori Top', 'Priori Xtra', 'Sphere Max'])
  })
  it('busca pelo ingrediente ativo, sem diferença de maiúsculas', () => {
    const achados = filtrarProdutos(daBaseDoSalmo, 'tiametoxam', '').flatMap(([, l]) => l.map((p) => p.nome))
    expect(achados).toEqual(['Actara', 'Verdadero'])
  })
  it('resumo do insumo: ingrediente ativo, formulação, dose e preço', () => {
    const oberon = daBaseDoSalmo.find((p) => p.nome === 'Oberon')!
    expect(resumoProduto(oberon).replace(/\s/g, ' ')).toBe('Espiromesifeno (240 g/L) · SC · 0,5 L/ha · R$ 193,98/L') // o real vem com espaço fixo
  })
})

describe('formulário de produto', () => {
  it('insumo não leva garantias nem PRNT; mantém id e empresa', () => {
    const p = deForm({ nome: ' Teste ', tipo: 'insumo', prnt: 90, classe: 'Fungicida', N: 10, dosePadraoHa: 1, precoUnitario: 2 }, { id: 'x', empresaId: 'e1' })
    expect(p).toMatchObject({ id: 'x', empresaId: 'e1', nome: 'Teste', garantias: {}, prnt: undefined, classe: 'Fungicida', unidade: 'L', dosePadraoHa: 1, precoUnitario: 2 })
  })
  it('adubo guarda só as garantias preenchidas', () => {
    expect(deForm({ nome: 'Formulado', tipo: 'adubo', prnt: null, N: 20, K2O: null }, { id: 'y', empresaId: 'e1' }).garantias).toEqual({ N: 20 })
  })
  it('formulário mudou = algum campo diferente do que está salvo', () => {
    expect(mudou({ nome: 'A', dose: 1 }, { nome: 'A', dose: 1 })).toBe(false)
    expect(mudou({ nome: 'A', dose: 2 }, { nome: 'A', dose: 1 })).toBe(true)
  })
})
