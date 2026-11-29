# TASK-012 — Admissão global de verificações Argon2id

- **Estado:** IN_REVIEW
- **Feature:** FEAT-003 — Autenticação, sessão e proteção contra abuso
- **Base inicial:** e6e3a7c0193e1d63a9535e2e786e966fb30c0eca
- **Integração:** PR #14 e correção PR #15; merge final `56dd2d54f1f7e3bf80b09b930d4326c869d73da7`
- **Branch:** feat/TASK-012-global-argon2-admission
- **Decisões:** ADR-0012, ADR-0013, ADR-0016 e ADR-0017

## Objetivo

Aplicar o limite aprovado de quatro verificações Argon2id simultâneas, oito requisições aguardando admissão e espera máxima de dois segundos, globalmente entre todas as instâncias da API.

## Escopo implementado na branch

- Serviço Argon2AdmissionService usando locks consultivos de sessão PostgreSQL para quatro slots globais de execução e oito slots globais de espera.
- Recusa genérica quando não há slot de espera ou quando o prazo de admissão expira.
- Liberação dos locks em finally; o PostgreSQL libera locks de sessão quando a conexão é encerrada.
- Pool dedicado limitado a doze conexões verificadas por processo e fail-closed em erros de persistência/coordenação.
- Integração do gate ao método de verificação de senha de PasswordHasherService.
- Testes unitários para admissão imediata, saturação, liberação após falha e encerramento do pool.

## Fora do escopo

- Implementação do login/endpoint de autenticação.
- Atraso progressivo do ADR-0016 e limite de respostas aguardando esse atraso.
- Contadores progressivos, HMAC, alertas, cadastro, recuperação e sessões.
- Política de admissão para hashing de cadastro, verificação de e-mail ou recuperação.
- Teste de carga e calibração de produção.

## Arquivos alterados

- apps/api/src/auth/argon2-admission.service.ts
- apps/api/src/auth/argon2-admission.service.spec.ts
- apps/api/src/auth/password-hasher.service.ts
- apps/api/src/auth/password-hasher.service.spec.ts
- apps/api/src/app.module.ts
- docs/adr/0017-global-argon2id-admission.md
- docs/adr/README.md
- docs/implementation/TASK-012-global-argon2-admission.md
- docs/implementation/FEAT-003-authentication-and-progressive-throttling.md
- docs/implementation/README.md
- docs/10-security.md
- docs/04-architecture.md
- README.md

## Validação

- Inspeção remota do diff: realizada; sem arquivos fora do escopo ou segredos identificados.
- CI da PR no SHA `8a23b34b2e32fbbc3181ce271a7962ea5662f612`: REPROVADO na etapa `format:check`, apontando somente `argon2-admission.service.spec.ts`; demais etapas ficaram skipped. Formatação corrigida na branch.
- CI do SHA atual: aguardando execução. Lint, typecheck, testes e build ainda não possuem resultado aprovado para o SHA final.
- Teste de concorrência real com PostgreSQL: BLOQUEADO até execução em ambiente com banco.
- Teste de carga no runtime oficial: BLOQUEADO, obrigatório antes de produção.
- Execução #46306892186: REPROVADA nos testes (37 aprovados, 1 falhou); correção do mock registrada na branch de follow-up.

## Critérios de aceite

- [ ] No máximo quatro operações Argon2id verificadoras simultâneas entre réplicas.
- [ ] No máximo oito requisições aguardando admissão global.
- [ ] Espera máxima de dois segundos.
- [ ] Saturação/erro do PostgreSQL falha de forma fechada e genérica.
- [ ] Locks são liberados após sucesso, erro e encerramento da conexão.
- [ ] Testes, CI e revisão do diff aprovados.

## Histórico

- 2026-11-29: responsável aprovou a topologia global coordenada por PostgreSQL (opção 1).
- 2026-11-29: PR #14 integrada pelo commit `c0844e61c4124326d1e898a9cd2a02b34c632c00`. A CI da PR e da main falhou no typecheck porque `query_timeout` não existe no tipo QueryConfig da versão instalada de pg; formatação e lint passaram.
- 2026-11-29: correção do timeout baseada em `statement_timeout` do PostgreSQL preparada na branch `fix/TASK-012-post-merge-typecheck`. A primeira CI da correção aprovou formatação, lint e typecheck, mas falhou em um teste unitário porque o mock não distinguia a consulta `set_config` das tentativas de lock. O mock foi corrigido; CI #167 da PR #15 passou.
- O teste de concorrência real e o teste de carga continuam pendentes.
