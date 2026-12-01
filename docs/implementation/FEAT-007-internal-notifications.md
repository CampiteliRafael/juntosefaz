# FEAT-007 — Notificações internas

- **Estado:** IN_PROGRESS
- **Data:** 2026-11-30
- **Requisitos/regras:** seção 8 de [Requisitos Funcionais](../02-functional-requirements.md); seção 14 para detalhamento técnico.
- **Dependências:** FEAT-003 (identidade, sessão e autorização); FEAT-004 (propostas); FEAT-005 (pagamentos e execução); PostgreSQL/Prisma; worker BullMQ/Redis.
- **Branch:** `feat/FEAT-007-internal-notifications`
- **Base:** `main` no SHA `946efe0f5514b52799f6cb4059c080c17823337d`.

## Objetivo e escopo

Implementar notificações internas persistentes para manter cada usuário informado sobre eventos relevantes do marketplace, com isolamento por destinatário, central de notificações, contador de não lidas, leitura individual/em massa, navegação contextual autorizada e retenção automática de 90 dias.

## Eventos incluídos nesta entrega

- Nova proposta recebida: notificar o CLIENT proprietário da solicitação.
- Proposta aceita ou recusada: notificar o PROVIDER autor da proposta.
- Pagamento confirmado ou com falha: notificar os participantes da contratação conforme o papel e o evento, sem expor informações financeiras de outro usuário.
- Serviço marcado como concluído: notificar o CLIENT da contratação.
- Prazo do pagamento final vencido: notificar o CLIENT responsável pelo pagamento.

Eventos de ocorrências, decisões administrativas e reembolsos serão conectados quando os respectivos módulos forem implementados, sem simular eventos de domínios ainda inexistentes.

## Requisitos funcionais

- Persistir título, mensagem, destinatário, tipo de evento, referência contextual, instante de criação, leitura e expiração.
- Listar somente notificações do usuário autenticado, das mais recentes para as mais antigas, com paginação.
- Consultar contador de não lidas.
- Marcar uma notificação como lida e marcar todas as notificações próprias como lidas.
- Validar no backend o destinatário e a autorização ao navegar para o recurso relacionado.
- Excluir automaticamente notificações após 90 dias, independentemente da leitura.
- Não excluir ou alterar recursos de negócio relacionados.
- Não enviar e-mail, SMS ou push nesta Feature.

## Decisões técnicas de implementação

- PostgreSQL é a fonte de verdade; a criação da notificação deverá ser atômica com a transição de negócio que a originou, sempre que ambas ocorrerem no mesmo fluxo/transação.
- A API NestJS aplica sessão, papel e isolamento por destinatário; o BFF Next.js mantém allowlist explícita.
- O processamento de retenção reutiliza o worker BullMQ existente, com operação idempotente.
- Referências contextuais armazenam tipo e ID do recurso, sem payload sensível desnecessário.
- A interface não confiará em URLs arbitrárias persistidas; destinos serão resolvidos por tipo de evento e identificador, com autorização na API.

## Critérios de aceite

- [ ] Migration e modelo Notification com índices e integridade apropriados.
- [ ] API autenticada para listagem paginada, contador, leitura individual e leitura em massa.
- [ ] Isolamento: usuário não consulta nem altera notificações de terceiros.
- [ ] Eventos dos módulos existentes criam notificações uma única vez e de forma consistente.
- [ ] Central web acessível para CLIENT e PROVIDER, com contador e estados de leitura.
- [ ] Navegação contextual respeita autorização e existência do recurso.
- [ ] Worker remove registros com 90 dias ou mais, sem afetar recursos relacionados.
- [ ] Testes unitários, integração PostgreSQL, regressão e E2E cobrem os critérios.
- [ ] Documentação de API, arquitetura, modelo, worker e implementação atualizada.
- [ ] CI verde no SHA final e revisão do diff concluída.

## Cenários de validação integrada

| Cenário | Tipo | Resultado |
|---|---|---|
| Cliente recebe notificação ao receber proposta | Integração + E2E | Pendente |
| Prestador recebe notificação de aceite/recusa | Integração + E2E | Pendente |
| Participantes recebem notificações de eventos de pagamento relevantes | Integração + E2E | Pendente |
| Cliente recebe notificação de serviço concluído | Integração + E2E | Pendente |
| Notificação de prazo final vencido | Integração + worker | Pendente |
| Usuário não consulta nem marca notificação alheia | Integração/API | Pendente |
| Marcar individual e em massa atualiza contador | Integração + E2E | Pendente |
| Navegação contextual não concede acesso indevido | API + E2E | Pendente |
| Retenção remove notificações vencidas e preserva recursos de negócio | PostgreSQL + worker | Pendente |
| Reexecução de job de retenção não causa efeitos duplicados | Unitário + integração | Pendente |

## Verificações e evidências

- Base: `main` SHA `946efe0f5514b52799f6cb4059c080c17823337d`.
- PR: a criar após implementação e revisão do diff.
- Execução local: não presumir; registrar somente resultados efetivamente obtidos.
- CI: pendente.
- Limitações: eventos de ocorrências/reembolsos dependem da implementação futura desses domínios; nenhum evento artificial será emitido para esses fluxos nesta entrega.
