import { Link2Off } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { AVISO_LINK, type LinkProdutor, type SituacaoLink } from '@/domain/linkProdutor'

/** Página que o produtor vê quando o link não vale (sem código, errado, vencido ou cancelado). */
export function AvisoLink({ situacao }: { situacao: Exclude<SituacaoLink, 'ok'> }) {
  return (
    <div className="p-6">
      <EstadoVazio titulo="Não foi possível abrir" descricao={AVISO_LINK[situacao]} />
    </div>
  )
}

/** Para quem envia: até quando o link vale e o botão de cancelar. */
export function InfoLink({ ativo, aoRevogar }: { ativo: LinkProdutor | undefined; aoRevogar: () => void }) {
  if (!ativo) return null
  return (
    <span className="flex items-center gap-1 text-legenda text-texto-suave">
      Link vale até {new Date(ativo.expiraEm).toLocaleDateString('pt-BR')}
      <Button variant="fantasma" tamanho="sm" onClick={aoRevogar}>
        <Link2Off /> Cancelar link
      </Button>
    </span>
  )
}
