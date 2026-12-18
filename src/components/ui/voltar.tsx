import { ArrowLeft } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useBlocker } from 'react-router'
import { cn } from '@/lib/utils'
import { Button, buttonVariants } from './button'

/** Destino do botão voltar: um caminho, ou um para o celular e outro para o PC (telas que no celular ficam dentro de "Mais"). */
export type DestinoVoltar = string | { celular: string; pc: string }

/** true quando a tela tem largura de PC (mesmo corte do menu lateral, md = 768 px). */
export function useLarguraPc() {
  const consulta = '(min-width: 768px)'
  const [pc, setPc] = useState(() => globalThis.matchMedia?.(consulta).matches ?? true)
  useEffect(() => {
    const m = globalThis.matchMedia?.(consulta)
    if (!m) return
    const mudou = () => setPc(m.matches)
    m.addEventListener('change', mudou)
    return () => m.removeEventListener('change', mudou)
  }, [])
  return pc
}

/**
 * Botão "Voltar" das telas: sobe um nível na jornada (ex.: talhão → produtor), sempre para o mesmo lugar,
 * mesmo quando a tela foi aberta por um link. Se a tela tiver alterações não salvas, quem segura é o useAvisoAoSair.
 */
export function BotaoVoltar({ para, rotulo = 'Voltar', className }: { para: DestinoVoltar; rotulo?: string; className?: string }) {
  const pc = useLarguraPc()
  const destino = typeof para === 'string' ? para : pc ? para.pc : para.celular
  return (
    <Link to={destino} className={cn(buttonVariants({ variant: 'fantasma', tamanho: 'sm' }), '-ml-3', className)}>
      <ArrowLeft /> {rotulo}
    </Link>
  )
}

/**
 * Segura a saída da tela enquanto há alterações não salvas: pergunta antes de sair por qualquer caminho
 * do app (voltar, menu, link) e o navegador avisa ao fechar ou recarregar a página.
 * Depois de salvar, chame liberar() antes de navegar.
 */
export function useAvisoAoSair(sujo: boolean): { dialogo: ReactNode; liberar: () => void } {
  const liberado = useRef(false)
  const blocker = useBlocker(({ currentLocation, nextLocation }) => sujo && !liberado.current && currentLocation.pathname !== nextLocation.pathname)

  useEffect(() => {
    if (!sujo) return
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', aviso)
    return () => window.removeEventListener('beforeunload', aviso)
  }, [sujo])

  // Se o formulário deixou de ter alterações com a pergunta aberta, segue a navegação.
  useEffect(() => {
    if (blocker.state === 'blocked' && !sujo) blocker.proceed()
  }, [blocker, sujo])

  const dialogo =
    blocker.state === 'blocked' ? (
      <DialogoConfirmar
        titulo="Sair sem salvar?"
        texto="Você preencheu campos nesta tela que ainda não foram salvos. Se sair agora, eles se perdem."
        confirmar="Sair sem salvar"
        cancelar="Continuar editando"
        aoConfirmar={() => blocker.proceed()}
        aoCancelar={() => blocker.reset()}
      />
    ) : null
  return {
    dialogo,
    liberar: () => {
      liberado.current = true
    },
  }
}

/** Pergunta de confirmação na tela (não usa o confirm do navegador, que trava a página). */
export function DialogoConfirmar(props: { titulo: string; texto: ReactNode; confirmar: string; cancelar: string; aoConfirmar: () => void; aoCancelar: () => void }) {
  const ficar = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    ficar.current?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && props.aoCancelar()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [props])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-texto/40 p-4 sm:items-center" onClick={props.aoCancelar}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialogo-titulo"
        aria-describedby="dialogo-texto"
        className="w-full max-w-md rounded-cartao border border-borda bg-superficie p-5 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="dialogo-titulo" className="text-lg font-semibold">
          {props.titulo}
        </h2>
        <p id="dialogo-texto" className="mt-2 text-sm text-texto-suave">
          {props.texto}
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="perigo" onClick={props.aoConfirmar}>
            {props.confirmar}
          </Button>
          <Button ref={ficar} variant="secundario" onClick={props.aoCancelar}>
            {props.cancelar}
          </Button>
        </div>
      </div>
    </div>
  )
}

/** Compara o formulário com o estado inicial (valores simples, listas e objetos). */
export function mudou(atual: unknown, inicial: unknown): boolean {
  return JSON.stringify(atual) !== JSON.stringify(inicial)
}
