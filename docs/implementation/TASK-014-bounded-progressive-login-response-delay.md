# TASK-014 — Capacidade limitada para atraso progressivo de respostas de login

- **Feature:** FEAT-003 — Autenticação, sessão e proteção contra abuso
- **Estado:** IN_PROGRESS
- **Data:** 2026-11-29
- **Requisitos relacionados:** ADR-0013, ADR-0016
- **Dependências:** TASK-012 — Admissão global Argon2id; ADR-0016 Accepted
- **Branch:** `feat/FEAT-003-authentication-session-abuse-protection`

## Objetivo

Implementar o mecanismo assíncrono e limitado que mantém respostas de login inválido aguardando o atraso progressivo, sem bloquear o event loop nem criar fila adicional, respeitando os limites aprovados.

## Decisões aplicadas

- Máximo de 32 respostas simultaneamente aguardando atraso por instância.
- Sem fila adicional: saturação lança `ServiceUnavailableException` com mensagem genérica, resultando em HTTP 503 sem revelar o motivo interno.
- Atraso aceito entre 1 e 2.000 ms; a política de cadência escolhe 250, 500, 1.000 ou 2.000 ms.
- Timeout de segurança de 3 segundos.
- Cancelamento por `AbortSignal` libera imediatamente timers e capacidade.
- Encerramento do módulo cancela e libera todas as esperas.
- O serviço é apenas um mecanismo de infraestrutura: deve ser chamado somente depois que Argon2id confirmar senha inválida e o estado persistido indicar penalidade ativa. Credenciais válidas nunca devem passar por este atraso.

## Implementação

- Criado `ProgressiveLoginDelayService` com limite de 32 esperas, temporizador assíncrono, timeout defensivo de 3 segundos e cancelamento.
- Exceções distintas para saturação, cancelamento e timeout, sem incluir conta, IP ou estado de penalidade.
- Serviço registrado e exportado pelo `AppModule`.
- Criada suíte unitária para atraso, saturação sem fila, cancelamento, sinal previamente cancelado, validação dos intervalos e encerramento do módulo.

## Critérios de conclusão

- [x] Mecanismo de espera assíncrona implementado.
- [x] Capacidade de 32 respostas sem fila adicional implementada.
- [x] Cancelamento e liberação de recursos implementados.
- [x] Serviço registrado no módulo NestJS.
- [ ] Testes unitários executados e aprovados.
- [ ] Formatação, lint, typecheck e build aprovados.
- [x] Saturação mapeada para HTTP 503 genérico pelo NestJS.
- [ ] Integração ao fluxo de login real.
- [ ] Testes de concorrência, desconexão HTTP e carga executados no runtime representativo.

## Testes

| Cenário | Tipo | Resultado | Evidência |
|---|---|---|---|
| Atraso assíncrono e liberação da posição | Unitário | Implementado; execução bloqueada | `progressive-login-delay.service.spec.ts` |
| 33ª resposta rejeitada sem fila e status HTTP 503 | Unitário | Implementado; execução bloqueada | `progressive-login-delay.service.spec.ts` |
| Cancelamento libera capacidade imediatamente | Unitário | Implementado; execução bloqueada | `progressive-login-delay.service.spec.ts` |
| Sinal já cancelado não reserva capacidade | Unitário | Implementado; execução bloqueada | `progressive-login-delay.service.spec.ts` |
| Intervalos inválidos rejeitados | Unitário | Implementado; execução bloqueada | `progressive-login-delay.service.spec.ts` |
| Encerramento cancela esperas pendentes | Unitário | Implementado; execução bloqueada | `progressive-login-delay.service.spec.ts` |

## Limitações

O mecanismo ainda não está conectado a um fluxo de login, que não existe nesta branch. A persistência da cadência por conta/IP e o cálculo do maior atraso aplicável serão implementados com o fluxo de login. A saturação já é mapeada para HTTP 503 genérico por `ServiceUnavailableException`. Nenhum teste foi executado nesta sessão porque não há runtime do workspace disponível.

