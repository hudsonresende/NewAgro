import { Plus } from 'lucide-react'
import { useState } from 'react'
import { AConferir, Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoNumerico } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'

/** Vitrine dos componentes: a referência visual do padrão de identidade. */
export function DesignSystem() {
  const [n, setN] = useState<number | null>(5.2)
  return (
    <>
      <PageHeader titulo="Componentes" descricao="Padrão visual do NewAgro (provisório). Cores e fontes vêm de src/index.css." />
      <div className="flex flex-col gap-6">
        <Secao titulo="Botões">
          <Button>
            <Plus /> Primário
          </Button>
          <Button variant="secundario">Secundário</Button>
          <Button variant="fantasma">Fantasma</Button>
          <Button variant="perigo">Perigo</Button>
        </Secao>
        <Secao titulo="Classes de interpretação">
          <Badge variant="muito-baixo">Muito baixo</Badge>
          <Badge variant="baixo">Baixo</Badge>
          <Badge variant="medio">Médio</Badge>
          <Badge variant="bom">Bom</Badge>
          <Badge variant="alto">Alto</Badge>
          <AConferir />
        </Secao>
        <Secao titulo="Campo numérico">
          <CampoNumerico rotulo="pH" valor={n} aoMudar={setN} className="w-40" />
        </Secao>
        <Card>
          <CardHeader>
            <CardTitle>Cartão</CardTitle>
            <CardDescription>Descrição do cartão</CardDescription>
          </CardHeader>
          <CardContent>Conteúdo</CardContent>
        </Card>
      </div>
    </>
  )
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold text-texto-suave uppercase">{titulo}</h2>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  )
}
