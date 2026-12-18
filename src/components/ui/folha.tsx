import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Janela por cima da tela, responsiva como no UaiTreino:
 * - celular: folha que sobe de baixo, na largura toda, ao alcance do polegar;
 * - PC (1024 px ou mais): janela no meio da tela.
 * Usa o <dialog> do navegador: Esc fecha, o foco fica dentro e o fundo não recebe clique.
 * Tocar fora da folha também fecha.
 */
export function Folha({ aberta, aoFechar, titulo, children }: { aberta: boolean; aoFechar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (aberta && !d.open) d.showModal()
    if (!aberta && d.open) d.close()
  }, [aberta])

  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onClose={aoFechar}
      onClick={(e) => e.target === ref.current && aoFechar()}
      className={cn(
        'm-0 mt-auto w-full max-w-none rounded-t-cartao border border-borda bg-superficie p-0 text-texto shadow-lg backdrop:bg-texto/40',
        'max-h-[85dvh] pb-[env(safe-area-inset-bottom)]',
        'lg:m-auto lg:max-w-md lg:rounded-cartao',
      )}
    >
      {aberta && (
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-borda py-2 pr-2 pl-5">
            <h2 className="text-corpo font-semibold">{titulo}</h2>
            <button type="button" onClick={aoFechar} aria-label="Fechar" className="flex size-11 items-center justify-center rounded-lg text-texto-suave hover:bg-marca-50 lg:size-9">
              <X className="size-5" />
            </button>
          </div>
          <div className="overflow-y-auto">{children}</div>
        </div>
      )}
    </dialog>
  )
}
