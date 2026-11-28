# ADR-0013 — Limitação progressiva de tentativas de autenticação

- **Estado:** Accepted
- **Data:** 2026-11-28

## Contexto

A autenticação por e-mail e senha precisa reduzir tentativas automatizadas e repetidas de acesso indevido. A proteção deve dificultar abuso sem introduzir bloqueio permanente automático de contas legítimas como consequência exclusiva de falhas de autenticação.

Esta decisão complementa o ADR-0008 e define a política geral. Não fixa limites numéricos nem detalhes operacionais.

## Alternativas consideradas

- **Sem limitação de tentativas:** não oferece proteção suficiente contra tentativas automatizadas.
- **Bloqueio permanente automático após um limite fixo:** pode causar indisponibilidade prolongada para usuários legítimos e permitir abuso para impedir o acesso de terceiros.
- **Limitação com bloqueio temporário progressivo:** aumenta temporariamente a restrição quando os limites definidos são atingidos, sem tornar o bloqueio permanente automático.

## Decisão

Adotar limitação de tentativas de autenticação com **bloqueio temporário progressivo** quando os limites definidos forem atingidos.

- O controle será aplicado no backend; a interface não será autoridade para impor ou dispensar a restrição.
- A progressão deverá resultar em bloqueios temporários, conforme parâmetros a serem definidos na especificação técnica.
- Não haverá bloqueio permanente automático da conta exclusivamente em razão de tentativas de autenticação.
- Os parâmetros de contagem, progressão e duração deverão ser calibrados e documentados antes da implementação.
- A implementação deverá considerar abuso direcionado contra contas de terceiros e evitar que a própria proteção facilite negação de serviço.
- Respostas e mensagens de autenticação não deverão revelar informações desnecessárias sobre a existência ou estado de contas.

## Parâmetros ainda pendentes

- Número de tentativas permitido e janela de contagem.
- Critérios e níveis de progressão dos bloqueios.
- Duração de cada bloqueio e condições de retorno ao estado normal.
- Escopo de contagem (por conta, endereço de origem ou combinação) e tratamento de origens compartilhadas.
- Estratégias complementares de mitigação de abuso, monitoramento e auditoria.
- Comportamento e mensagens apresentados ao usuário durante uma restrição temporária.

Esses parâmetros serão definidos na especificação técnica, considerando segurança, experiência do usuário e risco de negação de serviço. Esta ADR não estabelece números nem prazos.

## Consequências

### Benefícios
- Reduz a viabilidade de tentativas repetidas e automatizadas.
- Evita bloqueio permanente automático de contas por falhas de autenticação.
- Mantém a política de proteção centralizada no backend.

### Custos e cuidados
- A calibração dos limites exige testes e monitoramento.
- Controles baseados somente em endereço IP podem afetar usuários em redes compartilhadas; controles baseados somente em conta podem ser explorados para causar indisponibilidade a terceiros.
- Mensagens e respostas devem evitar exposição de dados que facilitem enumeração de contas ou contorno das proteções.

## Revisão

Revisar os parâmetros se métricas de abuso, falsos positivos, impacto em usuários legítimos ou mudanças nas recomendações de segurança demonstrarem necessidade.

Esta ADR registra uma decisão de política. A limitação e os bloqueios ainda não foram implementados ou testados.
