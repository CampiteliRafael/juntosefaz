# TASK-004 — Qualidade e CI

- **Feature:** FEAT-001
- **Estado:** IN_PROGRESS
- **Data:** 2026-11-28
- **Requisitos relacionados:** preparação técnica; docs/08-testing-and-ci.md; ADR-0015
- **Dependências:** manifests das aplicações (TASK-002 e TASK-003); lockfile versionado e instalação frozen (TASK-001) para habilitar CI

## Objetivo e escopo

Disponibilizar ferramentas e scripts comuns de formatação, lint, typecheck e testes automatizados para o monorepo, além de preparar a validação contínua no GitHub Actions quando a instalação determinística estiver disponível.

Incluído:
- Prettier independente do ESLint.
- ESLint flat config com typescript-eslint.
- Vitest como executor comum.
- Scripts de qualidade na raiz.
- Teste unitário inicial para o endpoint técnico da API.
- Documentação e decisão técnica registradas.

Fora do escopo nesta etapa:
- Testes de domínio, integração com banco/Redis e E2E, pois ainda não há funcionalidades ou infraestrutura implementadas.
- Testes de UI com browser/DOM, pois a página web atual é somente um placeholder sem comportamento próprio.
- Workflow GitHub Actions executável enquanto não houver lockfile versionado, conforme docs/08-testing-and-ci.md.
- Alterações em regras de negócio.

## Critérios de conclusão

- [x] Ferramentas selecionadas e decisão registrada em ADR-0015.
- [x] Prettier configurado com verificação não destrutiva.
- [x] ESLint configurado com flat config para TypeScript.
- [x] Vitest configurado na raiz.
- [x] Script de teste inicial da API criado.
- [ ] Scripts comuns executados localmente sem erros.
- [ ] Teste unitário executado localmente com sucesso.
- [ ] Formatação verificada localmente.
- [ ] Lint executado localmente sem erros.
- [ ] Typecheck e builds das duas aplicações revalidados após a configuração.
- [ ] Lockfile versionado e instalação frozen validada (TASK-001).
- [ ] GitHub Actions criado e executado com sucesso após resolver TASK-001.
- [ ] Documentação e evidências finais revisadas.

## Implementação

Arquivos criados:
- eslint.config.mjs
- .prettierrc.json
- .prettierignore
- vitest.config.ts
- apps/api/src/app.controller.spec.ts
- docs/adr/0015-quality-tooling.md

Arquivos atualizados:
- package.json da raiz com scripts e dependências comuns.
- docs/08-testing-and-ci.md.
- docs/adr/README.md.

Arquivos atualizados:
- README.md com comandos comuns e estado de validação pendente.
- docs/09-environment-and-operations.md com comandos operacionais.

Os resultados de execução serão registrados após validação local.

## Testes da Task

| Cenário | Tipo | Resultado | Evidência |
|---|---|---|---|
| Teste unitário do retorno técnico da API | Unitário | Pendente | Aguardando execução local de pnpm test |
| Testes web | N/A nesta etapa | N/A | A página web é placeholder estático, sem lógica isolada ou interação; criar teste agora não validaria comportamento relevante |
| Integração/E2E | N/A nesta etapa | N/A | Não existem banco, Redis, módulos de domínio ou jornadas funcionais nesta Feature |

## Qualidade e documentação

- [ ] pnpm format
- [ ] pnpm format:check
- [ ] pnpm lint
- [ ] pnpm typecheck
- [ ] pnpm test
- [ ] pnpm build
- [x] Configuração e decisão técnica documentadas.
- [ ] Workflow CI executado no GitHub.

## Limitações e riscos

- As dependências foram declaradas, mas ainda precisam ser instaladas no ambiente local.
- O lockfile não foi alterado nem criado nesta Task, respeitando a pendência já registrada na TASK-001.
- A GitHub Actions permanece bloqueada até o lockfile ser versionado; criar workflow que use instalação frozen sem lockfile produziria uma pipeline que falha desde o início.
- A configuração inicial do ESLint foca TypeScript e regras recomendadas; regras específicas de Next.js/React poderão ser adicionadas quando houver comportamento de interface que justifique.
- Nenhum comando de qualidade ou teste é declarado aprovado antes de sua execução.

## Evidências

- Versões verificadas em fontes oficiais e registros npm em 2026-11-28:
  - Vitest 5.1.2 e requisito de Node.js >=22.12.0 / Vite >=6.4.0.
  - Vite 6.4.6.
  - ESLint 10.16.0.
  - typescript-eslint 8.74.0, compatível com ESLint 10 e TypeScript 6.0.x.
  - Prettier 3.10.1.
- Base consultada: branch main, commit 2b025b926179f86264d9a5c433684b193d6b4662.
