# Guia de Ambiente e Operação

> Status: FEAT-001 concluída. FEAT-002 em andamento: composição local do PostgreSQL adicionada em `compose.yaml` e variáveis de exemplo em `.env.example`; execução e healthcheck ainda aguardam validação. aplicações web Next.js e API NestJS criadas. Instalação local, typecheck, build e smoke test HTTP foram validados para ambas. Ferramentas centralizadas de qualidade foram validadas localmente em 2026-11-28 (format:check, lint, typecheck, test e build). Lockfile versionado e instalação frozen validados em 2026-11-28; GitHub Actions executado com sucesso (run #15, commit `0d1cc7f`); PostgreSQL, Redis e Docker Compose permanecem pendentes.

## 1. Objetivo

Documentar como preparar, configurar, executar, testar e diagnosticar a aplicação localmente e em ambientes de validação.

## 2. Organização do repositório e workspace

O repositório utiliza pnpm workspaces com a seguinte organização:
- `apps/web`: aplicação Next.js.
- `apps/api`: API NestJS (estrutura inicial criada; instalação local, typecheck, build e smoke test HTTP validados).
- `packages/shared`: opcional, somente para código compartilhado que tenha consumidores reais nos dois lados.

O workspace centraliza a instalação e a coordenação de scripts, mas cada aplicação mantém suas responsabilidades e configurações. O `pnpm-workspace.yaml` e o manifesto raiz `package.json` foram incorporados à branch `main` pela PR #4, com pnpm 12.18.0 e Node.js 26.13.1. A aplicação web foi criada com Next.js 16.4.6, React 19.x e TypeScript. A API foi estruturada com NestJS 12.6.3, CLI 12.0.15 e TypeScript 6.0.3, utilizando ESM/NodeNext e Node.js 26.13.1. A aplicação web foi instalada e validada localmente com pnpm 12.18.0: typecheck e build de produção aprovados, além de servidor de desenvolvimento iniciado com resposta `GET / 200`. A API também foi instalada no workspace e validada localmente: typecheck e build aprovados, e `GET http://localhost:3001/api/v1` retornou `service=juntosefaz-api` e `status=ok`. O lockfile raiz `pnpm-lock.yaml` está versionado. Em 2026-11-28, `pnpm install --frozen-lockfile` passou com pnpm 12.18.0, reconhecendo os 3 projetos do workspace.

## 3. Ambientes

| Ambiente | Finalidade | Dados |
|---|---|---|
| Local | Desenvolvimento individual | Dados sintéticos |
| Teste automatizado | Testes unitários, integração e E2E | Banco isolado e fixtures sintéticas |
| Staging do gateway | Validar chamadas externas simuladas | Dados fictícios; sem dinheiro real |
| Produção | Fora do escopo desta entrega | Não utilizar credenciais nem processar pagamentos reais |

## 4. Variáveis de ambiente

O projeto deverá manter um `.env.example` atualizado com nomes e descrições, sem valores secretos.

Variáveis já identificadas:
- `JUNTOS_SE_FAZ_API_TOKEN`: token Bearer de Staging, somente no backend.
- `DATABASE_URL`: URL de conexão utilizada pelo Prisma para acessar PostgreSQL. O formato exato, os escopos por aplicação e os valores locais serão definidos na configuração do projeto.
- `REDIS_URL`: URL de conexão do BullMQ com o Redis. Formato, autenticação e valores locais serão definidos na configuração da aplicação.

Não expor a URL de conexão nem o token em variáveis públicas do frontend, logs, commits ou evidências.

## 5. Docker e Docker Compose

O Compose deverá permitir iniciar os serviços necessários com um comando e manter dados persistentes apenas onde necessário. A composição deverá incluir PostgreSQL e Redis, utilizado pelo BullMQ; os demais serviços dependerão das decisões restantes.

Requisitos:
- Healthchecks para serviços que suportarem, incluindo PostgreSQL e Redis.
- Redis acessível somente pelos serviços internos que precisarem publicar ou consumir jobs; não expor a porta publicamente por padrão.
- Volumes nomeados para persistência local.
- Rede interna para comunicação entre serviços.
- Configuração por variáveis de ambiente.
- Nenhum segredo embutido na imagem ou no arquivo Compose.
- Serviços com versões controladas.
- Instruções para inicialização, parada, logs e limpeza de dados.
- Migrações executadas de forma previsível por meio do Prisma Migrate, com comandos definidos nos scripts do projeto.
- Separar o fluxo de criação de migrações durante desenvolvimento do fluxo de aplicação de migrações já versionadas em ambientes controlados.

Redis está aprovado como infraestrutura do BullMQ. A topologia e a quantidade de workers serão definidas conforme os casos de uso; não adicionar outros serviços sem requisito concreto.

## 6. Persistência e migrações

- PostgreSQL será o banco relacional da aplicação.
- Prisma ORM será utilizado como camada de acesso tipada aos dados.
- Prisma Migrate será utilizado para criar e versionar migrações.
- O schema Prisma deverá permanecer versionado no repositório.
- Migrações geradas deverão ser revisadas antes de serem aplicadas e commitadas.
- Alterações destrutivas deverão considerar dados existentes e estratégia segura de evolução.
- Constraints, índices, transações e tipos monetários deverão refletir as invariantes documentadas do domínio.
- O ambiente de testes de integração deverá utilizar banco isolado, sem dados reais.

O Docker Compose e o exemplo de variáveis foram adicionados na TASK-005. A execução local, conexão do Prisma, geração do cliente e migrações ainda não foram validadas.

## 7. Comandos operacionais

Pré-requisitos aprovados:
- Node.js 26.13.1.
- pnpm 12.18.0.

Na raiz do repositório, após a geração/atualização do lockfile e a instalação das dependências, as aplicações disponibilizam:
- `pnpm --filter @juntosefaz/web dev`: inicia o servidor de desenvolvimento.
- `pnpm --filter @juntosefaz/web typecheck`: verifica os tipos TypeScript.
- `pnpm --filter @juntosefaz/web build`: gera o build de produção.
- `pnpm --filter @juntosefaz/web start`: inicia o servidor de produção após o build.

Os comandos `dev`, `typecheck` e `build` da aplicação web foram executados localmente. Evidências registradas na TASK-002: typecheck e build concluídos sem erros; servidor de desenvolvimento pronto e rota `/` respondendo HTTP 200. A API possui os scripts abaixo, já executados localmente sem erros:

```bash
pnpm --filter @juntosefaz/api start:dev
pnpm --filter @juntosefaz/api typecheck
pnpm --filter @juntosefaz/api build
```

O endpoint `GET http://localhost:3001/api/v1` foi validado localmente (TASK-003). A instalação determinística do workspace foi validada em 2026-11-28 com `pnpm install --frozen-lockfile` (TASK-001).

### Scripts comuns de qualidade

Na raiz do workspace, foram declarados os seguintes scripts:
- pnpm format: aplica Prettier nos arquivos suportados.
- pnpm format:check: verifica formatação sem modificar arquivos.
- pnpm lint: executa ESLint nos arquivos TypeScript.
- pnpm typecheck: verifica tipos das aplicações web e API.
- pnpm test: executa a suíte Vitest.
- pnpm test:unit: alias da suíte unitária.
- pnpm build: gera os builds web e API.
- pnpm check: executa format:check, lint, typecheck, test e build em sequência.

Em 2026-11-28, os comandos `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm build` foram executados localmente sem erros. O teste Vitest inicial passou (1 arquivo, 1 teste). A instalação frozen também passou; a CI executou com sucesso no GitHub Actions (run #15, commit `0d1cc7f`).

## 8. Diagnóstico

Documentar sintomas, causas prováveis e procedimentos seguros para:
- Porta em uso.
- Serviço indisponível ou healthcheck falhando.
- Banco sem migrações.
- Prisma Client desatualizado em relação ao schema.
- Falha ao conectar com PostgreSQL ou URL de conexão inválida.
- Falha ao conectar com Redis ou URL de conexão inválida.
- Jobs acumulados, falhas de worker ou tentativas repetidas.
- Variável obrigatória ausente.
- Falha de autenticação com o Staging.
- Timeout ou limite de requisições do gateway.
- Dependências/lockfile inconsistentes.
- Testes falhando por estado residual.

Nunca resolver falhas removendo validações ou desativando testes sem registrar a razão e o impacto.

## 9. Segredos e dados

- Não versionar arquivos `.env` reais.
- Manter `.env.example` sem segredos.
- Não registrar tokens ou URLs com credenciais em logs e relatórios.
- Utilizar dados fictícios.
- Rotacionar credenciais se houver exposição.
- Não usar credenciais de produção.

## 10. Atualização

Toda mudança de runtime, dependência, serviço, variável, porta, migração ou comando deve atualizar este guia e o README no mesmo ciclo.

## 11. Decisões complementares de comunicação e configuração

As seguintes configurações foram aprovadas para orientar a implementação:

- A API NestJS não será exposta publicamente no MVP; deverá ser acessível ao Next.js pela rede interna.
- Next.js → NestJS utilizará credencial interna configurada por variável de ambiente, nunca exposta ao cliente, registrada em logs ou versionada.
- A URL interna da API e a credencial de comunicação serão configurações exclusivas do servidor.
- Timeout padrão entre BFF e API: 15 segundos.
- Limite geral de corpo das requisições: 1 MB. Uploads de anexos exigirão limites próprios definidos na implementação.
- Cookie: `HttpOnly`, `SameSite=Lax`, `Path=/`, sem `Domain`; `Secure` em produção/HTTPS e desativado somente para desenvolvimento HTTP local.
- Allowlist de `Origin` explícita por ambiente; não usar curingas.
- O BFF deverá preservar os cabeçalhos/cookies necessários ao contrato de sessão e CSRF e remover cabeçalhos hop-by-hop ou não confiáveis.
- Rate limiting geral: 100 requisições por minuto por IP; controles específicos de autenticação e tokens são independentes.
- Os links locais de verificação de e-mail e recuperação de senha deverão ser disponibilizados somente por mecanismo restrito ao ambiente de desenvolvimento, sem respostas públicas da API ou logs comuns.

Os nomes finais das variáveis, portas, topologia de rede, configuração de proxy confiável e comandos serão definidos quando a infraestrutura for criada. Nenhum serviço ou variável é considerado implementado nesta fase.
