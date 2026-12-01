# Mapa de Telas e Navegação

> Status: baseline de planejamento — inventário de rotas confirmado no código da branch `main`; cobertura funcional/visual ainda precisa de auditoria por tela.
> Escopo: aplicação web do MVP. Este documento organiza a experiência e não altera regras de negócio, permissões, estados ou prazos aprovados.

## 1. Objetivo

Manter uma referência única de todas as telas necessárias para que clientes, prestadores e administradores consigam percorrer as jornadas do Juntos e Faz. Para cada tela, registrar objetivo, perfil, conteúdo, ações, estados e navegação.

Uma rota existente não significa que a experiência esteja concluída. A implementação deve ser avaliada separadamente quanto a conteúdo, comportamento, responsividade, acessibilidade, estados e testes.

## 2. Como interpretar o status

- **Rota existente:** há um arquivo `page.tsx` correspondente na aplicação web.
- **Implementação presente:** a rota delega a um componente de tela/workspace. Isso não atesta que todos os cenários ou estados estejam completos.
- **Planejamento necessário:** a jornada exige uma tela/estado, mas não foi localizada uma rota dedicada no inventário atual.
- **Proposta:** caminho ou organização sugeridos para discussão; não é autorização para criar uma nova regra ou rota pública.

A auditoria visual e funcional detalhada deverá atualizar os status com evidências de código e testes.

## 3. Perfis e áreas

| Perfil | Objetivo principal | Área de trabalho |
|---|---|---|
| Visitante | Conhecer a plataforma e criar/acessar uma conta | Início público, login e cadastro |
| Cliente | Publicar necessidades e contratar serviços | Solicitações, propostas recebidas, contratações, pagamentos e prestadores |
| Prestador | Encontrar oportunidades e executar serviços | Solicitações disponíveis, propostas enviadas, contratações e perfil profissional |
| Administrador | Analisar ocorrências, manifestações e decisões administrativas | Área administrativa restrita |
| Superadministrador | Além das ações administrativas, gerir contas e atribuições administrativas | Área administrativa e gestão de administradores |

A autorização deve continuar sendo aplicada no backend. Ocultar links na interface é apenas uma medida de apresentação, nunca substitui autorização.

## 4. Inventário das rotas existentes

Inventário obtido de `apps/web/src/app/**/page.tsx` na branch `main`.

| Rota | Tela | Perfil principal | Componente de tela | Situação observada |
|---|---|---|---|---|
| `/` | Início | Visitante e autenticados | `HomeContent` | Implementação básica; precisa de definição de experiência pública e de entrada na área autenticada |
| `/login` | Entrar | Visitante | `LoginForm` | Rota e formulário existentes |
| `/register` | Criar conta | Visitante | `RegisterForm` | Rota e formulário existentes |
| `/requests` | Solicitações | Cliente e prestador | `ServiceRequestWorkspace` | Rota e workspace existentes; conteúdo varia por perfil |
| `/requests/[requestId]` | Detalhe da solicitação | Cliente e prestador autorizado | `RequestDetailWorkspace` | Rota dinâmica e workspace existentes |
| `/proposals` | Minhas propostas | Cliente e prestador | `MyProposalsWorkspace` | Rota e workspace existentes; definir claramente as visões por papel |
| `/contracts` | Contratações | Cliente e prestador participante | `ContractWorkspace` | Rota e workspace existentes |
| `/providers` | Encontrar prestadores | Principalmente cliente | `ProviderDirectory` | Rota e diretório existentes |
| `/providers/[providerId]` | Perfil público do prestador | Visitante/cliente | `ProviderPublicProfile` | Rota dinâmica e perfil público existentes |
| `/profile` | Meu perfil profissional | Prestador | `ProviderProfileWorkspace` | Rota e workspace existentes |
| `/notifications` | Notificações | Usuários autenticados | `NotificationWorkspace` | Rota e workspace existentes na árvore consultada |

**Observação:** esta tabela confirma a existência das páginas e dos componentes referenciados. Não declara aprovação visual, cobertura completa de estados, nem conclusão de todos os requisitos dessas áreas. A situação da FEAT-007 deve ser acompanhada pelo registro e pela PR próprios; a presença de arquivos na árvore não substitui a validação da CI.

## 5. Especificação de experiência por tela

### 5.1 Início — `/`

**Objetivo:** ser o ponto de entrada claro para a plataforma, explicando a proposta de conectar clientes e prestadores e encaminhando cada pessoa à próxima ação adequada.

**Comportamento atualmente observado:** apresenta nome e descrição curta; visitantes veem ações de login/cadastro; usuários autenticados veem saudação, atalhos condicionais por papel, encerramento de outras sessões e saída.

**Planejamento recomendado (proposta, ainda sujeita à definição de produto):**
- Visitante: explicar em linguagem simples como funciona a contratação; apresentar etapas da jornada; destacar categorias/serviços sem prometer funcionalidades indisponíveis; oferecer ações de entrar e criar conta.
- Cliente autenticado: apresentar acesso rápido a criar/acompanhar solicitações, consultar propostas recebidas, encontrar prestadores e acompanhar contratações.
- Prestador autenticado: apresentar acesso a solicitações disponíveis, propostas enviadas, contratações e gestão do perfil profissional.
- Administrador/superadministrador: oferecer entrada clara na área administrativa quando essa área estiver implementada e autorizada.
- Evitar transformar a página inicial num painel genérico com atalhos sem contexto. Se houver necessidade de indicadores, eles devem refletir dados reais e permissões do usuário.

**Estados:** sessão sendo verificada; visitante; usuário autenticado; erro ao carregar sessão; erro em ação de sessão. Não exibir conteúdo autenticado antes de concluir a verificação da sessão.

**Decisão de produto pendente:** confirmar se a rota `/` será uma landing page pública também para usuários autenticados (com conteúdo adaptado) ou se usuários autenticados serão encaminhados a um dashboard dedicado. Até aprovação, preservar o comportamento existente.

### 5.2 Login — `/login`

**Objetivo:** autenticar o usuário com feedback claro e seguro.

**Conteúdo/ações:** formulário de credenciais; enviar; link para cadastro; recuperação de acesso quando o fluxo correspondente estiver disponível.

**Estados:** inicial; validação; enviando; credenciais inválidas/erro genérico; bloqueio ou limitação temporária quando aplicável; autenticação concluída; sessão já existente.

**Navegação:** após autenticação, seguir o destino permitido pelo fluxo de navegação e pelo papel do usuário; preservar retorno a uma rota originalmente solicitada somente quando seguro e autorizado. Não confiar em URL de retorno arbitrária.

**Pendente de tela/rota:** recuperação e redefinição de senha, caso ainda não estejam cobertas por fluxo existente. Não criar rota ou comportamento até confirmar o contrato já aprovado.

### 5.3 Cadastro — `/register`

**Objetivo:** criar conta e estabelecer o papel inicial conforme as opções permitidas pelo produto.

**Conteúdo/ações:** escolha de participação; dados necessários; senha e confirmação conforme implementação; aceite de termos, se definido; envio e feedback.

**Estados:** inicial; validação; enviando; sucesso; e-mail já cadastrado; dados inválidos; erro recuperável; fluxo de verificação de e-mail conforme configuração atual.

**Pendente:** auditar se verificação de e-mail, confirmação e reenvio possuem telas/estados dedicados ou se são comunicados no próprio fluxo. Não presumir que a verificação esteja ativa em todos os ambientes.

### 5.4 Solicitações — `/requests`

**Objetivo:** permitir que cada perfil encontre e acompanhe as solicitações que pode acessar.

**Cliente:** listar solicitações próprias; criar solicitação; abrir detalhes; acompanhar situação e propostas; cancelar somente nos estados permitidos.

**Prestador:** explorar solicitações abertas disponíveis; filtrar por categoria e demais filtros aprovados; abrir detalhes; iniciar envio de proposta quando elegível.

**Estados:** carregando; lista com resultados; lista vazia com orientação contextual; filtros sem resultados; erro; paginação/carregamento adicional quando aplicável; solicitação encerrada/expirada.

**Ações e permissões:** os dados apresentados devem respeitar a propriedade e a visibilidade definida nos requisitos. A interface não deve expor endereço completo ou dados privados do cliente.

**Planejamento necessário:** deixar explícitas as diferenças de conteúdo e ações entre cliente e prestador, inclusive no mobile.

### 5.5 Detalhe da solicitação — `/requests/[requestId]`

**Objetivo:** apresentar contexto suficiente para acompanhar a solicitação ou decidir enviar uma proposta.

**Conteúdo:** título, descrição, categoria, modalidade, localização permitida, prazo desejado, anexos autorizados, estado e informações de publicação.

**Cliente:** acompanhar a própria solicitação, consultar propostas relacionadas e executar ações permitidas pelo estado.

**Prestador:** analisar solicitação disponível e enviar proposta se elegível; não visualizar dados privados que não devam ser públicos.

**Estados:** carregando; encontrada; não encontrada; acesso negado; encerrada/cancelada/expirada; erro; anexos indisponíveis; formulário de proposta aberto, validando, enviado ou com erro.

### 5.6 Propostas — `/proposals`

**Objetivo:** centralizar as propostas relacionadas ao usuário sem misturar ações de papéis diferentes.

**Cliente:** consultar propostas recebidas nas próprias solicitações; comparar valor, descrição e prazo; aceitar ou recusar proposta pendente.

**Prestador:** consultar propostas enviadas e seus estados; editar ou retirar somente quando permitido; acompanhar decisões.

**Estados:** carregando; com resultados; vazio; filtros sem resultados; erro; proposta pendente; aceita; recusada; retirada; cancelada; expirada; ação em andamento e resultado da ação.

**Planejamento necessário:** definir uma hierarquia clara para separar “recebidas” e “enviadas” (abas, filtros ou seções), sem misturar dados nem ações incompatíveis.

### 5.7 Contratações — `/contracts`

**Objetivo:** acompanhar o serviço contratado e as etapas financeiras relacionadas.

**Cliente:** visualizar prestador, escopo acordado, estado da execução, pagamentos do sinal e saldo, histórico e ações permitidas.

**Prestador:** visualizar serviços contratados, dados necessários à execução, estado dos pagamentos e ação de concluir serviço quando permitida.

**Estados visuais que devem ser explicados:** aguardando pagamento inicial; em andamento; serviço concluído/aguardando pagamento final; quitado; cancelado; pagamento pendente, em processamento, falho ou expirado conforme os estados reais do domínio.

**Requisitos de apresentação:** diferenciar claramente estado da contratação e estado de cada pagamento; indicar ambiente Sandbox/Staging quando aplicável; nunca apresentar pagamento como confirmado sem confirmação válida do gateway.

**Planejamento necessário:** detalhar se lista e detalhe da contratação serão uma única tela com expansão ou telas separadas. Preservar a regra de negócio e evitar criar estados novos por decisão visual.

### 5.8 Diretório de prestadores — `/providers`

**Objetivo:** ajudar clientes a encontrar prestadores relevantes.

**Conteúdo:** busca/filtros aprovados, cartões com informações públicas, estado de carregamento, resultados e paginação quando aplicável.

**Estados:** carregando; resultados; vazio; nenhum resultado para filtros; erro; filtros aplicados.

**Ações:** ajustar filtros e abrir perfil público. Não exibir informações privadas ou dados não disponibilizados para descoberta pública.

### 5.9 Perfil público do prestador — `/providers/[providerId]`

**Objetivo:** apresentar informações profissionais públicas para apoiar a decisão do cliente.

**Conteúdo:** nome/apresentação pública, descrição profissional, categorias/serviços e demais informações explicitamente públicas e existentes no modelo.

**Estados:** carregando; perfil encontrado; perfil indisponível/inativo; não encontrado; erro.

**Ações:** voltar à busca; iniciar contato/solicitação conforme capacidades existentes e regras aprovadas. Não inventar chat ou contratação direta se não fizer parte do fluxo implementado.

### 5.10 Meu perfil profissional — `/profile`

**Objetivo:** permitir que o prestador mantenha os dados profissionais e a visibilidade do perfil.

**Conteúdo/ações:** consultar e editar informações próprias; gerenciar categorias/serviços, apresentação, anexos ou demais campos suportados; controlar visibilidade conforme as regras existentes.

**Estados:** carregando; preenchido; salvando; salvo; erro de validação; erro de persistência; perfil incompleto, quando houver critério definido.

**Privacidade:** dados privados e de autenticação nunca devem aparecer no perfil público.

### 5.11 Notificações — `/notifications`

**Objetivo:** apresentar eventos relevantes e permitir acompanhar o contexto de cada notificação.

**Conteúdo/ações:** lista paginada; contador de não lidas; marcar uma como lida; marcar todas como lidas; abrir destino contextual somente após autorização.

**Estados:** carregando; lista; vazia; erro; não lidas; todas lidas; notificação expirada ou recurso contextual indisponível.

**Observação:** canais externos (e-mail, SMS e push) não devem ser sugeridos como disponíveis enquanto não implementados.

## 6. Telas/áreas necessárias ainda não encontradas como rotas dedicadas

A definição do produto e os requisitos do MVP incluem processos que precisam de uma experiência acessível. O inventário de páginas atual não mostra rotas dedicadas para todos eles.

| Área necessária | Perfis | Experiência que precisa existir | Situação / observação |
|---|---|---|---|
| Recuperação e redefinição de acesso | Visitante | Solicitar recuperação, definir nova senha e receber feedback | Confirmar se existe fluxo embutido ou se faltam telas/rotas |
| Verificação de e-mail | Usuário recém-cadastrado | Entender estado da verificação, confirmar/repetir quando aplicável | Requisitos citam fluxo local/simulado; auditar comportamento por ambiente |
| Histórico financeiro | Cliente e prestador participante | Consultar pagamentos do sinal e saldo, status e referências | Pode estar integrado à contratação; confirmar cobertura real antes de criar rota |
| Ocorrências e manifestações | Cliente e prestador participantes | Abrir ocorrência, enviar informações/evidências e acompanhar análise | Requisito de MVP; não há rota dedicada no inventário |
| Análise administrativa | Administrador | Fila de casos, detalhes, evidências, solicitação de esclarecimentos e decisão justificada | Não há área/rota administrativa no inventário |
| Revisão administrativa | Administrador/superadministrador e partes conforme regra | Acompanhar pedido de revisão e decisão | Não há rota dedicada no inventário |
| Gestão de contas administrativas | Superadministrador | Consultar e gerir contas/atribuições com auditoria | Não há rota dedicada no inventário |
| Cancelamento e reembolso | Partes e administração conforme permissões | Explicar solicitação, análise, estado e resultado real/simulado | Pode compor detalhes da contratação/ocorrência; precisa de mapeamento funcional |

Esta tabela não autoriza inventar políticas, transições, prazos ou permissões. Quando a experiência depender de regra ainda não especificada, registrar a lacuna e encaminhar para decisão do responsável.

## 7. Navegação global

A estrutura de navegação deve ser consistente e adaptada ao perfil:

- Marca/início acessível em todas as áreas adequadas.
- Acesso às áreas de trabalho relevantes ao papel atual.
- Indicador e acesso a notificações para usuários autenticados, respeitando o estado da FEAT-007.
- Identificação da conta e ação de sair.
- Navegação móvel equivalente, sem remover ações essenciais.
- Estados ativos de navegação, foco por teclado e nomes acessíveis.
- Links profundos devem validar autenticação, autorização e existência do recurso no servidor.

**Proposta inicial de agrupamento:**

| Área | Cliente | Prestador | Administração |
|---|---|---|---|
| Início | Sim | Sim | Sim, conforme área implementada |
| Solicitações | Minhas solicitações | Explorar solicitações | Consulta conforme permissão aprovada |
| Propostas | Recebidas | Enviadas | Conforme necessidade/permissão aprovada |
| Contratações | Minhas contratações | Serviços contratados | Consulta conforme permissão aprovada |
| Prestadores | Buscar prestadores | Não aplicável como ação principal | Não aplicável como ação principal |
| Perfil | Dados de conta existentes | Perfil profissional | Conta administrativa |
| Notificações | Sim | Sim | Sim, conforme implementação |

A matriz acima é uma proposta de navegação, não uma alteração de autorização. A matriz definitiva deve refletir os requisitos e a implementação do backend.

## 8. Padrão obrigatório de estados de tela

Cada tela deve ser projetada e testada, quando aplicável, para:

1. Inicial/pronta.
2. Carregando (incluindo carregamento parcial quando necessário).
3. Sucesso com dados.
4. Vazia, com explicação e próxima ação contextual.
5. Busca/filtro sem resultados.
6. Erro recuperável, com ação de tentar novamente quando seguro.
7. Erro não recuperável, recurso não encontrado ou acesso negado.
8. Ação em andamento, com prevenção de submissões duplicadas.
9. Dados desatualizados, quando houver risco de decisão baseada em informação antiga.
10. Layout responsivo para desktop, tablet e mobile.

Estados devem refletir dados reais e respostas do backend; não mascarar falhas de integração como listas vazias.

## 9. Requisitos transversais de UX e qualidade

- Aplicar os princípios e critérios de `docs/05-design-system.md`.
- Usar linguagem clara em português brasileiro e explicar estados de negócio sem jargão interno.
- Manter acessibilidade por teclado, foco visível, semântica, rótulos, mensagens associadas aos campos e contraste adequado.
- Evitar depender exclusivamente de cor ou ícone para comunicar estado.
- Confirmar ações destrutivas e preservar histórico conforme requisitos.
- Mostrar valores, prazos e estados financeiros com precisão; indicar Sandbox/Staging de forma persistente quando aplicável.
- Preservar privacidade e autorização no servidor; não expor endereço, contato ou dados pessoais indevidos.
- Em telas pequenas, priorizar ações principais e evitar rolagem horizontal desnecessária.
- Não adicionar gráficos, indicadores ou números sem fonte de dados real e significado definido.

## 10. Relação com requisitos e implementação

Cada tela deverá ser vinculada aos requisitos funcionais correspondentes em `docs/02-functional-requirements.md`, às regras de domínio, aos endpoints e aos testes. Quando uma tela cobrir vários requisitos, registrar todos os IDs relevantes no checklist de auditoria.

A implementação de cada tela deverá ter:
- critérios de aceite observáveis;
- testes unitários de componentes/lógica quando pertinentes;
- testes de integração para chamadas e permissões;
- E2E das jornadas críticas;
- validação de acessibilidade e responsividade;
- evidência de estados vazios, erro e carregamento.

## 11. Próximas etapas de trabalho

Executar a evolução nesta ordem, sem reescrever telas que já atendem aos critérios:

1. Auditar cada rota existente contra esta especificação e os requisitos funcionais.
2. Marcar cada item como **Completo**, **Parcial**, **Ausente**, **Bloqueado** ou **N/A**, anexando evidência.
3. Resolver a decisão de produto da página inicial: landing pública adaptativa ou dashboard dedicado para autenticados.
4. Mapear lacunas das jornadas de recuperação/verificação de conta, pagamentos, ocorrências e administração.
5. Priorizar as lacunas do MVP por dependência e risco, sem implementar regras ainda não aprovadas.
6. Criar ou atualizar testes E2E para validar a navegação entre as telas e os perfis.
7. Atualizar este documento sempre que rotas, telas, navegação ou decisões de produto mudarem.

## 12. Fontes consultadas

- `apps/web/src/app/**/page.tsx` e workspaces correspondentes na branch `main`.
- `docs/01-product-definition.md`.
- `docs/02-functional-requirements.md`.
- `docs/05-design-system.md`.
- `docs/11-development-guidelines.md`.
- `docs/known-issues-and-resolutions.md`.

Este documento é um mapa de planejamento. Não substitui os requisitos funcionais, ADRs, regras de autorização, contratos de API ou critérios de aceite das Features.
