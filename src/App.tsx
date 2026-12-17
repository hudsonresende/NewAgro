import { BrowserRouter, Route, Routes } from 'react-router'
import { SessaoProvider } from '@/auth/sessao'
import { AppShell, Mais } from '@/components/layout/AppShell'
import { Admin, Empresa } from '@/pages/Admin'
import { DesignSystem } from '@/pages/DesignSystem'
import { Equipe } from '@/pages/Equipe'
import { Inicio } from '@/pages/Inicio'
import { MetodoDetalhe, Metodos } from '@/pages/Metodos'
import { NovaAnalise } from '@/pages/NovaAnalise'
import { EditarProdutor, NovoProdutor, ProdutorDetalhe, Produtores } from '@/pages/Produtores'
import { EditarTalhao, NovoTalhao } from '@/pages/NovoTalhao'
import { PlanoProdutor } from '@/pages/PlanoProdutor'
import { PlanoSafra } from '@/pages/PlanoSafra'
import { Produtos } from '@/pages/Produtos'
import { LaudoPropriedade, RecomendacaoPropriedade } from '@/pages/Propriedade'
import { Recomendacao } from '@/pages/Recomendacao'
import { RelatorioFazenda } from '@/pages/RelatorioFazenda'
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
            <Route path="produtores/novo" element={<NovoProdutor />} />
            <Route path="produtores/:produtorId" element={<ProdutorDetalhe />} />
            <Route path="fazendas/:fazendaId/talhoes/novo" element={<NovoTalhao />} />
            <Route path="fazendas/:fazendaId/laudo" element={<LaudoPropriedade />} />
            <Route path="fazendas/:fazendaId/recomendacao" element={<RecomendacaoPropriedade />} />
            <Route path="talhoes/:talhaoId" element={<Talhao />} />
            <Route path="talhoes/:talhaoId/editar" element={<EditarTalhao />} />
            <Route path="produtores/:produtorId/editar" element={<EditarProdutor />} />
            <Route path="produtores/:produtorId/plano" element={<PlanoSafra />} />
            <Route path="talhoes/:talhaoId/analise/nova" element={<NovaAnalise />} />
            <Route path="talhoes/:talhaoId/recomendacao" element={<Recomendacao />} />
            <Route path="metodos" element={<Metodos />} />
            <Route path="metodos/:metodoId" element={<MetodoDetalhe />} />
            <Route path="produtos" element={<Produtos />} />
            <Route path="empresa" element={<Empresa />} />
            <Route path="equipe" element={<Equipe />} />
            <Route path="admin" element={<Admin />} />
            <Route path="mais" element={<Mais />} />
            <Route path="design" element={<DesignSystem />} />
          </Route>
          {/* Relatório do produtor: fora da casca do app, abre pelo link */}
          <Route path="r/:recomendacaoId" element={<RelatorioProdutor />} />
          <Route path="f/:fazendaId" element={<RelatorioFazenda />} />
          <Route path="plano/:produtorId" element={<PlanoProdutor />} />
        </Routes>
      </BrowserRouter>
    </SessaoProvider>
  )
}
