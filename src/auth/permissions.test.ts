import { describe, expect, it } from 'vitest'
import type { Usuario } from '@/domain/types'
import { PAPEIS_PADRAO, pode } from './permissions'

const usuario = (papelId: string, adminPlataforma = false): Usuario => ({
  id: 'u1',
  nome: 'Teste',
  email: 't@exemplo.com',
  adminPlataforma,
  vinculos: [{ empresaId: 'e1', papelId }],
})
const ctx = (papelId: string, adminPlataforma = false) => ({
  usuario: usuario(papelId, adminPlataforma),
  empresaId: 'e1',
  papeis: PAPEIS_PADRAO,
})

describe('pode()', () => {
  it('técnico envia recomendação da própria carteira, mas não da carteira de outro', () => {
    expect(pode(ctx('tecnico'), 'enviar', 'recomendacao', { empresaId: 'e1', tecnicoId: 'u1' })).toBe(true)
    expect(pode(ctx('tecnico'), 'enviar', 'recomendacao', { empresaId: 'e1', tecnicoId: 'u2' })).toBe(false)
  })

  it('assistente não envia recomendação', () => {
    expect(pode(ctx('assistente'), 'enviar', 'recomendacao', { tecnicoId: 'u1' })).toBe(false)
    expect(pode(ctx('assistente'), 'criar', 'analise', { tecnicoId: 'u1' })).toBe(true)
  })

  it('plano da safra: técnico monta na própria carteira; assistente só vê o plano e lança entrada no estoque', () => {
    expect(pode(ctx('tecnico'), 'criar', 'plano', { empresaId: 'e1', tecnicoId: 'u1' })).toBe(true)
    expect(pode(ctx('tecnico'), 'criar', 'plano', { empresaId: 'e1', tecnicoId: 'u2' })).toBe(false)
    expect(pode(ctx('assistente'), 'ver', 'plano', { tecnicoId: 'u1' })).toBe(true)
    expect(pode(ctx('assistente'), 'criar', 'plano', { tecnicoId: 'u1' })).toBe(false)
    expect(pode(ctx('assistente'), 'criar', 'estoque', { tecnicoId: 'u1' })).toBe(true)
    expect(pode(ctx('leitura'), 'editar', 'plano', { empresaId: 'e1' })).toBe(false)
  })

  it('ninguém acessa dado de outra empresa, nem o admin da plataforma', () => {
    expect(pode(ctx('admin-empresa'), 'ver', 'produtor', { empresaId: 'e2' })).toBe(false)
    expect(pode(ctx('leitura', true), 'ver', 'produtor', { empresaId: 'e2' })).toBe(false)
  })

  it('admin da plataforma vale pelo papel que tem na empresa: com Leitura, só lê', () => {
    expect(pode(ctx('leitura', true), 'ver', 'produtor', { empresaId: 'e1' })).toBe(true)
    expect(pode(ctx('leitura', true), 'editar', 'produtor', { empresaId: 'e1' })).toBe(false)
    const semVinculo = { ...ctx('leitura', true), usuario: { ...usuario('leitura', true), vinculos: [] } }
    expect(pode(semVinculo, 'ver', 'produtor')).toBe(false)
  })

  it('assistente lança aplicação e corrige estoque, mas não planeja nem exclui', () => {
    expect(pode(ctx('assistente'), 'editar', 'aplicacao', { tecnicoId: 'u1' })).toBe(true)
    expect(pode(ctx('assistente'), 'editar', 'estoque', { tecnicoId: 'u1' })).toBe(true)
    expect(pode(ctx('assistente'), 'editar', 'plano', { tecnicoId: 'u1' })).toBe(false)
    expect(pode(ctx('assistente'), 'excluir', 'estoque', { tecnicoId: 'u1' })).toBe(false)
    expect(pode(ctx('assistente'), 'editar', 'aplicacao', { tecnicoId: 'u2' })).toBe(false)
    expect(pode(ctx('tecnico'), 'editar', 'aplicacao', { tecnicoId: 'u1' })).toBe(true)
    expect(pode(ctx('leitura'), 'editar', 'aplicacao')).toBe(false)
  })

  it('assistente lança análise na carteira do técnico que atende, e só nela', () => {
    const c = { ...ctx('assistente'), usuario: { ...usuario('assistente'), vinculos: [{ empresaId: 'e1', papelId: 'assistente', carteiraDe: ['u-tec1'] }] } }
    expect(pode(c, 'criar', 'analise', { empresaId: 'e1', tecnicoId: 'u-tec1' })).toBe(true)
    expect(pode(c, 'criar', 'analise', { empresaId: 'e1', tecnicoId: 'u-tec2' })).toBe(false)
    expect(pode(c, 'enviar', 'recomendacao', { empresaId: 'e1', tecnicoId: 'u-tec1' })).toBe(false)
  })

  it('leitura não edita', () => {
    expect(pode(ctx('leitura'), 'editar', 'talhao')).toBe(false)
    expect(pode(ctx('leitura'), 'ver', 'talhao')).toBe(true)
  })

  it('técnico exclui análise e recomendação só na própria carteira; assistente e leitura não excluem', () => {
    expect(pode(ctx('tecnico'), 'excluir', 'analise', { empresaId: 'e1', tecnicoId: 'u1' })).toBe(true)
    expect(pode(ctx('tecnico'), 'excluir', 'recomendacao', { empresaId: 'e1', tecnicoId: 'u1' })).toBe(true)
    expect(pode(ctx('tecnico'), 'excluir', 'analise', { empresaId: 'e1', tecnicoId: 'u2' })).toBe(false)
    expect(pode(ctx('tecnico'), 'excluir', 'talhao', { empresaId: 'e1', tecnicoId: 'u1' })).toBe(false)
    expect(pode(ctx('assistente'), 'excluir', 'analise', { tecnicoId: 'u1' })).toBe(false)
    expect(pode(ctx('leitura'), 'excluir', 'recomendacao', { empresaId: 'e1' })).toBe(false)
  })

  it('técnico vê métodos mas não edita', () => {
    expect(pode(ctx('tecnico'), 'ver', 'metodo')).toBe(true)
    expect(pode(ctx('tecnico'), 'editar', 'metodo')).toBe(false)
  })
})
