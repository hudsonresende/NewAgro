# NewAgro – instruções para o Claude Code

Plataforma de recomendação de adubação de café. Técnico é o usuário principal; o produtor recebe um relatório didático que mostra de onde sai cada número. Todo o produto, o código de domínio e os textos são em **português**.

Contexto de negócio completo: `conhecimento/agro-salmo-contexto.md` (arquivos do projeto). Plano do protótipo: https://claude.ai/artifact/C8bVtiYr9DucxALzkP1yM3

## Regras do projeto
- **Nunca invente números agronômicos.** Só entram valores com fonte. O que falta fica `null` / `aConferir: true` e aparece na tela com o selo `<AConferir />`.
- **Tudo configurável:** o motor de cálculo (`src/engine`) é código fixo; métodos (5ª Aproximação, planilha do Salmo…) são configuração (`ConfigMetodo`).
- **Memória de cálculo é saída de primeira classe:** toda etapa do motor devolve `Passo` (fórmula, entradas, resultado, explicação, fonte).
- **Multiempresa desde o início:** todo dado de negócio tem `empresaId`; o repositório sempre filtra pela empresa atual.
- **Permissões:** toda tela e botão consulta `pode()` / `usePode()` / `<Permitido>` (`src/auth`). Papéis são dados, não `if` espalhado.
- **Máximo de informação, mínimo de cliques.** Mobile first; o layout muda por largura (barra inferior no celular, menu lateral no PC).
- **Design system:** cores, raios e fontes só por tokens em `src/index.css`; componentes reaproveitáveis em `src/components/ui`. Nada de cor fixa nas telas.
- **Design system cobrado por teste** (`src/test/designSystem.test.ts`): sem cor fixa nem paleta do Tailwind (tokens), letra só da escala com nome (`text-legenda`, `text-apoio`, `text-corpo`…), sem `confirm()`, título só por `PageHeader`, teto de 800 linhas por tela, componente do kit sem uso é apagado. Estado = `StatusChip` (verde resolvido, âmbar espera você, vermelho problema); etiqueta = `Badge`. Lista de cadastro = `ListaOuTabela` (tabela no PC, lista no celular). Vazio = `EstadoVazio` (ícone, frase, ação). Vitrine em `/design` (só em desenvolvimento).
- **Layout no padrão do UaiTreino** (projeto do Hudson): PC a partir de 1024 px (`lg:`; `useTelaGrande` é o único lugar que pergunta a largura em JS). Largura por tipo de tela em `src/lib/larguraDaTela.ts`. Menu em `src/lib/navegacao.ts` (celular: Início, Produtores, "+" e Mais). Todo título de tela por `PageHeader` (barra fixa, título que encolhe no celular, caminho no PC). Ação principal na `BarraAcoes`, com `data-salvar` (Ctrl/⌘ + Enter); em edição, Salvar apagado até mudar. Celular: campo com 16 px, alvo de toque de 44 px. Janela por cima = `Folha` (de baixo no celular, no meio no PC).
- Fora do MVP (não desenvolver sem pedido): custo de produção, manejo de pragas por talhão.

## Estrutura
- `src/domain` tipos do domínio · `src/auth` permissões e sessão (simulada no protótipo)
- `src/data` repositório (hoje memória + `mock.ts` com dados fictícios; depois backend real)
- `src/engine` motor de cálculo + `metodos/` (configurações)
- `src/components/ui` design system · `src/components/layout` casca do app · `src/pages` telas

## Comandos
- `npm run dev` · `npm run build` · `npm test` · `npm run lint`

## Testes
- Unitários (Vitest): `npm test`. Motor, validações e permissões.
- Ponta a ponta (Playwright, PC e celular): `npm run test:e2e`. Usa o Chrome instalado; sem ele, defina `CHROME_PATH`.
- Fotos de referência das telas principais: `npm run test:fotos` (mudança de layout de propósito: `npm run fotos:atualizar`). Cada sistema guarda as suas fotos (`e2e/fotos/*-linux.png`, `-darwin.png`); a primeira vez num sistema novo grava e passa.
- Toda funcionalidade nova entra com teste ponta a ponta do fluxo e, quando houver regra, teste unitário. Números esperados nos testes vêm de conta feita à mão (comentada no teste).
