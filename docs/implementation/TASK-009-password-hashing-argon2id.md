# TASK-009 — Serviço de hash de senhas Argon2id

- **Feature:** FEAT-003 — Autenticação, sessão e proteção contra abuso
- **Estado:** IN_PROGRESS
- **Data:** 2026-11-29
- **Requisitos relacionados:** hash de senha exclusivamente no backend; ADR-0012
- **Dependências:** pacote `argon2@0.44.0`; Node.js 26.13.1; pnpm 12.18.0

## Objetivo e escopo

Criar um serviço reutilizável na API NestJS para gerar e verificar hashes de senha com Argon2id, utilizando os parâmetros baseline aprovados no ADR-0012. O hash persistido deverá manter o formato PHC produzido pela biblioteca, incluindo algoritmo, versão, parâmetros e salt necessários à verificação.

Fora do escopo: cadastro/login, usuários, sessões, banco/migrations, bloqueio progressivo, atraso de resposta, rate limiting, controles de admissão/concorrência e endpoints HTTP.

## Critérios de conclusão

- [ ] Dependência `argon2@0.44.0` instalada e registrada no lockfile com instalação frozen validada.
- [ ] Serviço NestJS gera hashes Argon2id com memória 19 MiB (19.456 KiB), 2 iterações e paralelismo 1.
- [ ] Cada hash usa salt aleatório gerado pela biblioteca; senhas não são armazenadas em texto puro.
- [ ] Verificação retorna sucesso somente para a senha correspondente.
- [ ] Serviço identifica hashes que necessitam de recálculo por parâmetros antigos ou variante diferente de Argon2id.
- [ ] Entradas vazias são rejeitadas e erros não expõem senhas ou hashes.
- [ ] Testes unitários cobrem PHC/parâmetros, senha correta/incorreta, salt independente, needsRehash e entradas inválidas.
- [ ] Formatação, lint, typecheck, testes e build pertinentes executados.
- [ ] CI remoto aprova o commit que contém o lockfile e o código desta Task.
- [ ] Documentação e evidências atualizadas.

## Implementação

- `apps/api/src/auth/password-hash-options.ts`: centraliza os parâmetros baseline aprovados.
- `apps/api/src/auth/password-hasher.service.ts`: serviço de hash, verificação e avaliação de rehash.
- `apps/api/src/auth/password-hasher.service.spec.ts`: testes unitários de parâmetros/PHC, verificação, salt, rehash e entradas inválidas.
- `apps/api/src/app.module.ts`: registra e exporta o serviço.
- `apps/api/package.json`: declara `argon2@0.44.0`.

O código inicial foi implementado no ZIP. A validação local completa não é possível nesta sessão devido à ausência de Node.js 26.13.1, pnpm 12.18.0, conectividade ao registry e Docker. A validação será feita pela CI remota, que executa o runtime e os scripts oficiais do projeto. Essa validação só será considerada aprovada quando a execução estiver associada ao commit final com lockfile frozen e todos os jobs aplicáveis concluídos com sucesso.

## Testes da Task

| Cenário | Tipo | Resultado atual | Evidência |
|---|---|---|---|
| Hash Argon2id com parâmetros aprovados | Unitário | Pendente | Aguardando CI específica |
| Verificação de senha correta/incorreta | Unitário | Pendente | Aguardando CI específica |
| Salt aleatório por hash | Unitário | Pendente | Aguardando CI específica |
| needsRehash para parâmetros antigos/variante diferente | Unitário | Pendente | Aguardando CI específica |
| Entradas vazias | Unitário | Pendente | Aguardando CI específica |
| Formatação, lint, typecheck e build | Qualidade | Pendente | Aguardando CI específica |
| Instalação frozen | Instalação | Pendente | Aguardando lockfile gerado no runner e execução final frozen |

## Limitações do ambiente local

- Sistema: Debian 13 x86_64.
- Node disponível: 22.16.0, incompatível com o requisito do projeto (`>=26.13.1 <27`).
- pnpm 12.18.0 ausente; DNS para `registry.npmjs.org` indisponível.
- Docker/Compose ausentes.
- Não há dependências instaladas no ZIP. Não reutilizar binários Windows no Linux nem fabricar entradas de lockfile.
- Testes, typecheck, lint e build específicos da Task não foram executados localmente.

## Evidências de CI e continuidade

- Commit-base remoto confirmado: `9a07e59f7352d18d980ac6e87611b29723abe199`.
- CI baseline #110: [execução GitHub Actions](https://github.com/CampiteliRafael/juntosefaz/actions/runs/46272425076), conclusão `success`. Os passos Install dependencies (frozen), Generate Prisma Client, Check formatting, Lint, Typecheck, Test e Build passaram no HEAD anterior à inclusão da TASK-009. Portanto, essa execução valida a baseline do repositório, não esta Task.
- Uma execução específica da TASK-009 ainda precisa ocorrer depois da inclusão do lockfile e do código no PR. A Task não poderá ser marcada `DONE` usando apenas a CI baseline.
- A CI usa Node.js 26.13.1, pnpm 12.18.0 e PostgreSQL 17 no runner Ubuntu; será a fonte de validação remota para este fluxo.

## Próximos passos

1. Gerar o lockfile com pnpm 12.18.0 no runner Linux da CI.
2. Restaurar o workflow oficial com `pnpm install --frozen-lockfile`.
3. Aguardar a CI final no commit atualizado do PR.
4. Corrigir falhas no ZIP, atualizar o PR e repetir até aprovação.
5. Após CI aprovada, integrar na `main`, atualizar ZIP e registrar SHA final.


## Ajuste de instalação identificado na CI

- A execução CI #111 identificou que o pnpm 12 bloqueia scripts de build não aprovados por padrão (`ERR_PNPM_IGNORED_BUILDS`) e apontou `argon2@0.44.0`.
- O workspace passou a permitir explicitamente o script nativo somente para `argon2`, em `pnpm-workspace.yaml` (`allowBuilds.argon2: true`). A proteção global de scripts permanece ativa.
- A validação deverá confirmar que a instalação e o build nativo funcionam no runner Linux com Node.js 26.13.1.
