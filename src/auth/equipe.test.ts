import { describe, expect, it } from 'vitest'
import { usuarios } from '@/data/bases/testes'
import { produtores } from '@/data/bases/testes'
import { aplicarConvite, membros, mudarVinculo, passarCarteira, removerDaEmpresa, validarConvite } from './equipe'

const id = () => 'novo'

describe('convite', () => {
  it('valida nome, e-mail e papel', () => {
    expect(Object.keys(validarConvite({ nome: 'Al', email: 'x', papelId: '?' }, usuarios, 'e1')).sort()).toEqual(['email', 'nome', 'papelId'])
  })
  it('não convida quem já está na equipe', () => {
    expect(validarConvite({ nome: 'Técnico A', email: 'TECNICO.A@newagro.test', papelId: 'tecnico' }, usuarios, 'e1').email).toBe('Técnico A já faz parte da equipe.')
  })
  it('e-mail novo cria usuário com o vínculo', () => {
    const u = aplicarConvite({ nome: ' Nova Pessoa ', email: 'Nova@Teste.test', papelId: 'leitura' }, usuarios, 'e1', id)
    expect(u).toEqual({ id: 'novo', nome: 'Nova Pessoa', email: 'nova@teste.test', adminPlataforma: false, vinculos: [{ empresaId: 'e1', papelId: 'leitura' }] })
  })
  it('e-mail de outra empresa só ganha o vínculo (Gestor D entra na e1)', () => {
    const u = aplicarConvite({ nome: 'Gestor D', email: 'gestor.d@newagro.test', papelId: 'tecnico' }, usuarios, 'e1', id)
    expect(u.id).toBe('u-coop')
    expect(u.vinculos.map((v) => v.empresaId)).toEqual(['e2', 'e1'])
  })
})

describe('mudar papel', () => {
  const tecA = usuarios.find((u) => u.id === 'u-tec1')!
  const admin = usuarios.find((u) => u.id === 'u-admin')!
  const gestor = usuarios.find((u) => u.id === 'u-coop')!

  it('técnico vira assistente que atende o Técnico B', () => {
    const r = mudarVinculo(tecA, 'e1', 'assistente', ['u-tec2'], usuarios)
    expect('usuario' in r && r.usuario.vinculos[0]).toEqual({ empresaId: 'e1', papelId: 'assistente', carteiraDe: ['u-tec2'] })
  })
  it('carteira só é guardada para assistente', () => {
    const r = mudarVinculo(tecA, 'e1', 'leitura', ['u-tec2'], usuarios)
    expect('usuario' in r && r.usuario.vinculos[0]).toEqual({ empresaId: 'e1', papelId: 'leitura' })
  })
  it('não deixa a empresa sem admin (e1 tem Salmo e Admin da plataforma; um deixa de ser, o último não)', () => {
    const r = mudarVinculo(admin, 'e1', 'tecnico', undefined, usuarios)
    expect('usuario' in r).toBe(true)
    const depois = usuarios.map((u) => (u.id === 'u-admin' && 'usuario' in r ? r.usuario : u))
    const salmo = depois.find((u) => u.id === 'u-salmo')!
    expect(mudarVinculo(salmo, 'e1', 'tecnico', undefined, depois)).toEqual({ erro: 'A empresa precisa ter pelo menos um admin.' })
  })
  it('com dois admins, um pode deixar de ser', () => {
    // e2 tem Admin da plataforma e Gestor D como admins
    expect('usuario' in mudarVinculo(gestor, 'e2', 'leitura', undefined, usuarios)).toBe(true)
  })
})

describe('remover da empresa', () => {
  it('ninguém remove a si mesmo', () => {
    const tecA = usuarios.find((u) => u.id === 'u-tec1')!
    expect(removerDaEmpresa(tecA, 'e1', 'u-tec1', usuarios)).toEqual({ erro: 'Você não pode remover a si mesmo.' })
  })
  it('técnico com produtores na carteira não sai antes de passar a carteira', () => {
    const tecB = usuarios.find((u) => u.id === 'u-tec2')!
    expect(removerDaEmpresa(tecB, 'e1', 'u-admin', usuarios, 1)).toEqual({ erro: 'Passe os 1 produtor(es) de Técnico B para outro técnico antes de remover.' })
  })
  it('remove só o vínculo daquela empresa', () => {
    const admin = usuarios.find((u) => u.id === 'u-admin')!
    const r = removerDaEmpresa(admin, 'e2', 'u-coop', usuarios)
    expect('usuario' in r && r.usuario.vinculos.map((v) => v.empresaId)).toEqual(['e1'])
  })
  it('lista os membros da empresa', () => {
    expect(membros(usuarios, 'e1').map((u) => u.id)).toEqual(['u-salmo', 'u-admin', 'u-tec1', 'u-tec2', 'u-assist'])
  })
})

describe('passar carteira', () => {
  it('Técnico A tem 2 produtores (p1, p2) na e1: os dois vão para o Técnico B', () => {
    const r = passarCarteira(produtores, 'u-tec1', 'u-tec2', usuarios, 'e1')
    if ('erro' in r) throw new Error(r.erro)
    expect(r.produtores.map((p) => [p.id, p.tecnicoId])).toEqual([
      ['p1', 'u-tec2'],
      ['p2', 'u-tec2'],
    ])
  })
  it('não passa para a mesma pessoa, para assistente nem para quem é de outra empresa', () => {
    expect(passarCarteira(produtores, 'u-tec1', 'u-tec1', usuarios, 'e1')).toHaveProperty('erro')
    expect(passarCarteira(produtores, 'u-tec1', 'u-assist', usuarios, 'e1')).toEqual({ erro: 'Quem recebe a carteira precisa ser técnico ou admin da empresa.' })
    expect(passarCarteira(produtores, 'u-tec1', 'u-coop', usuarios, 'e1')).toHaveProperty('erro')
  })
  it('admin da empresa (Salmo) pode receber a carteira', () => {
    expect(passarCarteira(produtores, 'u-tec1', 'u-salmo', usuarios, 'e1')).toHaveProperty('produtores')
  })
})
