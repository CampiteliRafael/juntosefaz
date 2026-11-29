# ADR-0016 — Atraso progressivo para tentativas inválidas durante penalidade de autenticação

- **Estado:** Proposed
- **Data:** 2026-11-29
- **Relacionada:** ADR-0013 — Limitação progressiva de tentativas de autenticação

## Contexto

A alternativa B aprovada no ADR-0013 determina que uma penalidade automática não rejeite antecipadamente uma tentativa de login: credenciais corretas devem continuar elegíveis à autenticação, mesmo quando a chave de conta ou IP estiver penalizada. Isso exige verificar a senha antes de concluir se a tentativa é válida.

Sem um controle adicional, tentativas inválidas repetidas durante a penalidade poderiam continuar consumindo recursos de verificação Argon2id sem redução efetiva de cadência. Por outro lado, rejeitar antecipadamente todas as tentativas penalizadas impediria também o login legítimo e contrariaria a alternativa B.

É necessário aplicar um efeito específico às falhas confirmadas durante uma penalidade, sem revelar o estado interno da conta ou origem, sem prolongar a penalidade existente e sem criar espera ilimitada de requisições.

## Alternativas consideradas

- **Rejeição antecipada durante a penalidade:** simples e reduz consumo, mas impede credenciais corretas e contradiz a alternativa B.
- **Somente registrar novas falhas:** preserva o login válido, mas não reduz a cadência de tentativas inválidas nem o custo repetido de Argon2id.
- **Atraso progressivo após confirmar credenciais inválidas:** mantém a verificação necessária à alternativa B e reduz a cadência das respostas inválidas; exige limites de concorrência e de respostas em espera.
- **Aumentar o custo do Argon2id progressivamente:** pode elevar o custo do atacante, mas também aumenta diretamente o risco de exaustão de CPU/memória e degradação para usuários legítimos.

## Decisão proposta

Adotar atraso progressivo de resposta **somente depois que a verificação de credenciais confirmar uma senha inválida**, quando houver penalidade automática ativa para a chave de conta ou IP aplicável.

1. A requisição não será rejeitada antecipadamente apenas por causa da penalidade automática. O backend verificará as credenciais conforme a alternativa B.
2. Se as credenciais forem válidas, não será aplicado atraso artificial decorrente desta política; a autenticação seguirá sujeita às restrições independentes já aprovadas, como bloqueio administrativo e controles gerais de admissão.
3. Se a senha for inválida e houver penalidade automática ativa, a resposta será postergada por um intervalo progressivo. A progressão desse atraso será independente dos níveis e prazos da penalidade do ADR-0013.
4. Falhas ocorridas durante a penalidade poderão avançar somente o estado de cadência do atraso. Elas não avançarão níveis, não reiniciarão ciclos e não estenderão nem prolongarão a penalidade ativa do ADR-0013.
5. O atraso deverá ser assíncrono e não bloquear a thread/event loop de execução. A quantidade de verificações Argon2id simultâneas e de respostas aguardando atraso deverá ser limitada; não será permitido acumular timers, conexões ou trabalho pendente sem limite.
6. A admissão de trabalho antes do Argon2id deverá possuir limites próprios e calibrados. Esses limites são controles de capacidade independentes da penalidade progressiva e não poderão ser apresentados como exceção que permita ignorar o bloqueio administrativo.
7. Respostas públicas permanecerão genéricas e não revelarão existência de conta, chave penalizada, nível, contador, duração ou motivo interno. O atraso não deverá criar diferenças observáveis que permitam enumeração de contas.
8. A implementação deverá manter atualizações concorrentes consistentes e proteger os identificadores de conta/IP conforme os requisitos do ADR-0013.

Os valores do atraso, sua função de progressão, teto, janela/expiração do estado de cadência, limites de admissão e concorrência, capacidade máxima de respostas em espera e comportamento de saturação **não estão definidos nesta ADR**. Devem ser calibrados e registrados antes da implementação, com testes de carga e segurança. Esta ADR permanece Proposed até a aprovação desses parâmetros e dos trade-offs operacionais.

## Consequências

### Benefícios esperados

- Mantém a possibilidade de autenticação com credenciais corretas durante penalidade automática.
- Reduz a cadência de respostas para tentativas inválidas repetidas durante a penalidade.
- Separa o controle de cadência da progressão e duração das penalidades do ADR-0013.
- Evita bloqueio deliberado de todas as tentativas penalizadas antes de verificar a senha.

### Custos, riscos e cuidados

- A verificação Argon2id continua necessária antes de identificar uma senha inválida e, portanto, continua consumindo CPU/memória.
- Uma resposta postergada mantém recursos associados à requisição/conexão até sua conclusão, mesmo que a espera seja assíncrona; limites de concorrência, timeouts e capacidade de espera são obrigatórios.
- Limites de admissão muito restritivos podem afetar usuários legítimos, inclusive aqueles com credenciais corretas. A calibração deve considerar esse impacto e não pode ser confundida com a penalidade automática.
- O estado adicional de cadência precisa de proteção contra enumeração, abuso distribuído, concorrência e crescimento indefinido.
- Não registrar senha, cookie, token ou identificadores brutos desnecessários em logs.
- A política não substitui limites específicos para verificação de e-mail e recuperação de senha.

## Revisão

Reavaliar a decisão após testes de carga, concorrência, abuso distribuído, latência e falsos positivos. A decisão deverá ser revista se o atraso não reduzir a cadência de tentativas inválidas, se produzir diferenças exploráveis para enumeração ou se degradar de forma desproporcional a autenticação legítima.

Esta ADR registra uma proposta aprovada para documentação e planejamento, mas ainda **não é uma decisão Accepted, não está implementada e não foi testada**.
