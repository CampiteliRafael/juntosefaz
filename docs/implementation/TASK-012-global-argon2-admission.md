# TASK-012 — Admissão global de verificações Argon2id

- **Estado:** IN_REVIEW
- **Feature:** FEAT-003 — Autenticação, sessão e proteção contra abuso
- **Base da implementação:** e6e3a7c0193e1d63a9535e2e786e966fb30c0eca
- **Branch de implementação:** feat/TASK-012-global-argon2-admission
- **Branches de correção:** fix/TASK-012-post-merge-typecheck; fix/TASK-012-final-prettier
- **Decisões:** ADR-0012, ADR-0013, ADR-0016 e ADR-0017

## Objetivo

Aplicar o limite aprovado de quatro verificações Argon2id simultâneas, oito requisições aguardando admissão e espera máxima de dois segundos, globalmente entre todas as instâncias da API.

## Escopo implementado

- Serviço Argon2AdmissionService usando locks consultivos de sessão PostgreSQL para quatro slots globais de execução e oito slots globais de espera.
- Recusa genérica quando não há slot de espera ou quando o prazo de admissão expira.
- Liberação dos locks em finally; o PostgreSQL libera locks de sessão quando a conexão é encerrada.
- Pool dedicado limitado a doze conexões verificadas por processo e fail-closed em erros de persistência/coordenação.
- Integração do gate ao método de verificação de senha de PasswordHasherService.
- Testes unitários para admissão imediata, fila, saturação, liberação após falha e encerramento do pool.

## Correção de compatibilidade TypeScript

A validação local informada pelo responsável encontrou incompatibilidade na chamada PoolClient.query:

- O objeto QueryConfig não aceita query_timeout na versão instalada de @types/pg.
- A forma de chamada por objeto também não produzia a tipagem esperada de QueryResult, causando erro ao acessar result.rows.

A correção substitui a chamada por objeto pela sobrecarga tipada client.query<{ locked: boolean }>(sql, values). O timeout por consulta passa a ser aplicado por Promise.race; se excedido, o fluxo falha de forma fechada e descarta a conexão para interromper a consulta pendente. A mesma proteção é aplicada à liberação dos locks. O limite de espera da fila permanece em dois segundos.

Foi acrescentada asserção de regressão para garantir que a consulta seja chamada pela sobrecarga SQL + parâmetros, mantendo os valores parametrizados.

## Fora do escopo

- Implementação do login/endpoint de autenticação.
- Atraso progressivo do ADR-0016 e limite de respostas aguardando esse atraso.
- Contadores progressivos, HMAC, alertas, cadastro, recuperação e sessões.
- Política de admissão para hashing de novas senhas, verificação de e-mail ou recuperação.
- Teste de carga e calibração de produção.

## Arquivos alterados

- apps/api/src/auth/argon2-admission.service.ts
- apps/api/src/auth/argon2-admission.service.spec.ts
- docs/implementation/TASK-012-global-argon2-admission.md

## Validação

- Inspeção remota do código e das dependências: realizada.
- Typecheck local pelo responsável: REPROVADO antes da correção, com erros TS2769 e TS2339 relatados nesta tarefa.
- CI #167 da PR #15, SHA `4c0003e435c96fbfc78e6d4862d29981d90f62c1`: APROVADO — instalação frozen, migrations, geração Prisma, formatação, lint, typecheck, 38 testes em 10 arquivos e build. [Execução](https://github.com/CampiteliRafael/juntosefaz/actions/runs/46307018482).
- CI #171 da PR #15, SHA `b29693a536f811f9a451ceae505ab9a0dae487ca`: APROVADO. [Execução](https://github.com/CampiteliRafael/juntosefaz/actions/runs/46307138695).
- PR #15 integrada pelo commit `56dd2d54f1f7e3bf80b09b930d4326c869d73da7`; CI da main #46307177812 APROVADA.
- PR #16 integrada pelo commit `42fb6151ec880c6bc4d89eca33b8bc44e2343814`; CI da main #46307283369 REPROVADA em `format:check`, apontando `argon2-admission.service.ts`. Ajuste de formatação preparado na branch `fix/TASK-012-final-prettier`; CI ainda pendente.
- Teste de concorrência real com PostgreSQL: BLOQUEADO até execução em ambiente com banco.
- Teste de carga no runtime oficial: BLOQUEADO, obrigatório antes de produção.
- Execução #46306892186: REPROVADA nos testes (37 aprovados, 1 falhou); correção do mock registrada na branch de follow-up.

## Critérios de aceite

- [ ] No máximo quatro operações Argon2id verificadoras simultâneas entre réplicas.
- [ ] No máximo oito requisições aguardando admissão global.
- [ ] Espera máxima de dois segundos.
- [ ] Saturação/erro do PostgreSQL falha de forma fechada e genérica.
- [ ] Locks são liberados após sucesso, erro e encerramento da conexão.
- [ ] Typecheck, testes, build, CI e revisão do diff aprovados.

## Histórico

- 2026-11-29: responsável aprovou a topologia global coordenada por PostgreSQL (opção 1).
- 2026-11-29: PR #14 integrada pelo commit `c0844e61c4124326d1e898a9cd2a02b34c632c00`. A CI da PR e da main falhou no typecheck porque `query_timeout` não existe no tipo QueryConfig da versão instalada de pg; formatação e lint passaram.
- 2026-11-29: correção do timeout e tratamento de encerramento de consulta preparados nas PRs #15 e #16. PR #15 integrada em `56dd2d54f1f7e3bf80b09b930d4326c869d73da7`; PR #16 integrada em `42fb6151ec880c6bc4d89eca33b8bc44e2343814`. CI #167 e #171 da PR #15 passaram; a CI pós-merge da PR #16 falhou somente em formatação, agora corrigida na branch `fix/TASK-012-final-prettier`.
- O teste de concorrência real e o teste de carga continuam pendentes.
