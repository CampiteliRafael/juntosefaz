# FEAT-007 — Cancelamentos e ocorrências

- **Estado:** IN_PROGRESS
- **Data de início:** 2026-11-30
- **Requisitos/regras:** seções 6.1–6.15 de `docs/02-functional-requirements.md`; permissões administrativas aplicáveis da seção 7.
- **Dependências:** FEAT-003 (sessão, papéis, CSRF e contas administrativas); FEAT-004 (solicitações, propostas e contratos); FEAT-005 (pagamentos e Gateway Staging).
- **Branch:** `feat/FEAT-007-cancellations-and-occurrences`
- **Base:** `main`, SHA `946efe0f5514b52799f6cb4059c080c17823337d` (merge da PR #43).

## Objetivo

Implementar o tratamento de cancelamentos voluntários e consensuais, ocorrências vinculadas a contratações, manifestações das partes, evidências, análise administrativa humana, revisão, auditoria e acompanhamento de reembolsos simulados no Gateway Staging.

## Incluído

### Cancelamentos
- Cancelamento voluntário solicitado pelo cliente ou prestador participante, distinguindo desistência sem alegação de descumprimento.
- Cancelamento consensual iniciado por uma parte e concluído somente após confirmação explícita da outra.
- Registro imutável do autor, motivo, termos aceitos, instante e consequência para a contratação.
- Aplicação das regras aprovadas: desistência do cliente não devolve o sinal pago; desistência do prestador gera solicitação de reembolso integral dos valores pagos; acordo consensual registra o valor de reembolso expressamente aceito.
- Alegações de descumprimento seguem o fluxo de ocorrência e nunca recebem decisão automática de culpa.

### Ocorrências
- Abertura por cliente ou prestador participante durante obrigações em andamento ou até sete dias corridos após a conclusão.
- Mais de uma ocorrência por contratação para fatos distintos; duplicidade é avaliada por pessoa autorizada e exige justificativa auditável.
- Prazo de 48 horas para manifestação da outra parte; ausência de resposta não significa reconhecimento de culpa.
- Mensagens e anexos imutáveis, com acesso restrito, validação de arquivos e histórico preservado.
- Análise humana com os resultados `PROCEDENT`, `PARTIALLY_PROCEDENT`, `UNFOUNDED` e `INCONCLUSIVE`; resultados procedentes exigem identificação da parte responsável.
- Atribuição/redistribuição de responsável por SUPER_ADMIN, declaração de impedimento, revisão por SUPER_ADMIN diferente do declarante e vínculo auditável de ocorrências duplicadas.
- Decisão fundamentada, comunicação às partes, uma solicitação de revisão em até 48 horas e encerramento somente após o prazo ou a conclusão da revisão.
- Moderação administrativa por restrição de visualização, sem apagar ou alterar o conteúdo original.
- Auditoria de eventos, atribuições, impedimentos, decisões, revisões e moderação.

### Reembolsos Staging
- Persistência local das solicitações e tentativas de reembolso.
- Integração autenticada com o recurso `refunds` do Gateway Staging.
- Ação de simulação explícita para acompanhar aprovação/recusa do estorno.
- Estado local só avança após resposta validada do gateway; toda resposta permanece identificada como `staging` e `simulated`.
- Nenhum estado simulado será apresentado como recebimento, liquidação ou estorno financeiro real.

## Fora desta Feature

- Painel administrativo geral, gestão de usuários e gestão de contas administrativas (próxima Feature).
- Central genérica de notificações e contador global (Feature posterior); os eventos e prazos serão persistidos e expostos no contexto da ocorrência para integração posterior.
- Envio de e-mail, SMS ou push.
- Integração com gateway de produção, custódia, liquidação ou movimentação real de valores.
- Avaliações, comentários públicos, chat geral e reputação.
- Alterações nas regras de negócio aprovadas nas seções 6 e 7.

## Restrições e decisões já aprovadas

- A avaliação de descumprimento é humana; ausência de resposta não constitui culpa.
- Uma revisão por ocorrência, solicitada em até 48 horas da comunicação da decisão; revisão por administrador diferente sempre que houver disponibilidade.
- Ocorrência pode ser aberta durante obrigações em andamento ou em até sete dias após `completedAt`.
- Decisões e efeitos financeiros não alteram automaticamente a contratação ou pagamentos sem ação explícita e registrada.
- Reembolso por ocorrência procedente contra o prestador só é solicitado após a decisão se tornar final (fim da janela de revisão ou decisão de revisão), pelo saldo ainda não solicitado/reembolsado.
- Resultado parcialmente procedente não dispara reembolso automático: as regras aprovadas não definem valor/critério proporcional. A decisão fica registrada e a consequência financeira requer definição de negócio antes de automatização.
- Desistência voluntária do cliente: sem reembolso do sinal de 50% pago.
- Desistência voluntária do prestador: reembolso integral dos valores pagos.
- Ocorrência procedente contra o prestador: reembolso integral dos valores pagos.
- Acordo consensual: valor de reembolso integral, parcial ou zero, conforme confirmação explícita de ambas as partes.
- O Gateway Staging não persiste recursos nem movimenta dinheiro; confirmação simulada deve ser identificada e não equivale a estorno real.
- A política de retenção do sinal e as regras financeiras exigem validação jurídica antes da disponibilização do produto. A implementação não declara essa validação concluída.

## Critérios de aceite

- [ ] Cliente e prestador podem solicitar cancelamento voluntário somente para suas próprias contratações e nos estados permitidos.
- [ ] Cancelamento consensual exige confirmação explícita das duas partes e preserva os termos aceitos.
- [ ] Regras de reembolso por desistência e acordo são aplicadas sem inferir valores ou responsabilidades.
- [ ] Abertura de ocorrência respeita participação, estado da contratação e janela de sete dias após conclusão.
- [ ] Resposta da contraparte respeita 48 horas e ausência de resposta não determina culpa.
- [ ] Mensagens e anexos são privados, validados e preservados; moderação não apaga conteúdo.
- [ ] Decisões administrativas exigem papel e permissão, justificativa e auditoria; nenhum resultado é automático.
- [ ] Revisão é única, respeita 48 horas e não é conduzida pelo autor da decisão original quando houver outro administrador apto.
- [ ] Ocorrência só é encerrada após prazo de contestação ou decisão da revisão.
- [ ] Reembolsos são persistidos localmente e a integração Staging distingue explicitamente estados simulados de reais.
- [ ] Testes unitários, PostgreSQL, integração do gateway e E2E cobrem fluxos positivos, negativos, concorrência, autorização e regressão.
- [ ] Formatação, lint, typecheck, testes, build, Docker e CI oficial aprovados no SHA final.
- [ ] Documentação funcional, API, modelo de dados e registro da Feature atualizados.

## Cenários de validação integrada

| Cenário | Tipo | Resultado |
|---|---|---|
| Cancelamento voluntário do cliente e retenção do sinal conforme regra | Unitário + PostgreSQL + E2E | Pendente |
| Cancelamento voluntário do prestador e reembolso integral do pago | Unitário + Gateway Staging + E2E | Pendente |
| Cancelamento consensual exige confirmação de ambas as partes | Unitário + E2E | Pendente |
| Concorrência de confirmações não duplica cancelamento/reembolso | PostgreSQL + integração | Pendente |
| Ocorrência aberta dentro/fora da janela permitida | Unitário + PostgreSQL + E2E | Pendente |
| Ausência de resposta após 48h não representa culpa | Unitário + E2E | Pendente |
| Mensagens/anexos respeitam participação e preservação | Unitário + PostgreSQL + E2E | Pendente |
| Decisão e revisão respeitam papéis, prazo, unicidade e imparcialidade | Unitário + PostgreSQL + E2E | Pendente |
| Reembolso só muda de estado após resposta válida do Staging | Gateway + PostgreSQL | Pendente |
| Usuário não participante não acessa ocorrência ou evidência | Regressão de autorização + E2E | Pendente |

## Limitações e riscos conhecidos

- O Staging simula a criação e as ações de reembolso, sem persistência e sem movimentação financeira. A integração demonstra contrato HTTP e rastreabilidade local, não reembolso real.
- A política de retenção do sinal e as regras financeiras precisam de validação jurídica antes de disponibilização comercial.
- O escopo é amplo; a implementação será dividida em tarefas internas e validada incrementalmente sem alterar regras aprovadas.
- Execução local ainda não avaliada nesta branch; qualquer verificação não executada será registrada como BLOQUEADA, e a CI será usada para validar o SHA exato.

## Evidências

- PR: ainda não aberta; será criada após implementação, revisão do diff e validações.
- CI: pendente.


## Implementação iniciada — tarefa interna de cancelamentos e ocorrências

- Migração/modelos adicionados para cancelamentos, reembolsos Staging, ocorrências, mensagens, anexos, auditoria, atribuições e conflitos.
- API implementa cancelamento unilateral/consensual, abertura e consulta de ocorrências, mensagens e anexos, prazos de resposta/revisão, decisão humana, moderação, duplicidade, atribuição e impedimento.
- Interfaces web adicionadas para contratos, área do participante, gestão administrativa de ocorrências e fila de reembolsos.
- Testes unitários adicionados para cancelamentos, acordo bilateral, prazos, resposta, revisão, atribuição, impedimento e reembolso final.
- Teste E2E adicionado para fluxo real de abertura de ocorrência, resposta da contraparte, desistência do prestador e solicitação de reembolso Staging.
- Testes locais ainda não executados; dependem do runtime do repositório. CI será a validação executável do SHA final.
