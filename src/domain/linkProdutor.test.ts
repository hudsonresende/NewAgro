import { describe, expect, it } from 'vitest'
import { gerarCodigo, linkAtivo, novoLink, PRAZO_LINK_DIAS, situacaoLink } from './linkProdutor'

const agora = new Date('2026-12-18T12:00:00Z')
const alvo = { tipo: 'recomendacao' as const, alvoId: 'r1' }
const link = novoLink({ empresaId: 'e1', tipo: 'recomendacao', alvoId: 'r1', criadoPor: 'u1' }, agora)

describe('link do produtor', () => {
  it('código tem 22 caracteres seguros para URL e não se repete', () => {
    const a = gerarCodigo()
    expect(a).toMatch(/^[A-Za-z0-9_-]{22}$/)
    expect(gerarCodigo()).not.toBe(a)
  })

  it(`vence em ${PRAZO_LINK_DIAS} dias: 18/12/2026 + 180 dias = 16/06/2027`, () => {
    // dez: 13 dias restantes (19–31) + jan 31 + fev 28 + mar 31 + abr 30 + mai 31 = 164; +16 em junho = 180.
    expect(link.expiraEm).toBe('2027-06-16T12:00:00.000Z')
    expect(situacaoLink(link, link.codigo, alvo, new Date('2027-06-16T11:59:59Z'))).toBe('ok')
    expect(situacaoLink(link, link.codigo, alvo, new Date('2027-06-16T12:00:00Z'))).toBe('expirado')
  })

  it('sem código, código errado ou de outro relatório não abre', () => {
    expect(situacaoLink(link, null, alvo, agora)).toBe('sem-codigo')
    expect(situacaoLink(link, 'outro', alvo, agora)).toBe('invalido')
    expect(situacaoLink(undefined, 'x', alvo, agora)).toBe('invalido')
    expect(situacaoLink(link, link.codigo, { tipo: 'recomendacao', alvoId: 'r2' }, agora)).toBe('invalido')
  })

  it('revogado não abre, e o link ativo para reenviar é o mais novo que ainda vale', () => {
    const revogado = { ...link, revogadoEm: agora.toISOString() }
    expect(situacaoLink(revogado, link.codigo, alvo, agora)).toBe('revogado')
    const novo = novoLink({ empresaId: 'e1', tipo: 'recomendacao', alvoId: 'r1', criadoPor: 'u1' }, new Date('2026-12-19T00:00:00Z'))
    expect(linkAtivo([link, novo], alvo, agora)?.codigo).toBe(novo.codigo)
    expect(linkAtivo([revogado], alvo, agora)).toBeUndefined()
  })

  it('relatório da fazenda: o link vale só para a safra dele', () => {
    const f = novoLink({ empresaId: 'e1', tipo: 'fazenda', alvoId: 'f1', safra: '2026/27', criadoPor: 'u1' }, agora)
    expect(situacaoLink(f, f.codigo, { tipo: 'fazenda', alvoId: 'f1', safra: '2026/27' }, agora)).toBe('ok')
    expect(situacaoLink(f, f.codigo, { tipo: 'fazenda', alvoId: 'f1', safra: '2027/28' }, agora)).toBe('invalido')
  })
})
