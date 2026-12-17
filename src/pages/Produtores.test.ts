import { describe, expect, it } from 'vitest'
import { repositorio } from '@/data/repositorio'
import { validarProdutor } from './Produtores'

describe('validarProdutor', () => {
  it('aceita cadastro completo', () => expect(validarProdutor({ nome: 'Ana Teste', municipio: 'Cidade', uf: 'mg' })).toEqual({}))
  it('exige nome, município e UF com 2 letras', () => {
    expect(Object.keys(validarProdutor({ nome: 'An', municipio: ' ', uf: 'M1' })).sort()).toEqual(['municipio', 'nome', 'uf'])
  })
})

describe('edição no repositório', () => {
  it('editar um produtor fictício substitui o original, sem duplicar', async () => {
    const p1 = (await repositorio.obterProdutor('e1', 'p1'))!
    await repositorio.salvarProdutor({ ...p1, municipio: 'Cidade Editada' })
    const lista = await repositorio.listarProdutores('e1')
    expect(lista.filter((p) => p.id === 'p1')).toHaveLength(1)
    expect(lista.find((p) => p.id === 'p1')!.municipio).toBe('Cidade Editada')
  })
})
