/**
 * Plano da safra para o produtor (a aba "P. A. - Planejado" da planilha): o que aplicar, quando, onde
 * e quanto, sem preços. Operação já aplicada mostra o que foi feito e, se mudou, a diferença do planejado. Abre fora da casca do app, pronto para imprimir ou mandar.
 */
import { ArrowLeft, Printer, Send, ShieldAlert } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { AvisoLink, InfoLink } from '@/components/LinkProdutor'
import { useLinkProdutor } from '@/data/useLinkProdutor'
import { Button, buttonVariants } from '@/components/ui/button'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { usePlano } from '@/data/usePlano'
import { SAFRA_ATUAL } from '@/domain/safra'
import { dataBR, qtd } from '@/lib/utils'
import { OrdemMistura } from '@/components/PlanoOperacao'

export function PlanoProdutor() {
  const { produtorId = '' } = useParams()
  const [busca] = useSearchParams()
  const safra = busca.get('safra') ?? SAFRA_ATUAL
  const { empresa } = useSessao()
  const pode = usePode()
  const acesso = useLinkProdutor('plano', produtorId, safra)
  const { produtor, carregando, talhoes, resumo } = usePlano(produtorId, safra)
  if (carregando || acesso.carregando) return null
  if (!produtor) return <EstadoVazio titulo="Plano não encontrado" />
  const alvo = { empresaId: produtor.empresaId, tecnicoId: produtor.tecnicoId }
  const interno = pode('ver', 'plano', alvo)
  if (!interno && acesso.situacao !== 'ok') return <AvisoLink situacao={acesso.situacao} />
  const podeEnviar = pode('enviar', 'plano', alvo)

  async function enviar() {
    const l = await acesso.linkParaEnviar(produtor!.empresaId)
    const link = `${window.location.origin}/plano/${produtor!.id}?safra=${encodeURIComponent(safra)}&c=${l.codigo}`
    const texto = `Olá, ${produtor!.nome.split(' ')[0]}! Segue o plano da safra ${safra}: o que aplicar, quando e onde. ${link}`
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener')
  }
  const receituario = resumo.operacoes.some((o) => o.receituario)

  return (
    <div className="min-h-full bg-fundo">
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-borda bg-superficie px-4 py-2 print:hidden">
        {interno ? (
          <Link to={`/produtores/${produtor.id}/plano?safra=${encodeURIComponent(safra)}`} className={buttonVariants({ variant: 'fantasma', tamanho: 'sm' })}>
            <ArrowLeft /> Voltar
          </Link>
        ) : (
          <span />
        )}
        {podeEnviar && <InfoLink ativo={acesso.ativo} aoRevogar={acesso.revogar} />}
        <div className="flex gap-2">
          <Button tamanho="sm" variant="secundario" onClick={() => window.print()}>
            <Printer /> Imprimir
          </Button>
          {podeEnviar && (
            <Button tamanho="sm" onClick={enviar}>
              <Send /> Enviar no WhatsApp
            </Button>
          )}
        </div>
      </div>
      <header className="px-5 py-6 text-sobre-cor" style={{ backgroundColor: empresa.marca.corPrimaria }}>
        <div className="mx-auto max-w-3xl">
          <p className="text-apoio opacity-80">{empresa.marca.nomeExibicao}</p>
          <h1 className="mt-1 text-titulo font-semibold">Plano da safra {safra}</h1>
          <p className="text-apoio opacity-90">{produtor.nome}</p>
        </div>
      </header>
      <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 pt-5 pb-10">
        {resumo.operacoes.length === 0 && <EstadoVazio titulo="Nenhuma operação planejada" />}
        {resumo.operacoes.map((o) => (
          <section key={o.operacao.id} className="rounded-cartao border border-borda bg-superficie p-4" aria-label={`${o.operacao.nome} ${dataBR(o.operacao.dataSugerida)}`}>
            <h2 className="font-semibold">
              {dataBR(o.operacao.dataSugerida)} · {o.operacao.nome}
            </h2>
            <p className="text-apoio text-texto-suave">
              {talhoes
                .filter((t) => o.efetiva.talhaoIds.includes(t.id))
                .map((t) => t.nome)
                .join(', ')}{' '}
              · {o.efetiva.area.toLocaleString('pt-BR')} ha
              {o.operacao.aplicadaEm && ` · aplicada em ${dataBR(o.operacao.aplicadaEm)}`}
            </p>
            {o.diferencas.length > 0 && (
              <div className="mt-2 rounded-lg border border-alerta bg-alerta-fundo p-2 text-apoio" role="note" aria-label="Diferente do planejado">
                <p className="font-medium">Aplicado diferente do planejado:</p>
                <ul className="list-disc pl-5">
                  {o.diferencas.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-max text-apoio">
                <thead className="text-left text-texto-suave">
                  <tr>
                    <th className="py-1 pr-3 font-medium">Produto</th>
                    <th className="py-1 pr-3 font-medium">Ingrediente ativo</th>
                    <th className="py-1 pr-3 font-medium">Form.</th>
                    <th className="py-1 pr-3 font-medium">Dose/ha</th>
                    <th className="py-1 font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {o.efetiva.linhas.map((l) => (
                    <tr key={l.produto.id} className="border-t border-borda">
                      <td className="py-2 pr-3 font-medium">{l.produto.nome}</td>
                      <td className="py-2 pr-3">{l.produto.ingredienteAtivo ?? '–'}</td>
                      <td className="py-2 pr-3">{l.produto.formulacao ?? '–'}</td>
                      <td className="py-2 pr-3">{qtd(l.doseHa, l.produto.unidade ?? 'kg')}</td>
                      <td className="py-2">{qtd(l.quantidade, l.produto.unidade ?? 'kg')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <details className="mt-2 text-apoio" open>
              <summary className="cursor-pointer font-medium">Ordem de mistura no tanque</summary>
              <OrdemMistura resumo={o} />
            </details>
          </section>
        ))}
        {receituario && (
          <p className="flex gap-2 rounded-cartao border border-alerta p-3 text-apoio" role="note">
            <ShieldAlert className="size-5 shrink-0 text-alerta" />
            Os defensivos deste plano só podem ser comprados e aplicados com receituário agronômico emitido por profissional habilitado. Use EPI e respeite o
            intervalo de segurança da bula.
          </p>
        )}
      </main>
    </div>
  )
}
