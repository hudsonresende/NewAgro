import { Package, Plus, Save } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { AConferir, Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Definicoes } from '@/components/ui/definicoes'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { Folha } from '@/components/ui/folha'
import { CampoCalculado, CampoNumerico, CampoSelecao, CampoTexto } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { StatusChip } from '@/components/ui/status-chip'
import { ListaOuTabela } from '@/components/ui/tabela'
import { DialogoConfirmar } from '@/components/ui/voltar'

const EXEMPLO = [
  { id: '1', nome: 'Talhão 1 – Baixada', area: 4.5, situacao: 'em dia' as const },
  { id: '2', nome: 'Talhão 2 – Encosta', area: 3, situacao: 'sem análise' as const },
]

/**
 * Vitrine dos componentes (como a do UaiTreino): cada peça com "quando usar". Tela nova começa olhando para ela.
 * Abra em /design (só no desenvolvimento) e confira em largura de celular e de PC.
 */
export function DesignSystem() {
  const [n, setN] = useState<number | null>(5.2)
  const [texto, setTexto] = useState('')
  const [folha, setFolha] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  return (
    <>
      <PageHeader titulo="Componentes" descricao="Padrão visual do NewAgro (provisório). Cores, raios e letras vêm de src/index.css; o teste src/test/designSystem.test.ts cobra as regras." />
      <div className="flex flex-col gap-8">
        <Secao titulo="Botões" quando="Um botão principal (verde) por tela, na BarraAcoes do rodapé, com data-salvar. Secundário para ações ao lado; fantasma para ação discreta; perigo só para excluir.">
          <Button>
            <Plus /> Primário
          </Button>
          <Button variant="secundario">Secundário</Button>
          <Button variant="fantasma">Fantasma</Button>
          <Button variant="perigo">Perigo</Button>
          <Button disabled>
            <Save /> Salvar (nada mudou)
          </Button>
        </Secao>

        <Secao titulo="Estado: StatusChip" quando="O estado de alguma coisa. Verde: resolvido. Âmbar: espera você. Vermelho: problema. Neutro: só informação.">
          <StatusChip tom="resolvido">enviado</StatusChip>
          <StatusChip tom="espera">não enviado</StatusChip>
          <StatusChip tom="problema">erro no laudo</StatusChip>
          <StatusChip tom="neutro">planejada</StatusChip>
        </Secao>

        <Secao titulo="Etiqueta: Badge" quando="Categoria ou rótulo (fase, da empresa, papel) e as classes de interpretação do solo. Não use para estado.">
          <Badge>formação</Badge>
          <Badge variant="terra">da empresa</Badge>
          <Badge variant="muito-baixo">Muito baixo</Badge>
          <Badge variant="baixo">Baixo</Badge>
          <Badge variant="medio">Médio</Badge>
          <Badge variant="bom">Bom</Badge>
          <Badge variant="alto">Alto</Badge>
          <AConferir motivo="Valor sem fonte: nunca inventar número agronômico" />
        </Secao>

        <Secao titulo="Campos" quando="Sempre com rótulo. No celular têm 16 px (o iPhone não amplia) e 44 px de altura. Valor que o app calcula é CampoCalculado, não campo editável.">
          <div className="grid w-full gap-3 lg:grid-cols-4">
            <CampoTexto rotulo="Nome" valor={texto} aoMudar={setTexto} />
            <CampoNumerico rotulo="pH" valor={n} aoMudar={setN} />
            <CampoSelecao rotulo="Fase" valor="producao" opcoes={[['producao', 'Produção'], ['formacao', 'Formação']]} aoMudar={() => {}} />
            <CampoCalculado rotulo="Plantas por hectare" valor="4.082" />
          </div>
        </Secao>

        <Secao titulo="Lista ou tabela: ListaOuTabela" quando="Lista de cadastros. No PC vira tabela que ordena pelo título; no celular, lista em cartão com uma linha por item.">
          <div className="w-full">
            <ListaOuTabela
              rotulo="Exemplo"
              itens={EXEMPLO}
              chave={(i) => i.id}
              para={() => '/design'}
              colunas={[
                { titulo: 'Talhão', celula: (i) => i.nome, ordenar: (i) => i.nome },
                { titulo: 'Área (ha)', celula: (i) => i.area.toLocaleString('pt-BR'), ordenar: (i) => i.area, numero: true },
                { titulo: 'Situação', celula: (i) => <StatusChip tom={i.situacao === 'em dia' ? 'resolvido' : 'espera'}>{i.situacao}</StatusChip> },
              ]}
              linhaCelular={(i) => ({ titulo: i.nome, texto: `${i.area.toLocaleString('pt-BR')} ha`, fim: <StatusChip tom={i.situacao === 'em dia' ? 'resolvido' : 'espera'}>{i.situacao}</StatusChip> })}
            />
          </div>
        </Secao>

        <Secao titulo="Resumo: Definicoes" quando="Configuração ou ficha em rótulo e valor, uma regra por linha.">
          <Definicoes className="w-full" itens={[{ rotulo: 'Calagem', valor: 'Saturação por bases até 60%' }, { rotulo: 'Parcelamento', valor: '3 parcelas' }]} />
        </Secao>

        <Secao titulo="Lugar vazio: EstadoVazio" quando="Lista sem itens ou item não encontrado: ícone, uma frase e a ação que resolve.">
          <div className="w-full">
            <EstadoVazio icone={Package} titulo="Nenhum produto encontrado" descricao="Confira a busca ou cadastre um novo produto." acao={<Button>Novo produto</Button>} />
          </div>
        </Secao>

        <Secao titulo="Janelas: Folha e DialogoConfirmar" quando="Folha para escolher algo sem sair da tela; DialogoConfirmar antes de excluir ou sair sem salvar. As duas sobem de baixo no celular e abrem no meio no PC.">
          <Button variant="secundario" onClick={() => setFolha(true)}>
            Abrir folha
          </Button>
          <Button variant="secundario" onClick={() => setConfirmar(true)}>
            Abrir confirmação
          </Button>
          <Folha aberta={folha} aoFechar={() => setFolha(false)} titulo="Folha de exemplo">
            <p className="p-5 text-apoio">Conteúdo da folha.</p>
          </Folha>
          {confirmar && <DialogoConfirmar titulo="Excluir a análise?" texto="Ela sai do histórico do talhão." confirmar="Excluir" cancelar="Manter" aoConfirmar={() => setConfirmar(false)} aoCancelar={() => setConfirmar(false)} />}
        </Secao>

        <Secao titulo="Escala de letra" quando="Só estes nomes: o teste recusa os tamanhos prontos do Tailwind e tamanho em px.">
          <div className="flex flex-col gap-1">
            <span className="text-legenda">text-legenda · 12 px</span>
            <span className="text-apoio">text-apoio · 14 px</span>
            <span className="text-corpo">text-corpo · 16 px</span>
            <span className="text-destaque">text-destaque · 18 px</span>
            <span className="text-subtitulo">text-subtitulo · 20 px</span>
            <span className="text-titulo">text-titulo · 24 px</span>
            <span className="text-titulo-grande">text-titulo-grande · 30 px</span>
          </div>
        </Secao>

        <Secao titulo="Cartão" quando="Agrupa um bloco de informação. Para lista de itens use ListaOuTabela, não um cartão por item.">
          <Card className="w-full">
            <CardHeader>
              <CardTitle>Cartão</CardTitle>
              <CardDescription>Descrição do cartão</CardDescription>
            </CardHeader>
            <CardContent>Conteúdo</CardContent>
          </Card>
        </Secao>
      </div>
    </>
  )
}

function Secao({ titulo, quando, children }: { titulo: string; quando: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-apoio font-semibold text-texto-suave uppercase">{titulo}</h2>
      <p className="mb-3 text-apoio text-texto-suave">Quando usar: {quando}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  )
}
