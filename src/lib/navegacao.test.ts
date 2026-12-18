import { describe, expect, it } from 'vitest'
import { GRUPOS_MENU, gruposVisiveis, iniciais, itemAtivo, secaoDaTela } from './navegacao'

describe('menu', () => {
  it('celular: Início e Produtores na barra; o resto vai para Mais', () => {
    const abas = GRUPOS_MENU.flatMap((g) => g.itens).filter((i) => i.abaCelular)
    expect(abas.map((i) => i.rotulo)).toEqual(['Início', 'Produtores'])
  })

  it('esconde o item sem permissão e o grupo que fica vazio', () => {
    const grupos = gruposVisiveis((c) => c !== 'plataforma' && c !== 'equipe')
    expect(grupos.map((g) => g.titulo)).toEqual([null, 'Configuração'])
    expect(grupos[1].itens.map((i) => i.rotulo)).toEqual(['Métodos', 'Produtos'])
  })

  it('item ativo: Início só na raiz; Produtores também nas telas de dentro', () => {
    expect(itemAtivo('/', '/')).toBe(true)
    expect(itemAtivo('/', '/produtores')).toBe(false)
    expect(itemAtivo('/produtores', '/produtores/p1/editar')).toBe(true)
    expect(itemAtivo('/produtos', '/produtores')).toBe(false)
  })

  it('caminho do cabeçalho: a seção a que a tela pertence', () => {
    expect(secaoDaTela('/produtores')).toBeNull()
    expect(secaoDaTela('/')).toBeNull()
    expect(secaoDaTela('/produtores/p1')?.rotulo).toBe('Produtores')
    expect(secaoDaTela('/talhoes/t1/recomendacao')?.rotulo).toBe('Produtores')
    expect(secaoDaTela('/fazendas/f1/laudo')?.rotulo).toBe('Produtores')
    expect(secaoDaTela('/metodos/m1')?.rotulo).toBe('Métodos')
    expect(secaoDaTela('/produtos/novo')?.rotulo).toBe('Produtos')
    expect(secaoDaTela('/mais')).toBeNull()
  })

  it('iniciais do avatar', () => {
    expect(iniciais('Salmo')).toBe('S')
    expect(iniciais('Técnico A')).toBe('TA')
    expect(iniciais('Admin da plataforma')).toBe('AP')
  })
})
