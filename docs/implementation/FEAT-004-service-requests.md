# FEAT-004 — Solicitações, propostas e aceite inicial

- **Estado:** IN_PROGRESS
- **Data:** 2026-11-30
- **Requisitos:** RF-001 a RF-018, RF-007 a RF-012, RF-019, RF-020 e RF-021; seções 1 e 2 de [Requisitos Funcionais](../02-functional-requirements.md)
- **Dependências:** FEAT-002 (PostgreSQL/Prisma); FEAT-003 (sessões, autenticação e proteção CSRF)
- **Branch:** `feat/FEAT-004-service-requests-and-proposals`

## Objetivo

Entregar a jornada central do marketplace do Juntos e Faz: cliente publica solicitação, prestadores enviam propostas, cliente decide e o aceite gera uma contratação aguardando o pagamento inicial. O escopo se limita ao que conecta essas etapas, sem antecipar pagamentos, execução, ocorrências ou módulos administrativos.

## Incluído

### Solicitações
- Criar solicitação como CLIENT ativo.
- Listar solicitações próprias para CLIENT e somente OPEN para PROVIDER.
- Consultar detalhes com isolamento de propriedade/papel.
- Filtros de descoberta por categoria, modalidade, cidade e estado; paginação padrão 20 e máximo 100.
- Modalidade presencial exige cidade e estado; remoto permite ausência de local.
- Prazo de validade de sete dias calculado pelo backend.
- Cancelamento somente pelo cliente proprietário enquanto OPEN; registro preservado e propostas pendentes passam a CANCELLED.
- Expiração automática recorrente pelo worker BullMQ; reconciliação também ocorre antes de listagens e ações; propostas pendentes passam a EXPIRED.

### Anexos de referência
- Até três arquivos opcionais por solicitação.
- JPG, PNG, WEBP e PDF; limite de 5 MB por arquivo.
- Validação de MIME e assinatura do conteúdo no backend; nomes de arquivo sanitizados.
- Conteúdo armazenado como BYTEA no PostgreSQL; metadados são exibidos na solicitação e download exige sessão e autorização. O limite agregado é 15 MB por solicitação; armazenamento em objeto externo só será considerado se o volume justificar.
- Prestador pode acessar enquanto a solicitação está OPEN e, após contratação, somente se for o prestador contratado; cliente proprietário mantém acesso.

### Propostas
- Criar proposta somente como PROVIDER ativo e para solicitação OPEN não expirada.
- Valor armazenado em centavos inteiros, descrição, prazo estimado e observações opcionais.
- Cliente consulta propostas somente das próprias solicitações; prestador consulta somente as próprias.
- Prestador edita proposta PENDING enquanto a solicitação estiver OPEN; cada edição salva snapshot da versão anterior.
- Prestador pode retirar proposta PENDING; retirada preserva histórico e permite novo envio.
- Cliente pode recusar proposta PENDING da própria solicitação.
- Cliente pode aceitar proposta PENDING da própria solicitação.
- Índice único parcial impede mais de uma proposta PENDING/ACCEPTED do mesmo prestador na mesma solicitação.
- Aceite serializado pelo lock da solicitação e executado em transação: proposta escolhida ACCEPTED, demais PENDING REJECTED, solicitação CONTRACTED e contratação criada.

### Contratação criada pelo aceite
- Cria registro com status `AWAITING_INITIAL_PAYMENT`.
- Persiste valor total em centavos e prazo de 24 horas para início do pagamento do sinal.
- Não inicia cobrança nem declara pagamento confirmado; a integração financeira permanece para a Feature seguinte.

## Fora desta entrega

- Processamento de pagamentos, consulta ao gateway, confirmação do sinal/saldo e reconciliação de transações.
- Cancelamento automático de contratação por ausência de pagamento e eventual reabertura da solicitação.
- Execução do serviço, conclusão, ocorrências, disputas, reembolsos e notificações.
- Endereço completo e compartilhamento de endereço após contratação.
- Exclusão definitiva de solicitações/propostas.

## Critérios de aceite

- [x] Persistência relacional de solicitações, propostas, versões e contratações.
- [x] Criação/listagem/consulta/cancelamento de solicitações com isolamento por papel e proprietário.
- [x] Upload opcional, validação de conteúdo, armazenamento privado e download autorizado de anexos RF-020.
- [x] Filtros e paginação para descoberta de solicitações.
- [x] Validade de sete dias e expiração recorrente.
- [x] Encerramento de propostas pendentes por cancelamento/expiração da solicitação.
- [x] Criação e listagem de propostas com restrição por papel e propriedade.
- [x] Regra de uma proposta ativa por prestador/solicitação reforçada por índice único parcial.
- [x] Edição de proposta PENDING com histórico versionado.
- [x] Retirada, reenvio, recusa e aceite de proposta com validação de estados.
- [x] Aceite atômico, rejeição das demais propostas pendentes e transição da solicitação para CONTRACTED.
- [x] Criação da contratação AWAITING_INITIAL_PAYMENT com deadline de 24 horas.
- [x] Interface web para clientes e prestadores.
- [ ] Testes unitários, integração PostgreSQL e E2E executados na CI do SHA final.
- [ ] Formatação, lint, typecheck e builds aprovados no SHA final.
- [ ] Revisão final do diff e documentação.

## Cenários de validação

| Cenário | Cobertura criada | Resultado |
|---|---|---|
| Cliente cria solicitação e consulta as próprias | Unitário + E2E | Implementado; execução pendente |
| Cliente envia anexo válido e prestador autorizado consegue baixar | Unitário + E2E | Implementado; execução pendente |
| Prestador descobre solicitações OPEN | Unitário + E2E | Implementado; execução pendente |
| Cancelamento encerra propostas pendentes | Unitário + E2E | Implementado; execução pendente |
| Expiração encerra propostas pendentes | Unitário | Implementado; execução pendente |
| Prestador cria proposta somente para solicitação OPEN | Unitário + E2E | Implementado; execução pendente |
| Proposta ativa duplicada por prestador é recusada | Unitário + índice PostgreSQL | Implementado; execução pendente |
| Edição preserva versão anterior | Unitário + E2E | Implementado; execução pendente |
| Retirada permite novo envio | E2E | Implementado; execução pendente |
| Cliente recusa proposta própria | Unitário + E2E | Implementado; execução pendente |
| Aceite rejeita as demais e cria contratação | Unitário + E2E | Implementado; execução pendente |
| Duplo aceite concorrente é serializado | Lock transacional + constraints | Implementado; teste concorrente de integração pendente |

## Verificações

- [ ] `pnpm format:check`
- [ ] `pnpm lint`
- [ ] `pnpm typecheck`
- [ ] `pnpm test`
- [ ] `pnpm build`
- [ ] Testes E2E Chromium
- [ ] Migrações Prisma aplicadas em PostgreSQL dedicado
- [ ] CI verde no commit final

## Pendências para próxima Feature

1. Fluxo de pagamento inicial e final, adaptador do gateway, tentativas, idempotência e reconciliação.
2. Expiração da janela de 24 horas para pagamento inicial, cancelamento da contratação e eventual reabertura da solicitação dentro da validade original.
3. Acompanhamento da contratação e execução do serviço.
4. Testes de integração concorrente real para duas aceitações simultâneas e criação única de contrato.

## Evidências

- Base da branch: `main` em `60dd3e65044b3012fec88766792e3a6147986111`.
- PR #40 aberta para revisão: https://github.com/CampiteliRafael/juntosefaz/pull/40. Estado consultado em 2026-11-30: aberta, não integrada e mergeable; CI ainda não declarada verde.
- Os itens 1–3 de “Pendências para próxima Feature” foram assumidos pela FEAT-005; o teste concorrente PostgreSQL da aceitação permanece pendente da FEAT-004.
