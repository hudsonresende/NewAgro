import { describe, expect, it } from 'vitest'
import { cn } from './utils'

describe('cn com a escala de letra com nome', () => {
  it('tamanho e cor de letra convivem', () => {
    expect(cn('text-apoio text-texto-suave')).toBe('text-apoio text-texto-suave')
  })
  it('o último tamanho vence, como nas classes do Tailwind', () => {
    expect(cn('text-apoio', 'text-corpo')).toBe('text-corpo')
  })
})
