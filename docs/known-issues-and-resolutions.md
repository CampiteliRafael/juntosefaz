# Histórico de erros e resoluções

Este documento registra falhas relevantes encontradas durante o desenvolvimento e operação do Ponte. É uma referência técnica obrigatória para evitar repetição de incidentes e preservar conhecimento entre Features.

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



---

## ERR-003 — Falha na consulta de sessão confundida com usuário não autenticado

- **Data:** 2026-11-30
- **Contexto:** auditoria de telas e experiência inicial pública/privada; branch `feat/home-public-private-experience`.
- **Sintoma:** a consulta de `GET /api/v1/auth/me` falhava por indisponibilidade ou erro de rede e o frontend convertia a falha em `user = null`. As rotas protegidas interpretavam esse estado como logout e podiam redirecionar para login, embora a sessão não tivesse sido validada.
- **Causa raiz confirmada por inspeção:** `AuthProvider.refresh()` agrupava todas as exceções em um `catch` que definia `user` como `null`, sem distinguir resposta HTTP 401 (não autenticado) de falha de infraestrutura/API. O cliente de autenticação já trata 401 como ausência legítima de sessão e lança erro para outros status.
- **Correção implementada nesta branch:** manter o estado de sessão como pendente em falhas inesperadas, exibir mensagem global com ação de nova tentativa e só finalizar a resolução quando a consulta responder. A sessão não é invalidada nem substituída por um usuário deslogado.
- **Regressão:** adicionar cenário E2E que simule indisponibilidade da consulta de sessão e confirme que a home pública permanece acessível sem redirecionamento indevido; validar a recuperação após nova tentativa.
- **Prevenção:** nunca interpretar falha de transporte/servidor como resposta de autenticação negativa; somente o status 401 do endpoint de sessão representa ausência de sessão.
- **Estado:** implementação e cenário E2E adicionados; execução E2E/CI ainda pendente.

## ERR-004 — Estado vazio exibido antes da primeira consulta de solicitações

- **Data:** 2026-11-30
- **Contexto:** auditoria da rota `/requests`; branch `feat/home-public-private-experience`.
- **Sintoma:** a lista podia renderizar “Nenhuma solicitação encontrada” enquanto a primeira chamada ainda estava em andamento.
- **Causa raiz confirmada por inspeção:** `resultPage` começava como `null` e era usado como condição de vazio, sem um estado separado para o carregamento inicial e para falha de consulta.
- **Correção implementada nesta branch:** estado explícito de carregamento da lista e estado de erro separado; o vazio só é mostrado após resposta bem-sucedida sem itens.
- **Regressão:** estado de loading/error/empty separado no componente; E2E de jornada existente. Teste automatizado dedicado de atraso/erro da primeira consulta ainda precisa ser incluído.
- **Prevenção:** estados de loading, error e empty são mutuamente exclusivos; nunca derivar “vazio” de ausência de dados antes da primeira resposta.
- **Estado:** implementação adicionada; execução E2E/CI ainda pendente.

## ERR-005 — Falha no contador de notificações apresentada como zero

- **Data:** 2026-11-30
- **Contexto:** auditoria do componente global de notificações; branch `feat/home-public-private-experience`.
- **Sintoma:** erro na API do contador era convertido para `unreadCount = 0`, sugerindo ausência real de notificações não lidas.
- **Causa raiz confirmada por inspeção:** o `catch` do componente `NotificationBell` substituía falha de consulta por valor numérico zero.
- **Correção implementada nesta branch:** preservar o último valor conhecido e comunicar explicitamente que a contagem está indisponível; nova consulta ocorre em foco da janela ou evento de atualização.
- **Regressão:** testar falha e recuperação do contador em E2E ou teste de componente; execução pendente.
- **Prevenção:** não converter falha de serviço em valor de domínio válido; distinguir indisponibilidade de zero.
- **Estado:** implementação em revisão; execução E2E/CI ainda pendente.

---

## ERR-006 — Seletores E2E ambíguos após inclusão de estados acessíveis

- **Data:** 2026-12-01
- **Contexto:** FEAT-008, PR #47, CI run #1122 (ID `46553264821`), SHA `68305f47c3a17a2cd465b56cc8dab9aaa1be90c1`.
- **Sintoma:** a etapa E2E falhou inicialmente em dois cenários e, após a primeira correção, voltou a falhar em um terceiro ponto da mesma jornada. Formatação, lint, typecheck, testes unitários, build e validações Docker passaram nas execuções.
- **Causa raiz confirmada:** os testes usavam seletores globais por role sem delimitar o componente esperado. Em `e2e/auth.spec.ts`, `getByRole('alert')` encontrava o banner `.session-error-banner` e o alerta de navegação vazio `#__next-route-announcer__` criado pelo Next.js. Em `e2e/service-requests.spec.ts`, tanto a confirmação de publicação quanto a confirmação de cancelamento usavam `getByRole('status')`, que encontrava simultaneamente a mensagem `.requests-notice` e o status de carregamento da lista. A segunda asserção de status, referente ao cancelamento, permaneceu sem escopo após a primeira correção e foi revelada na execução seguinte. A implementação dos estados e o comportamento observado estavam corretos; a ambiguidade era exclusiva dos seletores dos testes.
- **Correção aplicada:** restringir as asserções ao elemento específico de cada componente: `.session-error-banner` para falha/recuperação de sessão e `.requests-notice` para confirmações de publicação e cancelamento. A segunda ocorrência foi corrigida no commit `c4adc75135fe6a2e9b96abdb34aff389ee432107`. Nenhum componente de produção, regra, fluxo, permissão ou expectativa funcional foi alterado.
- **Arquivos afetados:** `e2e/auth.spec.ts`, `e2e/service-requests.spec.ts`.
- **Commits de correção:** `091f203f9b265fb618c9af4243df848aaee767cb`, `06a05cf29531ba2eaf413b8d18474f953f55f597` e `c4adc75135fe6a2e9b96abdb34aff389ee432107`.
- **Prevenção:** quando uma página contém múltiplos elementos com o mesmo role acessível (inclusive elementos internos de frameworks), usar locators escopados ao componente ou texto/atributo estável que identifica o alvo, mantendo o role semântico e as mesmas expectativas de comportamento.
- **Atualização — 2026-12-01, CI #1132/#1133 (runs `46556533064` e `46556541150`):** após as correções anteriores, a suíte de pagamentos revelou a mesma classe de defeito em `e2e/payments.spec.ts`, na função `createRequest`, linha 92. O locator global `getByRole('status')` resolveu para dois elementos legítimos simultâneos: a confirmação `.requests-notice` ("Solicitação publicada...") e o status de carregamento da listagem ("Carregando solicitações..."). O Playwright encerrou a asserção com `strict mode violation`; a jornada de pagamento não chegou a iniciar. A inspeção do componente `ServiceRequestWorkspace` confirmou que ambos os elementos possuem `role="status"` e podem coexistir enquanto consultas da listagem estão em andamento. Não há evidência de falha na publicação da solicitação nem de regressão funcional nessa execução.
- **Correção adicional:** em `e2e/payments.spec.ts`, restringir a asserção da publicação a `.requests-notice`, mantendo o mesmo texto esperado ("Solicitação publicada"). A expectativa funcional não foi removida, reduzida ou alterada; apenas o alvo foi delimitado ao elemento que apresenta a confirmação. Commit: `ebfbdb78128aaa773ee27c7d5e44306ddcda98e1`.
- **Lição preventiva adicional:** a auditoria de seletores após mudanças em estados acessíveis deve abranger todas as suítes E2E, não apenas os arquivos inicialmente apontados pelo stack trace. Pesquisar globalmente por `getByRole('status')` e avaliar cada uso em páginas que renderizam status de loading em paralelo a feedbacks de sucesso/erro. O padrão recomendado é localizar o feedback específico mantendo a expectativa de conteúdo e resultado.
- **Estado da validação atualizado:** correção publicada na branch; CI do commit de correção ainda pendente. Os runs #1132/#1133 falharam no SHA anterior `b804293fca33f895a9e81a69d6290aa3d8d732f3`; não comprovam o resultado do commit corrigido.


---

## ERR-007 — Alteração acidental de namespaces criptográficos durante renomeação da marca

- **Data:** 2026-12-01
- **Contexto:** revisão da renomeação do produto/repositório para Ponte, após a PR #52 ser integrada à `main`.
- **Evidência:** diff da PR #52, commit `8618ae436ab3e9dfefce791fd51540ac8a76f937`, alterou os domínios usados pelo HKDF em `AuthIdentifierService` e o namespace usado para derivar chaves de advisory lock em `AuthAttemptTransactionService`, além das referências de marca e pacote.
- **Sintoma/risco identificado na revisão:** os valores de HMAC derivados para o mesmo segredo, versão e identificador mudariam após o rename, embora o campo de versão persistido continuasse igual. Estados de autenticação, eventos e snapshots de alertas já persistidos deixariam de ser encontrados pelos novos digests. Em atualização gradual, instâncias antigas e novas também calculariam advisory locks diferentes para o mesmo identificador lógico, deixando de se serializar mutuamente.
- **Causa raiz:** namespaces criptográficos e de coordenação distribuída foram tratados como strings de branding, embora sejam constantes estáveis de protocolo e participem diretamente da identidade dos dados persistidos e dos locks PostgreSQL.
- **Correção nesta branch:** restaurar os domínios históricos `juntosefaz/auth-identifiers/hkdf-salt/v1`, `juntosefaz/auth-identifiers/{version}/{purpose}` e `juntosefaz/auth-attempt-state-lock/v1`. A marca visível, nomes de pacotes, banco, cookies e referências ao repositório continuam como Ponte/`ponte-servicos`.
- **Regressões adicionadas:** teste unitário fixa o digest HMAC esperado para uma chave e identificador determinísticos; outro teste fixa a chave advisory lock conhecida. Isso detecta futuras alterações acidentais dos domínios.
- **Arquivos afetados:** `apps/api/src/auth/auth-identifier.service.ts`, `apps/api/src/auth/auth-identifier.service.spec.ts`, `apps/api/src/auth/auth-attempt-transaction.service.ts`, `apps/api/src/auth/auth-attempt-transaction.service.spec.ts`, `docs/adr/0018-versioned-auth-hmac-identifiers.md`.
- **Commits de correção:** `f902f56990788bd8a31b87660e8bd5cef961d1bc`, `f764de354d8893a8278299ba2c9dda6be97ded3d`, `8f819c2f48e6fa50ccde91c9b12bd24bd098d4be`, `10935c025a73586f2949b3c7d7bfa6e4120ab8a8`.
- **Prevenção:** renomeações de produto/repositório não devem alterar identificadores criptográficos, namespaces de locks, formatos persistidos ou outros valores que participem de protocolos. Qualquer mudança nesses valores exige versionamento, compatibilidade de leitura, migração de dados e testes entre versões.
- **Estado da validação:** código e testes adicionados; execução local não disponível nesta sessão. CI da branch ainda pendente.


## ERR-007 — Corrida de estado de sessão no primeiro acesso administrativo

- **Data:** 2026-12-01
- **Contexto:** CI run #1174 (ID `46694239784`), etapa `End-to-end tests`, teste `e2e/occurrences.spec.ts`.
- **Sintoma:** a jornada expirava após 300 segundos no primeiro login do SUPER_ADMIN, aguardando o campo `Senha temporária`. O erro ocorria antes da criação de administradores e antes de qualquer etapa de ocorrência.
- **Causa raiz confirmada por inspeção:** `LoginForm` navegava para `/auth/initial-password` usando o usuário da resposta de login, sem atualizar o estado compartilhado de `AuthProvider`. Como a rota é protegida, o layout ainda podia observar `user=null` da consulta anterior ao login e redirecionar para `/login`, desmontando o formulário. A espera E2E aceitava a mudança transitória de pathname e aguardava indefinidamente um campo que já não podia ser montado. O ciclo também precisava limpar o usuário antigo do contexto após a troca, pois essa operação revoga a sessão temporária.
- **Correção:** após login bem-sucedido, atualizar o contexto por `refresh()` antes da navegação protegida; determinar o destino pelo usuário já sincronizado (incluindo `passwordChangeRequired`); após a troca inicial, consultar novamente a sessão revogada para limpar o usuário obsoleto; no E2E, aguardar a visibilidade real do campo com timeout local de 15 segundos.
- **Arquivos:** `apps/web/src/app/(public)/login/login-form.tsx`, `apps/web/src/app/(authenticated)/auth/initial-password/password-form.tsx`, `e2e/occurrences.spec.ts`.
- **Prevenção:** sincronizar o estado global de autenticação antes de navegar para rotas protegidas e atualizá-lo após operações que revogam a sessão. Em E2E, aguardar elementos de interface realmente montados, não apenas mudanças transitórias de URL.
- **Validação:** causa identificada nos logs da CI #1174; correção automatizada pendente de execução na CI desta branch.


## ERR-008 — Login administrativo dependia de uma segunda consulta de sessão

- **Data:** 2026-12-01
- **Contexto:** PR #56, CI #1199 (run ID `46697542713`), teste `e2e/occurrences.spec.ts`.
- **Evidência:** 16 E2E passaram; a jornada administrativa falhou em 15 segundos antes de alcançar a tela de troca de senha. O login HTTP não foi apontado como falha pelo teste; o frontend aguardava a navegação e não a concluía.
- **Causa técnica identificada por inspeção:** após `POST /auth/login` retornar o usuário autenticado, o frontend descartava esse dado e iniciava uma segunda consulta `GET /auth/me` por `AuthProvider.refresh()`. O estado da rota protegida ficava dependente de uma chamada adicional, embora a resposta de login já fosse a confirmação autoritativa da autenticação.
- **Correção:** expor no `AuthProvider` uma operação explícita para publicar o usuário autenticado retornado pelo login; atualizar o contexto diretamente após o sucesso do POST, limpando erros de sessão e encerrando o estado de carregamento. A troca inicial de senha continua usando a consulta de sessão para confirmar a revogação.
- **Regressão E2E:** no primeiro login administrativo, interceptar qualquer `GET /api/auth/me` iniciado após o POST de login e responder 503; verificar que o login ainda chega à rota de troca de senha sem realizar essa consulta adicional. Também validar o status HTTP do POST de login.
- **Escopo:** nenhuma regra de negócio, permissão ou estado de domínio alterado.
- **Atualização da investigação:** a CI #1211 (run ID `46727553716`) passou por esse primeiro login e falhou posteriormente, no re-login do CLIENT após a revisão de bloqueio. A hipótese deste incidente não explica a falha posterior; ver ERR-009.
- **Validação:** sincronização direta após o POST foi implementada; a suíte completa ainda não está validada.

## ERR-009 — Tela de login reutilizava usuário em memória após revogação externa da sessão

- **Data:** 2026-12-01
- **Contexto:** PR #56, CI #1211 (run ID `46727553716`), teste `e2e/occurrences.spec.ts`, etapa final após decisão administrativa `REVOKE_BLOCK`.
- **Sintoma:** o CLIENT já autenticado teve a conta bloqueada por um ADMIN, solicitou revisão e recebeu decisão `REVOKE_BLOCK`. Ao tentar entrar novamente, o E2E expirava aguardando `/requests`; o helper anterior apenas clicava em Entrar e não capturava a resposta HTTP do login.
- **Hipótese técnica sob validação:** o frontend pode manter no `AuthProvider` um usuário cujo cookie de sessão já foi revogado no backend. Se a tela `/login` for alcançada por navegação client-side sem revalidar a sessão, a lógica de redirecionamento pode usar esse usuário obsoleto e impedir a apresentação do formulário. A inspeção do backend não encontrou falha na decisão `REVOKE_BLOCK`: a conta é reativada para `ACTIVE` e o serviço de login aceita esse estado. A CI anterior não capturou o status do GET de sessão nem do POST de login nessa etapa, portanto ainda não é possível afirmar que essa hipótese explica a falha observada.
- **Correção:** ao montar `/login`, revalidar a sessão existente antes de decidir se deve exibir o formulário ou redirecionar. O redirecionamento aguarda a conclusão dessa validação; uma sessão revogada resulta em `user=null` e permite novo login. Falhas de infraestrutura continuam sem serem interpretadas como logout, preservando o estado de carregamento e a mensagem de erro de sessão.
- **Regressão E2E:** após `REVOKE_BLOCK`, verificar que `GET /api/auth/me` rejeita a sessão anterior com HTTP 401; aguardar o formulário real; submeter credenciais; verificar o HTTP 2xx do novo `POST /api/auth/login`; e confirmar a rota `/requests` e o título “Minhas solicitações”.
- **Arquivos afetados:** `apps/web/src/app/(public)/login/login-form.tsx`, `e2e/occurrences.spec.ts`, `docs/12-screen-map-and-navigation.md`, `docs/known-issues-and-resolutions.md`.
- **Escopo:** nenhuma regra de negócio, permissão, transição de estado ou critério de elegibilidade foi alterado. A correção apenas revalida a sessão na entrada da tela pública de login.
- **Validação:** revalidação defensiva e instrumentação E2E publicadas na branch; execução local não disponível nesta sessão. A nova CI deverá confirmar o status da sessão anterior, o resultado HTTP do novo login e a navegação final antes de classificar a causa como confirmada.