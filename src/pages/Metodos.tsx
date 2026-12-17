import { Copy } from 'lucide-react'
import { Permitido } from '@/auth/sessao'
import { AConferir, Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { METODOS_OFICIAIS } from '@/engine/metodos/quinta-aproximacao-mg'
import type { TabelaDuasEntradas } from '@/engine/tipos'

export function Metodos() {
  return (
    <>
      <PageHeader titulo="Métodos de recomendação" descricao="Métodos oficiais vêm da plataforma; sua empresa pode copiar e ajustar." />
      {METODOS_OFICIAIS.map((m) => (
        <Card key={m.id} className="mb-4">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                {m.nome} {m.oficial && <Badge>oficial</Badge>}
              </CardTitle>
              <Permitido acao="criar" recurso="metodo">
                <Button variant="secundario" tamanho="sm" disabled title="Próxima etapa do protótipo">
                  <Copy /> Copiar e editar
                </Button>
              </Permitido>
            </div>
            <CardDescription>
              {m.regiao} · {m.fonte}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <div className="grid gap-2 text-sm md:grid-cols-2">
              <p>
                <strong>Calagem:</strong> saturação por bases, V% alvo {m.calagem.v2}% <AConferir motivo="Alguns autores usam 50%; confirmar com o Salmo" />
              </p>
              <p>
                <strong>Gessagem (20–40 cm):</strong> Ca ≤ {m.gessagem.gatilhos.caMax} ou Al ≥ {m.gessagem.gatilhos.alMin} ou m ≥ {m.gessagem.gatilhos.mMin}%; dose = {m.gessagem.fracaoDaNC * 100}% da NC
              </p>
            </div>
            {m.tabelas.map((t) => (
              <Tabela key={t.id} tabela={t} />
            ))}
          </CardContent>
        </Card>
      ))}
    </>
  )
}

function Tabela({ tabela }: { tabela: TabelaDuasEntradas }) {
  return (
    <div>
      <h3 className="mb-1 flex items-center gap-2 font-medium">
        {tabela.titulo} <span className="text-sm font-normal text-texto-suave">({tabela.unidade})</span>
        {tabela.aConferir && <AConferir motivo={tabela.observacao} />}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-sm">
          <thead>
            <tr className="bg-marca-50">
              <th className="border border-borda px-2 py-1 text-left font-medium">
                {tabela.linhas.variavel} \ {tabela.colunas.variavel}
              </th>
              {tabela.colunas.faixas.map((f) => (
                <th key={f.rotulo} className="border border-borda px-2 py-1 font-medium">
                  {f.rotulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tabela.linhas.faixas.map((f, i) => (
              <tr key={f.rotulo}>
                <td className="border border-borda px-2 py-1">{f.rotulo}</td>
                {tabela.valores[i].map((v, j) => (
                  <td key={j} className="border border-borda px-2 py-1 text-center">
                    {v === null ? <span className="text-alerta">?</span> : v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-texto-suave">
        Fonte: {tabela.fonte}
        {tabela.observacao && ` · ${tabela.observacao}`}
      </p>
    </div>
  )
}
