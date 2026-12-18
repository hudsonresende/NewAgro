import { Check, LogIn } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { descreverAcesso, ordenarParaLogin, USUARIO_PADRAO_LOGIN, usuarioInicialLogin } from '@/auth/login'
import { useSessao } from '@/auth/sessao'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Só aceita voltar para uma rota interna do app. */
const destinoSeguro = (volta: string | null) => (volta && volta.startsWith('/') && !volta.startsWith('//') ? volta : '/')

/**
 * Login simulado do protótipo: sem senha, só escolher com quem entrar. O Salmo vem marcado.
 * No sistema real, esta tela vira e-mail + senha (ou link mágico) e o resto do app não muda.
 */
export function Entrar() {
  const { usuarios, entrar, logado } = useSessao()
  const navegar = useNavigate()
  const [params] = useSearchParams()
  const destino = destinoSeguro(params.get('volta'))
  const lista = ordenarParaLogin(usuarios, USUARIO_PADRAO_LOGIN)
  const [escolhido, setEscolhido] = useState(() => usuarioInicialLogin(lista, USUARIO_PADRAO_LOGIN))

  if (logado) return <Navigate to={destino} replace />

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!escolhido) return
    entrar(escolhido)
    navegar(destino, { replace: true })
  }

  return (
    <main className="flex min-h-full items-start justify-center bg-fundo p-4 lg:items-center lg:p-8">
      <form onSubmit={enviar} className="w-full max-w-md rounded-cartao border border-borda bg-superficie p-5 shadow-sm lg:p-6">
        <div className="mb-4 flex items-center gap-2">
          <img src="/favicon.svg" alt="" className="size-9" />
          <span className="text-subtitulo font-semibold text-marca-700">NewAgro</span>
        </div>
        <h1 className="text-subtitulo font-semibold">Entrar</h1>
        <p className="mt-1 mb-4 text-apoio text-texto-suave">Protótipo: escolha com qual usuário entrar. Não há senha.</p>

        <fieldset>
          <legend className="sr-only">Usuário</legend>
          <div role="radiogroup" aria-label="Usuário" className="flex flex-col gap-2">
            {lista.map((u) => {
              const marcado = u.id === escolhido
              return (
                <label
                  key={u.id}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-marca-600',
                    marcado ? 'border-marca-600 bg-marca-50' : 'border-borda hover:bg-marca-50',
                  )}
                >
                  <input
                    type="radio"
                    name="usuario"
                    value={u.id}
                    checked={marcado}
                    onChange={() => setEscolhido(u.id)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden
                    className={cn(
                      'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border',
                      marcado ? 'border-marca-600 bg-marca-600 text-sobre-cor' : 'border-borda',
                    )}
                  >
                    {marcado && <Check className="size-3" />}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-medium">{u.nome}</span>
                    {descreverAcesso(u).map((linha) => (
                      <span key={linha} className="text-legenda text-texto-suave">
                        {linha}
                      </span>
                    ))}
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <Button type="submit" tamanho="lg" className="mt-4 w-full" disabled={!escolhido}>
          <LogIn /> Entrar
        </Button>
      </form>
    </main>
  )
}
