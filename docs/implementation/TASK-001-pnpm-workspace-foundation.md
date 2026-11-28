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
- Lockfile, cuja geração e validação exigem execução do pnpm.
- Workflow CI, que depende dos scripts e lockfile reais conforme `docs/08-testing-and-ci.md`.

## Critérios de conclusão

- [x] Manifesto raiz criado com pnpm 12.18.0 e Node.js 26.13.1.
- [x] Workspace declara `apps/*` e `packages/*`, sem criar pacote compartilhado prematuramente.
- [x] Arquivo `.node-version` criado.
- [x] `.gitignore` cobre dependências, builds, ambientes locais e artefatos de teste.
- [ ] Lockfile gerado pelo pnpm 12.18.0 e instalação frozen validada.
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
| Conferência de conteúdo dos manifests | Revisão | Aprovado | Arquivos relidos na branch após gravação |
| Geração de lockfile com pnpm 12.18.0 | Integração | Bloqueado | Não há runtime pnpm disponível neste ambiente |
| Instalação com lockfile frozen | Integração | Bloqueado | Depende da geração e execução local/CI |

## Qualidade e documentação

- [ ] Formatação, lint, typecheck e build pertinentes verificados.
- [x] Registros da Feature e Task criados.
- [x] README e guia de ambiente atualizados para refletir o estado real do workspace; comandos de execução permanecem pendentes.
- [x] Pendências e limitações registradas.

## Evidências

- Base atual: `main`; alterações iniciais incorporadas pela PR #4.
- Bloqueio: o ambiente de execução disponibiliza Node.js 22.16.0, não o Node.js 26.13.1 aprovado, e não consegue acessar o registry npm para obter pnpm 12.18.0.
- A geração do lockfile e a instalação frozen exigem execução com a versão aprovada; nenhum teste é declarado aprovado.
