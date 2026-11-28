# TASK-001 — Fundação do workspace pnpm

- **Feature:** FEAT-001
- **Estado:** BLOCKED
- **Data:** 2026-11-28
- **Requisitos relacionados:** preparação técnica; DEC-005 / ADR-0007
- **Dependências:** pnpm workspaces e versões-base aprovadas

## Objetivo e escopo

Criar a configuração mínima da raiz do monorepo, fixando o gerenciador de pacotes e o runtime Node.js, definindo os diretórios de workspace e ignorando artefatos locais.

Incluído:
- Manifesto raiz privado com versão do pnpm e faixa de Node.js.
- Definição dos globs de workspace para aplicações e pacotes.
- Arquivo de versão Node.js.
- Regras básicas de `.gitignore`.

Fora do escopo:
- Manifests das aplicações Next.js e NestJS.
- Ferramentas de qualidade e scripts de aplicação, que dependem da configuração efetiva dos projetos.
- A geração inicial do lockfile foi realizada e o arquivo está versionado; a validação da instalação frozen permanece nesta Task.
- Workflow CI, que depende dos scripts e lockfile reais conforme `docs/08-testing-and-ci.md`.

## Critérios de conclusão

- [x] Manifesto raiz criado com pnpm 12.18.0 e Node.js 26.13.1.
- [x] Workspace declara `apps/*` e `packages/*`, sem criar pacote compartilhado prematuramente.
- [x] Arquivo `.node-version` criado.
- [x] `.gitignore` cobre dependências, builds, ambientes locais e artefatos de teste.
- [x] Lockfile `pnpm-lock.yaml` versionado na `main` (commit `796dec7`).
- [ ] Instalação frozen validada com `pnpm install --frozen-lockfile`.
- [x] Arquivos relidos no GitHub após gravação.
- [ ] Verificações executáveis registradas com evidência.

## Implementação

Arquivos previstos nesta Task:
- `package.json`
- `pnpm-workspace.yaml`
- `.node-version`
- `.gitignore`

## Testes da Task

| Cenário | Tipo | Resultado | Evidência |
|---|---|---|---|
| Conferência de conteúdo dos manifests | Revisão | Aprovado | Arquivos relidos na main após gravação |
| Lockfile versionado | Revisão | Aprovado | `pnpm-lock.yaml` presente na `main`, commit `796dec7`; o lockfile declara pnpm 12.18.0 |
| Instalação com lockfile frozen | Integração | Pendente | Ainda não há evidência de execução de `pnpm install --frozen-lockfile` |

## Qualidade e documentação

- [x] Formatação, lint, typecheck e build pertinentes verificados localmente (TASK-004); instalação frozen permanece pendente.
- [x] Registros da Feature e Task criados.
- [x] README e guia de ambiente atualizados para refletir o estado real do workspace e os comandos já verificados.
- [x] Pendências e limitações registradas.

## Evidências

- Base atual: `main`; alterações iniciais incorporadas pela PR #4.
- O lockfile foi incluído na `main` pelo commit `796dec7` e registra a dependência de pnpm 12.18.0.
- A instalação frozen ainda não foi comprovada. TASK-001 permanece `BLOCKED` até executar `pnpm install --frozen-lockfile` com o runtime aprovado e registrar o resultado.
