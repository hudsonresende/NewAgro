import { createContext, use, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** Lugar fixo da barra de ações na casca do app (fora da área que rola). */
export const LugarBarraAcoes = createContext<HTMLElement | null>(null)

/**
 * Barra com a ação principal da tela. Fica sempre no rodapé da área de conteúdo,
 * nunca no meio da tela, mesmo quando a página é curta.
 * Celular: logo acima da navegação inferior, botões ocupando a largura (ao alcance do polegar).
 * PC: faixa de ponta a ponta no rodapé, botões alinhados à direita, na mesma largura do conteúdo.
 * - info: dica discreta, só no PC.
 * - aviso: resultado da ação (erro, "salvo"), mostrado em qualquer tela.
 */
export function BarraAcoes({ children, info, aviso }: { children: ReactNode; info?: ReactNode; aviso?: ReactNode }) {
  const lugar = use(LugarBarraAcoes)
  const barra = (
    <div data-barra-acoes className="border-t border-borda bg-superficie">
      <div className="mx-auto w-full max-w-5xl md:px-4">
        {aviso && (
          <div role="status" className="px-4 pt-2 text-sm md:hidden">
            {aviso}
          </div>
        )}
        <div className="flex items-center gap-3 px-4 py-3 [&>a]:flex-1 md:[&>a]:flex-none [&>button]:flex-1 md:[&>button]:flex-none">
          <div className="hidden min-w-0 flex-1 text-sm text-texto-suave md:block">{aviso ?? info}</div>
          {children}
        </div>
      </div>
    </div>
  )
  // Sem a casca (ex.: teste isolado), a barra fica presa no rodapé de onde estiver.
  if (!lugar) return <div className="sticky bottom-0 z-10 mt-6">{barra}</div>
  return createPortal(barra, lugar)
}
