import { useEffect, useState } from 'react'

/**
 * Tela de PC: 1024 px ou mais (`lg` do Tailwind), como no UaiTreino.
 * A largura decide, não o aparelho: janela estreita no computador recebe o layout de celular;
 * tablet deitado recebe o de PC; tablet em pé (768–1023 px) fica com o de celular.
 *
 * É o único lugar do app que pergunta a largura em JavaScript. O que é só tamanho vai no CSS, com `lg:`
 * (o CSS não pisca na primeira pintura); use o hook só quando a ESTRUTURA muda (ex.: destino do voltar).
 */
export const LARGURA_DO_PC = 1024

const consulta = `(min-width: ${LARGURA_DO_PC}px)`

function agora() {
  return typeof globalThis.matchMedia === 'function' ? globalThis.matchMedia(consulta).matches : true
}

export function useTelaGrande(): boolean {
  const [grande, setGrande] = useState(agora)
  useEffect(() => {
    if (typeof globalThis.matchMedia !== 'function') return
    const m = globalThis.matchMedia(consulta)
    const mudou = () => setGrande(m.matches)
    mudou()
    m.addEventListener('change', mudou)
    return () => m.removeEventListener('change', mudou)
  }, [])
  return grande
}
