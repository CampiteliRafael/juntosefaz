# FEAT-005 — Contratação, execução e pagamentos Staging

- **Estado:** IN_PROGRESS — implementação e validação automatizada concluídas; validação E2E autenticada com Gateway Staging e revisão final pendentes.
- **Data:** 2026-11-30
- **Requisitos/regras:** seções 3 e 4 de [Requisitos Funcionais](../02-functional-requirements.md)
- **Dependências:** FEAT-004 (solicitações, propostas e contratação inicial), já integrada à `main` pela PR #40; FEAT-003 (sessão, autorização e CSRF); PostgreSQL/Prisma; worker BullMQ/Redis.
- **Branch:** `feat/FEAT-005-payments-and-gateway-staging`
- **Base:** `main`, incluindo o merge da FEAT-004 (`ff80aa004eba6f3d4b1ff39077331be0cc0a401b`).

## Objetivo

Completar o ciclo principal após o aceite da proposta: iniciar o pagamento do sinal, autorizar a execução somente após a aprovação simulada explicitamente identificada do Staging, registrar a conclusão pelo prestador, disponibilizar o saldo e manter histórico de tentativas e estados.

## Incluído

- Criar o registro local INITIAL de forma atômica com a contratação.
- Criar registros independentes INITIAL e FINAL, com cálculo em centavos: sinal = metade arredondada para baixo; saldo = diferença exata.
- Integrar o backend ao Juntos Se Faz Gateway Staging por Bearer Token.
- Persistir tentativas locais, referência, identificador externo, método, estado e marcação de simulação.
- PIX e cartão à vista, sem armazenar dados de cartão.
- Impedir duas tentativas ativas na mesma etapa e preservar tentativas anteriores.
- Disponibilizar ações explícitas de simulação de aprovação/recusa no Staging; aprovação simulada move somente o fluxo demonstrativo e permanece identificada como simulada.
- Permitir conclusão do serviço somente pelo prestador participante e com contrato IN_PROGRESS.
- Criar o pagamento FINAL e prazo de 24 horas após a conclusão.
- Worker recorrente para reconciliar/cancelar pagamentos iniciais vencidos e reabrir a solicitação somente dentro da validade original.
- Marcar lembrete de pagamento final vencido e exibir aviso persistente no painel de contratações; não cancelar a contratação.
- Histórico financeiro visível somente aos participantes da contratação.

## Decisões técnicas

- Um registro Payment por contratação/etapa e N PaymentAttempt por Payment.
- Índice único parcial no PostgreSQL garante uma única tentativa PENDING/PROCESSING por etapa.
- A chamada externa ocorre somente no NestJS; o token `JUNTOS_SE_FAZ_API_TOKEN` nunca é enviado ao navegador.
- O adaptador usa base URL fixa do Staging, timeout de 15 segundos, sem retry HTTP automático e valida a resposta antes de persistir.
- O histórico local é a fonte persistente. A API Staging não persiste pagamentos e suas operações de consulta são demonstrativas.
- O Staging não comprovou webhooks automáticos, assinatura ou retry; nenhum webhook é declarado como implementado.
- O worker reutiliza o scheduler recorrente existente. A execução é horária, portanto a aplicação processa prazos vencidos na próxima recorrência, não como temporizador de precisão.
- O marcador `finalPaymentReminderAt` gera um aviso in-app no painel de contratações sem introduzir um módulo genérico de notificações nesta Feature.

## Fora desta entrega

- Processamento financeiro real, liquidação ou transferência de dinheiro.
- Custódia, carteira, split automático ou parcelamento.
- Webhooks externos reais e reconciliação de transações financeiras reais.
- Reembolso ou disputa financeira efetiva; o Staging apenas simula essas operações.
- Armazenamento/recebimento de número de cartão, CVV ou credenciais financeiras.
- Notificações por e-mail, SMS ou push.
- Fluxos administrativos de conciliação financeira.

## Critérios de aceite

- [x] Persistência de Payment e PaymentAttempt com migration e constraints.
- [x] Adaptador HTTP autenticado para criação e ações documentadas do Staging.
- [x] Criação do pagamento INITIAL na mesma transação do aceite da proposta.
- [x] API de criação de tentativas e simulação explícita de aprovação/recusa.
- [x] Idempotência por etapa e índice único parcial para tentativa ativa.
- [x] Transição para IN_PROGRESS somente após aprovação Staging validada e marcada como simulada.
- [x] Conclusão do serviço pelo prestador participante e criação do saldo FINAL.
- [x] Transição para PAID somente após aprovação Staging da etapa FINAL.
- [x] Expiração do sinal, cancelamento e reabertura condicionada à validade original.
- [x] Aviso persistente de pagamento final vencido sem cancelar a contratação.
- [x] Painel web de contratações, métodos, status e histórico de tentativas.
- [x] Testes unitários executados: 35 arquivos e 227 testes aprovados na CI.
- [x] Teste PostgreSQL de persistência, etapas, unicidade e tentativas executado na CI com banco dedicado.
- [ ] E2E completo de pagamentos executado com token real do Gateway Staging — BLOQUEADO: nas execuções CI #735 e #736, o secret `JUNTOS_SE_FAZ_API_TOKEN` chegou vazio ao job; o responsável informou que cadastrou o secret após o início da CI #736, portanto é necessária uma nova execução iniciada após o cadastro.
- [x] Formatação, lint, typecheck, testes e build aprovados no SHA `852176932bd2223d52ceadfadbaccd2c4be7af17`.
- [x] Docker Compose validado, imagens construídas, stack iniciada e smoke tests aprovados na CI #735.
- [x] CI #735 verde no SHA `852176932bd2223d52ceadfadbaccd2c4be7af17`.
- [x] CI #736 verde no SHA `a803fc8eb80778897dfd5fbacfebc6eddc66ca09`; Docker build, stack e smoke tests aprovados, mas E2E de pagamentos novamente ignorado porque a execução começou antes do cadastro do secret.
- [ ] Nova execução CI iniciada após o cadastro do secret e validação de que o cenário E2E autenticado deixa de ser ignorado.
- [ ] Revisão final do diff e validação E2E autenticada do Gateway Staging.

## Cenários de validação integrada

| Cenário | Tipo | Resultado |
|---|---|---|
| Aceite cria contrato e pagamento INITIAL na mesma transação | Unitário + PostgreSQL | Suíte unitária aprovada; persistência e constraints PostgreSQL aprovadas na CI #735 |
| Duas tentativas ativas na mesma etapa são impedidas | Unitário + índice PostgreSQL | Teste unitário e índice único parcial exercitado no PostgreSQL |
| Cliente inicia pagamento PIX/cartão | E2E + gateway Staging | E2E implementado; execução real bloqueada pela ausência do secret na CI |
| Aprovação simulada do sinal libera IN_PROGRESS | Unitário + E2E | Teste unitário aprovado; E2E com gateway ainda não executado |
| Recusa simulada permite nova tentativa sem duplicar Payment | Unitário + E2E | Regras locais cobertas; E2E com gateway ainda não executado |
| Prestador não participante ou contrato fora de IN_PROGRESS não conclui serviço | Unitário + autorização | Cobertura unitária aprovada |
| Conclusão cria saldo igual à diferença exata | Unitário + PostgreSQL | Cobertura unitária e persistência aprovadas |
| Aprovação simulada do saldo marca contrato PAID | Unitário + E2E | Teste unitário aprovado; E2E com gateway ainda não executado |
| Prazo inicial cancela contrato e reabre solicitação válida | Unitário + worker | Cobertura unitária aprovada |
| Prazo final cria aviso e mantém contratação pendente | Unitário + worker | Cobertura unitária aprovada |

## Limitações e riscos

- A aprovação do Staging é uma simulação explícita, não uma evidência de recebimento real. A interface informa essa limitação.
- A API Staging não persiste o recurso e não permite reconciliação financeira real. O banco local mantém o histórico e a ação de aprovação/recusa chama os endpoints simulados documentados.
- As execuções CI #735 e #736 terminaram com sucesso, mas o cenário E2E de pagamentos foi ignorado porque `JUNTOS_SE_FAZ_API_TOKEN` chegou vazio aos jobs. O responsável informou que cadastrou o secret após o início da CI #736; uma nova execução iniciada após o cadastro ainda precisa comprovar que a credencial está disponível e que o cenário autenticado executa.
- O secret de Actions `JUNTOS_SE_FAZ_API_TOKEN` foi informado como cadastrado pelo responsável. Seu valor não deve ser incluído em arquivos, commits ou logs.
- A regra de duas etapas pode produzir sinal de zero centavos para proposta de apenas um centavo. Os requisitos não definem valor mínimo; a API recusa iniciar uma etapa sem valor pagável. Definir um mínimo comercial exige decisão de produto e não foi presumido nesta Feature.
- O processamento de deadlines pelo scheduler horário pode ocorrer até uma recorrência após o instante exato do prazo.

## Evidências

- CI #735: https://github.com/CampiteliRafael/juntosefaz/actions/runs/46493922182
- Documentação oficial Staging: https://www.juntosefaz.com.br/gateway/docs
- PR dependência FEAT-004: https://github.com/CampiteliRafael/juntosefaz/pull/40
- PR desta Feature: ainda não aberta; será criada após validação autenticada do gateway e revisão final.
