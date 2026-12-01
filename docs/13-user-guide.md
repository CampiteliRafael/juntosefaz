# Guia do Usuário — MVP

Este guia descreve os fluxos disponíveis para clientes, prestadores e administradores. Os nomes de menus e ações podem variar um pouco conforme o papel da conta.

## 1. Criar uma conta e entrar

1. Abra `/register`.
2. Escolha **Cliente** ou **Prestador** e preencha os dados solicitados.
3. Após o cadastro, acesse `/login` e entre com seu e-mail e senha.

A verificação de e-mail está desativada nesta versão. A recuperação automática de senha também não está disponível; se não conseguir entrar, procure o responsável pela plataforma.

## 2. Usar a plataforma como cliente

### Publicar uma solicitação

1. Acesse **Solicitações** e escolha a opção para publicar.
2. Informe o título, a descrição, a categoria, a modalidade e o prazo desejado.
3. Para um serviço presencial, informe cidade e estado. Anexe fotos ou documentos de referência se forem úteis.
4. Envie a solicitação e acompanhe as propostas recebidas no detalhe dela.

Compare o escopo, o preço e o prazo de cada proposta. Ao aceitar uma proposta, a contratação correspondente aparece em **Contratações**.

### Acompanhar uma contratação

Em **Contratações**, consulte o estado do serviço e das etapas de pagamento. Não confunda o estado da contratação com o estado de um pagamento: são informações distintas.

Se as duas partes concordarem em encerrar a contratação, uma delas pode propor o cancelamento consensual e registrar os termos. A outra parte precisa aceitar para que o acordo seja confirmado.

Para solicitar um cancelamento unilateral, use a ação disponível na contratação, informe o motivo e acompanhe o estado do pedido. A solicitação não encerra automaticamente uma ocorrência aberta; acompanhe separadamente a ocorrência e o status de eventual reembolso.

### Registrar um problema

1. Abra **Ocorrências** em `/occurrences`.
2. Escolha a contratação, descreva o fato e, se necessário, anexe evidências.
3. A outra parte recebe uma notificação interna e pode responder dentro do prazo mostrado.
4. Acompanhe as mensagens, decisões e eventual revisão na página da ocorrência.

Uma ocorrência não determina automaticamente quem tem razão. A análise é feita por um administrador, considerando as informações e evidências disponíveis.

## 3. Usar a plataforma como prestador

1. Crie uma conta como **Prestador** e preencha seu perfil profissional em **Meu perfil**.
2. Em **Solicitações**, consulte oportunidades abertas e use os filtros disponíveis.
3. Abra uma solicitação adequada e envie uma proposta com preço, descrição do serviço e prazo estimado.
4. Acompanhe as propostas enviadas em **Minhas propostas** e as contratações aceitas em **Contratações**.

Se houver um problema durante uma contratação, use **Ocorrências** para registrar os fatos e responder à manifestação da outra parte.

## 4. Notificações

As notificações ficam na área **Notificações** e no indicador exibido na aplicação. Elas são internas; esta versão não envia notificações por e-mail, SMS ou push.

## 5. Usar a plataforma como administrador

Contas ADMIN e SUPER_ADMIN não são criadas pelo cadastro público. O acesso é concedido pelo processo administrativo da plataforma. No primeiro acesso, use a senha temporária fornecida e defina uma senha permanente quando solicitado.

- **ADMIN:** acompanha ocorrências atribuídas, analisa manifestações e evidências e registra decisões justificadas.
- **SUPER_ADMIN:** além das funções de ADMIN, pode gerir contas administrativas e atribuir ocorrências.

As operações administrativas são restritas e registradas. Não compartilhe senhas temporárias nem códigos de acesso.

### Revisar um bloqueio de conta

Se a conta estiver bloqueada, acesse `/account-review` e siga as instruções para enviar uma solicitação de revisão. O envio não remove o bloqueio. Guarde o código de consulta apresentado para verificar o resultado posteriormente.

## 6. Pagamentos e limitações desta versão

- Os pagamentos e reembolsos do Gateway Staging são simulações: não movimentam dinheiro e não comprovam recebimento ou estorno real.
- Não informe dados de pagamento reais em ambientes de demonstração.
- Recuperação de senha e verificação de e-mail não estão ativas.
- Chat em tempo real, aplicativo móvel nativo e notificações externas não fazem parte desta versão.

Em caso de dúvida sobre uma contratação, registre a ocorrência correspondente e acompanhe as notificações internas. Para problemas de acesso, procure o responsável pela plataforma.
