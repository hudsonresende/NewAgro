import { LayoutGrid, LogOut, PanelLeftClose, PanelLeftOpen, Plus, Settings } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { usePode, useSessao } from '@/auth/sessao'
import { CLASSE_DA_LARGURA, larguraDaTela } from '@/lib/larguraDaTela'
import { gruposVisiveis, iniciais, itemAtivo, type ChaveItem, type GrupoMenu, type ItemMenu } from '@/lib/navegacao'
import { botaoDeSalvar, ehAtalhoDeSalvar } from '@/lib/salvarPeloTeclado'
import { cn } from '@/lib/utils'
import { LarguraDaBarra, LugarBarraAcoes } from './BarraAcoes'
import { CriarFolha } from './CriarFolha'

/** Grupos do menu que o usuário atual pode ver (permissões por recurso, nada de if espalhado). */
function useGruposMenu(): GrupoMenu[] {
  const { usuario } = useSessao()
  const pode = usePode()
  const visivel: Record<ChaveItem, boolean> = {
    inicio: true,
    produtores: pode('ver', 'produtor'),
    metodos: pode('ver', 'metodo'),
    produtos: pode('ver', 'produto'),
    equipe: pode('ver', 'usuario'),
    plataforma: usuario.adminPlataforma,
  }
  return gruposVisiveis((c) => visivel[c])
}

const CHAVE_RECOLHIDO = 'newagro:menu-recolhido'

/**
 * A casca do app, no padrão do UaiTreino:
 * - PC (1024 px ou mais): menu lateral com nomes, em grupos, "Criar" no topo, conta no rodapé; recolhe para os ícones e lembra.
 * - Celular: sem barra de topo (cada tela tem o seu cabeçalho); barra inferior com Início, Produtores, "+" e Mais.
 */
export function AppShell() {
  const grupos = useGruposMenu()
  const local = useLocation()
  const [lugarBarra, setLugarBarra] = useState<HTMLElement | null>(null)
  const [criarAberto, setCriarAberto] = useState(false)
  const [recolhido, setRecolhido] = useState(() => globalThis.localStorage?.getItem(CHAVE_RECOLHIDO) === '1')
  // Largura do conteúdo pelo tipo de tela (leitura, larga, cheia); a barra de ações acompanha.
  const largura = CLASSE_DA_LARGURA[larguraDaTela(local.pathname)]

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

  const recolher = (r: boolean) => {
    setRecolhido(r)
    globalThis.localStorage?.setItem(CHAVE_RECOLHIDO, r ? '1' : '0')
  }
  const abas = grupos.flatMap((g) => g.itens).filter((i) => i.abaCelular)

  return (
    <div className="flex h-full">
      <MenuLateral grupos={grupos} caminho={local.pathname} recolhido={recolhido} aoRecolher={recolher} aoCriar={() => setCriarAberto(true)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex flex-1 flex-col overflow-y-auto overscroll-contain">
          <div data-largura-tela className={cn('mx-auto w-full flex-1 px-4 pb-4 lg:px-8 lg:pb-8', largura)}>
            <LugarBarraAcoes value={lugarBarra}>
              <LarguraDaBarra value={largura}>
                <Outlet />
              </LarguraDaBarra>
            </LugarBarraAcoes>
          </div>
        </main>

        {/* Barra de ações da tela (BarraAcoes): sempre no rodapé, fora da área que rola */}
        <div ref={setLugarBarra} className="shrink-0 empty:hidden" />

        {/* Barra inferior (celular): as telas do dia a dia, o "+" no meio e o Mais */}
        <nav aria-label="Navegação principal" className="flex shrink-0 items-start border-t border-borda bg-superficie pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden">
          {abas.map((i) => (
            <AbaCelular key={i.para} item={i} ativa={itemAtivo(i.para, local.pathname)} />
          ))}
          <div className="flex w-16 shrink-0 justify-center">
            <button
              type="button"
              onClick={() => setCriarAberto(true)}
              aria-label="Criar"
              className="flex size-12 items-center justify-center rounded-full bg-marca-600 text-sobre-cor shadow-md transition-transform active:scale-95"
            >
              <Plus className="size-6" />
            </button>
          </div>
          <AbaCelular item={{ para: '/mais', rotulo: 'Mais', icone: LayoutGrid }} ativa={local.pathname === '/mais'} />
        </nav>
      </div>

      <CriarFolha aberta={criarAberto} aoFechar={() => setCriarAberto(false)} />
    </div>
  )
}

function AbaCelular({ item, ativa }: { item: Pick<ItemMenu, 'para' | 'rotulo' | 'icone'>; ativa: boolean }) {
  return (
    <NavLink
      to={item.para}
      end={item.para === '/'}
      aria-current={ativa ? 'page' : undefined}
      className={cn('flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-legenda', ativa ? 'font-semibold text-marca-700' : 'font-medium text-texto-suave')}
    >
      {/* Ativa: traço mais forte e miolo preenchido de leve, o "ícone cheio" das barras do iPhone e do Android */}
      <item.icone className={cn('size-6', ativa && 'fill-current stroke-[2.25] [fill-opacity:0.15]')} aria-hidden />
      {item.rotulo}
    </NavLink>
  )
}

function MenuLateral(props: { grupos: GrupoMenu[]; caminho: string; recolhido: boolean; aoRecolher: (r: boolean) => void; aoCriar: () => void }) {
  const { grupos, caminho, recolhido } = props
  const { usuario, empresa } = useSessao()
  return (
    <aside className={cn('hidden shrink-0 flex-col border-r border-borda bg-superficie py-4 transition-[width] duration-200 lg:flex', recolhido ? 'w-18' : 'w-60')}>
      <div className={cn('flex items-center gap-2 pr-2 pl-4', recolhido && 'flex-col px-0')}>
        <NavLink to="/" className={cn('flex min-w-0 items-center gap-2', !recolhido && 'flex-1')} aria-label="NewAgro, início">
          <img src="/favicon.svg" alt="" className="size-8 shrink-0" />
          {!recolhido && <span className="truncate text-destaque font-semibold text-marca-700">NewAgro</span>}
        </NavLink>
        <button
          type="button"
          onClick={() => props.aoRecolher(!recolhido)}
          aria-label={recolhido ? 'Abrir o menu' : 'Recolher o menu'}
          title={recolhido ? 'Abrir o menu' : 'Recolher o menu'}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-texto-suave hover:bg-marca-50 hover:text-texto"
        >
          {recolhido ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
        </button>
      </div>

      <div className={cn('mt-5 px-3', recolhido && 'flex justify-center px-0')}>
        <button
          type="button"
          onClick={props.aoCriar}
          aria-label="Criar"
          title={recolhido ? 'Criar' : undefined}
          className={cn('flex h-10 items-center justify-center gap-2 rounded-lg bg-marca-600 text-apoio font-semibold text-sobre-cor hover:bg-marca-700', recolhido ? 'w-10' : 'w-full')}
        >
          <Plus className="size-5" />
          {!recolhido && 'Criar'}
        </button>
      </div>

      <nav aria-label="Menu" className="mt-4 min-h-0 flex-1 overflow-y-auto px-3">
        {grupos.map((g, n) => (
          <div key={g.titulo ?? n} className={cn(n > 0 && 'mt-5')}>
            {g.titulo &&
              (recolhido ? (
                <div className="mx-auto mb-2 h-px w-8 bg-borda" aria-hidden />
              ) : (
                <p className="mb-1.5 px-3 text-legenda font-semibold tracking-wide text-texto-suave uppercase">{g.titulo}</p>
              ))}
            <ul className="flex flex-col gap-0.5">
              {g.itens.map((i) => {
                const ativo = itemAtivo(i.para, caminho)
                return (
                  <li key={i.para}>
                    <NavLink
                      to={i.para}
                      end={i.para === '/'}
                      aria-current={ativo ? 'page' : undefined}
                      aria-label={recolhido ? i.rotulo : undefined}
                      title={recolhido ? i.rotulo : undefined}
                      className={cn(
                        'flex h-10 items-center gap-3 rounded-lg px-3 text-apoio',
                        recolhido && 'justify-center px-0',
                        ativo ? 'bg-marca-50 font-semibold text-marca-700' : 'font-medium text-texto-suave hover:bg-marca-50 hover:text-texto',
                      )}
                    >
                      <i.icone className={cn('size-5 shrink-0', ativo && 'stroke-[2.25]')} aria-hidden />
                      {!recolhido && <span className="truncate">{i.rotulo}</span>}
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Conta no rodapé. No protótipo, a simulação (trocar usuário e empresa) fica junto dela. */}
      <div className={cn('mt-3 border-t border-borda px-3 pt-3', recolhido && 'flex justify-center px-0')}>
        {recolhido ? (
          <button type="button" onClick={() => props.aoRecolher(false)} aria-label={`Conta: ${usuario.nome}`} title={usuario.nome} className={avatar}>
            {iniciais(usuario.nome)}
          </button>
        ) : (
          <>
            <div className="flex items-center gap-3 px-1">
              <span className={avatar} aria-hidden>
                {iniciais(usuario.nome)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-apoio font-medium">{usuario.nome}</span>
                <span className="block truncate text-legenda text-texto-suave">{empresa.nome}</span>
              </span>
            </div>
            <SeletorSimulado />
          </>
        )}
      </div>
    </aside>
  )
}

const avatar = 'flex size-9 shrink-0 items-center justify-center rounded-full bg-marca-100 text-legenda font-semibold text-marca-700'

/** Página "Mais" do celular: o que não cabe na barra inferior, e a conta. */
export function Mais() {
  const itens = useGruposMenu()
    .flatMap((g) => g.itens)
    .filter((i) => !i.abaCelular)
  const { usuario, empresa } = useSessao()
  return (
    <>
      <h1 className="mt-4 mb-4 text-titulo font-semibold lg:mt-8">Mais</h1>
      <nav aria-label="Mais telas" className="mb-4 flex flex-col divide-y divide-borda rounded-cartao border border-borda bg-superficie">
        {itens.map((i) => (
          <NavLink key={i.para} to={i.para} className="flex min-h-14 items-center gap-3 px-4 py-3">
            <i.icone className="size-5 text-texto-suave" />
            {i.rotulo}
          </NavLink>
        ))}
      </nav>
      <div className="rounded-cartao border border-borda bg-superficie p-4">
        <div className="flex items-center gap-3">
          <span className={avatar} aria-hidden>
            {iniciais(usuario.nome)}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium">{usuario.nome}</span>
            <span className="block truncate text-apoio text-texto-suave">{empresa.nome}</span>
          </span>
        </div>
        <SeletorSimulado />
      </div>
    </>
  )
}

function SeletorSimulado() {
  const { usuario, empresa, empresasDoUsuario, usuarios, trocarUsuario, trocarEmpresa, sair } = useSessao()
  const navegar = useNavigate()
  return (
    <div className="mt-3 flex flex-col gap-2 rounded-lg border border-dashed border-borda p-3 text-legenda">
      <span className="flex items-center gap-1 font-medium text-texto-suave">
        <Settings className="size-3" /> Simulação do protótipo
      </span>
      <label className="flex flex-col gap-1">
        Usuário
        <select className="h-11 rounded-md border border-borda bg-superficie px-2 lg:h-8" value={usuario.id} onChange={(e) => trocarUsuario(e.target.value)}>
          {usuarios.map((u) => (
            <option key={u.id} value={u.id}>
              {u.nome}
            </option>
          ))}
        </select>
      </label>
      {empresasDoUsuario.length > 1 && (
        <label className="flex flex-col gap-1">
          Empresa
          <select className="h-11 rounded-md border border-borda bg-superficie px-2 lg:h-8" value={empresa.id} onChange={(e) => trocarEmpresa(e.target.value)}>
            {empresasDoUsuario.map((e) => (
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
        className="flex min-h-11 items-center gap-1 self-start rounded-md px-1 text-texto-suave hover:text-texto lg:min-h-8"
      >
        <LogOut className="size-3" /> Sair
      </button>
    </div>
  )
}
