import type { Faixa, TabelaDuasEntradas } from './tipos'

export function acharFaixa(faixas: Faixa[], valor: number): number {
  return faixas.findIndex((f) => (f.min === null || valor >= f.min) && (f.max === null || valor < f.max))
}

export interface ConsultaTabela {
  linha: number
  coluna: number
  valor: number | null
  rotuloLinha: string
  rotuloColuna: string
}

/** Consulta uma tabela de duas entradas. Devolve undefined se algum valor estiver fora das faixas. */
export function consultarTabela(tabela: TabelaDuasEntradas, valorLinha: number, valorColuna: number): ConsultaTabela | undefined {
  const linha = acharFaixa(tabela.linhas.faixas, valorLinha)
  const coluna = acharFaixa(tabela.colunas.faixas, valorColuna)
  if (linha < 0 || coluna < 0) return undefined
  return {
    linha,
    coluna,
    valor: tabela.valores[linha]?.[coluna] ?? null,
    rotuloLinha: tabela.linhas.faixas[linha].rotulo,
    rotuloColuna: tabela.colunas.faixas[coluna].rotulo,
  }
}
