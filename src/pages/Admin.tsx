import { RotateCcw, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import { useSessao } from '@/auth/sessao'
import { PAPEIS_PADRAO, ACOES, RECURSOS } from '@/auth/permissions'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { DialogoConfirmar } from '@/components/ui/voltar'
import { empresas, nomeBase } from '@/data/mock'
import { recomecarDoZero } from '@/data/repositorio'

/** Área administrativa da plataforma (Hudson e Salmo). */
export function Admin() {
  const { usuario, usuarios } = useSessao()
  const [confirmar, setConfirmar] = useState(false)
  if (!usuario.adminPlataforma) return <Navigate to="/" replace />
  return (
    <>
      {confirmar && (
        <DialogoConfirmar
          titulo="Recomeçar do zero?"
          texto={`Apaga tudo o que foi criado ou alterado neste navegador (produtores, laudos, recomendações, plano, produtos) e volta para a base inicial${nomeBase === 'salmo' ? ' com o caso das planilhas do Salmo' : ''}. Não dá para desfazer.`}
          confirmar="Apagar e recomeçar"
          cancelar="Manter os dados"
          aoConfirmar={() => {
            recomecarDoZero()
            window.location.assign('/')
          }}
          aoCancelar={() => setConfirmar(false)}
        />
      )}
      <PageHeader
        titulo="Plataforma"
        descricao="Empresas, usuários e métodos oficiais."
        voltar={{ celular: '/mais', pc: '/' }}
        acoes={
          <Link to="/empresa" className={buttonVariants({ variant: 'secundario' })}>
            <ShieldCheck /> Papéis e permissões
          </Link>
        }
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Empresas</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-apoio">
            {empresas.map((e) => (
              <div key={e.id} className="flex justify-between">
                {e.nome} <Badge>{e.tipo}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Usuários</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-apoio">
            {usuarios.map((u) => (
              <div key={u.id} className="flex justify-between gap-2">
                {u.nome}
                <span className="text-texto-suave">{u.vinculos.map((v) => `${v.empresaId}: ${v.papelId}`).join(', ')}</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Dados do protótipo</CardTitle>
            <CardDescription>O que é criado no protótipo fica guardado só neste navegador.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="secundario" onClick={() => setConfirmar(true)}>
              <RotateCcw /> Recomeçar do zero
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  )
}

/**
 * Papéis e permissões da empresa (só leitura no protótipo).
 * Fora do menu por enquanto (Hudson vai decidir se mostra aos usuários): só o admin da plataforma abre, pela tela Plataforma.
 */
export function Empresa() {
  const { empresa, usuario } = useSessao()
  if (!usuario.adminPlataforma) return <Navigate to="/" replace />
  return (
    <>
      <PageHeader titulo={empresa.nome} descricao="Papéis e permissões" voltar="/admin" />
      {PAPEIS_PADRAO.map((p) => (
        <Card key={p.id} className="mb-4">
          <CardHeader>
            <CardTitle>{p.nome}</CardTitle>
            <CardDescription>{p.descricao}</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-max text-legenda">
              <thead>
                <tr>
                  <th className="px-2 py-1 text-left">Recurso</th>
                  {ACOES.map((a) => (
                    <th key={a} className="px-2 py-1">
                      {a}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {RECURSOS.map((r) => (
                  <tr key={r} className="border-t border-borda">
                    <td className="px-2 py-1">{r}</td>
                    {ACOES.map((a) => {
                      const perm = p.permissoes.find((x) => x.recurso === r && x.acao === a)
                      return (
                        <td key={a} className="px-2 py-1 text-center">
                          {perm ? <Badge variant={perm.escopo === 'empresa' ? 'bom' : 'neutro'}>{perm.escopo}</Badge> : '–'}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ))}
    </>
  )
}
