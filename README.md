# Plataforma de Contratação de Serviços

Aplicação Full Stack desenvolvida como solução para um desafio técnico de Desenvolvedor Full Stack Júnior.

 > **Status:** FEAT-001 concluída. FEAT-003 em andamento; TASK-009 Argon2id concluída e validada pela CI #121; TASK-010 (persistência de contas/perfis) concluída, integrada à main e validada pela CI #131. FEAT-002 (fundação da persistência) em andamento; TASK-005 concluída com PostgreSQL local, healthcheck e persistência do volume validados em 2026-11-28. Na TASK-006, integração do Prisma 7.10.1 concluída: schema validado, Client gerado, lifecycle NestJS coberto por testes unitários e verificações de qualidade aprovadas. A TASK-007 implementou a verificação técnica HTTP e o teste de integração; a TASK-008 está em andamento para executar essa integração com PostgreSQL dedicado na CI e documentar a operação de migrações. As aplicações web Next.js e API NestJS foram instaladas e validadas localmente (typecheck, build e smoke tests HTTP). Prettier, ESLint, Vitest e scripts centralizados foram configurados e validados localmente em 2026-11-28 (formatação, lint, typecheck, teste unitário e builds). O lockfile está versionado e a instalação frozen foi validada em 2026-11-28 com pnpm 12.18.0; o workflow de CI foi executado com sucesso no GitHub Actions em 2026-11-28 (run #15, commit `0d1cc7f`), incluindo instalação frozen, formatação, lint, typecheck, testes e builds.

## 1. Visão do produto

A plataforma conecta clientes e prestadores de serviços. Clientes publicam solicitações; prestadores enviam propostas com preço e prazo; o cliente aceita uma proposta e acompanha a execução e os pagamentos.

O pagamento de cada contratação é dividido em duas etapas independentes:
- **INITIAL:** 50% do valor contratado, após o aceite da proposta.
- **FINAL:** 50% restantes, após a conclusão do serviço.

O produto não implementa carteira digital, custódia, divisão automática de valores ou repasse financeiro ao prestador.

## 2. Gateway de pagamento

O gateway escolhido é o **Juntos Se Faz Gateway**, API v1, exclusivamente no ambiente Staging.

- Documentação: https://www.juntosefaz.com.br/gateway/docs
- Base URL: `https://www.juntosefaz.com.br/gateway/api/v1`
- Autenticação: Bearer Token no backend.
- Variável prevista: `JUNTOS_SE_FAZ_API_TOKEN`.

**Limitação importante:** o Staging documenta operações simuladas, sem persistência e sem movimentação financeira. Respostas de aprovação são resultados demonstrativos, não confirmação de recebimento real. A aplicação manterá seu próprio histórico.

Nunca adicione o token real ao repositório. Configure-o localmente no backend e mantenha somente placeholders no `.env.example`.

## 3. Escopo do MVP

O MVP contempla a jornada central completa:
- Cadastro, autenticação e permissões.
- Perfis de cliente e prestador.
- Solicitações e propostas.
- Contratação e execução do serviço.
- Pagamentos em duas etapas no Staging, com tentativas e histórico local.
- Cancelamentos, ocorrências e processos administrativos previstos nos requisitos.
- Notificações internas e suas políticas de ciclo de vida.
- Auditoria, validação, segurança e tratamento de erros.
- Testes automatizados, Docker/Compose e documentação da API.

Avaliações, chat em tempo real, aplicativos móveis nativos, carteira, custódia e repasses automáticos ficam fora do MVP.

## 4. Desenvolvimento local

O PostgreSQL local é definido em `compose.yaml`. Copie `.env.example` para `.env`, substitua `POSTGRES_PASSWORD` por uma senha local própria e execute `docker compose up -d postgres`. Consulte [Ambiente e Operação](docs/09-environment-and-operations.md) para os comandos de status, logs e parada. O serviço publica a porta somente em `127.0.0.1` e utiliza volume nomeado. Em 2026-11-28, a composição foi validada com `docker compose config`; o serviço `postgres:17-alpine` iniciou saudável em `127.0.0.1:5433`. Um registro temporário sobreviveu tanto a `docker compose restart postgres` quanto a `docker compose down` seguido de `docker compose up -d postgres`, confirmando a persistência do volume nomeado. A tabela temporária de validação foi removida.

### Fluxo de implementação assistida por IA

Quando o trabalho for conduzido por meio de um ZIP local, o pacote será mantido durante todo o projeto e atualizado a cada etapa relevante. A implementação e a validação inicial ocorrerão em Linux, com as versões oficiais de Node.js e pnpm e, quando disponível, Docker/Compose. Se o runtime ou a infraestrutura local estiverem indisponíveis, a CI remota poderá validar somente as verificações que executar no commit final, com workflow oficial e instalação frozen. Somente o diff validado será promovido para uma cópia Git limpa e enviado ao GitHub; depois da publicação, o commit e o CI remoto serão conferidos. O ZIP final deverá corresponder ao conteúdo publicado e não poderá conter `.env`, segredos, dependências instaladas ou metadados Git. O procedimento completo está em [Diretrizes de Desenvolvimento, seção 4.5](docs/11-development-guidelines.md#45-fluxo-de-implementacao-local-em-zip-e-publicacao-remota).

## 5. Documentação do projeto

| Documento | Conteúdo |
|---|---|
| [Definição do Produto](docs/01-product-definition.md) | Visão, jornada, escopo e critérios de sucesso |
| [Requisitos Funcionais](docs/02-functional-requirements.md) | Regras, atores, permissões e comportamentos |
| [Guia de Implementação e Check-in](docs/03-implementation-and-documentation-guide.md) | Processo, checklist e registro de entregas |
| [Arquitetura](docs/04-architecture.md) | Módulos, responsabilidades, fluxos e fronteiras |
| [Design System](docs/05-design-system.md) | Princípios visuais, tokens, componentes e acessibilidade |
| [Padrões da API](docs/06-api-guidelines.md) | Contratos HTTP, validação, erros e autorização |
| [Modelo de Dados](docs/07-data-model.md) | Entidades, relacionamentos e integridade |
| [Testes e CI](docs/08-testing-and-ci.md) | Estratégia de testes, regressão e GitHub Actions |
| [Ambiente e Operação](docs/09-environment-and-operations.md) | Variáveis, Docker, execução e troubleshooting |
| [Segurança](docs/10-security.md) | Controles de segurança e privacidade |
| [ADRs](docs/adr/README.md) | Histórico das decisões arquiteturais |
| [Check-ins](docs/implementation/README.md) | Modelo de registro de implementação |

Os documentos identificam explicitamente o que já foi decidido e o que depende da implementação. Alterações de código que possam afetar regras de negócio exigem comunicação prévia e aprovação explícita; consulte as [Diretrizes de Desenvolvimento](docs/11-development-guidelines.md).

## 6. Tecnologias

Foram aprovados:
- **Linguagem:** TypeScript no frontend e no backend.
- **Frontend:** Next.js (baseado em React).
- **Backend/API:** NestJS 12.6.3 (TypeScript 6.0.3).
- **Banco de dados:** PostgreSQL.
- **ORM e migrações:** Prisma ORM e Prisma Migrate.
- **Filas:** BullMQ com Redis.
- **Sessões:** persistidas no PostgreSQL.

Também foi aprovada a organização em monorepo com pnpm workspaces: `apps/web` para Next.js e `apps/api` para NestJS. O navegador se comunicará com a API por um BFF/Proxy no Next.js, que encaminhará as requisições ao NestJS sem duplicar regras de negócio; o NestJS continuará sendo a autoridade para autenticação, autorização e execução dos casos de uso. Os detalhes de encaminhamento de cookies, CSRF, cabeçalhos e topologia serão definidos na implementação (ADR-0011). O diretório `packages/shared` será criado somente se houver código compartilhado justificado. A estratégia geral de autenticação foi aprovada: cadastro/login por e-mail e senha, senhas armazenadas com hash Argon2id no backend, sessão por cookie HttpOnly/Secure/SameSite, interfaces no Next.js e validação de sessão/autorização no NestJS. A verificação de e-mail e a recuperação de senha fazem parte do MVP por mecanismos locais/simulados; a integração com serviço real de envio de e-mails fica desativada e fora do MVP, como evolução futura. A autenticação também contará com limitação de tentativas e bloqueio temporário progressivo, sem bloqueio permanente automático por tentativas; limites e durações serão definidos na especificação técnica. A política de sessões também define logout somente da sessão atual, revogação de todas as sessões após mudanças relevantes de credenciais ou estado da conta, e opção para encerrar as outras sessões manualmente; os detalhes estão no ADR-0014. A biblioteca `argon2@0.44.0` e o baseline Argon2id de 19 MiB (19.456 KiB), 2 iterações e paralelismo 1 foram aprovados no ADR-0012 e implementados na TASK-009; instalação frozen, testes e build passaram na CI #121 da main. A medição de custo e os controles de admissão/concorrência ainda precisam ser realizados. Os registros de sessão serão persistidos no PostgreSQL, com expiração após 30 minutos de inatividade e duração máxima absoluta de 24 horas desde a criação. A proteção CSRF aprovada utiliza token associado à sessão, enviado pelo frontend em cabeçalho próprio nas requisições mutáveis, e validação de Origin no backend. Os detalhes de transporte do token, política para requisições sem Origin e lista final de origens ainda serão definidos na implementação. Para processamento assíncrono, foram aprovados BullMQ e Redis; Redis será utilizado pelas filas, não como armazenamento de sessões. Consulte os [ADRs](docs/adr/README.md). A aplicação ainda não possui funcionalidades de produto implementadas. A FEAT-003 foi iniciada pela TASK-009, que implementa o serviço de hash Argon2id; a Task foi concluída e integrada à main após aprovação da CI #121, sem que cadastro, login, sessões ou bloqueios sejam considerados implementados.

## 6.1. Decisões complementares de segurança e API (2026-11-28)

As decisões abaixo complementam e prevalecem sobre menções anteriores a detalhes ainda pendentes nos documentos relacionados:

- Cookie de sessão: `HttpOnly`, `SameSite=Lax`, `Path=/`, sem atributo `Domain`; `Secure` em ambientes HTTPS/produção e desativado somente no desenvolvimento HTTP local. O backend aplica 30 minutos de inatividade e limite absoluto de 24 horas.
- Tokens locais: verificação de e-mail com validade de 24 horas; recuperação de senha com validade de 30 minutos. Ambos são de uso único, invalidados após uso; emitir novo token invalida o anterior do mesmo fluxo. Persistir somente representação protegida do token.
- Links de verificação/recuperação: disponibilização restrita ao mecanismo local de desenvolvimento; não incluir em respostas públicas da API nem em logs comuns. Não haverá envio real de e-mail no MVP.
- CSRF: token associado à sessão, válido durante sua vida; nova sessão recebe token novo; logout/revogação invalida o token. Exigir token e `Origin` autorizado em POST, PUT, PATCH e DELETE. Requisições mutáveis sem `Origin` são rejeitadas, sem fallback para `Referer`.
- Origens: allowlist explícita por ambiente, sem curingas.
- BFF: navegador acessa somente Next.js; Next.js encaminha ao NestJS server-to-server. Preservar `Cookie`, `Set-Cookie`, `Origin` original e cabeçalho CSRF conforme necessário; não confiar em cabeçalhos de identidade enviados pelo navegador.
- API NestJS: privada, acessível somente pela rede interna no MVP. A comunicação Next.js → NestJS usa credencial interna em variáveis de ambiente, nunca exposta ao navegador, logs ou repositório.
- Comunicação: timeout padrão de 15 segundos; limite geral de corpo de 1 MB. Uploads de anexos terão limites próprios definidos na implementação do módulo, sem ampliar automaticamente o limite geral.
- Erros: respostas estruturadas e códigos HTTP apropriados; não expor stack traces, SQL ou detalhes internos.
- API: REST/JSON em `/api/v1`, documentada com Swagger/OpenAPI. NestJS valida definitivamente os dados por DTOs, rejeitando propriedades não permitidas; validações no Next.js são apenas antecipadas.
- Rate limiting geral: 100 requisições por minuto por IP; excesso retorna HTTP 429. Rotas de autenticação e tokens mantêm controles específicos.
- Listagens: paginação no backend, padrão de 20 e máximo de 100 registros por página; filtros, ordenação e autorização são processados no backend.
- Auditoria/alertas: gerar alerta com 5 tentativas negadas em 5 minutos e alerta de prioridade elevada com 10 em 15 minutos; contagem independente por usuário e IP. Alertas são registrados no PostgreSQL e consultados na área administrativa, sem notificações externas no MVP.

O detalhamento numérico completo da progressão de bloqueios de autenticação não é reproduzido aqui porque não está presente de forma verificável na versão documental consultada; a política progressiva aprovada permanece descrita no ADR-0013 e deverá ser consolidada sem inventar parâmetros.

Estas decisões são documentais e ainda não representam funcionalidades implementadas ou testadas.

## 7. Execução local

Pré-requisitos aprovados:
- Node.js 26.13.1.
- pnpm 12.18.0.

A configuração raiz do workspace está presente em `package.json`, `pnpm-workspace.yaml` e `.node-version`. O lockfile `pnpm-lock.yaml` está versionado e declara pnpm 12.18.0. Em 2026-11-28, `pnpm install --frozen-lockfile` concluiu sem erros e reconheceu os 3 projetos do workspace.

A estrutura inicial da aplicação Next.js está em `apps/web`. A API NestJS está estruturada em `apps/api`, com prefixo técnico `/api/v1` e endpoint provisório de status. A execução local da API foi validada. Após instalar as dependências no workspace, os scripts web disponíveis são:

```bash
pnpm --filter @juntosefaz/web dev
pnpm --filter @juntosefaz/web typecheck
pnpm --filter @juntosefaz/web build
pnpm --filter @juntosefaz/web start
```

Os comandos web foram executados localmente: typecheck e build aprovados, e smoke test HTTP com `GET / 200`. Os scripts da API foram executados localmente: typecheck e build aprovados; smoke test HTTP com `GET /api/v1` retornou `service=juntosefaz-api` e `status=ok`. A infraestrutura local ainda não foi criada.

Para a API, após instalar as dependências:

```bash
pnpm --filter @juntosefaz/api start:dev
pnpm --filter @juntosefaz/api typecheck
pnpm --filter @juntosefaz/api build
```

Com o servidor iniciado, o endpoint técnico provisório deverá responder em `http://localhost:3001/api/v1`.

## 8. Qualidade e integração contínua

As ferramentas comuns foram configuradas na raiz do monorepo:
- Prettier 3.10.1 para formatação.
- ESLint 10.16.0 com typescript-eslint 8.74.0 para análise estática TypeScript.
- Vitest 5.1.2 para testes automatizados, com Vite 6.4.6 como peer dependency.

Scripts disponíveis na raiz:
- pnpm format
- pnpm format:check
- pnpm lint
- pnpm typecheck
- pnpm test
- pnpm test:unit
- pnpm build
- pnpm check

Os comandos comuns foram executados localmente em 2026-11-28: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm build` concluíram sem erros. O Vitest executou um teste unitário da API com sucesso. A página web ainda é um placeholder sem comportamento isolado que justifique teste de UI nesta etapa.

A CI está configurada em `.github/workflows/ci.yml` para executar em push na `main` e Pull Requests direcionados à `main`. A primeira execução ainda precisa ser observada e validada. Consulte a TASK-004 e a Estratégia de Testes e CI.

## 9. Variáveis de ambiente

O arquivo `.env.example` será criado junto à configuração das aplicações. Ele conterá apenas nomes e placeholders, nunca credenciais reais.

Variáveis já identificadas:
- `JUNTOS_SE_FAZ_API_TOKEN`: token de Staging utilizado somente pelo backend.
- `DATABASE_URL`: conexão do Prisma com o PostgreSQL; formato e escopo serão definidos na configuração da aplicação.
- `REDIS_URL`: conexão do BullMQ com o Redis; formato e escopo serão definidos na configuração da aplicação.

## 10. Uso de inteligência artificial

O ChatGPT foi utilizado como ferramenta de apoio nas etapas de pesquisa técnica, análise da documentação do gateway, organização dos requisitos e elaboração/revisão inicial da documentação do projeto.

A IA também foi utilizada como apoio na criação do esqueleto técnico inicial do Next.js. O código permanece sujeito à revisão, compreensão, execução e validação pelo responsável pelo projeto; nenhuma verificação de execução é considerada aprovada sem evidência.

As decisões e os documentos devem ser revisados pelo responsável pelo projeto. Na implementação, qualquer código produzido com auxílio de IA deverá ser compreendido, revisado, executado e testado. Este registro será atualizado conforme o desenvolvimento avançar.

## 11. Segurança e limitações

- Nenhuma credencial real deve ser versionada.
- Não utilizar credenciais de produção.
- Não processar dinheiro real.
- Identificar resultados do Staging como simulados.
- Não declarar webhooks, reembolsos ou recursos externos como funcionais sem evidência verificável.
- Não afirmar que funcionalidades planejadas já foram implementadas.

## 12. Estado atual

- [x] Definição do produto e requisitos funcionais.
- [x] Seleção do Juntos Se Faz Staging.
- [x] Documentação inicial de arquitetura e qualidade.
- [x] Definição da linguagem e dos frameworks principais (TypeScript, Next.js e NestJS).
- [x] Escolha do banco de dados: PostgreSQL.
- [x] Escolha do ORM e ferramenta de migrações: Prisma ORM e Prisma Migrate.
- [x] Definição do gerenciador de pacotes e estrutura do repositório (pnpm workspaces; monorepo com `apps/web` e `apps/api`).
- [x] Definição da estratégia de autenticação, sessões, cookies, tokens locais, CSRF e comunicação BFF/API (implementação ainda pendente).
- [x] Definição do PostgreSQL para persistência de sessões.
- [x] Definição de BullMQ + Redis para filas assíncronas.
- [x] Definição documental da proteção CSRF, validação de Origin e política para ausência de Origin.
- [x] Definição documental da política de invalidação e gerenciamento de sessões (ADR-0014).
- [x] Aprovação do estilo arquitetural de monólito modular (ADR-0002).
- [x] Configuração inicial do workspace pnpm (manifesto raiz, workspace yaml, versão Node.js e `.gitignore`).
- [x] Estrutura inicial da aplicação web Next.js criada e validada localmente (typecheck, build e smoke test HTTP).
- [x] Lockfile `pnpm-lock.yaml` versionado.
- [x] Instalação determinística do workspace validada com instalação frozen.
- [x] Validação local da API NestJS (typecheck, build e smoke test HTTP).
- [x] Scripts comuns de qualidade local (formatação, lint, typecheck, teste unitário e builds).
- [ ] Validação integrada completa.
- [ ] GitHub Actions executável.
- [ ] Docker Compose e ambiente local.
- [ ] GitHub Actions executável.
- [ ] Implementação e testes do MVP.
- [ ] Guia do usuário e evidências finais.
