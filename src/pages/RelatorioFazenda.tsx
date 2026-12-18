import { ArrowLeft, Send } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { usePode } from '@/auth/sessao'
import { TotalSafra } from '@/components/TotalSafra'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import { useLinkProdutor } from '@/data/useLinkProdutor'
import { AvisoLink, InfoLink } from '@/components/LinkProdutor'
import { SAFRA_ATUAL } from '@/domain/safra'
import { colunasDaTabela } from '@/engine/recomendacaoFazenda'
import { totalDaFazenda } from '@/engine/totalFazenda'
import { formatarNumero } from '@/lib/utils'
import { Barra, ItemProdutor } from './RelatorioProdutor'

/**
 * Relatório da fazenda para o produtor: uma entrega só, com todos os talhões da safra, como o Salmo entrega a planilha.
 * Abre pelo link compartilhado, sem login. Primeiro o que comprar, depois o resumo por talhão e, em cada talhão,
 * o que aplicar e de onde sai cada número.
 */
export function RelatorioFazenda() {
  const { fazendaId = '' } = useParams()
  const [busca] = useSearchParams()
  const safra = busca.get('safra') ?? SAFRA_ATUAL
  const pode = usePode()
  const [enviado, setEnviado] = useState(0)
  const acesso = useLinkProdutor('fazenda', fazendaId, safra)
  const { dados, carregando } = useConsulta(() => repositorio.obterRelatorioFazendaPorLink(fazendaId, safra), [fazendaId, safra, enviado])

  if (carregando || acesso.carregando) return null
  if (!dados)
    return (
      <div className="p-6">
        <EstadoVazio titulo="Relatório não encontrado" descricao="No protótipo, o relatório só abre no mesmo aparelho em que foi gerado." />
      </div>
    )

  const { fazenda, produtor, talhoes, recomendacoes, empresaNome, corMarca } = dados
  const alvoFaz = { empresaId: fazenda.empresaId, tecnicoId: produtor.tecnicoId }
  if (!pode('ver', 'recomendacao', alvoFaz) && acesso.situacao !== 'ok') return <AvisoLink situacao={acesso.situacao} />
  const podeEnviar = pode('enviar', 'recomendacao', alvoFaz)
  const voltar = podeEnviar && (
    <Link to={`/produtores/${produtor.id}`} className={buttonVariants({ variant: 'fantasma', tamanho: 'sm' })}>
      <ArrowLeft /> Voltar
    </Link>
  )
  if (recomendacoes.length === 0)
    return (
      <div className="p-6">
        {voltar}
        <EstadoVazio titulo={`Nenhuma recomendação na safra ${safra}`} descricao="Gere a recomendação da fazenda para montar o relatório." />
      </div>
    )

  // Talhões na ordem do cadastro; só os que têm recomendação nesta safra.
  const linhas = talhoes.flatMap((t) => {
    const rec = recomendacoes.find((r) => r.talhaoId === t.id)
    return rec ? [{ talhao: t, rec }] : []
  })
  const area = linhas.reduce((s, l) => s + (l.rec.resultado.areaHa ?? l.talhao.areaHa), 0)
  const colunas = colunasDaTabela(linhas.map((l) => l.rec))
  const total = totalDaFazenda(talhoes, recomendacoes, safra)
  const todasEnviadas = recomendacoes.every((r) => r.enviadoEm)

  async function enviar() {
    const l = await acesso.linkParaEnviar(fazenda.empresaId)
    const link = `${window.location.origin}/f/${fazenda.id}?safra=${encodeURIComponent(safra)}&c=${l.codigo}`
    const texto = `Olá, ${produtor.nome.split(' ')[0]}! Segue a recomendação de adubação da ${fazenda.nome} (safra ${safra}), com ${linhas.length} talh${linhas.length > 1 ? 'ões' : 'ão'}. Toque para ver o que comprar, o que aplicar em cada talhão e de onde sai cada número: ${link}`
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener')
    for (const r of recomendacoes) await repositorio.marcarEnviada(r.empresaId, r.id)
    setEnviado((v) => v + 1)
  }

  return (
    <div className="min-h-full bg-fundo">
      {podeEnviar && (
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-borda bg-superficie px-4 py-2">
          {voltar}
          <span className="hidden text-legenda text-texto-suave sm:block">Prévia do que o produtor vai ver</span>
          <InfoLink ativo={acesso.ativo} aoRevogar={acesso.revogar} />
          <Button tamanho="sm" onClick={enviar}>
            <Send /> {todasEnviadas ? 'Reenviar no WhatsApp' : 'Enviar no WhatsApp'}
          </Button>
        </div>
      )}

      <header className="px-5 py-6 text-sobre-cor" style={{ backgroundColor: corMarca }}>
        <div className="mx-auto max-w-2xl">
          <p className="text-apoio opacity-80">{empresaNome}</p>
          <h1 className="mt-1 text-titulo font-semibold">Adubação do café · {fazenda.nome}</h1>
          <p className="text-apoio opacity-90">Safra {safra}</p>
          <p className="mt-1 text-apoio opacity-90">
            {produtor.nome} · {linhas.length} talh{linhas.length > 1 ? 'ões' : 'ão'} · {formatarNumero(area, area % 1 ? 2 : 0)} ha
          </p>
        </div>
      </header>

      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pt-5 pb-10">
        <TotalSafra total={total} />

        <section aria-label="Resumo por talhão">
          <h2 className="mb-2 text-destaque font-semibold">Resumo por talhão (por hectare)</h2>
          <Card>
            <CardContent className="overflow-x-auto pt-4">
              <table className="w-full min-w-max text-apoio">
                <thead className="text-left text-texto-suave">
                  <tr>
                    <th className="sticky left-0 bg-superficie py-1 pr-3 font-medium">Talhão</th>
                    {colunas.map((c) => (
                      <th key={c.id} className="py-1 pr-3 font-medium">
                        {c.titulo}
                        <span className="block text-legenda font-normal">{c.unidade}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {linhas.map(({ talhao, rec }) => (
                    <tr key={talhao.id} className="border-t border-borda">
                      <td className="sticky left-0 bg-superficie py-2 pr-3 font-medium">
                        <a href={`#talhao-${talhao.id}`} className="underline">
                          {talhao.nome}
                        </a>
                      </td>
                      {colunas.map((c) => {
                        const i = rec.resultado.itens.find((x) => x.id === c.id)
                        return (
                          <td key={c.id} className="py-2 pr-3">
                            {!i ? '' : i.dose === null ? <span className="text-texto-suave">em definição</span> : formatarNumero(i.dose, i.dose % 1 ? 2 : 0)}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </section>

        {linhas.map(({ talhao, rec }) => {
          const r = rec.resultado
          const prod = rec.parametros.produtividade ?? talhao.produtividadeEsperadaScHa
          return (
            <section key={talhao.id} id={`talhao-${talhao.id}`} aria-label={`Talhão ${talhao.nome}`} className="scroll-mt-16">
              <h2 className="text-destaque font-semibold">{talhao.nome}</h2>
              <p className="mb-2 text-apoio text-texto-suave">
                {(r.areaHa ?? talhao.areaHa).toLocaleString('pt-BR')} ha{prod ? ` · produção esperada ${prod.toLocaleString('pt-BR')} sc/ha` : ''}
                {r.media && ` · dose única da propriedade (média de ${r.media.amostras} amostras)`}
              </p>
              <div className="flex flex-col gap-3">
                {r.itens.map((i) => (
                  <ItemProdutor key={i.id} item={i} areaHa={r.areaHa ?? talhao.areaHa} />
                ))}
                <Card>
                  <CardContent className="pt-4">
                    <Barra
                      rotulo="Saturação por bases (V%)"
                      atual={r.derivados0a20.V}
                      alvo={r.v2Alvo}
                      explicacao="Quanto da “caixa d’água” do solo está cheia de nutrientes bons. A meta é chegar na linha."
                    />
                  </CardContent>
                </Card>
              </div>
            </section>
          )
        })}

        <footer className="text-legenda text-texto-suave">
          Método: {linhas[0].rec.resultado.metodoNome ?? linhas[0].rec.metodoId} ({linhas[0].rec.metodoVersao}). Gerado em{' '}
          {new Date(linhas.map((l) => l.rec.criadoEm).sort().at(-1)!).toLocaleDateString('pt-BR')}. Protótipo com dados fictícios.
        </footer>
      </main>
    </div>
  )
}
