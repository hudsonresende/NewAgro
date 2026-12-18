import { ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { useSessao } from '@/auth/sessao'
import { iniciais, secaoDaTela } from '@/lib/navegacao'
import { cn } from '@/lib/utils'
import { useTelaGrande } from '@/lib/telaGrande'
import { BotaoVoltar, type DestinoVoltar } from './voltar'

/**
 * Cabeçalho da tela, no padrão do UaiTreino (CabecalhoDaTela de lá).
 *
 * Celular: uma barra fina fica sempre presa no topo, com o voltar à esquerda (ou o avatar, nas telas de onde não se volta).
 * O título grande vem abaixo dela e rola com a página; quando ele sai de vista, o mesmo nome aparece na barra.
 * Assim o nome do que se está olhando nunca some, mas também não ocupa espaço o tempo todo.
 *
 * PC: o título sobe para a barra, com o caminho em cima ("Produtores › …") e as ações à direita, na mesma linha.
 *
 * No celular as ações ficam embaixo do título, e não na barra: aqui elas são botões com nome ("Nova análise"),
 * que não cabem numa barra de 48 px. voltar = para onde o botão leva (um nível acima na jornada).
 */
export function PageHeader({ titulo, descricao, acoes, voltar }: { titulo: string; descricao?: ReactNode; acoes?: ReactNode; voltar?: DestinoVoltar }) {
  const { usuario } = useSessao()
  const local = useLocation()
  const secao = secaoDaTela(local.pathname)
  // As ações aparecem num lugar só (barra no PC, embaixo do título no celular), para não existirem duas vezes na página.
  const pc = useTelaGrande()
  const barra = useRef<HTMLDivElement>(null)
  const tituloGrande = useRef<HTMLDivElement>(null)
  const [encolhido, setEncolhido] = useState(false)

  // O título da aba do navegador acompanha a tela.
  useEffect(() => {
    document.title = `${titulo} · NewAgro`
  }, [titulo])

  // Mede no scroll da área de conteúdo (o <main>, que é quem rola), e não com IntersectionObserver,
  // que para em aba de segundo plano e deixaria a barra no estado errado ao voltar (lição do UaiTreino).
  useEffect(() => {
    const rolagem = barra.current?.closest('main')
    const avaliar = () => {
      const b = barra.current?.getBoundingClientRect()
      const t = tituloGrande.current?.getBoundingClientRect()
      if (b && t) setEncolhido(t.bottom < b.bottom)
    }
    avaliar()
    rolagem?.addEventListener('scroll', avaliar, { passive: true })
    window.addEventListener('resize', avaliar)
    return () => {
      rolagem?.removeEventListener('scroll', avaliar)
      window.removeEventListener('resize', avaliar)
    }
  }, [])

  return (
    <>
      <div
        ref={barra}
        data-cabecalho
        className={cn(
          // -mx cancela o padding lateral do conteúdo para a barra encostar nas bordas, como barra de sistema.
          'sticky top-0 z-20 -mx-4 mb-0 border-b bg-fundo/95 px-4 backdrop-blur transition-colors lg:-mx-8 lg:mb-4 lg:border-borda lg:px-8',
          encolhido ? 'border-borda' : 'border-transparent',
        )}
      >
        <div className="flex h-12 items-center gap-2 lg:h-16">
          {voltar ? (
            <BotaoVoltar para={voltar} icone />
          ) : (
            <Link to="/mais" aria-label={`Conta: ${usuario.nome}`} className="flex size-11 items-center justify-center lg:hidden">
              <span className="flex size-9 items-center justify-center rounded-full bg-marca-100 text-xs font-semibold text-marca-700">{iniciais(usuario.nome)}</span>
            </Link>
          )}

          {/* Celular: o título na barra, só depois que o título grande sai de vista */}
          <p aria-hidden className={cn('min-w-0 flex-1 truncate text-center font-semibold transition-opacity duration-200 lg:hidden', encolhido ? 'opacity-100' : 'opacity-0')}>
            {titulo}
          </p>
          <span className="size-11 shrink-0 lg:hidden" aria-hidden />

          {/* PC: caminho pequeno em cima e o título na barra */}
          <div className="hidden min-w-0 flex-1 flex-col justify-center lg:flex">
            {secao && (
              <p className="flex items-center gap-1 text-xs text-texto-suave">
                <Link to={secao.para} className="font-medium hover:text-texto">
                  {secao.rotulo}
                </Link>
                <ChevronRight className="size-3" aria-hidden />
              </p>
            )}
            <h1 className="truncate text-2xl leading-tight font-semibold">{titulo}</h1>
          </div>
          {acoes && pc && <div className="hidden shrink-0 items-center gap-2 lg:flex">{acoes}</div>}
        </div>
      </div>

      {/* Celular: título grande, que rola com a página */}
      <div ref={tituloGrande} className="pt-2 lg:hidden">
        <h1 className="text-2xl leading-tight font-semibold">{titulo}</h1>
      </div>
      {descricao && <p className="mt-1 text-sm text-texto-suave lg:-mt-2">{descricao}</p>}
      {acoes && !pc && <div className="mt-3 flex flex-wrap gap-2 lg:hidden">{acoes}</div>}
      <div className="mb-4" />
    </>
  )
}

export function EmptyState({ titulo, descricao }: { titulo: string; descricao?: string }) {
  return (
    <div className="mt-4 rounded-cartao border border-dashed border-borda p-8 text-center">
      <p className="font-medium">{titulo}</p>
      {descricao && <p className="mt-1 text-sm text-texto-suave">{descricao}</p>}
    </div>
  )
}
