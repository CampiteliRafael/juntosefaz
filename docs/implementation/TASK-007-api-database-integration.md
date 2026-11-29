# TASK-007 — Integração da API e testes PostgreSQL

- **Feature:** FEAT-002
- **Estado:** IN_PROGRESS
- **Data:** 2026-11-28
- **Requisitos relacionados:** fundação técnica de persistência; conectividade PostgreSQL; verificação operacional da API
- **Dependências:** TASK-005 e TASK-006 concluídas; ADR-0005 e ADR-0006 aceitas

## Objetivo e escopo

Comprovar que a API NestJS consegue executar uma consulta real ao PostgreSQL por meio do Prisma e disponibilizar uma verificação técnica de conectividade que não exponha detalhes internos do banco.

Incluído:
- Endpoint técnico `GET /api/v1/health/database`, separado do endpoint geral de status.
- Consulta estática e somente de leitura (`SELECT 1`) pelo Prisma Client.
- Resposta segura de sucesso e falha, sem expor mensagens do driver, SQL, URL ou credenciais.
- Testes unitários do controller para sucesso e indisponibilidade.
- Teste de integração HTTP real com NestJS, Prisma e PostgreSQL.
- Banco de testes dedicado configurado por `DATABASE_URL_TEST`; a suíte de integração não deve apontar para o mesmo banco definido em `DATABASE_URL`.
- Documentação de configuração e execução dos testes.

Fora do escopo:
- Entidades, modelos de domínio, tabelas ou migrações artificiais.
- Alterações em regras de negócio, autenticação ou autorização.
- Configuração do serviço PostgreSQL no GitHub Actions e pipeline de CI, previstos na TASK-008.
- Endpoints de negócio ou consultas que leiam/escrevam dados da aplicação.

## Decisões técnicas de implementação

- Manter o endpoint geral existente sem alteração.
- Isolar a verificação em um controller técnico próprio.
- Executar somente `SELECT 1`; nenhum dado de negócio será lido ou alterado.
- Usar `DATABASE_URL_TEST` para o teste real, exigindo banco de testes distinto do banco de desenvolvimento.
- Quando `DATABASE_URL_TEST` não estiver configurada, o teste de integração será explicitamente ignorado; a execução real deverá ser realizada localmente e posteriormente habilitada na CI pela TASK-008.
- Não registrar ou retornar detalhes de exceções do PostgreSQL/Prisma.

## Critérios de conclusão

- [ ] Endpoint técnico executa consulta real via Prisma e retorna sucesso somente após a consulta.
- [ ] Falhas de consulta retornam erro HTTP 503 com mensagem segura, sem detalhes internos.
- [ ] Endpoint geral de status permanece compatível.
- [ ] Testes unitários cobrem sucesso e indisponibilidade.
- [ ] Teste de integração sobe a aplicação NestJS e consulta PostgreSQL real usando banco isolado.
- [ ] Teste de integração impede o uso acidental do mesmo banco de desenvolvimento.
- [ ] Nenhum modelo, tabela ou migração artificial foi criado.
- [ ] Configuração e execução dos testes estão documentadas.
- [ ] Formatação, lint, typecheck, testes e build pertinentes foram executados e aprovados.

## Implementação

A análise inicial confirmou que `PrismaService` já está registrado no `AppModule` e conecta no lifecycle NestJS. Os testes existentes de lifecycle usam spies e não comprovam conectividade real.

Implementação adicionada à `main`:
- `apps/api/src/health/database-health.controller.ts`: endpoint HTTP com consulta `SELECT 1` e resposta genérica HTTP 503 em caso de falha.
- `apps/api/src/health/database-health.controller.spec.ts`: testes unitários de sucesso e falha segura.
- `apps/api/src/health/database-health.integration.spec.ts`: sobe a aplicação NestJS e testa o endpoint por HTTP contra `DATABASE_URL_TEST`, validando separação em relação a `DATABASE_URL`.
- `apps/api/src/app.module.ts`: registra o controller técnico.

A execução local e as verificações de qualidade ainda precisam ser realizadas pelo responsável; nenhum teste desta Task está marcado como aprovado.

## Testes da Task

| Cenário | Tipo | Resultado | Evidência |
|---|---|---|---|
| Endpoint responde após consulta bem-sucedida | Unitário | Pendente | A implementar e executar |
| Falha de conexão é convertida em HTTP 503 sem detalhes internos | Unitário | Pendente | A implementar e executar |
| API HTTP + Prisma + PostgreSQL real | Integração | Pendente | Requer `DATABASE_URL_TEST` e banco dedicado |
| Isolamento do banco de testes | Configuração/Integração | Pendente | A implementar e executar |
| Endpoint geral preservado | Regressão | Pendente | Teste existente e execução da suíte |

## Qualidade e documentação

- [ ] Formatação e lint.
- [ ] Typecheck e build da API.
- [ ] Testes unitários e de integração aplicáveis executados.
- [ ] README, padrões da API e guia de ambiente atualizados.
- [ ] Limitações e dependência da TASK-008 registradas.

## Limitações e riscos

- A integração real depende de PostgreSQL local e de um banco dedicado de testes. Não executar testes contra o banco de desenvolvimento ou produção.
- A execução de integração na CI será configurada na TASK-008.
- A Task permanece IN_PROGRESS até que o responsável execute os testes no ambiente local e as evidências sejam revisadas.
