# FEAT-003 — Autenticação, sessão e proteção contra abuso

- **Estado:** IN_PROGRESS
- **Data:** 2026-11-29
- **Requisitos/regras:** seção 5 de [Requisitos Funcionais](../02-functional-requirements.md); ADR-0008; ADR-0012; ADR-0013; ADR-0014; ADR-0016; ADR-0017; ADR-0018
- **Tasks:** [TASK-009 — Serviço de hash de senhas Argon2id](./TASK-009-password-hashing-argon2id.md) — DONE; [TASK-010 — Persistência de contas e perfis de usuário](./TASK-010-user-profile-persistence.md) — DONE; [TASK-011 — Ciclo de vida do token de verificação de e-mail](./TASK-011-email-verification-token-lifecycle.md) — DONE; [TASK-012 — Admissão global de verificações Argon2id](./TASK-012-global-argon2-admission.md) — DONE; [TASK-013 — Derivação HMAC versionada para identificadores de autenticação](./TASK-013-versioned-auth-hmac-identifiers.md) — IN_PROGRESS; [TASK-014 — Capacidade limitada para atraso progressivo de respostas de login](./TASK-014-bounded-progressive-login-response-delay.md) — IN_PROGRESS; [TASK-015 — Resolução segura do IP do cliente atrás de proxies confiáveis](./TASK-015-trusted-proxy-client-ip-resolution.md) — IN_PROGRESS; [TASK-016 — Modelagem e persistência de sessões e proteção contra abuso](./TASK-016-authentication-session-abuse-persistence.md) — IN_PROGRESS; [TASK-017 — Jornadas HTTP e interface de autenticação](./TASK-017-authentication-http-and-web-flows.md) — IN_PROGRESS
- **Dependências:** fundação de persistência PostgreSQL/Prisma (FEAT-002); implementação e validação dos parâmetros de segurança aprovados

## Objetivo e escopo

Implementar cadastro, autenticação por e-mail e senha, sessões persistidas, autorização e proteção contra abuso. Verificação de e-mail e recuperação de senha ficam desativadas e somente simuladas nesta entrega: sem envio, links/tokens disponibilizados ou alteração real do estado da conta/senha.

A Feature foi iniciada pela implementação isolada do serviço Argon2id. A TASK-009 foi concluída e integrada à `main` pelo commit `874ccb2d4c45e0317fb11a67524d4d998966d3b7`; a CI #121 da `main` passou. A Task validou instalação frozen, 9 testes Argon2id e build no runtime oficial. Desde esse marco, a branch FEAT-003 recebeu implementação parcial da persistência de tentativas/alertas, sessão, cadastro/login/logout, Origin/CSRF e interface web. A cobertura e os critérios continuam IN_PROGRESS; os testes ainda não foram executados e os itens pendentes permanecem listados abaixo.

## Implementação em andamento

A TASK-012 foi concluída e integrada à `main` pelas PRs #14–#19. O gate global usa locks consultivos de sessão PostgreSQL para quatro slots de execução e oito slots de espera, com espera máxima de dois segundos e comportamento fail-closed. A PR #18 validou concorrência entre quatro instâncias/pools independentes, ocupação dos oito slots, rejeição da 13ª requisição e timeout; CI #185 passou com 40 testes em 11 arquivos. A PR #19 ampliou a regressão para falhas de conexão/consulta e liberação de locks; CI #189 passou. A CI da main #190, no SHA `6594e29e48325501f59d6a28538afe3bd983ecf0`, também passou. O responsável confirmou `pnpm check` local aprovado após atualizar o projeto. Teste de carga e calibração no runtime oficial permanecem pendentes antes de produção. Desde o marco da TASK-012, esta branch passou a incluir as jornadas HTTP de cadastro/login/sessão/logout, proteção progressiva, BFF e bloqueio administrativo; os testes desta branch ainda não foram executados.

## Decisões aprovadas relevantes

- Autenticação por e-mail e senha; hash de senha Argon2id no backend.
- Sessão persistida no PostgreSQL, cookie HttpOnly, SameSite=Lax, Path=/, sem Domain; Secure em HTTPS/produção.
- Sessão com 30 minutos de inatividade e duração absoluta de 24 horas.
- Bloqueio administrativo impede autenticação e revoga todas as sessões, conforme ADR-0014.
- Penalidade automática progressiva por falhas inválidas conforme ADR-0013:
  - contadores independentes por chave de conta e IP, avaliados em conjunto;
  - janela móvel de 15 minutos;
  - limiares/durações: 5/1 min, 7/5 min, 10/15 min, 12/30 min, 15/60 min e, nos ciclos seguintes, 15/120 min;
  - progressão reinicia após 24 horas sem falhas; login bem-sucedido não reinicia;
  - falhas durante penalidade não prolongam nem avançam a penalidade ativa;
  - alternativa B: credenciais corretas continuam elegíveis à autenticação durante penalidade automática, desde que não exista restrição independente.
- Alertas de 5 falhas em 5 minutos e 10 falhas em 15 minutos permanecem separados dos limiares de penalidade.
- A proposta do ADR-0016 prevê atraso progressivo somente após confirmar senha inválida durante penalidade automática; credenciais válidas não recebem esse atraso. O estado de cadência é independente da progressão de penalidade do ADR-0013 e não altera seu prazo.
- Os parâmetros de atraso foram aprovados em 2026-11-29 e registrados nos ADRs 0013/0016. A ADR-0016 está `Accepted`; a TASK-014 implementa o mecanismo limitado de espera e cancelamento, integrado ao login. Testes ainda não executados.

## Critérios de aceite

- [ ] Cadastro, login e logout implementados conforme requisitos e ADRs.
- [ ] Contas com `emailVerifiedAt = null` podem autenticar e utilizar normalmente as funcionalidades autorizadas ao seu papel, sem gate de verificação de e-mail.
- [ ] Verificação de e-mail e recuperação de senha exibidas apenas como simulações desativadas, sem gerar/disponibilizar tokens, links, enviar mensagens ou alterar estado real.
- [ ] Nenhuma rota, guard, policy ou serviço exige e-mail verificado para login ou uso normal da plataforma (regra implementada; validação integrada pendente).
- [x] Senhas protegidas por Argon2id com parâmetros revisados e documentados (TASK-009/ADR-0012).
- [ ] Sessões persistidas, protegidas, expiradas e revogadas conforme ADR-0008/0014 (serviço e endpoints implementados; testes pendentes).
- [x] Estados administrativos ACTIVE/ADMIN_BLOCKED/DEACTIVATED impedem autenticação indevida e revogam sessões; endpoints de bloqueio/desbloqueio e auditoria transacional implementados conforme RF-7.13.
- [ ] Modelos Session, AuthAttemptState, AuthAttemptEvent e SecurityAlert adicionados por migrations; aplicação/validação PostgreSQL e testes pendentes.
- [ ] Autorização aplicada no backend para todas as operações protegidas.
- [ ] Progressão por conta e IP implementada com atualização atômica e persistência PostgreSQL (testes de limiares completos pendentes).
- [ ] Credenciais corretas autenticam durante penalidade automática, salvo restrição independente (implementado; integração pendente de execução).
- [ ] Falhas durante penalidade não prolongam o prazo ativo; reset ocorre somente após 24h sem falhas (implementado; cobertura completa pendente).
- [x] Controles de admissão/concorrência protegem o custo Argon2id sem contradizer a alternativa B (TASK-012 validada na main; teste de carga pendente).
- [ ] Atraso progressivo é aplicado somente a credenciais inválidas confirmadas durante penalidade automática, sem atrasar credenciais válidas (integrado; testes pendentes).
- [x] O atraso é assíncrono, limitado e não permite acúmulo ilimitado de requisições/respostas pendentes (32 por instância, sem fila, timeout 3s e 503).
- [ ] O estado de cadência não prolonga nem avança a penalidade do ADR-0013 e não permite enumeração de contas.
- [ ] Respostas genéricas não permitem enumeração de contas ou identificação da chave penalizada (implementado; E2E pendente).
- [x] Alertas são persistidos e consultáveis separadamente das penalidades por endpoint paginado ADMIN/SUPER_ADMIN, sem digest HMAC (testes criados; execução pendente).
- [x] Nenhum endpoint de verificação/recuperação ativo; a interface identifica as operações como simulações desativadas.
- [ ] Testes de unidade, integração, concorrência, segurança e jornada executados.
- [x] Documentação e registros de implementação atualizados; evidências de execução dos testes ainda pendentes.

## Pendências técnicas e riscos antes da implementação

- Executar testes da integração TASK-014 ao fluxo HTTP de login, incluindo desconexão/cancelamento e concorrência no adaptador HTTP. A integração está implementada; os testes ainda não foram executados.
- Validar em testes de carga os limites aprovados de 4 verificações Argon2id simultâneas, fila de admissão de 8 requisições e espera máxima de 2 segundos; avaliar impacto em credenciais válidas.
- Validar o comportamento integrado dos controles de admissão e concorrência, preservando a alternativa B e os limites iniciais aprovados.
- Executar testes E2E/segurança da resolução de IP atrás de proxies confiáveis. A configuração `TRUSTED_PROXY_CIDRS`, validação de CIDRs no startup, middleware HTTP global e consumo pelo `AuthService` estão implementados; o BFF só encaminha X-Forwarded-For com `BFF_TRUSTED_INGRESS=true`.
- O serviço `AuthRetentionService` foi conectado ao worker BullMQ, com scheduler horário idempotente, execução inicial imediata, retry exponencial, logs agregados sem PII e teste de integração Redis. A execução de CI com Redis e PostgreSQL ainda está pendente para esta alteração.
- Implementar e testar a migração HMAC atômica/concorrente e a permanência da chave anterior até não existirem registros dependentes dela (ADR-0018).
- O comportamento fail-closed em indisponibilidade do PostgreSQL foi aprovado; definir e testar timeouts/latência e limpeza dos estados antigos.
- Os limites de verificação de e-mail e recuperação de senha (3/h por conta e 10/h por IP) ficam sem endpoints consumidores enquanto os fluxos permanecerem desativados. Não criar rotas de solicitação/reenvio nesta Feature; a ativação futura exigirá aprovação.
- A modelagem física e migration de Session, AuthAttemptState, AuthAttemptEvent e SecurityAlert foram adicionadas na TASK-016; validação Prisma/PostgreSQL e testes de integração ainda estão pendentes.
- Executar testes da coordenação transacional PostgreSQL e locks ordenados já implementados para operações concorrentes de conta/IP e migração HMAC.
- Concluir auditoria de sessões e observabilidade sem registrar credenciais ou identificadores brutos desnecessários; auditoria administrativa de bloqueio/desbloqueio já implementada.
- Avaliar falsos positivos e risco de DoS contra contas e redes compartilhadas.

## Cenários de validação integrada

| Cenário | Requisito | Tipo | Resultado | Evidência |
|---|---|---|---|---|
| Progressão em cada limiar e duração (5/7/10/12/15 e ciclos 15/120) | ADR-0013 | Integração/PostgreSQL | Implementado; execução pendente | `authentication-persistence.integration.spec.ts` |
| Reinício após 24h sem falhas; login bem-sucedido não reinicia | ADR-0013 | Unitário/Integração | Implementado; cobertura/execução pendentes | `auth-attempt-state.service.ts` |
| Senha correta durante penalidade automática | ADR-0013 alternativa B | Integração/E2E | Implementado; execução pendente | `authentication-persistence.integration.spec.ts` |
| Falhas durante penalidade não estendem prazo | ADR-0013 | Unitário/Integração | Implementado; execução pendente | `authentication-persistence.integration.spec.ts` |
| Senha inválida durante penalidade recebe atraso progressivo; senha válida não recebe atraso | ADR-0016 | Integração/E2E | Implementado; execução pendente | `auth.service.spec.ts`; `authentication-persistence.integration.spec.ts` |
| Capacidade de 32 respostas, sem fila, com cancelamento | ADR-0016 | Unitário | Implementado; execução bloqueada | TASK-014; testes não executados nesta sessão |
| Atraso não bloqueia event loop nem acumula respostas pendentes sem limite | ADR-0016 | Integração/Carga | Mecanismo implementado; carga pendente | `progressive-login-delay.service.spec.ts` |
| Cadência do atraso não altera níveis ou prazo da penalidade | ADR-0013/0016 | Unitário/Integração | Implementado; teste dedicado pendente | `auth-attempt-state.service.ts` |
| Conta e IP penalizados simultaneamente; maior penalidade/atraso prevalece | ADR-0013/0016 | Integração/PostgreSQL | Implementado; execução pendente | `authentication-persistence.integration.spec.ts` |
| Todos os limiares/durações e reset após 24h | ADR-0013 | Integração/PostgreSQL | Implementado; execução pendente | `authentication-persistence.integration.spec.ts` |
| Concorrência não ultrapassa limiares | ADR-0013 | Integração | Implementado; execução pendente | `authentication-persistence.integration.spec.ts` |
| IPv4/IPv6 e proxy não confiável/confiável | ADR-0013 | Unitário | Implementado; execução bloqueada | TASK-013 e TASK-015; testes não executados |
| Respostas não permitem enumeração | ADR-0008/0013 | Integração/E2E | Parcial; execução pendente | `auth.service.spec.ts`; `authentication-http.integration.spec.ts` |
| Bloqueio/desativação impede login e revoga sessões; desbloqueio não restaura sessões antigas | ADR-0014 | Integração/PostgreSQL | Implementado; execução pendente | `account-status.service.ts`; `session.service.ts`; `authentication-persistence.integration.spec.ts` |
| Alertas separados dos bloqueios e consulta administrativa paginada sem digest | ADR-0013 | Integração/PostgreSQL/HTTP | Implementado; execução pendente | `authentication-persistence.integration.spec.ts`; `authentication-http.integration.spec.ts` |

## Verificações da Feature

- [ ] Tasks concluídas, quando criadas.
- [ ] Critérios de aceite validados no conjunto integrado.
- [ ] Testes de integração/E2E/regressão aplicáveis executados.
- [ ] Documentação revisada e atualizada.
- [ ] Limitações, riscos e itens N/A registrados.

## Evidências e pendências

- Especificação documental consolidada em 2026-11-29.
- A branch contém implementação integrada de cadastro/login, Argon2id, sessões, CSRF/Origin, proteção progressiva, BFF, credencial interna da API, estados administrativos, auditoria de bloqueio e consulta administrativa paginada de alertas. Testes foram adicionados, mas ainda não executados; migrations, Prisma validate/generate, format, lint, typecheck e builds permanecem pendentes.
- ADR-0016 aprovada (`Accepted`) após definição da capacidade de respostas em espera, timeout, saturação, cancelamento e liberação de recursos.
- Decisões técnicas aprovadas em 2026-11-29: atraso 250/500/1.000/2.000 ms (teto 2.000 ms), reinício da cadência após 15 minutos sem falhas, maior atraso entre conta/IP, capacidade de 32 respostas em atraso por instância e timeout de 3 segundos, Argon2id com concorrência 4, fila 8 e espera máxima 2 segundos, normalização IPv4/IPv6, proxy confiável, HMAC-SHA-256, retenção/limpeza e limites próprios de verificação/recuperação. Nesta branch foram implementados a normalização de IP no derivador HMAC, o middleware HTTP com allowlist explícita de proxies confiáveis e o mecanismo de capacidade/cancelamento do atraso progressivo; a persistência/migração, a cadência, o fluxo de login, a limpeza e os limites auxiliares permanecem pendentes.


## Progresso da implementação — 2026-11-29

- TASK-009 implementou o serviço Argon2id, a configuração centralizada e 9 testes unitários.
- CI #116 da PR e CI #121 da main passaram. A execução final da main, no commit `874ccb2d4c45e0317fb11a67524d4d998966d3b7`, validou instalação frozen, Prisma Client, formatação, lint, typecheck, 15 testes em 5 arquivos e build. [Execução](https://github.com/CampiteliRafael/juntosefaz/actions/runs/46277832280).
- A validação documental e a CI #118 também passaram; a PR #6 aguarda integração.
- No marco inicial da TASK-009, cadastro/login, usuários, sessões, penalidade progressiva, atraso, alertas e endpoints permaneciam fora da Task. A implementação integrada foi adicionada posteriormente na TASK-017 e nas Tasks de persistência.


## Próxima Task — TASK-010

A TASK-010 materializa User, ClientProfile e ProviderProfile no PostgreSQL e implementa criação transacional de contas/perfis, sem endpoints HTTP, sessões, tokens ou estados de bloqueio. A normalização técnica do e-mail e os limites do escopo estão registrados no próprio documento da Task.


## Progresso — TASK-010 concluída

A TASK-010 foi integrada à `main` pelo commit `5c8b3ea3af4a315106c742da676058ef334eab70`; CI #131 da main aprovada. Persistência User/ClientProfile/ProviderProfile, migração PostgreSQL, criação transacional, normalização de e-mail e testes reais de integração estão concluídos. A FEAT-003 permanece `IN_PROGRESS`.


## Próxima Task — TASK-011

A TASK-011 implementa somente o primitivo interno de ciclo de vida do token, sem endpoints ou entrega. Por decisão posterior, verificação de e-mail permanece desativada e simulada; o primitivo não será chamado por jornadas reais nem disponibilizado ao usuário.


## Continuidade após TASK-012 — 2026-11-29

A validação unitária e a CI existentes passaram, e o responsável também confirmou aprovação de `pnpm check` no clone local após integrar as PRs #14–#17. Antes de considerar a TASK-012 concluída, foi criada uma suíte de integração PostgreSQL para validar os quatro slots globais, os oito slots de espera e o timeout de admissão de dois segundos usando pools independentes. A aprovação desta suíte ficará vinculada à CI do SHA da PR correspondente. O teste de carga oficial permanece uma condição pré-produção.

A TASK-015 adicionou o resolvedor de IP atrás de proxies confiáveis e o integrou como middleware HTTP global. A API lê `TRUSTED_PROXY_CIDRS`, valida CIDRs no startup e, por padrão, não confia em proxies. O middleware popula `request.clientIp`, aplica a cadeia da direita para a esquerda, limita 10 saltos/4 KiB e rejeita cabeçalhos inválidos. O `AuthController` encaminha o IP resolvido ao `AuthService`; o BFF preserva X-Forwarded-For somente para cadeia de ingresso confiável. A TASK-014 adicionou espera assíncrona com 32 respostas pendentes, sem fila, cancelamento por AbortSignal e timeout de 3 segundos; o `AuthService` aplica atraso apenas após senha inválida confirmada durante penalidade. A TASK-013 fornece HMAC versionado para conta/IP; a TASK-016 consome candidatos ativo/anterior sob advisory locks, migra/reconcilia estados e grava eventos de falha/sucesso. Os testes unitários e PostgreSQL foram criados, mas ainda não executados. Migração concorrente entre pools, rotação operacional, retenção/limpeza e teste de carga permanecem pendentes.


## Encerramento da TASK-012 — 2026-11-29

A TASK-012 está `DONE` após integração da PR #19 e aprovação da CI #189 da PR e #190 da main, além da confirmação do responsável de que `pnpm check` local passou. A evidência e a limitação pré-produção estão registradas no [check-in da TASK-012](./TASK-012-global-argon2-admission.md). O teste de carga continua pendente antes de produção.


## Decisões técnicas complementares aprovadas — 2026-11-29

As propostas abaixo foram aprovadas pelo responsável e incorporadas aos ADRs 0013, 0014, 0016 e 0018:

- Normalização IPv4/IPv6 canônica, conversão de IPv4 mapeado, rejeição de endereços ambíguos e confiança em proxies explicitamente configurados, com cadeia limitada a 10 endereços e cabeçalho de até 4 KiB.
- Atraso progressivo com capacidade máxima de 32 respostas em espera por instância, sem fila adicional, timeout de 3 segundos, saturação genérica HTTP 503 e cancelamento/liberação imediata.
- Retenção de estado de penalidade (48h sem falha e sem penalidade ativa), eventos de autenticação (90 dias), alertas (180 dias), sessões expiradas/revogadas (30 dias), tokens usados/expirados (7 dias) e auditoria (180 dias).
- Limites independentes para solicitação/reenvio de verificação de e-mail (3/h por conta e 10/h por IP) e recuperação de senha (3/h por conta e 10/h por IP).

**Contexto histórico:** no momento em que as decisões foram registradas, esta atualização era documental. Nas etapas seguintes da mesma branch foram implementados os endpoints de autenticação, persistência de tentativas/alertas, atraso integrado ao login, resolução de IP, HMAC versionado e endpoints administrativos. A execução dos testes, migração concorrente/rotação operacional e rotinas de retenção continuam pendentes.

## Pendências técnicas remanescentes

- Definir/validar timeouts e limites de latência do PostgreSQL nos fluxos obrigatórios.
- Validar Prisma Client e migrations em PostgreSQL real; os modelos, índices, migrations e coordenação transacional já foram adicionados.
- Não implementar mecanismo local de disponibilização de links/tokens nem envio de e-mails. Verificação e recuperação são apenas simulações desativadas conforme decisão do responsável; qualquer ativação real depende de aprovação futura.
- Configurar `AUTH_ALLOWED_ORIGINS` por ambiente e validar a topologia de rede privada do BFF; nomes de cookie/cabeçalho e endpoint CSRF já foram definidos e implementados.
- Concluir auditoria de sessões e observabilidade, além da limpeza/retensão automática dos alertas e auditorias, sem registrar identificadores brutos ou segredos.
- Executar testes de carga e calibração do Argon2id/admissão em runtime representativo antes de produção.

Nenhuma pendência acima autoriza presumir comportamento não aprovado; decisões que alterem regras de negócio ou arquitetura devem ser submetidas ao responsável.


## Progresso — TASK-016: modelagem e persistência — 2026-11-29

A modelagem física foi aprovada e materializada na branch. O Prisma agora descreve Session, AuthAttemptState, AuthAttemptEvent e SecurityAlert; a migration `20261129220000_authentication_session_abuse_persistence` cria as tabelas, enums, índices, constraints e relações. A migration `20261129240000_security_alert_query_index` adiciona índice composto para paginação por prioridade/instante/ID. O modelo não persiste cookie/token CSRF original, e-mail ou IP bruto. Estados HMAC têm unicidade por tipo/versão/digest; eventos individuais sobrevivem à limpeza do estado por referência UUID opaca sem FK; alertas mantêm snapshot HMAC e retenção independente de 180 dias. Foi criada a suíte `apps/api/src/auth/authentication-persistence.integration.spec.ts` para validar constraints, unicidade, preservação de eventos e idempotência de alertas.

A TASK-016 permanece IN_PROGRESS: Prisma validate/generate, aplicação das migrations em PostgreSQL real, testes de integração e verificações de qualidade ainda não foram executados nesta sessão. Os serviços de login, sessão, contadores, penalidades, alertas e migração HMAC sob demanda já estão integrados; faltam validação automatizada, concorrência entre pools e operação de rotação/limpeza.


## Progresso — coordenação de identidades — 2026-11-29

Criado e registrado no módulo NestJS o `AuthAttemptTransactionService`, com locks consultivos transacionais por identidade HMAC e aquisição em ordem numérica determinística. Testes unitários cobrem ordenação, deduplicação, isolamento por tipo/versão e falha fechada. O coordenador está integrado aos serviços de autenticação e migração HMAC sob demanda; testes reais de concorrência PostgreSQL entre pools ainda permanecem pendentes. A suíte não foi executada nesta sessão.


## Progresso — persistência de tentativas e proteção progressiva — 2026-11-29

Foi criado `AuthAttemptStateService`, registrado no módulo NestJS. O serviço grava eventos de falhas inválidas para as identidades HMAC de conta e IP dentro de uma transação protegida por advisory locks determinísticos. Implementa contagem móvel de 15 minutos, limiares e durações de progressão aprovados, reset após 24 horas sem falhas, não extensão de penalidades ativas, alertas separados e cálculo do maior atraso entre conta/IP.

A consulta também migra/reconcilia estado da versão HMAC anterior para a ativa sob locks que incluem ambas as versões, preservando eventos, progressão, prazo de penalidade, cadência e snapshots de alertas. Foram adicionados testes de integração PostgreSQL para limiar inicial, atraso pós-penalidade e concorrência de cinco falhas simultâneas no mesmo par conta/IP.

**Não está concluído:** testes ainda não foram executados; o serviço está integrado ao login/Argon2id/atraso HTTP e registra eventos SUCCESS/INVALID_CREDENTIALS. Limpeza agendada/rotação operacional, concorrência entre pools independentes, coexistência de versões e rollback ainda precisam de testes reais.

## Progresso — serviço de sessões — 2026-11-29

Foi criado `SessionService` para persistir sessões com hashes SHA-256 do cookie e token CSRF, validar/renovar inatividade até o limite absoluto de 24 horas, validar token CSRF em tempo constante, executar logout, revogação em lote e encerramento de outras sessões preservando a atual. Foram adicionados testes de integração PostgreSQL para ciclo de vida, CSRF, logout, encerramento de outras sessões e expiração absoluta.

**Pendente:** execução dos testes, auditoria de sessões, rotação/anti-reuso e limpeza agendada. O serviço está conectado aos endpoints HTTP, cookies, middleware de autenticação/CSRF e jornadas de login/logout.

## Progresso — integração de autenticação HTTP e frontend — 2026-11-29

Foi implementada a primeira jornada HTTP de cadastro e autenticação na API NestJS, na mesma branch da FEAT-003:

- `POST /api/v1/auth/register`: cadastro público de CLIENT ou PROVIDER, validação dos campos/categorias/modalidades, conflito de e-mail duplicado e uso da persistência transacional existente. Papéis administrativos não podem ser criados publicamente. O cadastro não gera tokens nem envia e-mail; `emailVerifiedAt` permanece nulo.
- `GET /api/v1/auth/csrf`: emite token pré-autenticação ou preserva/renova token associado à sessão.
- `POST /api/v1/auth/login`: valida e-mail/senha com Argon2id e admissão global, persiste eventos SUCCESS/INVALID_CREDENTIALS e estados progressivos por conta/IP, aplica atraso somente após senha inválida durante penalidade, cria sessão persistida e define cookies.
- `GET /api/v1/auth/me`: valida e renova sessão ociosa e retorna dados públicos da conta autenticada.
- `POST /api/v1/auth/logout`: valida CSRF vinculado à sessão, revoga somente a sessão atual e limpa cookies.
- `POST /api/v1/auth/sessions/close-others`: valida a sessão/CSRF e encerra as outras sessões preservando a atual.

A API usa `AUTH_ALLOWED_ORIGINS` para allowlist de Origins exatos e middleware global que exige Origin permitido e correspondência do cookie `juntosefaz_csrf` com `X-CSRF-Token` em POST/PUT/PATCH/DELETE. Rotas autenticadas também validam o hash CSRF persistido na sessão. O navegador acessa o BFF same-origin `/api/*`; o NestJS exige `X-Internal-Api-Key` e não habilita CORS para acesso direto do browser. Cookies: `juntosefaz_session` HttpOnly e `juntosefaz_csrf` legível pelo frontend, ambos SameSite=Lax, Path=/, sem Domain e Secure em produção/HTTPS.

O middleware de IP agora alimenta o login por `request.clientIp`; o serviço de atraso recebe cancelamento associado ao fechamento da resposta HTTP. O serviço de hash Argon2id passou a usar a mesma admissão global, incluindo operações de hash de cadastro e o caminho de equalização para contas inexistentes.

Foi criado `apps/web/src/lib/auth-client.ts` com chamadas de cadastro, login, sessão atual, logout e encerramento de outras sessões, executando o handshake CSRF e usando `credentials: include`. Foram adicionados testes unitários para serviço de autenticação, controller de cadastro, middleware Origin/CSRF, cliente web e teste PostgreSQL integrado de login com conta não verificada, registro de sucesso/falha e sessão.

**Ainda não concluído:** os testes foram criados, mas não executados. Também foram criadas as páginas de login e cadastro, os formulários para CLIENT/PROVIDER, o provider de estado de autenticação persistido via `GET /auth/me`, a exibição do usuário na página inicial, logout e ação de encerrar outras sessões. A camada web inclui cliente API com handshake CSRF. Prisma validate/generate, migration PostgreSQL, testes reais, format, lint, typecheck e build precisam ser executados no runtime oficial. Limpeza agendada da auditoria, anti-reuso/rotação de sessão, integração a mudanças de senha/e-mail e testes de carga permanecem pendentes. Os endpoints de bloqueio/desbloqueio administrativo e a auditoria transacional já foram adicionados, mas aguardam execução dos testes. Não abrir PR até completar os critérios da FEAT-003.

## Checkpoint de continuidade — PR #24 — 2026-11-29

A implementação integrada foi publicada em uma PR **draft** para checkpoint e continuidade do trabalho: https://github.com/CampiteliRafael/juntosefaz/pull/24. A PR não está pronta para merge e não autoriza deploy.

- Branch: `feat/FEAT-003-authentication-session-abuse-protection`.
- SHA do checkpoint: `d92bfc5439864a66c8059d8e5f5950b72ce9f830`.
- A CI do checkpoint (run `46332719373`) aplicou migrations, gerou Prisma Client e passou por format, lint e typecheck; a etapa de testes estava em execução no momento deste registro.
- A execução anterior falhou em um teste de integração BullMQ porque `ioredis` não estava instalado como dependência explícita. A dependência foi declarada, o lockfile foi sincronizado e o import foi ajustado para o export nomeado `Redis` do pacote.
- Os testes não devem ser alterados apenas para passar. Qualquer falha deve ser investigada contra os requisitos e corrigida na implementação ou, se houver defeito demonstrável no próprio teste, corrigida preservando a verificação do comportamento de negócio.
- Permanecem pendentes a conclusão da CI, revisão do diff, execução/validação de toda a cobertura PostgreSQL/Redis/HTTP, testes de concorrência e rollback da rotação HMAC, validação da retenção/limpeza e teste de carga em runtime representativo.

Este checkpoint supersede apenas a informação histórica de que ainda não havia PR. Os estados das Tasks e critérios de aceite só devem ser marcados como concluídos após evidência de validação correspondente.
