import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes, Ref } from 'react'
import { cn } from '@/lib/utils'

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca-600 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4',
  {
    variants: {
      variant: {
        primario: 'bg-marca-600 text-sobre-cor hover:bg-marca-700',
        secundario: 'border border-borda bg-superficie text-texto hover:bg-marca-50',
        fantasma: 'text-texto hover:bg-marca-50',
        perigo: 'bg-classe-muito-baixo text-sobre-cor hover:opacity-90',
      },
      tamanho: {
        // Celular: alvo de toque de 44 px no mínimo (regra do UaiTreino). PC (lg): tamanhos compactos para mouse.
        sm: 'h-11 px-3 text-apoio lg:h-8',
        md: 'h-11 px-4 text-apoio lg:h-10',
        lg: 'h-12 px-5 text-corpo',
        icone: 'size-11 lg:size-10',
      },
    },
    defaultVariants: { variant: 'primario', tamanho: 'md' },
  },
)

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants> & { ref?: Ref<HTMLButtonElement> }

export function Button({ className, variant, tamanho, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, tamanho }), className)} {...props} />
}
