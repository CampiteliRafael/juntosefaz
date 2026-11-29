# FEAT-002 — Fundação da persistência

- **Estado:** IN_PROGRESS
- **Data:** 2026-11-28
- **Requisitos/regras:** infraestrutura técnica de persistência; sem criação ou alteração de regras funcionais de negócio
- **Tasks:** TASK-005 (PostgreSQL local), TASK-006 (Prisma), TASK-007 (integração API e testes), TASK-008 (CI e operação)
- **Dependências:** FEAT-001 concluída; decisões ADR-0005 (PostgreSQL) e ADR-0006 (Prisma) aceitas

## Objetivo e escopo

Disponibilizar uma base de persistência PostgreSQL local e integrar o Prisma à API NestJS, com configuração segura, validação de conectividade, testes reais contra PostgreSQL e execução automatizada.

Incluído:
- Serviço PostgreSQL local via Docker Compose, com volume persistente, healthcheck e porta vinculada ao loopback.
- Variáveis locais documentadas e arquivo de exemplo sem credenciais reais.
- Prisma ORM e Prisma Migrate na API NestJS, com cliente gerado e ciclo de conexão/desconexão.
- Verificação técnica de conectividade com o banco, sem expor informações de conexão.
- Testes de integração que utilizem PostgreSQL real e dados isolados.
- CI preparada para executar os testes de integração com um serviço PostgreSQL.
- Documentação de setup, migrações, troubleshooting e validação.

Fora do escopo:
- Entidades e regras funcionais de usuários, perfis, solicitações, propostas, contratos, pagamentos, notificações ou auditoria.
- Redis/BullMQ, workers e sessões persistidas; serão implementados nos fluxos próprios.
- Dados reais, credenciais de produção, deploy ou provisionamento de banco remoto.

## Decisão de modelagem nesta Feature

Não será criada uma tabela técnica artificial nem uma migração SQL vazia apenas para demonstrar o Prisma Migrate. O schema permanecerá sem modelos de negócio nesta Feature. A primeira migração será criada junto da primeira entidade persistente aprovada, com constraints e testes correspondentes. Isso evita introduzir estruturas sem responsabilidade de domínio e mantém o histórico de migrações significativo.

A versão do Prisma será fixada em uma versão estável suportada, evitando release candidates. A versão exata e o adapter PostgreSQL serão registrados na Task/ADR antes da instalação.

## Critérios de aceite

- [ ] PostgreSQL inicia localmente por Docker Compose e passa no healthcheck.
- [ ] Porta do banco fica acessível somente no loopback por padrão.
- [ ] Volume mantém os dados após reiniciar o container.
- [ ] Variáveis locais estão documentadas e não há segredos versionados.
- [ ] Prisma Client é gerado e integrado ao ciclo de vida da API.
- [ ] API consegue executar uma consulta técnica real ao PostgreSQL sem expor detalhes internos.
- [ ] Testes de integração executam contra PostgreSQL real e isolado.
- [ ] CI executa os testes de integração com PostgreSQL e instalação frozen.
- [ ] Migrações futuras têm comandos separados para desenvolvimento e aplicação controlada.
- [ ] README, arquitetura, modelo de dados, testes e guia de operação refletem o estado implementado.

## Cenários de validação integrada

| Cenário | Requisito | Tipo | Resultado | Evidência |
|---|---|---|---|---|
| Subida do PostgreSQL local | Infraestrutura | Integração | Aprovado | `docker compose ps` mostrou o container `postgres:17-alpine` como `Up` e `healthy`, publicado em `127.0.0.1:5433->5432/tcp` |
| Persistência após reinício e recriação | Infraestrutura | Integração | Aprovado | Registro temporário preservado após `docker compose restart postgres` e após `docker compose down` + `docker compose up -d postgres`; consulta retornou `persisted-after-down` (1 linha). Tabela temporária removida ao final. |
| Conexão Prisma → PostgreSQL | Persistência | Integração | Pendente | Endpoint e teste HTTP adicionados na TASK-007; execução contra banco dedicado ainda pendente |
| Consulta técnica pela API | Persistência | Integração | Pendente | `GET /api/v1/health/database` implementado; execução real ainda pendente |
| Testes de integração no CI | Qualidade | CI | Em validação | TASK-008 adiciona serviço PostgreSQL e banco dedicado; aguardar execução verde do workflow |

## Verificações da Feature

- [ ] Todas as Tasks vinculadas estão DONE.
- [ ] Critérios de aceite validados no conjunto integrado.
- [ ] Testes de integração/regressão aplicáveis executados.
- [ ] Documentação revisada e atualizada.
- [ ] Limitações e itens N/A registrados.

## Evidências e pendências

- FEAT-001 concluída e CI inicial aprovada no run #15, conforme README.
- TASK-005: `docker compose config` validado; PostgreSQL `17-alpine` iniciou saudável em `127.0.0.1:5433`. A persistência do volume foi comprovada após reinício do serviço e após remoção/recriação do container com `docker compose down` e `docker compose up -d postgres`. A consulta retornou o marcador `persisted-after-down`; a tabela temporária foi removida (`DROP TABLE`).
- PostgreSQL 17 e Prisma 7.10.1 estão fixados e registrados nas Tasks correspondentes.
- TASK-007: endpoint técnico `GET /api/v1/health/database` e teste de integração HTTP com `DATABASE_URL_TEST` adicionados. A CI passa a fornecer PostgreSQL real e banco de teste dedicado na TASK-008; a execução do workflow atualizado ainda precisa ser observada.
- A execução local de Docker, instalação de dependências, geração do Prisma Client e testes reais dependem de execução no ambiente de desenvolvimento do responsável; não serão declaradas aprovadas sem evidência.


- TASK-008 (2026-11-29): workflow atualizado para iniciar PostgreSQL 17, criar banco de teste separado e fornecer `DATABASE_URL`/`DATABASE_URL_TEST`; scripts de migração de desenvolvimento e deploy adicionados. A validação integrada permanece pendente até a execução do GitHub Actions. Nenhuma migration ou tabela foi criada.
