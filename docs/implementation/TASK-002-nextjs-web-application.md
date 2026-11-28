# TASK-002 — Aplicação web Next.js

- **Feature:** FEAT-001
- **Estado:** IN_PROGRESS
- **Data:** 2026-11-28
- **Requisitos relacionados:** preparação técnica; DEC-003 (TypeScript/Next.js); DEC-005 (monorepo pnpm); ADR-0011 (BFF/Proxy)
- **Dependências:** estrutura raiz do workspace; Node.js 26.13.1; pnpm 12.18.0

## Objetivo e escopo

Criar a aplicação web mínima em `apps/web`, utilizando a versão aprovada do Next.js e React 19, com App Router, TypeScript estrito e scripts próprios para desenvolvimento, build, inicialização e verificação de tipos.

Incluído:
- Manifesto privado da aplicação e dependências da stack web.
- Configuração TypeScript e configuração mínima do Next.js.
- Layout raiz, página inicial provisória e estilos globais mínimos.
- Scripts `dev`, `build`, `start` e `typecheck`.

Fora do escopo:
- Implementação do BFF/Proxy e comunicação com a API NestJS.
- Autenticação, autorização, sessões e proteção CSRF.
- Componentes de domínio, telas funcionais e regras de negócio.
- Design System completo, testes automatizados e pipeline CI (TASK-004).
- Banco de dados, Prisma, Redis, BullMQ e Docker Compose.

## Critérios de conclusão

- [x] Aplicação localizada em `apps/web`, dentro do workspace aprovado.
- [x] Next.js fixado em 16.4.6 e React definido na linha 19.x.
- [x] App Router e TypeScript estrito configurados.
- [x] Scripts reais de desenvolvimento, build, start e typecheck declarados.
- [ ] Instalação de dependências executada no ambiente local com pnpm 12.18.0.
- [ ] Typecheck executado com sucesso.
- [ ] Build de produção executado com sucesso.
- [ ] Inicialização local verificada no navegador.

## Implementação

Arquivos criados:
- `apps/web/package.json`
- `apps/web/tsconfig.json`
- `apps/web/next.config.ts`
- `apps/web/next-env.d.ts`
- `apps/web/src/app/layout.tsx`
- `apps/web/src/app/page.tsx`
- `apps/web/src/app/globals.css`

A página inicial é apenas um placeholder técnico e não representa uma funcionalidade do produto. Nenhuma regra de negócio foi implementada.

## Testes da Task

| Cenário | Tipo | Resultado | Evidência |
|---|---|---|---|
| Revisão dos arquivos e dependências declaradas | Revisão | Aprovado | Arquivos registrados no commit desta Task |
| Typecheck | Estático | Pendente | Depende da instalação local |
| Build Next.js | Build | Pendente | Depende da instalação local |
| Inicialização no navegador | Smoke test | Pendente | Depende da execução local |

Testes unitários e de integração: N/A nesta Task, pois ainda não existem comportamentos de domínio nem infraestrutura de testes; a configuração de testes será tratada na TASK-004.

## Qualidade e documentação

- [ ] Prettier format:check (configuração será consolidada na TASK-004).
- [ ] Lint (configuração será consolidada na TASK-004).
- [ ] Typecheck.
- [ ] Build.
- [x] Documentação da aplicação e comandos iniciais atualizada.
- [x] Pendências de instalação e execução registradas.

## Limitações e riscos

- O lockfile raiz ainda não foi validado. A instalação determinística do workspace permanece pendente na TASK-001.
- Os scripts foram declarados, mas ainda não foram executados neste ciclo.
- A implementação do BFF permanece fora do escopo desta Task; a aplicação web ainda não se comunica com a API.

## Evidências

- Commit de implementação: será registrado após a gravação dos arquivos no GitHub.
- Validação local: pendente de execução no ambiente com Node.js 26.13.1 e pnpm 12.18.0.
