import { BrowserRouter, Route, Routes } from 'react-router'
import { SessaoProvider } from '@/auth/sessao'
import { AppShell } from '@/components/layout/AppShell'
import { Admin, Empresa } from '@/pages/Admin'
import { DesignSystem } from '@/pages/DesignSystem'
import { Inicio } from '@/pages/Inicio'
import { Metodos } from '@/pages/Metodos'
import { NovaAnalise } from '@/pages/NovaAnalise'
import { ProdutorDetalhe, Produtores } from '@/pages/Produtores'
import { Recomendacao } from '@/pages/Recomendacao'
import { RelatorioProdutor } from '@/pages/RelatorioProdutor'
import { Talhao } from '@/pages/Talhao'

export default function App() {
  return (
    <SessaoProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Inicio />} />
            <Route path="produtores" element={<Produtores />} />
            <Route path="produtores/:produtorId" element={<ProdutorDetalhe />} />
            <Route path="talhoes/:talhaoId" element={<Talhao />} />
            <Route path="talhoes/:talhaoId/analise/nova" element={<NovaAnalise />} />
            <Route path="talhoes/:talhaoId/recomendacao" element={<Recomendacao />} />
            <Route path="metodos" element={<Metodos />} />
            <Route path="empresa" element={<Empresa />} />
            <Route path="admin" element={<Admin />} />
            <Route path="design" element={<DesignSystem />} />
          </Route>
          {/* Relatório do produtor: fora da casca do app, abre pelo link */}
          <Route path="r/:recomendacaoId" element={<RelatorioProdutor />} />
        </Routes>
      </BrowserRouter>
    </SessaoProvider>
  )
}
