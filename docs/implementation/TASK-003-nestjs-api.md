# TASK-003 — Aplicação API NestJS

- **Feature:** FEAT-001
- **Estado:** IN_PROGRESS
- **Data:** 2026-11-28
- **Requisitos relacionados:** preparação técnica; ADR-0004 (NestJS); ADR-0007 (pnpm workspaces); ADR-0011 (BFF/Proxy)
- **Dependências:** workspace raiz; Node.js 26.13.1; pnpm 12.18.0; TASK-001 parcialmente pendente do lockfile

## Objetivo e escopo

Criar a aplicação NestJS mínima em `apps/api`, integrada ao monorepo, com TypeScript estrito, scripts reais de desenvolvimento/build/typecheck e um endpoint técnico para comprovar que o servidor inicia e responde.

Incluído:
- Manifesto privado `@juntosefaz/api` com dependências NestJS.
- NestJS 12.6.3, CLI 12.0.15 e Schematics 12.0.17, versões estáveis atuais consultadas em 2026-11-28.
- TypeScript 6.0.3 e módulos ESM/NodeNext, compatíveis com o Node.js 26.13.1 aprovado.
- Módulo raiz e controller de status mínimos.
- Prefixo global REST `/api/v1`, conforme a arquitetura aprovada.
- Porta local padrão 3001, sobrescrita por `PORT`.
- Scripts `build`, `start`, `start:dev`, `start:prod` e `typecheck`.

Fora do escopo:
- Módulos e regras de negócio.
- Banco de dados, Prisma, Redis, BullMQ e Docker Compose.
- Autenticação, autorização, sessões, CSRF, rate limiting e credencial interna BFF/API.
- Implementação do BFF no Next.js.
- Swagger/OpenAPI executável, validação DTO global e configuração operacional de rede.
- Ferramentas centralizadas de lint/format/testes e CI (TASK-004).

## Critérios de conclusão

- [x] Aplicação localizada em `apps/api` e reconhecida pelo padrão `apps/*` do workspace.
- [x] Manifesto e scripts da aplicação declarados.
- [x] NestJS, CLI e Schematics em versões estáveis compatíveis com Node.js 26.
- [x] TypeScript estrito e configuração ESM/NodeNext declarados.
- [x] Prefixo global `/api/v1` configurado.
- [x] Endpoint técnico de status implementado, sem comportamento de domínio.
- [ ] Instalação das dependências validada localmente com pnpm 12.18.0.
- [ ] Typecheck executado sem erros.
- [ ] Build de produção executado sem erros.
- [ ] Servidor iniciado localmente e endpoint `GET /api/v1` validado por HTTP.
- [ ] Documentação e evidências locais revisadas após execução.

## Implementação

Arquivos criados:
- `apps/api/package.json`
- `apps/api/nest-cli.json`
- `apps/api/tsconfig.json`
- `apps/api/tsconfig.build.json`
- `apps/api/src/main.ts`
- `apps/api/src/app.module.ts`
- `apps/api/src/app.controller.ts`

O endpoint retorna somente o identificador técnico do serviço e o estado `ok`. Ele não representa health check de dependências externas, nem comprova disponibilidade de banco, Redis ou integrações.

## Testes da Task

| Cenário | Tipo | Resultado | Evidência |
|---|---|---|---|
| Revisão estrutural dos arquivos e scripts | Revisão | Aprovado | Arquivos registrados na implementação |
| Typecheck | Estático | Pendente | Aguardando execução local |
| Build NestJS | Build | Pendente | Aguardando execução local |
| Inicialização e `GET /api/v1` | Smoke test HTTP | Pendente | Aguardando execução local |
| Testes unitários/integração | N/A nesta etapa | N/A | Não há regras de domínio, persistência ou integração; harness será configurado na TASK-004 |

## Qualidade e documentação

- [ ] Prettier format:check (TASK-004).
- [ ] Lint (TASK-004).
- [ ] Typecheck.
- [ ] Build.
- [x] Guia de ambiente e README revisados para refletir os comandos e o estado real.
- [x] Limitações e pendências registradas.

## Limitações e riscos

- A instalação determinística do workspace segue pendente na TASK-001 até lockfile versionado e instalação frozen. A instalação local desta aplicação será validada sem declarar resolvida a pendência do workspace.
- O endpoint de status é somente um recurso técnico temporário; não deve ser confundido com readiness/liveness completo.
- A API ainda não implementa autenticação, autorização, validação de entrada, rate limiting, proteção da credencial interna ou regras de negócio. Não deve ser exposta publicamente.
- A API ainda não foi executada neste ambiente de implementação; os critérios de execução permanecem pendentes até confirmação local.

## Evidências

- Fontes oficiais consultadas para compatibilidade e versões: [NestJS version compatibility](https://docs.nestjs.com/faq/versions), [NestJS migration guide](https://docs.nestjs.com/migration-guide), [NestJS releases](https://github.com/nestjs/nest/releases), [Nest CLI no npm](https://www.npmjs.com/package/@nestjs/cli) e [Nest Schematics no npm](https://www.npmjs.com/package/@nestjs/schematics).
- Implementação e verificações locais: pendentes de execução pelo responsável no ambiente Windows.
