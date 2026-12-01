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
- **Diagnóstico:** adicionados `abortOnError: false` e logs de erro às chamadas `NestFactory.create` nos dois testes. A execução seguinte, CI #1052 (ID `46545724375`), revelou: `Nest can't resolve dependencies of the ProposalService ... argument at index [2]`. Após corrigir esse provider, a CI #1061 (ID `46546066021`) revelou o mesmo padrão em `PaymentService`; a inspeção também identificou o mesmo construtor em `ContractService`.
- **Causa raiz confirmada:** `ProposalService`, `PaymentService` e `ContractService` declaravam `NotificationService` com inicializador padrão (`notifications = new NotificationService(prisma)`). Isso misturava instanciação manual de um provider com a injeção de dependências do Nest e não entregava ao container um token de injeção válido no runtime compilado por SWC. Como os três serviços integram os providers de `AppModule`, qualquer teste que inicializasse o módulo inteiro falhava. Corrigir apenas o primeiro serviço expôs o próximo provider com o mesmo antipadrão.
- **Correção aplicada:**
  - substituir a instanciação manual pela injeção explícita `@Inject(NotificationService)` nos construtores de `ProposalService`, `PaymentService` e `ContractService`;
  - atualizar os três testes unitários de serviço para fornecer explicitamente uma instância real de `NotificationService`, construída com o Prisma mockado;
  - manter `abortOnError: false` e logs de erro nos testes de integração para que falhas futuras de bootstrap sejam reportadas pelo Vitest com a exceção original.
- **Arquivos afetados:** `apps/api/src/proposals/proposal.service.ts`, `apps/api/src/proposals/proposal.service.spec.ts`, `apps/api/src/payments/payment.service.ts`, `apps/api/src/payments/payment.service.spec.ts`, `apps/api/src/contracts/contract.service.ts`, `apps/api/src/contracts/contract.service.spec.ts`, `apps/api/src/auth/authentication-http.integration.spec.ts`, `apps/api/src/health/database-health.integration.spec.ts`.
- **Commits:** `8d123d266590eac8347e9ba4457570e9135808ce` (ProposalService), `90bde43e6189231d946ffebf129443c4de59eee7` (teste de propostas), `6bb9ba5022979e00c6c4116245241341c7608f29` (diagnóstico de bootstrap), `deaee9f2ed62d07a109d4c277f65682ab42df392` e `2a6ba826e67904d6f59ef61a5c4a6f5d78e20744` (injeção em pagamentos e contratos), `5afcab512eedc65105961b521c394977e0fecfe6` e `ad301ca33638f7fedfe3253943b9e8c5b7a235ea` (testes correspondentes).
- **Prevenção:** não instanciar manualmente providers Nest dentro de construtores de outros providers. Usar injeção pelo container e `@Inject(token)` quando for útil tornar o token explícito. Em testes que inicializam o Nest, propagar erros de bootstrap em vez de abortar o processo.
- **Estado da validação:** correção validada; CI #1073 (run ID `46547165869`) concluiu com sucesso no SHA `abf3c033d45c17f4a40f41d274845937aedaa218`, incluindo testes, build, Docker smoke test e E2E da PR #44.


---

## ERR-002 — E2E com seletor estrito para títulos repetidos de notificações

- **Data:** 2026-12-01
- **Contexto:** FEAT-007, PR #44, teste `e2e/service-requests.spec.ts`.
- **Evidência:** CI #1069 (run ID `46546399995`), etapa End-to-end tests. Todos os testes unitários, build e smoke test Docker passaram; um cenário E2E falhou em duas tentativas.
- **Sintoma:** Playwright lançou `strict mode violation`: `getByRole('heading', { name: 'Nova proposta recebida' })` encontrou dois elementos quando o cliente abriu a central após receber duas propostas distintas.
- **Causa raiz:** o cenário cria duas propostas sucessivas para a mesma solicitação (a primeira é retirada e a segunda enviada). Cada proposta gera uma notificação independente, como esperado. O teste assumia incorretamente que o título da notificação seria único na lista.
- **Correção aplicada:** trocar a expectativa de visibilidade de um único heading por `toHaveCount(2)`, validando explicitamente a existência dos dois registros antes de marcar todas como lidas.
- **Arquivo afetado:** `e2e/service-requests.spec.ts`.
- **Commit:** `320d42f8cf9359f87392072e21a3f310b0fcc202`.
- **Prevenção:** em listas que legitimamente podem conter registros com o mesmo título, validar quantidade/escopo do item e usar seletores dentro do card correspondente; não assumir unicidade do texto de apresentação. Manter seletores acessíveis e expectativas que expressem a cardinalidade esperada.
- **Estado da validação:** correção validada na CI #1073 (run ID `46547165869`), conclusão `success`, no SHA `abf3c033d45c17f4a40f41d274845937aedaa218`.

