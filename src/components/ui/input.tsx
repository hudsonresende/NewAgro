import type { InputHTMLAttributes, ReactNode } from 'react'
import { useEffect, useId, useState } from 'react'
import { cn } from '@/lib/utils'

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-11 w-full rounded-lg border border-borda bg-superficie px-3 text-apoio outline-none lg:h-10 placeholder:text-texto-suave/60 focus:border-marca-500 focus:ring-2 focus:ring-marca-100',
        className,
      )}
      {...props}
    />
  )
}

type CampoNumericoProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  rotulo: ReactNode
  unidade?: string
  valor: number | null
  aoMudar: (valor: number | null) => void
  /** Rótulo só para leitor de tela (ex.: campo dentro de uma tabela, onde o cabeçalho já diz o que é). */
  ocultarRotulo?: boolean
  /** Casas decimais ao mostrar um valor já gravado (ex.: preço em R$ = 2). Não altera o valor salvo. */
  casas?: number
}

function textoDoValor(valor: number | null, casas?: number) {
  if (valor === null) return ''
  const v = casas === undefined ? valor : Math.round(valor * 10 ** casas) / 10 ** casas
  return String(v).replace('.', ',')
}

/** Campo numérico com rótulo e unidade. Abre teclado numérico no celular e aceita vírgula. */
export function CampoNumerico({ rotulo, unidade, valor, aoMudar, className, ocultarRotulo, casas, ...props }: CampoNumericoProps) {
  const id = useId()
  // Guarda o texto digitado: "1," ainda não é número, mas não pode sumir enquanto a pessoa digita.
  const [texto, setTexto] = useState(textoDoValor(valor, casas))
  useEffect(() => {
    const atual = texto.replace(',', '.').trim()
    const numeroAtual = atual === '' ? null : Number(atual)
    if (numeroAtual !== valor) setTexto(textoDoValor(valor, casas))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor])
  return (
    <label htmlFor={id} className={cn('flex flex-col justify-end gap-1', className)}>
      <span className={ocultarRotulo ? 'sr-only' : 'text-legenda font-medium text-texto-suave'}>
        {rotulo} {unidade && <span className="font-normal">({unidade})</span>}
      </span>
      <Input
        id={id}
        inputMode="decimal"
        value={texto}
        onChange={(e) => {
          const digitado = e.target.value
          if (!/^-?[0-9]*[.,]?[0-9]*$/.test(digitado)) return
          setTexto(digitado)
          const normalizado = digitado.replace(',', '.').trim()
          if (normalizado === '' || normalizado === '-') return aoMudar(null)
          const n = Number(normalizado)
          if (!Number.isNaN(n)) aoMudar(n)
        }}
        {...props}
      />
    </label>
  )
}

type CampoTextoProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  rotulo: ReactNode
  valor: string
  aoMudar: (valor: string) => void
  erro?: string
}

/** Campo de texto com rótulo e mensagem de erro. */
export function CampoTexto({ rotulo, valor, aoMudar, erro, className, ...props }: CampoTextoProps) {
  const id = useId()
  return (
    <label htmlFor={id} className={cn('flex flex-col gap-1', className)}>
      <span className="text-legenda font-medium text-texto-suave">{rotulo}</span>
      <Input id={id} value={valor} onChange={(e) => aoMudar(e.target.value)} aria-invalid={!!erro} className={erro ? 'border-classe-muito-baixo' : undefined} {...props} />
      {erro && <span className="text-legenda text-classe-muito-baixo">{erro}</span>}
    </label>
  )
}

/** Lista de opções com rótulo. opcoes = [valor, texto][] */
export function CampoSelecao({
  rotulo,
  valor,
  opcoes,
  aoMudar,
  className,
}: {
  rotulo: ReactNode
  valor: string
  opcoes: [string, string][]
  aoMudar: (v: string) => void
  className?: string
}) {
  const id = useId()
  return (
    <label htmlFor={id} className={cn('flex flex-col justify-end gap-1', className)}>
      <span className="text-legenda font-medium text-texto-suave">{rotulo}</span>
      <select id={id} className="h-11 rounded-lg border border-borda bg-superficie px-2 text-apoio lg:h-10" value={valor} onChange={(e) => aoMudar(e.target.value)}>
        {opcoes.map(([v, r]) => (
          <option key={v} value={v}>
            {r}
          </option>
        ))}
      </select>
    </label>
  )
}

/** Caixa de marcar com rótulo. */
export function CampoMarcar({ rotulo, marcado, aoMudar }: { rotulo: ReactNode; marcado: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-apoio">
      <input type="checkbox" className="size-4 accent-marca-600" checked={marcado} onChange={(e) => aoMudar(e.target.checked)} />
      {rotulo}
    </label>
  )
}

/** Valor calculado pela tela (não se digita): mesmo formato de um campo, para alinhar com os demais. */
export function CampoCalculado({ rotulo, valor, dica }: { rotulo: ReactNode; valor: ReactNode; dica?: string }) {
  return (
    <div className="flex flex-col justify-end gap-1">
      <span className="text-legenda font-medium text-texto-suave">
        {rotulo} {dica && <span className="font-normal">({dica})</span>}
      </span>
      <output className="flex h-11 items-center rounded-lg border border-dashed lg:h-10 border-borda bg-fundo px-3 text-apoio font-medium">{valor}</output>
    </div>
  )
}
