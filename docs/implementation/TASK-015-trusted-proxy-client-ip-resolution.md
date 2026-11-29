# TASK-015 — Resolução segura do IP do cliente atrás de proxies confiáveis

- **Feature:** FEAT-003 — Autenticação, sessão e proteção contra abuso
- **Estado:** IN_PROGRESS
- **Data:** 2026-11-29
- **Requisitos relacionados:** ADR-0013, ADR-0018
- **Dependências:** TASK-013 — Identificadores HMAC versionados
- **Branch:** `feat/FEAT-003-authentication-session-abuse-protection`

## Objetivo

Resolver o IP do cliente sem confiar em cabeçalhos encaminhados arbitrários, usando exclusivamente proxies/CIDRs explicitamente confiáveis e percorrendo a cadeia da direita para a esquerda.

## Decisões aplicadas

- Sem proxies confiáveis configurados, ignorar completamente `Forwarded` e `X-Forwarded-For` e usar o endereço remoto da conexão.
- Se o peer imediato não pertencer a um CIDR confiável, ignorar os cabeçalhos encaminhados.
- Se o peer imediato for confiável, aceitar um único formato de cabeçalho encaminhado; rejeitar presença simultânea de `Forwarded` e `X-Forwarded-For`.
- Percorrer a cadeia da direita para a esquerda enquanto o salto atual for confiável; retornar o primeiro endereço não confiável.
- Limitar o cabeçalho a 4 KiB e a cadeia a 10 endereços.
- Rejeitar endereços encaminhados malformados e configuração CIDR inválida.
- Normalizar IPv4/IPv6 e converter IPv4 mapeado em IPv6 para a identidade IPv4 antes da comparação/derivação.

## Implementação

- Criado `client-ip.ts` com normalização IPv4/IPv6, conversão de IPv4 mapeado, comparação CIDR e resolução de cadeia de proxies.
- `AuthIdentifierService` reutiliza a normalização compartilhada.
- Criada suíte unitária para peer confiável/não confiável, ausência de proxy, cadeia com proxies confiáveis, prevenção de spoofing, cabeçalho Forwarded com IPv6, cabeçalhos conflitantes, endereços malformados, limites de tamanho/quantidade e CIDR inválido.

## Critérios de conclusão

- [x] Normalização canônica compartilhada.
- [x] Ignorar cabeçalhos encaminhados sem proxy confiável.
- [x] Exigir peer imediato confiável para considerar cabeçalhos.
- [x] Percorrer cadeia da direita para a esquerda.
- [x] Limitar cabeçalho a 4 KiB e cadeia a 10 saltos.
- [x] Rejeitar formatos malformados e cabeçalhos conflitantes.
- [ ] Configuração explícita de CIDRs confiáveis por ambiente na inicialização da API.
- [ ] Integração ao adaptador HTTP e ao fluxo de autenticação.
- [ ] Testes unitários executados e aprovados.
- [ ] Testes E2E/segurança executados no runtime real.
- [ ] Formatação, lint, typecheck e build aprovados.

## Testes

| Cenário | Tipo | Resultado | Evidência |
|---|---|---|---|
| Cabeçalho ignorado sem proxy confiável | Unitário | Implementado; execução bloqueada | `client-ip.spec.ts` |
| Peer imediato não confiável | Unitário | Implementado; execução bloqueada | `client-ip.spec.ts` |
| Cadeia percorrida da direita para esquerda | Unitário | Implementado; execução bloqueada | `client-ip.spec.ts` |
| Spoofing à esquerda do primeiro peer não confiável | Unitário | Implementado; execução bloqueada | `client-ip.spec.ts` |
| Forwarded com IPv6 e porta | Unitário | Implementado; execução bloqueada | `client-ip.spec.ts` |
| Cabeçalhos simultâneos/malformados rejeitados | Unitário | Implementado; execução bloqueada | `client-ip.spec.ts` |
| Limites de 4 KiB/10 endereços | Unitário | Implementado; execução bloqueada | `client-ip.spec.ts` |
| CIDR inválido rejeitado | Unitário | Implementado; execução bloqueada | `client-ip.spec.ts` |

## Limitações

O resolvedor está isolado e testável, mas ainda não é chamado pelo servidor HTTP. A lista de CIDRs deve ser configurada explicitamente por ambiente antes de qualquer uso; não há confiança automática em proxies. Nenhum teste foi executado nesta sessão por indisponibilidade do runtime do workspace.
