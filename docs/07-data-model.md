# Modelo de Dados

> Status: modelo conceitual. PostgreSQL, Prisma ORM e Prisma Migrate foram aprovados. Os registros de sessão também serão persistidos no PostgreSQL. Tipos físicos, nomes de tabelas/colunas, índices e cardinalidades finais serão definidos na modelagem e nas migrações.

## 1. Tecnologia de persistência aprovada

- **Banco de dados:** PostgreSQL.
- O PostgreSQL está aprovado como banco relacional.
- Prisma ORM será utilizado como camada de acesso tipada e Prisma Migrate para versionar e aplicar migrações.
- A versão do servidor e os detalhes físicos do schema serão definidos na implementação.
- O esquema físico deverá utilizar recursos relacionais e restrições do PostgreSQL quando adequados, com migrações versionadas.

## 2. Princípios

- Persistir dados necessários à jornada e à auditoria.
- Aplicar integridade referencial e restrições no banco.
- Representar dinheiro em unidades inteiras (centavos) e moeda.
- Separar contratação, etapas de pagamento e tentativas.
- Não armazenar dados completos de cartão, códigos de segurança ou credenciais do gateway.
- Guardar apenas dados externos necessários à rastreabilidade, sanitizados.
- Definir política de retenção e exclusão conforme requisitos funcionais e obrigações aplicáveis.

## 3. Entidades conceituais

Os registros de sessão serão persistidos no PostgreSQL. A modelagem física deverá armazenar somente os dados necessários à validação, expiração e revogação da sessão, sem persistir o valor bruto do identificador apresentado no cookie.

| Entidade | Responsabilidade |
|---|---|
| User | Identidade, credenciais protegidas, estado da conta e papel |
| Session | Sessão autenticada do usuário, identificador protegido, validade e encerramento |
| AuthAttemptState | Estado agregado de falhas, nível progressivo, janela e penalidade por chave derivada de conta ou IP |
| SecurityAlert | Alerta de segurança por limiares de tentativas negadas, com escopo e prioridade |
| ClientProfile | Informações específicas do cliente |
| ProviderProfile | Informações específicas do prestador e disponibilidade |
| ServiceRequest | Solicitação publicada pelo cliente |
| Proposal | Oferta enviada por prestador para uma solicitação |
| Contract | Relação formada após aceite da proposta e execução do serviço |
| Payment | Etapa financeira INITIAL ou FINAL associada à contratação |
| PaymentAttempt | Tentativa individual de iniciar/acompanhar uma etapa no gateway |
| Occurrence | Manifestação ou disputa relacionada à contratação |
| OccurrenceMessage | Mensagem vinculada à ocorrência |
| Notification | Notificação interna e seu ciclo de leitura/expiração/exclusão |
| AuditEvent | Registro de ação relevante e ator responsável |

### 3.1. Modelo físico inicial de contas e perfis (TASK-010)

A primeira implementação física materializa as entidades conceituais abaixo, sem antecipar estados de conta ainda não especificados:

- **User:** `id` UUID, `fullName`, `email` aparado para exibição/contato, `emailNormalized` (trim + lowercase) com unicidade, `passwordHash` Argon2id, `role` (`CLIENT`, `PROVIDER`, `ADMIN`, `SUPER_ADMIN`), `emailVerifiedAt` nullable, `createdAt` e `updatedAt`.
- **ClientProfile:** relação 1:1 com User e telefone opcional.
- **ProviderProfile:** relação 1:1 com User, nome profissional/comercial, descrição dos serviços, telefone, cidade/estado opcionais, categorias (`ServiceCategory[]`) e modalidades (`ServiceMode[]`).

As operações públicas de criação aceitam somente `CLIENT` e `PROVIDER`; contas administrativas exigem provisionamento próprio e não são criadas por cadastro público. User e perfil são gravados na mesma transação. A criação deixa `emailVerifiedAt` nulo e persiste somente o hash da senha.

O campo `emailNormalized` remove espaços externos e aplica lowercase; não remove pontos nem sufixos `+` e não aplica regras específicas de provedores. O valor original aparado permanece em `email`. Essa normalização é uma convenção técnica para unicidade e busca, não uma regra de equivalência específica de provedor.

Esta etapa não define estado de bloqueio/encerramento da conta, sessões, tokens de verificação/recuperação nem ativação pública do perfil. Esses comportamentos permanecem sujeitos às decisões e Tasks próprias.

### 3.2. Tokens de verificação de e-mail (TASK-011)

`EmailVerificationToken` pertence a um User e armazena somente `tokenHash` SHA-256, `expiresAt`, `usedAt`, `invalidatedAt` e `createdAt`. O hash é único; índices por usuário/data e expiração apoiam o ciclo de vida. A exclusão do User é restrita enquanto existirem tokens/registros associados.

O token original é gerado com 32 bytes criptograficamente seguros e codificado em Base64URL; existe apenas em memória para entrega interna futura. A validade aprovada é de 24 horas. A emissão substitui tokens anteriores não usados; a confirmação consome o token e atualiza `emailVerifiedAt` na mesma transação.

A tabela não representa a entrega do link. O mecanismo local/restrito de disponibilização, sem envio real de e-mail, resposta pública ou logs comuns, permanece pendente em Task própria.

## 4. Relações conceituais

```mermaid
erDiagram
  USER ||--o{ SESSION : owns
  USER ||--o| CLIENT_PROFILE : has
  USER ||--o| PROVIDER_PROFILE : has
  USER ||--o{ SERVICE_REQUEST : creates
  SERVICE_REQUEST ||--o{ PROPOSAL : receives
  USER ||--o{ PROPOSAL : submits
  PROPOSAL ||--o| CONTRACT : accepted_as
  CONTRACT ||--o{ PAYMENT : has
  PAYMENT ||--o{ PAYMENT_ATTEMPT : records
  CONTRACT ||--o{ OCCURRENCE : may_have
  OCCURRENCE ||--o{ OCCURRENCE_MESSAGE : contains
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ AUDIT_EVENT : performs
```

O diagrama é conceitual e não substitui as regras de cardinalidade e integridade que serão definidas nas migrações.

## 5. Controle de tentativas de autenticação

A política progressiva aprovada no ADR-0013 requer persistência no PostgreSQL do estado de contagem por chave de conta e por IP, de forma independente. Os identificadores serão armazenados como versão + digest HMAC-SHA-256, nunca como e-mail/IP bruto. Conforme ADR-0018, a rotação admite uma chave ativa e uma anterior; consultas durante a compatibilidade derivam ambos os identificadores e a migração do estado antigo para a versão ativa ocorre atomicamente, preservando eventos e progressão. A chave anterior permanece disponível por pelo menos 24 horas após a rotação e até não haver registros que dependam dela. A modelagem física ainda será definida na implementação; não há migration nem tabela implementada nesta etapa.

Campos conceituais a avaliar para AuthAttemptState:
- Identificador interno e tipo da chave (ACCOUNT ou IP).
- Identificador derivado protegido (HMAC ou mecanismo equivalente), nunca e-mail ou IP bruto como chave persistida sem proteção.
- Início/fim da janela de contagem e contador do ciclo atual.
- Nível atual da progressão.
- Instante da última falha e instante final da penalidade ativa.
- Datas de criação e atualização.

Restrições conceituais:
- Unicidade por tipo de chave e identificador derivado.
- Atualização atômica/transacional para suportar tentativas concorrentes.
- Reinício do nível após 24 horas sem falhas; login bem-sucedido não zera a progressão.
- A expiração da penalidade não apaga o nível; a limpeza de registros inativos depende de política de retenção a definir.
- Não armazenar senhas, cookies, tokens de sessão ou valores brutos de identificadores em logs.

Os alertas de segurança permanecem uma responsabilidade distinta e poderão exigir entidade/estrutura própria para prioridade, chave de agregação, janela e estado de tratamento. A estrutura física deverá evitar duplicar ou confundir alertas com penalidades.

## 6. Pagamentos

Uma contratação possui duas etapas independentes:
- `INITIAL`: metade inicial do valor.
- `FINAL`: saldo restante.

Cada etapa possui seu próprio registro e uma ou mais tentativas rastreáveis conforme as regras de retry. Uma tentativa não deve sobrescrever a evidência de uma tentativa anterior.

Campos conceituais de Payment:
- Identificador interno.
- Identificador da contratação.
- Etapa (`INITIAL` ou `FINAL`).
- Valor em centavos.
- Moeda.
- Estado interno.
- Datas de criação e atualização.

Campos conceituais de PaymentAttempt:
- Identificador interno.
- Identificador do pagamento.
- Referência enviada ao gateway.
- Identificador externo retornado, quando existir.
- Estado e resposta normalizada.
- Ambiente e indicador de simulação.
- Código HTTP e metadados técnicos sanitizados.
- Datas de início e conclusão.

Não armazenar token Bearer, dados completos de cartão, código de segurança ou segredos em payloads persistidos.

## 7. Integridade e consistência

- Uma contratação não pode ter mais de um pagamento ativo por etapa, conforme política de tentativas definida.
- A soma das etapas deve corresponder exatamente ao valor contratado.
- A contratação só avança conforme as confirmações previstas nas regras funcionais.
- Operações de atualização de estado devem ser atômicas.
- Eventos ou callbacks repetidos não podem duplicar efeitos.
- Exclusões devem respeitar dependências, auditoria e políticas de retenção.
- A API Staging não é fonte de persistência: o histórico pertence ao banco local.

## 8. Índices e restrições a avaliar

Na implementação, avaliar:
- Índices para chaves estrangeiras e consultas frequentes.
- Unicidade de referências internas e chaves de idempotência.
- Restrições para valores positivos e enums válidos.
- Índices compostos para listagens por proprietário, estado e data.
- Índices únicos por tipo de chave e identificador HMAC para estado de autenticação.
- Índices por instante final de penalidade/última falha para avaliação e limpeza de estados expirados.
- Transações para aceite de proposta, criação de contratação e alterações financeiras.

## 9. Evolução

Atualizar este documento quando houver alteração de entidade, relacionamento, restrição, estado ou política de retenção. Toda alteração estrutural deve possuir migração e testes correspondentes.
