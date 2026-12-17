import type { InputHTMLAttributes, ReactNode } from 'react'
import { useEffect, useId, useState } from 'react'
import { cn } from '@/lib/utils'

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-10 w-full rounded-lg border border-borda bg-superficie px-3 text-sm outline-none placeholder:text-texto-suave/60 focus:border-marca-500 focus:ring-2 focus:ring-marca-100',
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
}

/** Campo numérico com rótulo e unidade. Abre teclado numérico no celular e aceita vírgula. */
export function CampoNumerico({ rotulo, unidade, valor, aoMudar, className, ...props }: CampoNumericoProps) {
  const id = useId()
  // Guarda o texto digitado: "1," ainda não é número, mas não pode sumir enquanto a pessoa digita.
  const [texto, setTexto] = useState(valor === null ? '' : String(valor).replace('.', ','))
  useEffect(() => {
    const atual = texto.replace(',', '.').trim()
    const numeroAtual = atual === '' ? null : Number(atual)
    if (numeroAtual !== valor) setTexto(valor === null ? '' : String(valor).replace('.', ','))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor])
  return (
    <label htmlFor={id} className={cn('flex flex-col gap-1', className)}>
      <span className="text-xs font-medium text-texto-suave">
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
