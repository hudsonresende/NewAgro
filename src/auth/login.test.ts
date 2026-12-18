import { describe, expect, it } from 'vitest'
import { usuarios } from '@/data/mock'
import { descreverAcesso, ordenarParaLogin, USUARIO_PADRAO_LOGIN, usuarioInicialLogin } from './login'

describe('tela de entrar (login simulado)', () => {
  it('marca o Salmo por padrão', () => {
    expect(USUARIO_PADRAO_LOGIN).toBe('u-salmo')
    expect(usuarioInicialLogin(usuarios, USUARIO_PADRAO_LOGIN)).toBe('u-salmo')
  })

  it('sem o usuário padrão, marca o primeiro da lista', () => {
    const semSalmo = usuarios.filter((u) => u.id !== 'u-salmo')
    expect(usuarioInicialLogin(semSalmo, USUARIO_PADRAO_LOGIN)).toBe(semSalmo[0].id)
    expect(usuarioInicialLogin([], USUARIO_PADRAO_LOGIN)).toBeUndefined()
  })

  it('põe o padrão no topo e mantém a ordem dos demais', () => {
    const invertida = [...usuarios].reverse()
    const ordem = ordenarParaLogin(invertida, 'u-salmo').map((u) => u.id)
    expect(ordem[0]).toBe('u-salmo')
    expect(ordem.slice(1)).toEqual(invertida.filter((u) => u.id !== 'u-salmo').map((u) => u.id))
  })

  it('descreve papel e empresa de cada vínculo', () => {
    const por = (id: string) => descreverAcesso(usuarios.find((u) => u.id === id)!)
    expect(por('u-salmo')).toEqual(['Admin da empresa · Consultoria Exemplo'])
    expect(por('u-tec1')).toEqual(['Técnico · Consultoria Exemplo'])
    expect(por('u-admin')).toEqual([
      'Admin da plataforma (vê todas as empresas)',
      'Admin da empresa · Consultoria Exemplo',
      'Admin da empresa · Cooperativa Modelo',
    ])
  })
})
