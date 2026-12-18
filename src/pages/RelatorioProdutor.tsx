import { ArrowLeft, ChevronDown, Send } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { usePode } from '@/auth/sessao'
import { ClassesSolo } from '@/components/ClassesSolo'
import { MemoriaCalculo } from '@/components/MemoriaCalculo'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import { useLinkProdutor } from '@/data/useLinkProdutor'
import { AvisoLink, InfoLink } from '@/components/LinkProdutor'
import type { ItemRecomendacao } from '@/engine/recomendacao'
import { formatarNumero } from '@/lib/utils'

/**
 * Relatório didático do produtor. Abre pelo link enviado (com código e prazo), sem login;
 * quem é da empresa e pode ver a recomendação abre sem código (prévia).
 * Mostra primeiro o que fazer, depois como está o solo e, para quem quiser, de onde sai cada número.
 */
export function RelatorioProdutor() {
  const { recomendacaoId = '' } = useParams()
  const pode = usePode()
  const [enviado, setEnviado] = useState(false)
  const acesso = useLinkProdutor('recomendacao', recomendacaoId)
  const { dados, carregando } = useConsulta(() => repositorio.obterRecomendacaoPorLink(recomendacaoId), [recomendacaoId, enviado])

  if (carregando || acesso.carregando) return null
  if (!dados)
    return (
      <div className="p-6">
        <EstadoVazio titulo="Relatório não encontrado" descricao="No protótipo, o relatório só abre no mesmo aparelho em que foi gerado." />
      </div>
    )

  const { recomendacao: rec, talhao, produtor, empresaNome, corMarca } = dados
  const r = rec.resultado
  const alvoRec = { empresaId: rec.empresaId, tecnicoId: produtor.tecnicoId }
  if (!pode('ver', 'recomendacao', alvoRec) && acesso.situacao !== 'ok') return <AvisoLink situacao={acesso.situacao} />
  const podeEnviar = pode('enviar', 'recomendacao', alvoRec)

  async function enviar() {
    // Reaproveita o link que ainda vale ou cria um novo, com código e prazo.
    const l = await acesso.linkParaEnviar(rec.empresaId)
    const link = `${window.location.origin}/r/${rec.id}?c=${l.codigo}`
    const texto = `Olá, ${produtor.nome.split(' ')[0]}! Segue a recomendação de adubação do ${talhao.nome} (safra ${r.safra}). Toque para ver o que aplicar e de onde sai cada número: ${link}`
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener')
    await repositorio.marcarEnviada(rec.empresaId, rec.id)
    setEnviado(true)
  }

  return (
    <div className="min-h-full bg-fundo">
      {podeEnviar && (
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-borda bg-superficie px-4 py-2">
          <Link to={`/talhoes/${talhao.id}`} className={buttonVariants({ variant: 'fantasma', tamanho: 'sm' })}>
            <ArrowLeft /> Voltar
          </Link>
          <span className="hidden text-legenda text-texto-suave sm:block">Prévia do que o produtor vai ver</span>
          <InfoLink ativo={acesso.ativo} aoRevogar={acesso.revogar} />
          <Button tamanho="sm" onClick={enviar}>
            <Send /> {rec.enviadoEm ? 'Reenviar no WhatsApp' : 'Enviar no WhatsApp'}
          </Button>
        </div>
      )}

      <header className="px-5 py-6 text-sobre-cor" style={{ backgroundColor: corMarca }}>
        <div className="mx-auto max-w-2xl">
          <p className="text-apoio opacity-80">{empresaNome}</p>
          <h1 className="mt-1 text-titulo font-semibold">Adubação do café · {talhao.nome}</h1>
          <p className="text-apoio opacity-90">Safra {r.safra}</p>
          {r.media && <p className="mt-1 text-apoio opacity-90">Dose única da propriedade: média de {r.media.amostras} amostras ({r.media.talhoes.join(', ')})</p>}
          <p className="mt-1 text-apoio opacity-90">
            {produtor.nome} · {talhao.areaHa.toLocaleString('pt-BR')} ha{r.plantasPorHa !== null && ` · ${r.plantasPorHa.toLocaleString('pt-BR')} plantas/ha`}
          </p>
        </div>
      </header>

      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pt-5 pb-10">
        <section>
          <h2 className="mb-2 text-destaque font-semibold">O que aplicar neste ano</h2>
          <div className="flex flex-col gap-3">
            {r.itens.map((i) => (
              <ItemProdutor key={i.id} item={i} areaHa={talhao.areaHa} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-destaque font-semibold">Como está o seu solo (0–20 cm)</h2>
          <Card>
            <CardContent className="flex flex-col gap-4 pt-4">
              <Barra
                rotulo="Saturação por bases (V%)"
                atual={r.derivados0a20.V}
                alvo={r.v2Alvo}
                explicacao="Quanto da “caixa d’água” do solo está cheia de nutrientes bons. A meta é chegar na linha."
              />
              <Barra rotulo="Saturação por alumínio (m%)" atual={r.derivados0a20.m} explicacao="Alumínio atrapalha a raiz. Quanto menor, melhor." ruim />
              {r.interpretacao?.some((i) => i.classe) && (
                <div>
                  <p className="mb-2 text-apoio font-medium">Nutrientes</p>
                  <ClassesSolo itens={r.interpretacao.filter((i) => i.classe)} compacto />
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        <footer className="text-legenda text-texto-suave">
          Método: {r.metodoNome ?? rec.metodoId} ({rec.metodoVersao}). Gerado em {new Date(rec.criadoEm).toLocaleDateString('pt-BR')}
          {rec.enviadoEm && ` · enviado em ${new Date(rec.enviadoEm).toLocaleDateString('pt-BR')}`}. Protótipo com dados fictícios.
        </footer>
      </main>
    </div>
  )
}

export function ItemProdutor({ item, areaHa }: { item: ItemRecomendacao; areaHa: number }) {
  const [aberto, setAberto] = useState(false)
  const pendente = item.dose === null
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-semibold">{item.titulo}</p>
            {pendente ? (
              <p className="text-apoio text-texto-suave">Em definição com seu técnico.</p>
            ) : item.produto ? (
              <>
                <p className="text-titulo font-semibold text-marca-700">
                  {item.produto.gPlanta === null ? `${item.produto.kgHa.toLocaleString('pt-BR')} kg/ha` : `${formatarNumero(item.produto.gPlanta, 0)} g por planta`}
                </p>
                <p className="text-apoio text-texto-suave">
                  de {item.produto.nome} no ano · {item.produto.kgTotal.toLocaleString('pt-BR')} kg no talhão
                </p>
              </>
            ) : item.dose === 0 ? (
              <p className="text-apoio">Não precisa este ano.</p>
            ) : (
              <>
                <p className="text-titulo font-semibold text-marca-700">
                  {formatarNumero(item.dose, item.unidade === 't/ha' ? 2 : 0)} {item.unidade}
                </p>
                {item.unidade === 't/ha' && <p className="text-apoio text-texto-suave">{formatarNumero(item.dose! * areaHa, 2)} t no talhão</p>}
              </>
            )}
          </div>
        </div>

        {item.produto?.parcelas && (
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-apoio">
            {item.produto.parcelas.map((p, n) => (
              <div key={n} className="rounded-lg bg-marca-50 p-2">
                <p className="text-legenda text-texto-suave">{n + 1}ª parcela</p>
                <p className="font-semibold">{p.gPlanta === null ? `${p.kgHa.toLocaleString('pt-BR')} kg/ha` : `${formatarNumero(p.gPlanta, 0)} g`}</p>
              </div>
            ))}
          </div>
        )}

        {!pendente && (
          <>
            <button className="mt-3 flex items-center gap-1 text-apoio font-medium text-marca-700" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
              Por que essa quantidade? <ChevronDown className={`size-4 transition-transform ${aberto ? 'rotate-180' : ''}`} />
            </button>
            {aberto && (
              <div className="mt-2">
                <MemoriaCalculo passos={item.passos} />
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

export function Barra({ rotulo, atual, alvo, explicacao, ruim }: { rotulo: string; atual: number | null; alvo?: number; explicacao: string; ruim?: boolean }) {
  const pct = Math.max(0, Math.min(100, atual ?? 0))
  return (
    <div>
      <div className="flex justify-between text-apoio">
        <span className="font-medium">{rotulo}</span>
        <span>
          <strong>{formatarNumero(atual, 0)}%</strong>
          {alvo !== undefined && <span className="text-texto-suave"> · meta {alvo}%</span>}
        </span>
      </div>
      <div className="relative mt-1 h-3 rounded-full bg-borda">
        <div className={`h-3 rounded-full ${ruim ? 'bg-classe-baixo' : 'bg-marca-500'}`} style={{ width: `${pct}%` }} />
        {alvo !== undefined && <div className="absolute -top-1 h-5 w-0.5 bg-texto" style={{ left: `${alvo}%` }} title={`meta ${alvo}%`} />}
      </div>
      <p className="mt-1 text-legenda text-texto-suave">{explicacao}</p>
    </div>
  )
}
