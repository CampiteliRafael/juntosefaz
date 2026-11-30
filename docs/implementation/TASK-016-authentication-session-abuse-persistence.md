# TASK-016 — Modelagem e persistência de sessões e proteção contra abuso

- **Feature:** FEAT-003 — Autenticação, sessão e proteção contra abuso
- **Estado:** IN_PROGRESS
- **Data:** 2026-11-29
- **Requisitos relacionados:** seção 5 de `docs/02-functional-requirements.md`; `docs/07-data-model.md`; ADR-0008; ADR-0013; ADR-0014; ADR-0016; ADR-0018
- **Dependências:** PostgreSQL/Prisma (FEAT-002); cadastro e contas (TASK-010); derivação HMAC (TASK-013)

## Objetivo

Materializar no PostgreSQL a estrutura persistente necessária às sessões, tentativas de autenticação, progressão/cadência e alertas de segurança, integrando-a ao login e ao ciclo de vida das sessões da FEAT-003.

## Modelo técnico aprovado

### Session

- UUID interno e relação obrigatória com User.
- Hash SHA-256 do identificador opaco do cookie e hash SHA-256 do token CSRF associado à sessão. Valores originais não são persistidos.
- Criação, última atividade, expiração ociosa e expiração absoluta.
- Revogação e motivo conforme os eventos aprovados no ADR-0014.
- Índices para lookup por hash, sessões do usuário, expiração e revogação.
- Constraints para impedir expiração ociosa posterior à absoluta e estado inconsistente de revogação.
- Sessões expiradas/revogadas elegíveis à limpeza após 30 dias, sem restaurar sessões.

A rotação do identificador, proteção anti-reuso e transação de revogação imediata permanecem pendentes conforme ADR-0014. O schema não antecipa um protocolo de rotação ainda não aprovado.

### AuthAttemptState

- Uma linha por identidade ACCOUNT/IP, versão pública HMAC e digest HMAC-SHA-256.
- Unicidade composta por tipo + versão + digest.
- Nível de progressão, última falha, fim de penalidade, contador e instante da cadência de atraso.
- Nenhum e-mail/IP bruto é armazenado.
- A janela móvel de 15 minutos é calculada a partir dos eventos individuais; não se utiliza um contador agregado que perca a precisão da janela.

### AuthAttemptEvent

- Evento imutável de autenticação com resultado INVALID_CREDENTIALS ou SUCCESS, com UUID de correlação comum entre a identidade de conta e a identidade IP da mesma tentativa.
- Somente INVALID_CREDENTIALS participa da contagem móvel, progressão e alertas; SUCCESS é retido para rastreabilidade e não zera a progressão.
- Relação opcional com AuthAttemptState, instante e tipo de resultado.
- Unicidade por tentativa + estado evita duplicar o evento de uma identidade na mesma tentativa.
- `stateId` é uma referência UUID opaca sem FK: o estado pode ser limpo após 48 horas sem falha e sem penalidade ativa, enquanto os eventos permanecem por 90 dias.
- Eventos não armazenam senha, token, e-mail ou IP bruto.

### SessionAuditEvent

- Registra criação, renovação, logout, expiração, revogação e encerramento de outras sessões.
- Armazena usuário, ação, instante, motivo de revogação e quantidade agregada de sessões afetadas.
- Não armazena cookie, token, identificador bruto ou UUID interno de sessão.
- Retenção aprovada de 180 dias; limpeza agendada ainda pendente.

### SecurityAlert

- Snapshot de identidade HMAC, tipo de limiar, prioridade, UUID do evento disparador, contagem e janela observada.
- 5 falhas em 5 minutos geram tipo STANDARD; 10 falhas em 15 minutos geram tipo HIGH, conforme ADR-0013.
- Idempotência por evento disparador + tipo de alerta.
- Sem FK para estado/evento, pois retenção de alerta (180 dias) excede retenção de estado (48h após inatividade) e evento (90 dias).
- Sem acknowledgement ou notificação externa nesta Task; consulta administrativa permanece conforme ADR-0013.

## Implementação

- [x] Adicionados enums e modelos Prisma para Session, AuthAttemptState, AuthAttemptEvent, SecurityAlert e AccountStatus.
- [x] Adicionada migration PostgreSQL `20261129220000_authentication_session_abuse_persistence`.
- [x] Constraints e índices para unicidade, integridade, lookup e retenção.
- [x] Atualizado `docs/07-data-model.md` com campos, relações, retenção e dependências HMAC.
- [ ] Executar Prisma validate/generate.
- [ ] Aplicar migration em PostgreSQL real e validar schema resultante.
- [x] Criado teste de integração PostgreSQL para constraints, unicidade, referência histórica de estado e idempotência de alertas.
- [ ] Executar os testes de integração de constraints, relações, retenção, índices, progressão, concorrência e reconciliação HMAC.
- [x] Criado coordenador de transações com locks consultivos PostgreSQL por identidade HMAC, aquisição determinística e escopo transacional.
- [x] Integrado o coordenador ao serviço persistente de tentativas, progressão, alertas e migração sob demanda.
- [x] Criado SessionService para criação, validação/renovação, CSRF, logout e revogação de sessões.
- [x] Criados testes de integração para ciclo de vida de sessão, limite absoluto, proteção CSRF e auditoria transacional dos eventos de sessão.
- [x] Adicionado `SessionAuditEvent` e migration `20261129234500_session_lifecycle_audit`; eventos de sessão e revogações administrativas são gravados na mesma transação da operação.
- [x] Criado `AuthRetentionService` com exclusão transacional em lotes limitados, `FOR UPDATE SKIP LOCKED` e preservação de penalidades/sessões ativas.
- [x] Integrado ao worker BullMQ com scheduler estável de recorrência horária, execução inicial imediata, concorrência 1 e retry exponencial limitado.
- [ ] Formatação, lint, typecheck, testes e build.
- [ ] Validar compatibilidade da migration com a base atual e CI oficial.

## Fora do escopo desta Task

- Interface HTTP de autenticação e integração frontend (entregues na camada da FEAT-003; não fazem parte da persistência desta Task).
- Integração com futuras mudanças de credenciais e monitoramento operacional do worker em staging/produção. O worker BullMQ e o agendamento recorrente foram implementados; execução real em Redis de produção ainda não foi validada.
- Rotação do token de sessão e estratégia anti-reuso.
- Configuração por ambiente de Origins, CORS, nome de cabeçalho CSRF e endpoint de obtenção do token (materializados na TASK-017).
- Estados administrativos e revogação por bloqueio/desativação foram materializados; os endpoints de bloqueio/desbloqueio e auditoria administrativa foram entregues na TASK-017. O fluxo de desativação permanece fora desta entrega.
- Verificação real de e-mail ou recuperação real de senha; permanecem desativadas e simuladas.

## Cenários de validação

| Cenário | Tipo | Resultado | Evidência |
|---|---|---|---|
| Migration cria quatro tabelas e enums sem alterar dados existentes | Integração PostgreSQL | Bloqueado | Teste criado; runtime PostgreSQL não executado nesta sessão |
| Hashes e digests exigem 64 caracteres hexadecimais | Integração PostgreSQL | Bloqueado | Constraints SQL adicionadas; execução pendente |
| Sessão respeita expiração ociosa/absoluta e consistência de revogação | Integração PostgreSQL | Bloqueado | Testes criados; execução pendente |
| Unicidade de estado HMAC por tipo/versão/digest | Integração PostgreSQL | Bloqueado | Testes criados; execução pendente |
| Evento sobrevive à limpeza do estado mantendo referência UUID opaca | Integração PostgreSQL | Bloqueado | Teste criado; execução pendente |
| Idempotência de alerta por evento/tipo | Integração PostgreSQL | Bloqueado | Teste criado; execução pendente |
| Prisma schema valida e Client gera | Prisma | Bloqueado | Ambiente Node/pnpm não disponível nesta sessão |
| Format, lint, typecheck, testes e build | Qualidade | Bloqueado | Aguardando CI da PR final da Feature |

## Limitações e riscos

- O schema/migration foi escrito via GitHub e não foi executado localmente nesta sessão; não declarar validação de Prisma ou PostgreSQL.
- A migration deverá ser validada em PostgreSQL 17 pela CI antes de marcar a Task como DONE.
- A migração HMAC deverá incluir os snapshots de SecurityAlert, além de estados e eventos, antes de remover uma chave anterior.
- O estado administrativo da conta está modelado e integrado ao login/sessões; endpoints administrativos e auditoria atômica foram implementados conforme autorização aprovada em RF-7.13. As migrations `20261129233000_account_admin_audit` e `20261129234500_session_lifecycle_audit` criam as trilhas administrativas e de ciclo de vida, respectivamente.
- A Task não habilita qualquer fluxo de autenticação em produção.

## Arquivos

- `apps/api/prisma/schema.prisma`
- `apps/api/src/auth/auth-retention.service.ts`
- `apps/api/src/auth/auth-retention.service.spec.ts`
- `apps/api/src/worker/auth-retention.worker.ts`
- `apps/api/src/worker/auth-retention.worker.integration.spec.ts`
- `apps/api/src/worker/main.ts`
- `apps/api/src/auth/authentication-persistence.integration.spec.ts`
- `apps/api/prisma/migrations/20261129220000_authentication_session_abuse_persistence/migration.sql`, `apps/api/prisma/migrations/20261129230000_account_access_status/migration.sql`, `apps/api/prisma/migrations/20261129233000_account_admin_audit/migration.sql`, `apps/api/prisma/migrations/20261129234500_session_lifecycle_audit/migration.sql` e `apps/api/prisma/migrations/20261129240000_security_alert_query_index/migration.sql`
- `docs/07-data-model.md`
- `docs/implementation/TASK-016-authentication-session-abuse-persistence.md`
- `docs/implementation/FEAT-003-authentication-and-progressive-throttling.md`


## Progresso — coordenação transacional — 2026-11-29

Foi criado `AuthAttemptTransactionService`, que recebe identificadores HMAC versionados de conta/IP, deriva chaves de advisory lock com domínio separado, remove duplicatas e adquire os locks em ordem numérica determinística dentro de `PrismaService.$transaction`. O PostgreSQL libera os locks automaticamente no commit/rollback. Se a aquisição falhar, a operação de domínio não é executada e a transação falha fechada.

Foram adicionados testes unitários para ordenação independente da ordem de entrada, deduplicação, separação por tipo/versão, validação de digest, execução somente após aquisição e falha fechada. O serviço foi registrado no módulo NestJS.

**Limite atual:** o coordenador está conectado aos fluxos de autenticação, atualização dos estados, criação de eventos/alertas e migração HMAC sob demanda. A suíte não foi executada; os testes de concorrência PostgreSQL real continuam pendentes. Chamadores durante rotação fornecem candidatos ativo e anterior para cada identidade lógica.


## Progresso — persistência das tentativas — 2026-11-29

Foi criado `AuthAttemptStateService`, registrado e exportado no módulo NestJS. O serviço exige exatamente uma identidade de conta e uma de IP, adquire os locks ativos/anteriores em ordem determinística e executa cada gravação na mesma transação PostgreSQL.

Para cada identidade, o serviço:
- localiza estado pela versão ativa/anterior e migra ou reconcilia registros para a versão ativa;
- preserva eventos individuais, removendo somente duplicatas da mesma tentativa/estado durante reconciliação;
- reconcilia snapshots HMAC de alertas sem duplicar alertas do mesmo evento/tipo;
- registra falhas inválidas e calcula janelas móveis de 15 minutos;
- aplica os limiares e durações aprovados, sem estender penalidade ativa;
- registra alertas de 5/5 min e 10/15 min independentemente da progressão;
- mantém cadência de atraso separada e retorna o maior atraso entre conta/IP, limitado a 2 segundos.

Os cenários de integração PostgreSQL cobrem o primeiro limiar, todos os limiares/durações aprovados (5/7/10/12/15 e ciclos 15/120), reset após 24 horas, não extensão da penalidade, atraso progressivo, penalidades simultâneas conta/IP com aplicação do maior atraso, alertas 5/5 e 10/15, cinco falhas concorrentes serializadas por advisory lock e reconciliação HMAC ativo/anterior preservando eventos e alertas. Também há cenários de sessão, CSRF, expiração absoluta, logout, encerramento de outras sessões e bloqueio/desbloqueio administrativo.

**Limites atuais:** os testes ainda não foram executados. O serviço está integrado ao login, Argon2id, atraso HTTP e registro de eventos SUCCESS; a migração foi implementada no caminho de consulta, mas ainda precisa de testes dedicados para coexistência de versões, concorrência entre pools e falhas/rollback. A auditoria de sessões e administrativa foi implementada; a rotina de retenção/limpeza e o processo operacional de rotação da chave anterior continuam pendentes.


## Progresso — ciclo de vida de sessões — 2026-11-29

Foi criado e registrado/exportado o `SessionService`. Ele gera identificadores opacos aleatórios para cookie e CSRF, persiste somente hashes SHA-256, cria sessões com 30 minutos de inatividade e 24 horas absolutas, valida e renova a expiração ociosa sem ultrapassar o limite absoluto, verifica CSRF em tempo constante, invalida a sessão atual no logout, encerra outras sessões preservando a atual e permite revogação em lote por evento de segurança.

Foram adicionados cenários de integração PostgreSQL para criação e hashes, CSRF correto/incorreto, renovação de inatividade, encerramento de outras sessões, logout e limite absoluto com revogação por expiração.

**Limites:** os testes ainda não foram executados. O serviço está conectado a endpoints HTTP, cookies, middleware de autenticação/CSRF e bloqueio administrativo. Eventos de auditoria de criação, renovação, expiração, logout, revogação e encerramento de outras sessões são gravados transacionalmente sem cookie/token/ID bruto de sessão. Rotação/anti-reuso, invalidação após futuras mudanças de credenciais e limpeza agendada permanecem pendentes.

## Integração HTTP — 2026-11-29

Os endpoints de autenticação da FEAT-003 usam `SessionService` para criar, validar, renovar, revogar e encerrar sessões. `AuthAttemptStateService` é chamado pelo `AuthService` para persistir tentativas inválidas e sucessos, com HMAC versionado de conta/IP e locks transacionais. A implementação e os testes foram adicionados, mas nenhuma suíte foi executada nesta sessão.
