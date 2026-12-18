import { describe, expect, it } from 'vitest'
import { larguraDaTela } from './larguraDaTela'

describe('largura do conteúdo por tela', () => {
  it('formulários e cadastros curtos usam a coluna de leitura', () => {
    expect(larguraDaTela('/produtores/novo')).toBe('leitura')
    expect(larguraDaTela('/produtores/p1/editar')).toBe('leitura')
    expect(larguraDaTela('/fazendas/f1/talhoes/novo')).toBe('leitura')
    expect(larguraDaTela('/talhoes/t1/editar')).toBe('leitura')
    expect(larguraDaTela('/produtos/novo')).toBe('leitura')
    expect(larguraDaTela('/produtos/x1')).toBe('leitura')
    expect(larguraDaTela('/mais/')).toBe('leitura')
  })

  it('listas, laudo e recomendação usam a coluna larga', () => {
    for (const c of ['/', '/produtores', '/produtores/p1', '/produtos', '/metodos', '/metodos/m1', '/talhoes/t1', '/talhoes/t1/recomendacao', '/talhoes/t1/analise/nova', '/fazendas/f1/laudo', '/fazendas/f1/recomendacao', '/equipe', '/admin']) {
      expect(larguraDaTela(c), c).toBe('larga')
    }
  })

  it('o plano da safra usa a tela toda', () => {
    expect(larguraDaTela('/produtores/p1/plano')).toBe('cheia')
  })
})
