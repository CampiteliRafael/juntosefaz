# FEAT-008 — Experiência inicial pública e área privada

- **Estado:** IN_REVIEW
- **Data:** 2026-11-30
- **Requisitos/regras:** experiência de entrada e navegação descrita em `docs/12-screen-map-and-navigation.md`; princípios visuais e acessibilidade de `docs/05-design-system.md`.
- **Dependências:** AuthProvider, cadastro/autenticação existentes, rotas atuais de solicitações, propostas, contratações, prestadores, perfil e notificações.

## Objetivo e escopo

Entregar uma experiência de início adequada tanto para visitantes quanto para usuários autenticados, com apresentação pública clara e área privada orientada ao papel. Corrigir estados transversais de sessão, carregamento da lista de solicitações e contagem de notificações identificados na auditoria.

Não inclui criação de módulos administrativos, mudança de permissões, novas regras de negócio, ativação de verificação/recuperação de e-mail, métricas comerciais ou integração externa.

## Critérios de aceite

- [x] Visitante encontra proposta de valor, explicação da jornada, categorias existentes e CTAs de login/cadastro.
- [x] CLIENT encontra atalhos para solicitações, prestadores, contratações e notificações.
- [x] PROVIDER encontra atalhos para oportunidades, propostas, contratações, perfil e notificações.
- [x] ADMIN/SUPER_ADMIN não recebem atalhos para módulos administrativos inexistentes.
- [x] A consulta de sessão diferencia 401 de falha de infraestrutura e permite nova tentativa.
- [x] A listagem de solicitações diferencia loading, erro e vazio.
- [x] Falha do contador de notificações não é representada como zero.
- [x] Layout e navegação da home têm validação E2E em viewport mobile.
- [ ] CI aprovada para o SHA final da branch.
- [ ] Revisão visual em navegador desktop/tablet/mobile e revisão WCAG 2.2 AA.

## Alterações

- **Frontend:** nova landing pública com metadados SEO; dashboard inicial para CLIENT/PROVIDER e aviso limitado para ADMIN/SUPER_ADMIN; hierarquia, navegação, cartões, responsividade e estados.
- **Autenticação:** falha ao consultar sessão não é convertida em usuário deslogado; alerta global permite nova tentativa.
- **Solicitações:** estados separados de carregamento, falha e vazio na lista.
- **Notificações:** falha de contagem identificada separadamente do valor zero.
- **Documentação:** mapa de telas, design system, histórico de erros e este registro atualizados.

## Cenários e testes

| Cenário | Tipo | Resultado | Evidência |
|---|---|---|---|
| Visitante acessa landing e CTAs | E2E | Aprovado localmente | `e2e/auth.spec.ts` |
| Falha temporária na consulta de sessão e recuperação | E2E | Aprovado localmente | `e2e/auth.spec.ts` |
| Dashboard CLIENT | E2E | Aprovado localmente | `e2e/auth.spec.ts` |
| Dashboard PROVIDER | E2E | Aprovado localmente | `e2e/auth.spec.ts` |
| Overflow horizontal em viewport mobile | E2E | Aprovado localmente | `e2e/auth.spec.ts` |
| Loading/error/empty da lista | Regressão E2E | Aprovado localmente | `e2e/auth.spec.ts`, `service-request-workspace.tsx` |
| Contador indisponível | Regressão E2E | Aprovado localmente | `e2e/auth.spec.ts`, `notification-bell.tsx` |

## Verificações de qualidade

- [x] Prettier format:check
- [x] Lint
- [x] Typecheck
- [x] Testes unitários
- [x] Testes de integração
- [x] E2E Chromium
- [x] Build web/API
- [ ] CI executado no SHA final da branch

## Limitações e riscos

- A interface administrativa ainda não existe; esta entrega não a simula nem altera permissões.
- Propostas recebidas pelo cliente permanecem acessíveis no detalhe da solicitação.
- A validação mobile E2E não substitui inspeção visual, teste em tablet, leitor de tela ou auditoria WCAG.
- A revisão visual desktop/tablet/mobile e a auditoria WCAG 2.2 AA ainda não substituem os testes automatizados.

## Evidências

- Branch: `feat/home-public-private-experience`.
- PR #47: https://github.com/CampiteliRafael/juntosefaz/pull/47.
- SHA final após formatação/CI: pendente.


## Atualização da validação local — 2026-12-01

Na branch `feat/FEAT-008-final-validation`, iniciada a partir do estado atual da implementação:

- Foram adicionados seletores estáveis `.requests-loading`, `.requests-error` e `.requests-empty`.
- Foi adicionado o cenário E2E que valida loading, erro com nova tentativa e estado vazio da lista.
- Foi adicionado o cenário E2E que valida a contagem indisponível da central de notificações.
- O Playwright foi parametrizado para usar portas derivadas de `E2E_BASE_URL` e `E2E_API_URL`, evitando colisão com a porta 3000 já ocupada neste ambiente.
- PostgreSQL foi iniciado na porta 5433 para o banco `juntosefaz_test`, as migrations já estavam aplicadas e não havia migrations pendentes.
- `pnpm lint` passou.
- `pnpm typecheck` passou.
- `pnpm test` passou com 243 testes aprovados e 1 teste ignorado em 36 arquivos aprovados e 1 arquivo ignorado.
- `pnpm build` passou para web e API.
- `pnpm test:e2e` passou com 13 jornadas Chromium em 1 worker.
- O teste de perfil que falhou na primeira execução completa passou isoladamente e depois passou na execução completa seguinte; não foi necessário alterar o backend desse fluxo.

Permanecem pendentes a revisão visual desktop/tablet/mobile e a auditoria WCAG 2.2 AA. A feature continua `IN_REVIEW` até a CI validar o SHA final da branch.
