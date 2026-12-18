import { Navigate } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { PAPEIS_PADRAO, ACOES, RECURSOS } from '@/auth/permissions'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState, PageHeader } from '@/components/ui/page-header'
import { empresas } from '@/data/mock'

/** Área administrativa da plataforma (Hudson e Salmo). */
export function Admin() {
  const { usuario, usuarios } = useSessao()
  if (!usuario.adminPlataforma) return <Navigate to="/" replace />
  return (
    <>
      <PageHeader titulo="Plataforma" descricao="Empresas, usuários e métodos oficiais." />
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Empresas</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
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
          <CardContent className="flex flex-col gap-2 text-sm">
            {usuarios.map((u) => (
              <div key={u.id} className="flex justify-between gap-2">
                {u.nome}
                <span className="text-texto-suave">{u.vinculos.map((v) => `${v.empresaId}: ${v.papelId}`).join(', ')}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  )
}

/** Papéis e permissões da empresa (só leitura no protótipo). */
export function Empresa() {
  const { empresa } = useSessao()
  const pode = usePode()
  if (!pode('ver', 'empresa')) return <EmptyState titulo="Sem permissão para ver a empresa" />
  return (
    <>
      <PageHeader titulo={empresa.nome} descricao="Papéis e permissões" />
      {PAPEIS_PADRAO.map((p) => (
        <Card key={p.id} className="mb-4">
          <CardHeader>
            <CardTitle>{p.nome}</CardTitle>
            <CardDescription>{p.descricao}</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-max text-xs">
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
