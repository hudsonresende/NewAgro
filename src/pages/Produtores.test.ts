import { describe, expect, it } from 'vitest'
import { repositorio } from '@/data/repositorio'
import { localDoProdutor, validarProdutor } from './Produtores'

describe('validarProdutor', () => {
  it('aceita cadastro completo', () => expect(validarProdutor({ nome: 'Ana Teste', municipio: 'Cidade', uf: 'mg' })).toEqual({}))
  it('exige nome, município e UF com 2 letras', () => {
    expect(Object.keys(validarProdutor({ nome: 'An', municipio: ' ', uf: 'M1' })).sort()).toEqual(['municipio', 'nome', 'uf'])
  })
})

describe('localDoProdutor', () => {
  it('município/UF', () => expect(localDoProdutor({ municipio: 'Cidade', uf: 'MG' })).toBe('Cidade/MG'))
  it('sem município (base do Salmo): sem barra sobrando', () => expect(localDoProdutor({ municipio: '', uf: '' })).toBe(''))
  it('só a UF', () => expect(localDoProdutor({ municipio: ' ', uf: 'MG' })).toBe('MG'))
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
