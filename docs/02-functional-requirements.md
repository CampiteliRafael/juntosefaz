# Requisitos Funcionais

> Status: em elaboração  
> Projeto: desafio técnico — Desenvolvedor Full Stack Júnior  
> Documento complementar à [Definição do Produto](./01-product-definition.md).

## 1. Solicitações de serviço

### 1.1. Atores

- **Cliente:** cria, consulta e acompanha suas próprias solicitações.
- **Prestador:** consulta solicitações abertas e envia propostas.

### 1.2. Requisitos

| ID | Requisito | Prioridade |
|---|---|---|
| RF-001 | O cliente deve conseguir criar uma solicitação informando os dados necessários para descrever o serviço desejado. | Essencial |
| RF-002 | O cliente deve conseguir listar e consultar somente as próprias solicitações. | Essencial |
| RF-003 | O prestador deve conseguir listar e consultar solicitações abertas disponíveis para propostas. | Essencial |
| RF-004 | O sistema deve impedir que uma solicitação encerrada receba novas propostas. | Essencial |
| RF-005 | Quando uma proposta for aceita, o sistema deve alterar a solicitação para contratada e impedir que outras propostas sejam aceitas para ela. | Essencial |
| RF-006 | O cliente deve conseguir cancelar uma solicitação, respeitando as regras de estado que serão especificadas. | A definir |

### 1.3. Estados da solicitação

| Estado | Significado |
|---|---|
| `OPEN` | Solicitação aberta, disponível para receber propostas. |
| `CONTRACTED` | Uma proposta foi aceita e a contratação foi criada. |
| `CANCELLED` | Solicitação cancelada pelo cliente. |
| `EXPIRED` | Solicitação expirou sem contratação. |

### 1.4. Regras de negócio

- Uma solicitação começa no estado `OPEN`.
- Somente solicitações `OPEN` podem receber propostas.
- Ao aceitar uma proposta, a solicitação passa para `CONTRACTED`.
- Uma solicitação `CONTRACTED`, `CANCELLED` ou `EXPIRED` não pode receber novas propostas nem ter outra proposta aceita.
- A aceitação de uma proposta e a atualização da solicitação devem ocorrer de forma consistente, evitando que duas propostas da mesma solicitação sejam aceitas simultaneamente.
- O prazo e as condições de expiração ainda serão definidos.
- As permissões e condições de cancelamento serão detalhadas antes da implementação.

## 2. Propostas

### 2.1. Requisitos

| ID | Requisito | Prioridade |
|---|---|---|
| RF-007 | O prestador deve conseguir enviar uma proposta para uma solicitação que esteja aberta. | Essencial |
| RF-008 | A proposta deve conter valor total, descrição do serviço proposto e prazo estimado. | Essencial |
| RF-009 | O prestador deve conseguir consultar as propostas que enviou e seus respectivos estados. | Essencial |
| RF-010 | O cliente deve conseguir consultar as propostas recebidas em suas solicitações. | Essencial |
| RF-011 | O cliente deve conseguir aceitar ou recusar uma proposta pendente de sua própria solicitação. | Essencial |
| RF-012 | O prestador deve conseguir retirar uma proposta enquanto ela estiver pendente. | Essencial |

### 2.2. Estados da proposta

| Estado | Significado |
|---|---|
| `PENDING` | Proposta enviada, aguardando decisão do cliente. |
| `ACCEPTED` | Proposta aceita pelo cliente. |
| `REJECTED` | Proposta recusada pelo cliente ou automaticamente encerrada após outra proposta ser aceita. |
| `WITHDRAWN` | Proposta retirada pelo prestador antes da decisão do cliente. |

### 2.3. Regras de negócio

- Uma proposta só pode ser criada para uma solicitação no estado `OPEN`.
- Uma proposta começa no estado `PENDING`.
- Somente o cliente proprietário da solicitação pode aceitar ou recusar suas propostas.
- Somente o prestador autor da proposta pode retirá-la.
- A retirada só é permitida enquanto a proposta estiver no estado `PENDING`.
- Quando uma proposta for aceita, todas as demais propostas `PENDING` da mesma solicitação passam automaticamente para `REJECTED`.
- Uma proposta aceita, recusada ou retirada não pode voltar ao estado `PENDING`.
- Uma proposta aceita não pode ser alterada ou retirada.
- A aceitação da proposta, a mudança da solicitação para `CONTRACTED` e a rejeição das demais propostas devem ser realizadas de forma atômica, evitando estados inconsistentes e contratações duplicadas.

## 3. Próximos tópicos a especificar

- Estados da contratação e do serviço;
- Estados das transações e confirmação pelo gateway;
- Autenticação, autorização e permissões;
- Regras para cancelamentos, falhas e expiração.
