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

## 2. Próximos tópicos a especificar

- Estados e regras das propostas;
- Estados da contratação e do serviço;
- Estados das transações e confirmação pelo gateway;
- Autenticação, autorização e permissões;
- Regras para cancelamentos, falhas e expiração.
