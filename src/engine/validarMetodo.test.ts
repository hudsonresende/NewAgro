import { describe, expect, it } from 'vitest'
import { quintaAproximacaoMG } from './metodos/quinta-aproximacao-mg'
import { validarMetodo } from './validarMetodo'

const copia = () => structuredClone(quintaAproximacaoMG)

describe('validarMetodo', () => {
  it('o método oficial é válido', () => expect(validarMetodo(copia())).toEqual([]))

  it('parcelas precisam somar 100%', () => {
    const m = copia()
    m.parcelamento!.percentuais = [50, 30, 30]
    expect(validarMetodo(m)).toContain('As parcelas somam 110%; precisam somar 100%.')
  })

  it('tabela sem "a conferir" não pode ter célula vazia', () => {
    const m = copia()
    const k = m.tabelas.find((t) => t.id === 'k2o-producao')!
    k.aConferir = false
    k.valores[0][0] = null
    expect(validarMetodo(m).some((e) => e.includes('células vazias'))).toBe(true)
  })

  it('exige fonte e V% válido', () => {
    const m = copia()
    m.fonte = ' '
    m.calagem.v2 = 120
    expect(validarMetodo(m)).toHaveLength(2)
  })
})
