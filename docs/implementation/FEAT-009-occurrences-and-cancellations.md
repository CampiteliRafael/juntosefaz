# FEAT-009 — Ocorrências, cancelamentos e decisões administrativas

- **Estado:** IN_PROGRESS
- **Data:** 2026-12-01
- **Requisitos/regras:** seção 6 de `docs/02-functional-requirements.md`; seção 7 para permissões administrativas
- **Tasks:** TASK-018 — Fundação persistente de ocorrências e cancelamentos
- **Dependências:** FEAT-003, FEAT-004, FEAT-005 e FEAT-007

## Objetivo e escopo

Adicionar ao MVP os registros persistentes e os fluxos necessários para cancelar contratações, registrar ocorrências vinculadas, preservar mensagens e evidências, permitir decisão humana administrativa e registrar contestações/revisões.

Reembolsos reais não serão declarados concluídos sem confirmação do gateway; o Staging continuará identificado como simulação.

## Tasks

- [ ] TASK-018 — Fundação persistente de ocorrências e cancelamentos — IN_REVIEW.
- [ ] API de abertura, resposta, mensagens e anexos.
- [ ] Decisão, revisão, encerramento e auditoria administrativa.
- [ ] Cancelamento consensual e efeitos financeiros.
- [ ] Interface web e E2E integrado.

## Critérios de aceite

- [ ] Ocorrência vinculada à contratação com prazo de abertura válido.
- [ ] Uma ocorrência distinta pode coexistir com fatos distintos.
- [ ] Mensagens e anexos permanecem auditáveis e não podem ser removidos silenciosamente.
- [ ] Outra parte responde dentro de 48 horas e a ausência não implica culpa.
- [ ] Administrador registra decisão inicial e revisão por administrador distinto quando disponível.
- [ ] Contestação ocorre uma vez em até 48 horas.
- [ ] Cancelamento consensual exige confirmação das duas partes.
- [ ] Reembolso só é registrado como confirmado após resposta confiável do gateway.
- [ ] Notificações internas acompanham eventos relevantes.

## Estado atual

TASK-018 iniciada na branch `feat/FEAT-009-occurrences-and-cancellations`; implementação persistente em andamento.
