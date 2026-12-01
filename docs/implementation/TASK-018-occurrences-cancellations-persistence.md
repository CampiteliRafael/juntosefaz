# TASK-018 — Fundação persistente de ocorrências e cancelamentos

- **Feature:** FEAT-009 — Ocorrências, cancelamentos e decisões administrativas
- **Estado:** IN_REVIEW
- **Data:** 2026-12-01
- **Requisitos relacionados:** seção 6 de `docs/02-functional-requirements.md`
- **Dependências:** modelos Contract, Payment, User e Notification existentes

## Objetivo

Criar a fundação PostgreSQL/Prisma para ocorrências, mensagens, anexos, decisões/revisões e solicitações de cancelamento sem antecipar decisões automáticas.

## Critérios de conclusão

- [x] Enums persistentes definidos.
- [x] Modelos e relações adicionados ao Prisma.
- [x] Migration criada.
- [x] Prisma validate/generate aprovado.
- [x] Migration aplicada a PostgreSQL de teste.
- [x] Testes de integração persistente aprovados.

## Fora desta Task

- Endpoints HTTP.
- Interface web.
- Decisão automática de culpa ou reembolso.
- Integração de estorno ao gateway.

## Evidências locais

- Prisma schema validado e Client gerado.
- Migration `20261201000000_occurrences_and_cancellations` aplicada no PostgreSQL de teste.
- Teste de integração persistente aprovado com 2 cenários.
- Lint, typecheck e build aprovados nesta branch.
- A Task permanece IN_REVIEW até validação da CI no SHA publicado.
