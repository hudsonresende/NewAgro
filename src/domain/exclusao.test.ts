import { describe, expect, it } from 'vitest'
import { motivoParaNaoExcluirAnalise, motivoParaNaoExcluirRecomendacao } from './exclusao'

describe('exclusão do que ainda não foi enviado', () => {
  it('recomendação não enviada pode sair; enviada fica no histórico', () => {
    expect(motivoParaNaoExcluirRecomendacao({})).toBeNull()
    expect(motivoParaNaoExcluirRecomendacao({ enviadoEm: '2026-12-18T10:00:00Z' })).toMatch(/já foi enviada/)
  })

  it('análise sem recomendação ou só com rascunhos pode sair', () => {
    expect(motivoParaNaoExcluirAnalise([])).toBeNull()
    expect(motivoParaNaoExcluirAnalise([{}, {}])).toBeNull()
  })

  it('análise com recomendação enviada fica, e o aviso conta quantas foram enviadas', () => {
    // 3 recomendações, 2 enviadas → o aviso diz 2.
    expect(motivoParaNaoExcluirAnalise([{ enviadoEm: 'x' }, {}, { enviadoEm: 'y' }])).toMatch(/tem 2 recomendação/)
  })
})
