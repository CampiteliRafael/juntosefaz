# Histórico de erros e resoluções

Este documento registra falhas relevantes encontradas durante o desenvolvimento e operação do Juntos e Faz. É uma referência técnica obrigatória para evitar repetição de incidentes e preservar conhecimento entre Features.

## Como registrar

Para cada incidente relevante, documente identificador, data, branch/PR e evidência; sintoma e impacto; causa raiz comprovada (ou estado de investigação); correção e arquivos/commits; testes de regressão e resultado real; prevenção e lições reutilizáveis.

Não registre hipóteses como fatos. Não remova incidentes resolvidos: acrescente atualizações com data e evidências.

---

## ERR-001 — Falha de injeção do NotificationService na inicialização do AppModule

- **Data:** 2026-12-01
- **Contexto:** FEAT-007, PR #44, branch `feat/FEAT-007-internal-notifications`.
- **Evidência inicial:** GitHub Actions run #1045 (ID `46545018635`), job `142293384097`. Inicialmente, 35 arquivos passaram, 237 testes passaram e duas suítes de integração falharam com workers encerrados por `SIGABRT`.
- **Sintoma:** `authentication-http.integration.spec.ts` e `database-health.integration.spec.ts` não conseguiam inicializar o `AppModule`. O comportamento padrão do NestJS abortava o processo durante a falha de bootstrap e ocultava a exceção original.
- **Diagnóstico:** adicionados `abortOnError: false` e logs de erro às chamadas `NestFactory.create` nos dois testes. A execução seguinte, CI #1052 (ID `46545724375`), revelou: `Nest can't resolve dependencies of the ProposalService ... argument at index [2]`.
- **Causa raiz confirmada:** `ProposalService` declarava a terceira dependência com inicializador padrão (`notifications = new NotificationService(prisma)`). Isso misturava instanciação manual de um provider com a injeção de dependências do Nest e não entregava ao container um token de injeção válido no runtime compilado por SWC. Como `ProposalService` integra os providers de `AppModule`, qualquer teste que inicializasse o módulo inteiro falhava.
- **Correção aplicada:**
  - substituir a instanciação manual pela injeção explícita `@Inject(NotificationService)` no construtor de `ProposalService`;
  - atualizar o teste unitário para fornecer explicitamente uma instância real de `NotificationService`, construída com o Prisma mockado;
  - manter `abortOnError: false` e logs de erro nos testes de integração para que falhas futuras de bootstrap sejam reportadas pelo Vitest com a exceção original.
- **Arquivos afetados:** `apps/api/src/proposals/proposal.service.ts`, `apps/api/src/proposals/proposal.service.spec.ts`, `apps/api/src/auth/authentication-http.integration.spec.ts`, `apps/api/src/health/database-health.integration.spec.ts`.
- **Commits:** `8d123d266590eac8347e9ba4457570e9135808ce` (injeção explícita), `90bde43e6189231d946ffebf129443c4de59eee7` (teste unitário), `6bb9ba5022979e00c6c4116245241341c7608f29` (diagnóstico de bootstrap).
- **Prevenção:** não instanciar manualmente providers Nest dentro de construtores de outros providers. Usar injeção pelo container e `@Inject(token)` quando for útil tornar o token explícito. Em testes que inicializam o Nest, propagar erros de bootstrap em vez de abortar o processo.
- **Estado da validação:** correção aplicada; CI completa para o SHA final ainda pendente. Não considerar o incidente/Feature validados até testes, build e E2E da PR #44 passarem.

