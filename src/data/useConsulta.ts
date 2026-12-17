import { useEffect, useState } from 'react'

/** Hook mínimo para carregar dados assíncronos do repositório. */
export function useConsulta<T>(carregar: () => Promise<T>, deps: unknown[]): { dados: T | undefined; carregando: boolean } {
  const [dados, setDados] = useState<T>()
  const [carregando, setCarregando] = useState(true)
  useEffect(() => {
    let ativo = true
    setCarregando(true)
    carregar().then((d) => {
      if (ativo) {
        setDados(d)
        setCarregando(false)
      }
    })
    return () => {
      ativo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return { dados, carregando }
}
