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
- Realizar o pagamento do sinal;
- Acompanhar a execução do serviço;
- Realizar o pagamento do saldo após a conclusão.

### Prestador

- Consultar solicitações disponíveis;
- Analisar os detalhes de uma solicitação;
- Enviar propostas com valor, descrição e prazo estimado;
- Acompanhar propostas enviadas e contratações aceitas;
- Atualizar o serviço para concluído.

## 6. Jornada principal

1. O cliente cria uma solicitação, descrevendo o serviço desejado e as informações necessárias.
2. O prestador consulta solicitações disponíveis e seleciona uma para avaliar.
3. O prestador envia uma proposta contendo, no mínimo, valor total, descrição e prazo estimado.
4. O cliente analisa a proposta e pode aceitá-la ou recusá-la.
5. Ao aceitar, o sistema registra a contratação e inicia a cobrança do sinal.
6. Após a confirmação do sinal pelo gateway, a contratação fica confirmada e o serviço pode ser executado.
7. Ao terminar o serviço, o prestador atualiza a contratação para concluída.
8. O sistema disponibiliza a cobrança do saldo ao cliente.
9. Após a confirmação do pagamento final, a contratação fica financeiramente quitada.

## 7. Regra de pagamento

O valor total aceito pelo cliente será dividido em duas cobranças independentes:

- **Sinal: 50%** do valor total, devido no momento da contratação;
- **Saldo: 50%** do valor total, devido após a conclusão do serviço.

Exemplo: para uma proposta de R$ 1.000,00, serão cobrados R$ 500,00 na contratação e R$ 500,00 após a conclusão.

Cada etapa deverá possuir seu próprio registro de pagamento e status. A aplicação só deverá considerar uma etapa paga após receber e validar a confirmação correspondente do gateway, conforme o mecanismo de integração adotado.

Nesta versão do produto, as duas cobranças serão tratadas como transações independentes. Não está previsto implementar divisão automática de valores, carteira digital, custódia ou repasse financeiro ao prestador.

## 8. Escopo inicial

O foco será entregar o fluxo principal de ponta a ponta:

- Identificação dos perfis de cliente e prestador;
- Criação e consulta de solicitações;
- Envio e consulta de propostas;
- Aceitação e recusa de propostas;
- Registro da contratação;
- Cobrança do sinal e do saldo;
- Consulta e apresentação dos status de pagamento;
- Atualização da contratação após a conclusão;
- Persistência das informações;
- Validação de dados e tratamento de erros.

## 9. Diferenciais a planejar

A implementação será avaliada conforme viabilidade e aderência aos critérios do desafio:

- Histórico de transações;
- Webhooks, caso suportados pelo gateway;
- Testes automatizados;
- Docker e Docker Compose;
- Deploy acessível para avaliação;
- Documentação da API;
- Boas práticas de segurança;
- Interface responsiva e consistente.

## 10. Fora do escopo inicial

Para manter o projeto viável dentro do prazo do desafio, não estão previstos inicialmente:

- Chat em tempo real;
- Avaliações e comentários;
- Sistema de comissões;
- Carteira digital ou repasses automáticos;
- Parcelamento;
- Negociação de contrapropostas;
- Aplicativos móveis;
- Gestão avançada de disputas, cancelamentos e reembolsos.

Esses itens poderão ser reconsiderados apenas se o fluxo obrigatório estiver concluído e testado.

## 11. Premissas e decisões pendentes

- O gateway será utilizado exclusivamente em ambiente Sandbox/Staging, sem movimentação de dinheiro real.
- O gateway ainda será escolhido após análise da documentação e dos recursos disponíveis.
- Os mecanismos de confirmação de pagamento (consulta, webhook ou ambos) serão definidos após a escolha do gateway.
- Regras detalhadas para cancelamentos, falhas, expiração de propostas e reembolsos ainda serão especificadas.
- O nome, identidade visual e tecnologias serão definidos em etapas posteriores.

## 12. Critério de sucesso

O produto será considerado funcional quando um cliente conseguir criar uma solicitação, um prestador enviar uma proposta, o cliente aceitá-la, realizar o pagamento do sinal, acompanhar a contratação, e concluir o pagamento do saldo após a conclusão do serviço — com os dados persistidos e os estados refletindo corretamente as confirmações do gateway.
