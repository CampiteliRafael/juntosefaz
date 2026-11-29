# ADR-0017 — Admissão global de verificações Argon2id

- **Status:** Accepted
- **Data:** 2026-11-29
- **Contexto relacionado:** ADR-0012, ADR-0013 e ADR-0016
- **Escopo:** coordenar a capacidade de verificação de senhas entre todas as instâncias da API.

## Contexto

O baseline Argon2id aprovado consome memória e CPU. A ADR-0016 aprovou quatro verificações simultâneas, até oito requisições aguardando admissão e espera máxima de dois segundos. O limite precisa ser agregado entre réplicas da API, não multiplicado pelo número de processos.

## Decisão

Usar locks consultivos de sessão do PostgreSQL (pg_try_advisory_lock) como semáforo compartilhado:

- Quatro chaves fixas e reservadas representam os slots globais de execução.
- Oito chaves independentes representam os slots globais de espera.
- Uma requisição tenta primeiro adquirir um slot de execução.
- Se todos estiverem ocupados, precisa reservar um slot de espera; se não houver slot, recebe indisponibilidade temporária genérica.
- Enquanto aguarda, tenta adquirir um slot de execução até o limite de dois segundos.
- Ao adquirir execução, libera imediatamente o slot de espera.
- O lock de execução permanece retido durante a operação Argon2id e é liberado em finally.
- Cada requisição utiliza uma conexão PostgreSQL dedicada durante a admissão/operação. A conexão é devolvida ao pool; em falha de comunicação, é descartada.
- O pool local limita conexões verificadas simultaneamente a doze por processo, correspondentes aos quatro slots de execução e oito slots globais de espera.
- Locks de sessão são liberados automaticamente pelo PostgreSQL quando a conexão é encerrada, inclusive após queda do processo.

A admissão é fail-closed: erros de conexão/consulta, saturação ou timeout recusam a operação com erro genérico. Não há fallback para semáforo local ou estado em memória.

## Alternativas consideradas

- **Semáforo em memória por processo:** rejeitado porque multiplica a capacidade por réplica e não cumpre o limite global.
- **Redis:** não escolhido; o PostgreSQL já é a dependência persistente aprovada para os controles de autenticação.
- **Tabela de leases:** não escolhida nesta etapa; exigiria expiração, renovação e recuperação de leases abandonados. Locks de sessão oferecem liberação automática vinculada à conexão.

## Consequências e limites

- O limite de execução e a fila de admissão são globais entre instâncias que compartilham o mesmo PostgreSQL e utilizam as mesmas chaves.
- A ordem de atendimento entre requisições aguardando não é FIFO garantida.
- A operação Argon2id não deve executar consultas no mesmo cliente reservado ao lock.
- A conexão permanece ocupada durante a verificação. A configuração do pool e os limites do PostgreSQL devem ser considerados no dimensionamento operacional.
- O mecanismo cobre somente verificação de senha; hashing de novas senhas, recuperação e verificação de e-mail ainda precisam de políticas próprias.
- O teste de carga no runtime oficial é obrigatório antes de produção. Os números são baseline inicial, não benchmark.
- Esta decisão não aprova a capacidade máxima de respostas aguardando o atraso progressivo do ADR-0016.

## Validação

A implementação e os testes unitários desta decisão estão na TASK-012. A validação executável e o comportamento concorrente real dependem da CI da PR e de teste de carga com PostgreSQL; não considerar aprovados antes dessas evidências.
