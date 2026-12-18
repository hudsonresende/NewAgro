import { FlaskConical, Home, LogOut, Menu, Package, Settings, ShieldCheck, UserCog, Users } from 'lucide-react'
import { useEffect, useState, type ComponentType } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { cn } from '@/lib/utils'
import { botaoDeSalvar, ehAtalhoDeSalvar } from '@/lib/salvarPeloTeclado'
import { CLASSE_DA_LARGURA, larguraDaTela } from '@/lib/larguraDaTela'
import { LarguraDaBarra, LugarBarraAcoes } from './BarraAcoes'

interface ItemMenu {
  para: string
  rotulo: string
  icone: ComponentType<{ className?: string }>
  visivel: boolean
  /** Aparece na barra inferior do celular. */
  mobile: boolean
}

export function useItensMenu(): ItemMenu[] {
  const { usuario } = useSessao()
  const pode = usePode()
  const itens: ItemMenu[] = [
    { para: '/', rotulo: 'Início', icone: Home, visivel: true, mobile: true },
    { para: '/produtores', rotulo: 'Produtores', icone: Users, visivel: pode('ver', 'produtor'), mobile: true },
    { para: '/metodos', rotulo: 'Métodos', icone: FlaskConical, visivel: pode('ver', 'metodo'), mobile: true },
    { para: '/produtos', rotulo: 'Produtos', icone: Package, visivel: pode('ver', 'produto'), mobile: false },
    { para: '/equipe', rotulo: 'Equipe', icone: UserCog, visivel: pode('ver', 'usuario'), mobile: false },
    { para: '/admin', rotulo: 'Plataforma', icone: ShieldCheck, visivel: usuario.adminPlataforma, mobile: false },
  ]
  return itens.filter((i) => i.visivel)
}

export function AppShell() {
  const { usuario, empresa, empresasDoUsuario, trocarUsuario, trocarEmpresa, usuarios } = useSessao()
  const visiveis = useItensMenu()
  const [lugarBarra, setLugarBarra] = useState<HTMLElement | null>(null)
  // Largura do conteúdo pelo tipo de tela (leitura, larga, cheia); a barra de ações acompanha.
  const largura = CLASSE_DA_LARGURA[larguraDaTela(useLocation().pathname)]

  // Ctrl/⌘ + Enter (ou S) aperta o botão marcado com data-salvar (ver lib/salvarPeloTeclado).
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (!ehAtalhoDeSalvar(e)) return
      const botao = botaoDeSalvar()
      if (!botao) return
      e.preventDefault()
      botao.click()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [])

  return (
    <div className="flex h-full">
      {/* Menu lateral (PC) */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-borda bg-superficie lg:flex">
        <div className="flex items-center gap-2 px-5 py-4">
          <img src="/favicon.svg" alt="" className="size-8" />
          <span className="text-lg font-semibold text-marca-700">NewAgro</span>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {visiveis.map((i) => (
            <NavLink
              key={i.para}
              to={i.para}
              end={i.para === '/'}
              className={({ isActive }) =>
                cn('flex items-center gap-3 rounded-lg px-3 py-2 text-sm', isActive ? 'bg-marca-50 font-medium text-marca-700' : 'text-texto-suave hover:bg-marca-50')
              }
            >
              <i.icone className="size-4" />
              {i.rotulo}
            </NavLink>
          ))}
        </nav>
        <SeletorSimulado
          usuarioId={usuario.id}
          empresaId={empresa.id}
          empresas={empresasDoUsuario}
          trocarUsuario={trocarUsuario}
          trocarEmpresa={trocarEmpresa}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topo (celular) */}
        <header className="flex items-center justify-between gap-2 border-b border-borda bg-superficie px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2">
            <img src="/favicon.svg" alt="" className="size-7" />
            <span className="font-semibold text-marca-700">NewAgro</span>
          </div>
          <select
            aria-label="Usuário simulado"
            className="max-w-40 rounded-md border border-borda bg-superficie px-2 py-1 text-xs"
            value={usuario.id}
            onChange={(e) => trocarUsuario(e.target.value)}
          >
            {usuarios.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome}
              </option>
            ))}
          </select>
        </header>

        <main className="flex flex-1 flex-col overflow-y-auto overscroll-contain">
          <div data-largura-tela className={cn('mx-auto w-full flex-1 p-4 lg:p-8', largura)}>
            <LugarBarraAcoes value={lugarBarra}>
              <LarguraDaBarra value={largura}>
                <Outlet />
              </LarguraDaBarra>
            </LugarBarraAcoes>
          </div>
        </main>

        {/* Barra de ações da tela (BarraAcoes): sempre no rodapé, fora da área que rola */}
        <div ref={setLugarBarra} className="shrink-0 empty:hidden" />

        {/* Barra inferior (celular) */}
        <nav className="flex shrink-0 border-t border-borda bg-superficie pb-[env(safe-area-inset-bottom)] lg:hidden">
          {visiveis
            .filter((i) => i.mobile)
            .map((i) => (
              <NavLink
                key={i.para}
                to={i.para}
                end={i.para === '/'}
                className={({ isActive }) =>
                  cn('flex flex-1 flex-col items-center gap-0.5 py-2 text-xs', isActive ? 'text-marca-700' : 'text-texto-suave')
                }
              >
                <i.icone className="size-5" />
                {i.rotulo}
              </NavLink>
            ))}
          <NavLink
            to="/mais"
            className={({ isActive }) => cn('flex flex-1 flex-col items-center gap-0.5 py-2 text-xs', isActive ? 'text-marca-700' : 'text-texto-suave')}
          >
            <Menu className="size-5" />
            Mais
          </NavLink>
        </nav>
      </div>
    </div>
  )
}

/** Página "Mais" do celular: o que não cabe na barra inferior. */
export function Mais() {
  const itens = useItensMenu().filter((i) => !i.mobile)
  const { usuario, empresa, empresasDoUsuario, trocarUsuario, trocarEmpresa } = useSessao()
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Mais</h1>
      <nav className="mb-4 flex flex-col divide-y divide-borda rounded-cartao border border-borda bg-superficie">
        {itens.map((i) => (
          <NavLink key={i.para} to={i.para} className="flex items-center gap-3 px-4 py-3">
            <i.icone className="size-4 text-texto-suave" />
            {i.rotulo}
          </NavLink>
        ))}
      </nav>
      <SeletorSimulado usuarioId={usuario.id} empresaId={empresa.id} empresas={empresasDoUsuario} trocarUsuario={trocarUsuario} trocarEmpresa={trocarEmpresa} />
    </>
  )
}

function SeletorSimulado(props: {
  usuarioId: string
  empresaId: string
  empresas: { id: string; nome: string }[]
  trocarUsuario: (id: string) => void
  trocarEmpresa: (id: string) => void
}) {
  const { usuarios, sair } = useSessao()
  const navegar = useNavigate()
  return (
    <div className="m-3 flex flex-col gap-2 rounded-lg border border-dashed border-borda p-3 text-xs">
      <span className="flex items-center gap-1 font-medium text-texto-suave">
        <Settings className="size-3" /> Simulação do protótipo
      </span>
      <label className="flex flex-col gap-1">
        Usuário
        <select className="rounded-md border border-borda bg-superficie px-2 py-1" value={props.usuarioId} onChange={(e) => props.trocarUsuario(e.target.value)}>
          {usuarios.map((u) => (
            <option key={u.id} value={u.id}>
              {u.nome}
            </option>
          ))}
        </select>
      </label>
      {props.empresas.length > 1 && (
        <label className="flex flex-col gap-1">
          Empresa
          <select className="rounded-md border border-borda bg-superficie px-2 py-1" value={props.empresaId} onChange={(e) => props.trocarEmpresa(e.target.value)}>
            {props.empresas.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </label>
      )}
      <button
        type="button"
        onClick={() => {
          sair()
          navegar('/entrar')
        }}
        className="flex items-center gap-1 self-start rounded-md px-1 py-1 text-texto-suave hover:text-texto"
      >
        <LogOut className="size-3" /> Sair
      </button>
    </div>
  )
}
