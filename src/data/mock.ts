/**
 * Dados iniciais do protótipo (no sistema real, isso vem do backend).
 * - Base do Salmo (padrão): o caso real das planilhas que ele enviou (bases/salmo.ts).
 * - Base de testes: dados fictícios com várias empresas, técnicos e papéis (bases/testes.ts).
 *   Usada pelos testes unitários e pelos testes ponta a ponta, que gravam CHAVE_BASE = 'testes' antes de abrir o app.
 */
import * as salmo from './bases/salmo'
import * as testes from './bases/testes'

export const CHAVE_BASE = 'newagro:base'
export type NomeBase = 'salmo' | 'testes'

export function baseEscolhida(): NomeBase {
  if (import.meta.env?.MODE === 'test') return 'testes'
  try {
    return globalThis.localStorage?.getItem(CHAVE_BASE) === 'testes' ? 'testes' : 'salmo'
  } catch {
    return 'salmo'
  }
}

export const nomeBase: NomeBase = baseEscolhida()
const base = nomeBase === 'testes' ? testes : salmo

export const { empresas, usuarios, usuarioPadraoId, produtores, fazendas, talhoes, analises, produtos, operacoes, estoque } = base
