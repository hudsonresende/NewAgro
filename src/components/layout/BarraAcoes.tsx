import type { ReactNode } from 'react'

/**
 * Barra fixa com a ação principal da tela.
 * Celular: ocupa a largura toda, logo acima da navegação inferior, com o botão ao alcance do polegar.
 * PC: fica presa no rodapé da área de conteúdo, com os botões alinhados à direita.
 * - info: dica discreta, só no PC.
 * - aviso: resultado da ação (erro, "salvo"), mostrado em qualquer tela.
 */
export function BarraAcoes({ children, info, aviso }: { children: ReactNode; info?: ReactNode; aviso?: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-6 -mb-4 border-t border-borda bg-superficie/95 backdrop-blur md:-mx-8 md:-mb-8 md:rounded-t-cartao md:border-x">
      {aviso && (
        <div role="status" className="px-4 pt-2 text-sm md:hidden">
          {aviso}
        </div>
      )}
      <div className="flex items-center gap-3 px-4 py-3 md:px-8 [&>a]:flex-1 md:[&>a]:flex-none [&>button]:flex-1 md:[&>button]:flex-none">
        {(aviso || info) && <div className="hidden flex-1 text-sm text-texto-suave md:block">{aviso ?? info}</div>}
        {children}
      </div>
    </div>
  )
}
