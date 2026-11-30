# TASK-017 — Jornadas HTTP e interface de autenticação

- **Feature:** FEAT-003 — Autenticação, sessão e proteção contra abuso
- **Estado:** IN_PROGRESS
- **Data:** 2026-11-29
- **Requisitos relacionados:** seção 5 de `docs/02-functional-requirements.md`; ADR-0008; ADR-0013; ADR-0014; ADR-0016; ADR-0018
- **Dependências:** TASK-009, TASK-010, TASK-012, TASK-013, TASK-014, TASK-015 e TASK-016
- **Branch:** `feat/FEAT-003-authentication-session-abuse-protection`

## Objetivo

Entregar os endpoints HTTP e a interface web de cadastro, login, leitura de sessão, logout e encerramento das outras sessões, integrando persistência, Argon2id, HMAC de conta/IP, proteção progressiva, cookies, Origin e CSRF.

A verificação de e-mail e recuperação de senha permanecem desativadas/simuladas conforme decisão aprovada: não gerar tokens/links, não enviar e-mails e não alterar `emailVerifiedAt` ou senha por essas jornadas.

## Implementação

### API

- `POST /api/v1/auth/register`: cadastro público CLIENT/PROVIDER; papéis administrativos são rejeitados; duplicidade retorna conflito.
- `GET /api/v1/auth/csrf`: emite token pré-autenticação ou preserva/renova o token vinculado à sessão.
- `POST /api/v1/auth/login`: valida credenciais com Argon2id e admissão global; grava eventos SUCCESS/INVALID_CREDENTIALS; aplica penalidade e atraso aprovados; cria sessão persistida.
- `GET /api/v1/auth/me`: valida sessão, renova expiração ociosa e retorna usuário.
- `POST /api/v1/auth/logout`: valida CSRF vinculado à sessão, revoga a sessão atual e limpa cookies.
- `POST /api/v1/auth/sessions/close-others`: encerra outras sessões preservando a atual.
- `POST /api/v1/admin/accounts/:userId/block` e `/unblock`: exigem sessão ativa, CSRF vinculado à sessão e justificativa; somente ADMIN/SUPER_ADMIN podem agir sobre CLIENT/PROVIDER.
- `GET /api/v1/admin/security/alerts`: consulta paginada de alertas, somente ADMIN/SUPER_ADMIN; não retorna digest HMAC ou identificadores brutos. Cursor é validado no filtro de prioridade e usa índice PostgreSQL dedicado.
- Middleware global exige Origin exato permitido e double-submit CSRF em POST/PUT/PATCH/DELETE. Rotas autenticadas verificam também o hash CSRF persistido.
- API privada exige `X-Internal-Api-Key`; o BFF preserva Origin e CSRF originais. CORS não é habilitado no bootstrap da API.

### Frontend

- Cliente de API com `credentials: include`, caminhos same-origin `/api/*` e handshake CSRF. Route Handler Next.js encaminha para NestJS com credencial interna.
- Provider React consulta `GET /auth/me` e mantém o estado de sessão entre rotas.
- Páginas/formulários de login e cadastro CLIENT/PROVIDER.
- Página inicial exibe usuário autenticado, logout e encerramento de outras sessões.
- A interface informa que verificação de e-mail e recuperação de senha estão desativadas.

## Critérios de conclusão

- [x] Endpoints de cadastro/login/sessão/logout/encerramento implementados.
- [x] Cadastro público restrito aos papéis CLIENT/PROVIDER.
- [x] Login permite conta com `emailVerifiedAt = null`.
- [x] Login genérico para credenciais inválidas e contas inexistentes.
- [x] Hash Argon2id, registro HMAC e penalidade/atraso conectados ao fluxo de login.
- [x] Cookies de sessão/CSRF com flags aprovadas.
- [x] Origin allowlist e autenticação interna BFF/API configuráveis por ambiente.
- [x] CSRF double-submit e verificação do hash vinculado à sessão.
- [x] Cliente web, provider de sessão, páginas e formulários implementados.
- [x] Interface permite logout e encerrar outras sessões.
- [x] Endpoints administrativos de bloqueio/desbloqueio com autorização por papel, justificativa obrigatória e auditoria transacional.
- [x] Consulta paginada de alertas restrita a ADMIN/SUPER_ADMIN, sem expor digest ou identificadores brutos.
- [x] Proxy BFF same-origin com allowlist explícita de rotas/métodos, limite 1 MiB, timeout 15s, forwarding seletivo de cabeçalhos, cadeia X-Forwarded-For condicional e Set-Cookie implementado.
- [x] API exige credencial interna em todas as requisições do bootstrap.
- [ ] Testes unitários executados e aprovados.
- [ ] Testes PostgreSQL de integração executados e aprovados.
- [ ] E2E HTTP executado e aprovado.
- [ ] Build web/API, lint, typecheck e format:check executados e aprovados.
- [ ] Validação de segurança e revisão do diff concluídas.

## Testes criados

| Cenário | Tipo | Resultado | Evidência |
|---|---|---|---|
| Login de conta não verificada | Unitário | Implementado; execução pendente | `auth.service.spec.ts` |
| Endpoints administrativos exigem sessão, CSRF e justificativa | Unitário | Implementado; execução pendente | `account-admin.controller.spec.ts` |
| Consulta de alertas exige papel administrativo, pagina por prioridade e não retorna digest | Unitário/HTTP/PostgreSQL | Implementado; execução pendente | `security-alert.controller.spec.ts`; `authentication-http.integration.spec.ts` |
| ADMIN/SUPER_ADMIN bloqueiam/desbloqueiam CLIENT/PROVIDER com auditoria e revogação; papéis não autorizados e alvos administrativos são rejeitados | Integração/PostgreSQL/HTTP | Implementado; execução pendente | `authentication-persistence.integration.spec.ts`; `authentication-http.integration.spec.ts` |
| Login de conta bloqueada/desativada é negado mesmo com senha correta | Unitário | Implementado; execução pendente | `auth.service.spec.ts` |
| Transições de estado revogam sessões e não restauram sessões no desbloqueio | Integração/PostgreSQL | Implementado; execução pendente | `authentication-persistence.integration.spec.ts` |
| Conta inexistente usa Argon2 e resposta genérica | Unitário | Implementado; execução pendente | `auth.service.spec.ts` |
| Credencial inválida aplica atraso; credencial correta não | Unitário | Implementado; execução pendente | `auth.service.spec.ts` |
| Cadastro CLIENT/PROVIDER e bloqueio de papéis administrativos | Unitário | Implementado; execução pendente | `auth.controller.spec.ts` |
| Origin exato e CSRF ausente/divergente/duplicado | Unitário | Implementado; execução pendente | `auth-security.middleware.spec.ts` |
| Credencial interna obrigatória e comparação segura | Unitário | Implementado; execução pendente | `internal-api-auth.middleware.spec.ts` |
| BFF encaminha apenas cabeçalhos permitidos, cookies, Origin, CSRF e cadeia de IP | Unitário | Implementado; execução pendente | `api-proxy.spec.ts` |
| API rejeita chamadas sem credencial interna | Integração HTTP | Implementado; execução pendente | `authentication-http.integration.spec.ts` |
| Cliente web executa handshake CSRF e envia cookies/headers | Unitário | Implementado; execução pendente | `auth-client.spec.ts` |
| Cadastro, login, sessão atual, logout e cookies via HTTP | E2E/PostgreSQL | Implementado; execução pendente | `authentication-http.integration.spec.ts` |
| CSRF vinculado à sessão impede token forjado | E2E/PostgreSQL | Implementado; execução pendente | `authentication-http.integration.spec.ts` |
| Encerrar outras sessões mantém a sessão atual | E2E/PostgreSQL | Implementado; execução pendente | `authentication-http.integration.spec.ts` |
| Persistência de sucessos/falhas e login durante penalidade | Integração/PostgreSQL | Implementado; execução pendente | `authentication-persistence.integration.spec.ts` |

## Limitações e pendências

- Nenhum teste foi executado nesta sessão por ausência do runtime do workspace; resultados permanecem pendentes.
- O BFF e a autenticação interna da API estão implementados conforme ADR-0011. A rede privada/segmentação de acesso à API precisa ser validada no ambiente de implantação.
- O estado de conta, autorização ADMIN/SUPER_ADMIN, bloqueio/desbloqueio de CLIENT/PROVIDER e auditoria transacional estão implementados; a validação automatizada ainda aguarda execução.
- A rotina de retenção/limpeza da auditoria, rotação/anti-reuso de sessão, invalidação após mudança de senha/e-mail e testes de carga continuam pendentes.
- A interface atual cobre a jornada inicial de autenticação; autorização/guards de operações de domínio devem ser integrados conforme os módulos protegidos forem implementados.
- Não existem endpoints reais de verificação de e-mail ou recuperação de senha.

## Evidências

Implementação na branch `feat/FEAT-003-authentication-session-abuse-protection`. A PR da FEAT-003 será aberta somente após a Feature completa, validação local/CI e revisão integral.
