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

## 11. Premissas e decisões técnicas pendentes

As principais regras de negócio e o escopo funcional do MVP estão definidos nos Requisitos Funcionais. Permanecem pendentes as decisões de implementação e identidade que dependem de análise técnica ou de produto:

- **Gateway de pagamento:** Pagsmile selecionada condicionalmente para o MVP. Antes de iniciar a integração, é obrigatório obter confirmação formal de que a Pagsmile aceita o modelo de marketplace da plataforma, no qual clientes pagam por serviços executados por prestadores independentes, além de confirmar o enquadramento contratual, o fluxo permitido de cobrança e o acesso ao Sandbox. A documentação pública contém restrições a intermediação/agregação de pagamentos em nome de terceiros; portanto, a compatibilidade não pode ser presumida.
- **Mecanismo de confirmação:** detalhar a integração Pagsmile após confirmar a versão da API aplicável à conta e ao Brasil. Priorizar webhooks autenticados quando disponíveis; utilizar consulta à API para reconciliação, recuperação de notificações perdidas e confirmação de estados inconclusivos.
- **Limitações operacionais financeiras:** validar no Sandbox os fluxos de PIX, cartão de crédito à vista, consulta, expiração, cancelamento e reembolso. Confirmar também os dados obrigatórios do pagador, limites, prazos e condições de habilitação de cada método. A aplicação não deverá simular confirmações.
- **Tecnologias e arquitetura:** definir a stack e as decisões arquiteturais na etapa de especificação técnica.
- **Nome e identidade visual:** definir em etapa própria, sem bloquear a consolidação dos requisitos funcionais.

A Pagsmile é a opção selecionada para o MVP, mas sua adoção permanece condicionada à confirmação formal de compatibilidade com o modelo de marketplace do produto. Antes de qualquer implementação, deverá ser esclarecido com o provedor se a plataforma pode cobrar clientes por serviços prestados por terceiros independentes, quem deverá figurar como comerciante/beneficiário da transação, quais responsabilidades cabem à plataforma e quais fluxos de liquidação são permitidos. A documentação pública da Pagsmile contém restrição a atuar como intermediário ou agregador de pagamentos em nome de terceiros; essa restrição precisa ser interpretada e validada diretamente com o provedor para o caso concreto. Também será necessário confirmar acesso ao Sandbox e recursos habilitados. Os testes serão realizados sem movimentação de dinheiro real. Se a Pagsmile não autorizar expressamente esse modelo, a escolha do gateway deverá ser reavaliada antes da implementação. As políticas funcionais de cancelamento, ocorrências, falhas, expiração e reembolsos já estão registradas nos Requisitos Funcionais; sua execução técnica deverá respeitar as capacidades efetivamente disponibilizadas pelo gateway aprovado.

## 12. Critério de sucesso

O produto será considerado funcional quando clientes e prestadores conseguirem percorrer a jornada de solicitação, proposta, contratação, execução e pagamento, com os dados persistidos e os estados refletindo corretamente as confirmações do gateway. Isso inclui tratar de forma consistente os caminhos alternativos previstos no MVP, como falhas e novas tentativas de pagamento, expiração de prazos, cancelamentos, ocorrências, decisões administrativas, reembolsos e reconciliação de transações. Nenhum estado financeiro poderá ser considerado concluído sem a confirmação correspondente do gateway.
