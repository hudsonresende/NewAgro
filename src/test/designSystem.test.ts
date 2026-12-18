/**
 * A REDE DO DESIGN SYSTEM (como o designSystem.test.ts do UaiTreino): o que tem nome não se escreve à mão.
 * Cada regra quebra o teste com a mensagem dizendo o que usar. Exceção só com motivo escrito ao lado, aqui.
 */
/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const RAIZ = fileURLToPath(new URL('..', import.meta.url))

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome: string) => {
    const caminho = join(dir, nome)
    if (statSync(caminho).isDirectory()) return arquivos(caminho)
    return /\.(ts|tsx)$/.test(nome) && !/\.test\.tsx?$/.test(nome) ? [caminho] : []
  })
}

const TODOS = arquivos(RAIZ).map((c) => ({ arquivo: relative(RAIZ, c), texto: readFileSync(c, 'utf8') }))
// Dados (bases de exemplo, mock) podem ter a cor da marca da empresa: é dado, não estilo.
const TELAS = TODOS.filter((f) => !f.arquivo.startsWith('data/'))

/** Lista "arquivo:linha: trecho" das ocorrências, para a mensagem do teste mostrar onde corrigir. */
function ocorrencias(regra: RegExp, onde = TELAS, excecoes: string[] = []) {
  return onde
    .filter((f) => !excecoes.includes(f.arquivo))
    .flatMap((f) =>
      f.texto.split('\n').flatMap((linha: string, n: number) => {
        const r = new RegExp(regra.source, regra.flags.includes('g') ? regra.flags : regra.flags + 'g')
        return [...linha.matchAll(r)].map((m) => `${f.arquivo}:${n + 1}: ${m[0]}`)
      }),
    )
}

describe('design system: o que tem nome não se escreve à mão', () => {
  it('cor só por token de src/index.css (nada de #hex, rgb ou hsl nas telas)', () => {
    expect(ocorrencias(/#[0-9a-fA-F]{3,8}\b(?![\w-])|\brgba?\(|\bhsla?\(/), 'use as cores de src/index.css (bg-marca-600, text-texto-suave…)').toEqual([])
  })

  it('cor só por token (nada da paleta pronta do Tailwind, como text-white ou bg-red-500)', () => {
    const paleta = /\b(?:bg|text|border|ring|fill|stroke|outline|divide)-(?:white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:-\d{2,3})?\b/
    expect(ocorrencias(paleta), 'use os tokens: text-sobre-cor no lugar de text-white, bg-perigo, bg-sucesso…').toEqual([])
  })

  it('tamanho de letra da escala com nome', () => {
    expect(ocorrencias(/\btext-(?:xs|sm|base|lg|xl|\dxl)\b|\btext-\[\d/), 'use text-legenda, text-apoio, text-corpo, text-destaque, text-subtitulo, text-titulo ou text-titulo-grande').toEqual([])
  })

  it('confirmação na tela, nunca confirm(), alert() ou prompt() do navegador', () => {
    expect(ocorrencias(/(?<![\w.])(?:window\.)?(?:confirm|alert|prompt)\(/), 'use DialogoConfirmar (components/ui/voltar)').toEqual([])
  })

  it('a largura da tela só se pergunta em lib/telaGrande', () => {
    expect(ocorrencias(/\bmatchMedia\b|\binnerWidth\b/, TELAS, ['lib/telaGrande.ts']), 'use useTelaGrande(); o que é só tamanho vai no CSS com lg:').toEqual([])
  })

  it('título de tela só pelo PageHeader', () => {
    const foraDaCasca = [
      'components/ui/page-header.tsx',
      'components/layout/AppShell.tsx', // a tela "Mais" do celular
      'pages/Entrar.tsx', // fora da casca do app
      'pages/RelatorioProdutor.tsx', // o que o produtor recebe, sem a casca
      'pages/RelatorioFazenda.tsx',
      'pages/PlanoProdutor.tsx',
    ]
    expect(ocorrencias(/<h1\b/, TELAS, foraDaCasca), 'use <PageHeader titulo=… /> (barra fixa, título que encolhe, caminho no PC)').toEqual([])
  })

  it('teto de 800 linhas por tela (.tsx): ao passar, divida a tela ou leve a regra para lib/', () => {
    const grandes = TELAS.filter((f) => f.arquivo.endsWith('.tsx')).map((f) => ({ ...f, linhas: f.texto.split('\n').length })).filter((f) => f.linhas > 800)
    expect(grandes.map((f) => `${f.arquivo}: ${f.linhas} linhas`)).toEqual([])
  })

  it('componente do kit (components/ui) sem uso fora do kit e da vitrine: apague em vez de deixar', () => {
    const kit = TELAS.filter((f) => f.arquivo.startsWith('components/ui/') && f.arquivo.endsWith('.tsx'))
    const usuarios = TELAS.filter((f) => !f.arquivo.startsWith('components/ui/') && f.arquivo !== 'pages/DesignSystem.tsx')
    const semUso = kit.flatMap((f) =>
      [...f.texto.matchAll(/export function ([A-Z]\w*)/g)]
        .map((m) => m[1])
        .filter((nome) => !usuarios.some((u) => new RegExp(`\\b${nome}\\b`).test(u.texto)) && !kit.some((k) => k !== f && new RegExp(`\\b${nome}\\b`).test(k.texto)))
        .map((nome) => `${f.arquivo}: ${nome}`),
    )
    expect(semUso).toEqual([])
  })
})
