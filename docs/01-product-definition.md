# Definição do Produto

> Status: definição inicial  
> Projeto: desafio técnico — Desenvolvedor Full Stack Júnior

## 1. Visão geral

A aplicação será uma plataforma de contratação de serviços baseada em solicitações de orçamento. Clientes descrevem o serviço de que precisam, prestadores analisam as solicitações e enviam propostas com preço e prazo. Quando o cliente aceita uma proposta, a contratação é realizada com pagamento dividido em duas etapas.

O nome do produto permanece provisório e será definido posteriormente.

## 2. Problema e proposta de valor

A plataforma busca organizar o processo de contratação de serviços em um único ambiente, conectando clientes e prestadores e oferecendo clareza sobre solicitações, propostas, contratações e pagamentos.

## 3. Objetivo do produto

Entregar uma aplicação web funcional que demonstre:

- Fluxos distintos para clientes e prestadores;
- Criação e acompanhamento de solicitações de serviço;
- Envio e decisão sobre propostas comerciais;
- Criação e acompanhamento de pagamentos por meio de um gateway em ambiente Sandbox/Staging;
- Persistência dos dados e consistência dos estados da contratação e das transações.

O objetivo de qualidade é buscar a maior pontuação possível em todos os critérios do desafio: funcionalidade, integração com gateway, organização e qualidade do código, segurança e validação, experiência do usuário e documentação.

## 4. Princípios de execução e qualidade

- Planejar os requisitos e as decisões técnicas antes de implementar funcionalidades relevantes.
- Relacionar cada critério de avaliação a funcionalidades, testes e evidências verificáveis.
- Desenvolver e testar incrementalmente, mantendo o sistema executável.
- Priorizar integração real em Sandbox/Staging, sem simular confirmações de pagamento como se fossem reais.
- Aplicar autenticação, autorização por perfil, validação de entradas, tratamento consistente de erros e proteção de credenciais.
- Avaliar diferenciais do desafio pelo impacto na avaliação, risco e custo de implementação.
- Manter a documentação alinhada ao comportamento efetivamente implementado.
- Registrar o uso de ferramentas de IA, as etapas em que foram utilizadas e as revisões e validações realizadas pelo candidato.

A meta de buscar pontuação máxima orienta o planejamento, mas não representa garantia de nota. A qualidade será demonstrada por funcionalidades concluídas, testes e evidências de execução.

## 5. Perfis de usuário

### Cliente

- Cadastrar e acompanhar suas solicitações;
- Consultar propostas recebidas;
- Aceitar ou recusar propostas;
- Iniciar o pagamento do sinal e acompanhar sua confirmação;
- Acompanhar a execução do serviço;
- Iniciar o pagamento do saldo após a conclusão e acompanhar sua confirmação.

### Prestador

- Consultar solicitações disponíveis;
- Analisar os detalhes de uma solicitação;
- Enviar propostas com valor, descrição e prazo estimado;
- Acompanhar propostas enviadas e contratações aceitas;
- Atualizar o serviço para concluído.

### Administrador

- Consultar e analisar ocorrências e manifestações;
- Solicitar esclarecimentos e avaliar evidências apresentadas pelas partes;
- Registrar decisões justificadas e analisar pedidos de revisão;
- Executar ações de moderação e acompanhamento administrativo conforme suas permissões.

O perfil SUPER_ADMIN também poderá gerenciar contas administrativas e atribuições, respeitando as regras de autorização, impedimento e auditoria definidas nos requisitos funcionais.

## 6. Jornada principal

1. O cliente cria uma solicitação, descrevendo o serviço desejado e as informações necessárias.
2. O prestador consulta solicitações disponíveis e seleciona uma para avaliar.
3. O prestador envia uma proposta contendo, no mínimo, valor total, descrição e prazo estimado.
4. O cliente analisa a proposta e pode aceitá-la ou recusá-la.
5. Ao aceitar, o sistema cria a contratação no estado `AWAITING_INITIAL_PAYMENT` e disponibiliza a cobrança do sinal.
6. O cliente inicia o pagamento do sinal. A contratação só passa para `IN_PROGRESS` após a confirmação válida do gateway; então o serviço pode ser executado.
7. Ao terminar o serviço, o prestador atualiza a contratação para concluída.
8. O sistema disponibiliza a cobrança do saldo ao cliente.
9. Após a confirmação do pagamento final, a contratação fica financeiramente quitada.

## 7. Regra de pagamento

O valor total aceito pelo cliente será dividido em duas cobranças independentes:

- **Sinal: 50%** do valor total, devido no momento da contratação;
- **Saldo: 50%** do valor total, devido após a conclusão do serviço.

Exemplo: para uma proposta de R$ 1.000,00, serão cobrados R$ 500,00 na contratação e R$ 500,00 após a conclusão.

Cada etapa deverá possuir seu próprio registro de pagamento e status. O cliente inicia a tentativa de pagamento, mas a aplicação só deverá considerar a etapa paga após receber e validar a confirmação correspondente do gateway, por webhook, consulta à API ou combinação dos mecanismos, conforme os recursos documentados e a integração adotada. A interface nunca poderá declarar um pagamento como confirmado apenas com base no retorno do navegador ou em uma ação do usuário.

Nesta versão do produto, as duas cobranças serão tratadas como transações independentes. Não está previsto implementar divisão automática de valores, carteira digital, custódia ou repasse financeiro ao prestador.

## 8. Escopo do MVP

O MVP deverá ser funcional e completo em relação aos processos centrais da plataforma. Não será apenas uma demonstração isolada do gateway: os perfis envolvidos deverão percorrer a jornada de solicitação, proposta, contratação, execução, pagamento e acompanhamento, com regras de negócio, permissões, persistência e tratamento dos caminhos alternativos necessários.

Fazem parte do MVP:

- Cadastro, autenticação, verificação de e-mail em fluxo local/simulado e recuperação de acesso conforme os requisitos funcionais;
- Perfis e permissões de cliente, prestador e administração, incluindo operações administrativas necessárias ao funcionamento seguro;
- Perfil e consulta de prestadores;
- Criação, consulta, edição quando permitida, cancelamento e expiração de solicitações;
- Envio, edição, retirada, consulta, aceitação e recusa de propostas;
- Criação e acompanhamento da contratação e execução do serviço;
- Pagamento do sinal e do saldo em Sandbox/Staging, incluindo criação, consulta, reconciliação, falhas, expiração e novas tentativas seguras;
- Webhooks, quando disponibilizados e documentados pelo gateway escolhido;
- Histórico financeiro e de contratações;
- Cancelamentos, ocorrências, manifestações, análise administrativa, revisão e tratamento de reembolsos conforme as regras aprovadas e as capacidades do gateway;
- Notificações internas necessárias para comunicar eventos e prazos;
- Painéis de cliente, prestador e administração necessários para executar e acompanhar os processos;
- Validação, autorização no back-end, auditoria, tratamento de erros, segurança e consistência dos estados;
- Testes automatizados unitários, de integração e E2E para os cenários implementados;
- Docker e Docker Compose;
- Documentação da API;
- Interface responsiva e acessível para os fluxos previstos.

A implementação deverá respeitar as limitações reais do gateway. Recursos não suportados deverão ser documentados e tratados por fluxo seguro, sem simular confirmações ou resultados financeiros.

## 9. Fora do MVP

Ficam para evoluções futuras funcionalidades que agregam valor, mas não são necessárias para completar os processos operacionais centrais, por exemplo:

- Avaliações, notas, comentários e reputação;
- Favoritos e listas personalizadas;
- Chat em tempo real;
- Sistema de comissões, carteira digital, custódia ou repasses automáticos;
- Parcelamento e negociação de contrapropostas;
- Aplicativos móveis nativos.

A exclusão de uma funcionalidade deverá ser justificada por não comprometer a conclusão segura e consistente dos fluxos centrais. Não deverão ser removidos apenas por conveniência caminhos alternativos necessários, como falhas, cancelamentos, expiração, autorização, ocorrências e reconciliação de pagamentos.

## 10. Entregáveis de qualidade e documentação

A entrega incluirá testes automatizados unitários, de integração e E2E, Docker/Docker Compose, documentação da API e documentação técnica organizada. Cada implementação deverá ter seu checklist de implementação preenchido, com requisitos relacionados, cenários, testes executados, resultados e evidências. O guia de implementação funcionará como registro de check-in de todas as entregas.

Os documentos do projeto incluirão definição do produto, requisitos funcionais, guia de implementação e check-in, arquitetura e decisões arquiteturais, Design System, documentação da API, estratégia e matriz de testes, guia de ambiente/operação e, ao final, guia do usuário em linguagem não técnica.

A documentação deverá refletir o comportamento realmente implementado. Itens planejados não poderão ser apresentados como funcionalidades disponíveis.

## 11. Gateway de pagamento e premissas técnicas

A Pagsmile foi escolhida como gateway do projeto. O objetivo desta integração é demonstrar tecnicamente o ciclo de pagamentos em ambiente de testes (Sandbox), sem movimentação de dinheiro real e sem implantação em produção no escopo atual.

A documentação pública consultada apresenta uma API Payin com os seguintes elementos:

- **Ambiente de testes:** base URL documentada como `https://gateway-test.pagsmile.com`.
- **Autenticação:** HTTP Basic com `app_id` e `security_key`; credenciais devem existir somente no backend, fornecidas por variáveis de ambiente e nunca versionadas, expostas ao frontend ou registradas em logs.
- **Checkout hospedado:** operação documentada `POST /trade/create`, que cria a cobrança e retorna, entre outros dados, `prepay_id` e `web_url`.
- **Integração direta:** operação documentada `POST /trade/pay`; não é a abordagem inicial escolhida para o MVP.
- **Notificações:** IPN/webhook configurado por `notify_url`, com eventos de mudança de estado.
- **Assinatura:** a documentação consultada descreve o cabeçalho `Pagsmile-Signature`, com timestamp e assinatura HMAC-SHA256. A validação deverá seguir exatamente a especificação da versão adotada e utilizar o corpo original da requisição.
- **Reembolsos:** a documentação Payin apresenta `POST /trade/refund`; disponibilidade e comportamento deverão ser validados no Sandbox.
- **Métodos:** PIX e cartão aparecem na documentação para o Brasil, mas a habilitação efetiva depende da conta e do ambiente de testes.

Referências oficiais consultadas:

- [Pagsmile — documentação de Checkout hospedado](https://docs.pagsmile.com/reference/payin/checkout-page)
- [Pagsmile — integração direta Payin](https://docs.pagsmile.com/reference/payin/submit-a-payin)
- [Pagsmile — dados de teste Sandbox](https://docs.pagsmile.com/reference/payin/data/data-for-test-sandbox)
- [Pagsmile — documentação geral](https://docs.pagsmile.com/)

### 11.1. Estratégia inicial de integração

A abordagem inicial será o Checkout hospedado da Pagsmile, por meio do backend. A aplicação deverá criar uma cobrança, armazenar os identificadores retornados e disponibilizar ao frontend somente a URL de checkout e os dados necessários à experiência do usuário.

O produto exige duas cobranças independentes por contratação:

- **INITIAL:** 50% do valor total, após a aceitação da proposta.
- **FINAL:** valor restante, correspondente a 50%, após a conclusão do serviço.

Cada etapa deverá possuir identificador interno, referência externa e tentativa próprias. O valor será armazenado em centavos inteiros; a etapa inicial será arredondada para baixo quando necessário, e a etapa final corresponderá ao total menos o valor inicial.

### 11.2. Notificações, estados e segurança

A confirmação financeira deverá ocorrer exclusivamente por mecanismo confiável da Pagsmile, como webhook autenticado e/ou consulta oficial à API. Redirecionamento do navegador, retorno do checkout ou ação do usuário não confirmam pagamento.

A documentação consultada lista estados/eventos como `SUCCESS`, `PROCESSING`, `AUTHORIZED`, `CANCEL`, `EXPIRED`, `REFUSED`, `REFUNDED`, `DISPUTE` e `CHARGEBACK`. O mapeamento desses valores para os estados internos deverá ser validado na versão efetivamente utilizada. Em particular, `AUTHORIZED` não deverá ser tratado automaticamente como pagamento concluído.

O endpoint de webhook deverá:

- Validar a assinatura conforme a documentação oficial da versão adotada;
- Processar eventos de forma idempotente, inclusive em caso de reenvio;
- Registrar identificadores, estado, data/hora e resultado técnico sem armazenar segredos ou dados completos de cartão;
- Responder conforme o protocolo documentado pelo gateway;
- Não permitir que eventos duplicados produzam efeitos financeiros ou transições repetidas.

A consulta à API deverá ser utilizada para reconciliação e recuperação de notificações perdidas ou inconclusivas. Antes de criar uma nova tentativa, o sistema deverá reconciliar a tentativa anterior quando houver possibilidade de aprovação, prevenindo cobranças duplicadas.

### 11.3. Pendências de validação no Sandbox

As informações públicas não comprovam que todos os recursos estejam habilitados para a conta ou disponíveis no Sandbox. Permanecem pendentes:

- Obter acesso autorizado ao Sandbox e credenciais de teste. Nenhuma credencial foi obtida até o momento.
- Confirmar a versão da API aplicável e conferir os endpoints, formatos e autenticação na referência correspondente.
- Confirmar habilitação de PIX e cartão de crédito à vista no ambiente de testes.
- Confirmar o endpoint e os parâmetros de consulta de pagamento; a referência de consulta encontrada não estava acessível de forma completa durante a pesquisa.
- Validar criação de duas cobranças independentes para uma mesma contratação.
- Validar assinatura, eventos, retentativas e resposta esperada dos webhooks.
- Validar expiração, cancelamento, falha, reembolso integral/parcial e estados intermediários.
- Confirmar dados de pagador exigidos e dados de teste permitidos.

Enquanto o acesso ao Sandbox não estiver disponível, o desenvolvimento poderá avançar com uma interface de gateway e um adaptador local de testes claramente identificado como simulado. Esse adaptador servirá somente para testes automatizados de regras internas e não poderá ser apresentado como integração real nem produzir evidência de confirmação da Pagsmile. A integração real será considerada validada somente após execução contra o Sandbox autorizado.

A API Payin descrita acima é a referência técnica inicial, não uma garantia de que os recursos estejam habilitados na conta. Não se deve misturar endpoints dessa referência com exemplos de outras versões ou demonstrações públicas baseadas em `payment_intents`. A compatibilidade comercial e operacional de uma futura operação em produção está fora do escopo desta entrega demonstrativa; o projeto não deverá ser usado para processar pagamentos reais.

## 12. Critério de sucesso

O produto será considerado funcional quando clientes e prestadores conseguirem percorrer a jornada de solicitação, proposta, contratação, execução e pagamento, com os dados persistidos e os estados refletindo corretamente as confirmações do gateway. Isso inclui tratar de forma consistente os caminhos alternativos previstos no MVP, como falhas e novas tentativas de pagamento, expiração de prazos, cancelamentos, ocorrências, decisões administrativas, reembolsos e reconciliação de transações. Nenhum estado financeiro poderá ser considerado concluído sem a confirmação correspondente do gateway.
