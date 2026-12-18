import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * O tailwind-merge precisa conhecer a escala de letra com nome (src/index.css): sem isso ele lê "text-apoio"
 * como cor e, ao juntar com "text-texto-suave", descarta uma das duas.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['legenda', 'apoio', 'corpo', 'destaque', 'subtitulo', 'titulo', 'titulo-grande'] }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatarNumero(valor: number | null | undefined, casas = 2): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return '–'
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
}

/** Data AAAA-MM-DD no formato brasileiro. */
export const dataBR = (iso: string) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR') : '–')

/** Quantidade com unidade, até 2 casas. */
export const qtd = (v: number, unidade = 'kg') => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} ${unidade}`
