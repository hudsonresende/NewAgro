import { UserMinus, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { aplicarConvite, membros, mudarVinculo, papelDe, removerDaEmpresa, validarConvite, type Convite } from '@/auth/equipe'
import { PAPEIS_PADRAO } from '@/auth/permissions'
import { Permitido, usePode, useSessao } from '@/auth/sessao'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CampoMarcar, CampoSelecao, CampoTexto } from '@/components/ui/input'
import { EstadoVazio } from '@/components/ui/estado-vazio'
import { PageHeader } from '@/components/ui/page-header'
import { useAvisoAoSair } from '@/components/ui/voltar'
import { repositorio } from '@/data/repositorio'
import { useConsulta } from '@/data/useConsulta'
import type { Usuario } from '@/domain/types'

const OPCOES_PAPEL = PAPEIS_PADRAO.map((p) => [p.id, p.nome] as [string, string])
const nomePapel = (id: string) => PAPEIS_PADRAO.find((p) => p.id === id)?.nome ?? id

/** Equipe da empresa: convidar, mudar papel, carteira do assistente e remover. */
/** No celular, Equipe fica dentro de "Mais"; no PC, no menu lateral. */
const VOLTAR_MAIS = { celular: '/mais', pc: '/' }

export function Equipe() {
  const { empresa, usuarios } = useSessao()
  const pode = usePode()
  const { dados: produtores = [] } = useConsulta(() => repositorio.listarProdutores(empresa.id), [empresa.id])
  if (!pode('ver', 'usuario')) return <EstadoVazio titulo="Sem permissão para ver a equipe" />
  const equipe = membros(usuarios, empresa.id)
  const tecnicos = equipe.filter((u) => papelDe(u, empresa.id)!.papelId === 'tecnico')
  const carteira = (u: Usuario) => produtores.filter((p) => p.tecnicoId === u.id).length

  return (
    <>
      <PageHeader titulo="Equipe" descricao={`${empresa.nome} · ${equipe.length} pessoas`} voltar={VOLTAR_MAIS} />
      <div className="flex flex-col gap-4">
        <Permitido acao="criar" recurso="usuario">
          <FormConvite />
        </Permitido>
        <ul className="flex flex-col gap-3" aria-label="Membros da equipe">
          {equipe.map((u) => (
            <Membro key={u.id} u={u} tecnicos={tecnicos} produtores={carteira(u)} />
          ))}
        </ul>
      </div>
    </>
  )
}

function FormConvite() {
  const { empresa, usuarios, recarregarUsuarios } = useSessao()
  const [c, setC] = useState<Convite>({ nome: '', email: '', papelId: 'tecnico' })
  const [erros, setErros] = useState<Record<string, string>>({})
  const [ok, setOk] = useState('')
  const { dialogo } = useAvisoAoSair(c.nome.trim() !== '' || c.email.trim() !== '')

  async function convidar() {
    const e = validarConvite(c, usuarios, empresa.id)
    setErros(e)
    setOk('')
    if (Object.keys(e).length) return
    const u = aplicarConvite(c, usuarios, empresa.id, () => crypto.randomUUID())
    await repositorio.salvarUsuario(u)
    recarregarUsuarios()
    setOk(`${u.nome} entrou na equipe como ${nomePapel(c.papelId)}.`)
    setC({ nome: '', email: '', papelId: c.papelId })
  }

  return (
    <Card>
      {dialogo}
      <CardHeader>
        <CardTitle>Convidar pessoa</CardTitle>
        <CardDescription>No protótipo a pessoa já entra na equipe. No sistema real, ela recebe o convite por e-mail.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 lg:grid-cols-[1fr_1fr_auto_auto] lg:items-start">
        <CampoTexto rotulo="Nome" valor={c.nome} aoMudar={(v) => setC({ ...c, nome: v })} erro={erros.nome} />
        <CampoTexto rotulo="E-mail" valor={c.email} aoMudar={(v) => setC({ ...c, email: v })} erro={erros.email} inputMode="email" />
        <CampoSelecao rotulo="Papel" valor={c.papelId} opcoes={OPCOES_PAPEL} aoMudar={(v) => setC({ ...c, papelId: v })} />
        <Button className="lg:mt-5" onClick={convidar}>
          <UserPlus /> Convidar
        </Button>
        {ok && (
          <p role="status" className="text-apoio text-marca-700 lg:col-span-4">
            {ok}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function Membro({ u, tecnicos, produtores }: { u: Usuario; tecnicos: Usuario[]; produtores: number }) {
  const { empresa, usuario, usuarios, recarregarUsuarios } = useSessao()
  const pode = usePode()
  const [erro, setErro] = useState('')
  const v = papelDe(u, empresa.id)!
  const editavel = pode('editar', 'usuario')

  async function aplicar(r: { erro: string } | { usuario: Usuario }) {
    if ('erro' in r) return setErro(r.erro)
    setErro('')
    await repositorio.salvarUsuario(r.usuario)
    recarregarUsuarios()
  }

  return (
    <li>
      <Card>
        <CardContent className="flex flex-col gap-3 pt-4" aria-label={u.nome} role="group">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-medium">
                {u.nome} {u.id === usuario.id && <Badge>você</Badge>}
              </p>
              <p className="text-apoio text-texto-suave">
                {u.email}
                {v.papelId === 'tecnico' && ` · ${produtores} produtor(es) na carteira`}
              </p>
            </div>
            <div className="flex items-end gap-2">
              {editavel ? (
                <CampoSelecao rotulo={`Papel de ${u.nome}`} valor={v.papelId} opcoes={OPCOES_PAPEL} aoMudar={(p) => aplicar(mudarVinculo(u, empresa.id, p, v.carteiraDe, usuarios))} />
              ) : (
                <Badge>{nomePapel(v.papelId)}</Badge>
              )}
              {pode('excluir', 'usuario') && u.id !== usuario.id && (
                <Button variant="fantasma" aria-label={`Remover ${u.nome} da equipe`} onClick={() => aplicar(removerDaEmpresa(u, empresa.id, usuario.id, usuarios, produtores))}>
                  <UserMinus />
                </Button>
              )}
            </div>
          </div>
          {v.papelId === 'assistente' && (
            <fieldset className="flex flex-wrap gap-x-4 gap-y-2 text-apoio">
              <legend className="mb-1 text-legenda font-medium text-texto-suave">Atende a carteira de</legend>
              {tecnicos.length === 0 && <span className="text-texto-suave">Nenhum técnico na equipe.</span>}
              {tecnicos.map((t) =>
                editavel ? (
                  <CampoMarcar
                    key={t.id}
                    rotulo={t.nome}
                    marcado={!!v.carteiraDe?.includes(t.id)}
                    aoMudar={(m) => {
                      const nova = m ? [...(v.carteiraDe ?? []), t.id] : (v.carteiraDe ?? []).filter((x) => x !== t.id)
                      void aplicar(mudarVinculo(u, empresa.id, 'assistente', nova, usuarios))
                    }}
                  />
                ) : (
                  v.carteiraDe?.includes(t.id) && <Badge key={t.id}>{t.nome}</Badge>
                ),
              )}
            </fieldset>
          )}
          {erro && (
            <p role="alert" className="text-apoio text-classe-muito-baixo">
              {erro}
            </p>
          )}
        </CardContent>
      </Card>
    </li>
  )
}
