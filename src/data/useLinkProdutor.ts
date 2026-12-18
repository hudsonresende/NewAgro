import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useSessao } from '@/auth/sessao'
import { linkAtivo, novoLink, situacaoLink, type LinkProdutor, type TipoLink } from '@/domain/linkProdutor'
import { repositorio } from './repositorio'
import { useConsulta } from './useConsulta'

/**
 * Acesso por link ao relatório ou plano do produtor: lê o código da URL (?c=), diz se ele libera a página
 * e, para quem envia, reaproveita o link que ainda vale (ou cria um) e permite cancelar.
 */
export function useLinkProdutor(tipo: TipoLink, alvoId: string, safra?: string) {
  const [busca] = useSearchParams()
  const codigo = busca.get('c')
  const { empresa, usuario } = useSessao()
  const [versao, setVersao] = useState(0)
  const alvo = { tipo, alvoId, safra }
  const { dados: link, carregando } = useConsulta(() => (codigo ? repositorio.obterLink(codigo) : Promise.resolve(undefined)), [codigo, versao])
  const { dados: links = [] } = useConsulta(() => repositorio.listarLinks(empresa.id, tipo, alvoId), [empresa.id, tipo, alvoId, versao])
  const ativo = linkAtivo(links, alvo)

  return {
    carregando,
    situacao: situacaoLink(link, codigo, alvo),
    ativo,
    /** Link que vai no WhatsApp: o que ainda vale ou um novo. */
    async linkParaEnviar(empresaId: string): Promise<LinkProdutor> {
      const l = ativo ?? (await repositorio.salvarLink(novoLink({ empresaId, tipo, alvoId, ...(safra !== undefined ? { safra } : {}), criadoPor: usuario.id })))
      setVersao((v) => v + 1)
      return l
    },
    /** Cancela todos os links que ainda valem: quem tiver o link antigo deixa de abrir. */
    async revogar() {
      const agora = new Date().toISOString()
      for (const l of links.filter((x) => !x.revogadoEm)) await repositorio.salvarLink({ ...l, revogadoEm: agora })
      setVersao((v) => v + 1)
    },
  }
}
