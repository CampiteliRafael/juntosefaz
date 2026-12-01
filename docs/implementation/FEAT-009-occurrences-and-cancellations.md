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

- [x] TASK-018 — Fundação persistente de ocorrências e cancelamentos — IN_REVIEW.
- [x] API de abertura, resposta, mensagens e anexos.
- [x] Decisão, revisão, encerramento e auditoria administrativa.
- [x] Cancelamento consensual e efeitos financeiros.
- [ ] Interface web e validação E2E integrada.
- [x] Governança ADMIN/SUPER_ADMIN, pesquisa de usuários e revisão de bloqueios.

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

Os fluxos de ocorrência, cancelamento e governança administrativa estão implementados na branch `feat/FEAT-009-occurrences-and-cancellations`. O cadastro de ADMIN usa senha aleatória temporária, exibida uma única vez, e exige sua troca antes de qualquer operação autenticada, exceto troca de senha e logout; a troca revoga todas as sessões da senha temporária. A criação do primeiro SUPER_ADMIN é feita por comando de provisionamento controlado, sem rota pública: executar `pnpm --filter @juntosefaz/api build`, configurar `SUPER_ADMIN_BOOTSTRAP_NAME`, `SUPER_ADMIN_BOOTSTRAP_EMAIL` e `SUPER_ADMIN_BOOTSTRAP_PASSWORD` (mínimo de 16 caracteres) no ambiente e executar `pnpm --filter @juntosefaz/api bootstrap:super-admin`. O comando falha se já houver um SUPER_ADMIN e não imprime a senha.

O painel SUPER_ADMIN permite pesquisar, atualizar, ativar e desativar contas ADMIN; contas com ocorrências abertas atribuídas não podem ser desativadas antes da reatribuição. ADMIN e SUPER_ADMIN podem pesquisar CLIENT/PROVIDER e bloquear/desbloquear contas com justificativa e auditoria. O usuário bloqueado pode solicitar revisão após validar e-mail e senha (sem criar sessão); o pedido não altera o bloqueio. Um código aleatório permite consultar o resultado e é armazenado no banco somente como hash. A decisão de revisão exige justificativa e, quando há outro administrador ativo, não pode ser feita por quem aplicou o bloqueio.

## Validação pendente

- Prisma validate/generate, typecheck da API/web e testes focados de autenticação, governança e proxy passaram.
- A migration incremental de governança e a persistência de ocorrências ainda precisam ser aplicadas e testadas em PostgreSQL; o banco de teste `localhost:5433` não estava acessível nesta execução.
- A jornada completa de interface e os testes E2E ainda precisam ser executados com banco disponível.
- As alterações permanecem locais. A branch não será enviada até aprovação explícita.
