import { cva, type VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const badgeVariants = cva('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-legenda font-medium', {
  variants: {
    variant: {
      neutro: 'bg-marca-50 text-marca-700',
      terra: 'bg-terra-100 text-terra-500',
      alerta: 'bg-alerta-fundo text-alerta',
      'muito-baixo': 'bg-classe-muito-baixo text-sobre-cor',
      baixo: 'bg-classe-baixo text-sobre-cor',
      medio: 'bg-classe-medio text-sobre-cor',
      bom: 'bg-classe-bom text-sobre-cor',
      alto: 'bg-classe-alto text-sobre-cor',
    },
  },
  defaultVariants: { variant: 'neutro' },
})

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

/** Selo padrão para valores que ainda precisam ser conferidos na fonte. Nunca inventar números. */
export function AConferir({ motivo }: { motivo?: string }) {
  return (
    <Badge variant="alerta" title={motivo}>
      a conferir
    </Badge>
  )
}
