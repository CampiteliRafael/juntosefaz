# TASK-013 — Derivação HMAC versionada para identificadores de autenticação

- **Feature:** FEAT-003 — Autenticação, sessão e proteção contra abuso
- **Estado:** PLANNED
- **Data:** 2026-11-29
- **Requisitos relacionados:** ADR-0013, ADR-0016 e ADR-0018
- **Dependências:** TASK-012 concluída; decisão de rotação aprovada no ADR-0018

## Objetivo

Implementar a derivação criptográfica e a configuração versionada dos identificadores de conta/IP que serão usados pela persistência de tentativas de autenticação, sem implementar login, penalidades, alertas ou endpoints.

## Escopo

- Criar serviço isolado para derivar identificadores HMAC-SHA-256 com separação de domínio por finalidade (ACCOUNT e IP).
- Identificar cada segredo por uma versão não secreta; suportar uma versão ativa e, opcionalmente, uma versão anterior.
- Derivar o digest para a versão ativa e para a versão anterior, quando configurada, para permitir que a Task de persistência localize registros antigos.
- Usar como entrada o e-mail normalizado pela função existente normalizeEmailAddress e um valor de IP já validado/canônico fornecido pelo futuro adaptador de rede. Esta Task não implementa nem altera a normalização de IP.
- Validar configuração ausente, incompleta, versões duplicadas, segredo inválido e configuração inconsistente; falhar de forma fechada sem fallback em memória ou hash simples.
- Não registrar segredos, e-mails, IPs, valores canônicos ou digests completos em logs.
- Adicionar testes unitários determinísticos para separação de domínio, versões, entradas inválidas e ausência de segredo.

## Fora do escopo

- Persistência/migração de estado e eventos de falha no PostgreSQL (Task subsequente).
- Login, logout, sessões, penalidades, atraso progressivo, alertas e recuperação de senha.
- Definição de normalização canônica IPv4/IPv6 e confiança em proxy.
- Política geral de retenção/limpeza dos estados.
- Rotação operacional automatizada ou gerenciamento de segredos por provedor externo.
- Teste de carga e calibração de produção.

## Critérios de conclusão

- [ ] Segredos são lidos somente de configuração segura do backend e nunca versionados.
- [ ] O identificador persistível contém versão + digest; nunca contém o valor original.
- [ ] Chaves derivadas para conta e IP são criptograficamente separadas.
- [ ] A versão ativa é a única elegível para novas gravações.
- [ ] A versão anterior pode ser derivada para leituras/migração durante compatibilidade.
- [ ] Configuração sem chave necessária falha de forma fechada.
- [ ] Testes provam que o mesmo valor/finalidade/versão gera digest determinístico e que finalidades/versões diferentes não colidem por reutilização de chave.
- [ ] Não há logs de segredos ou identificadores brutos.
- [ ] Formatação, lint, typecheck, testes e build pertinentes passam.
- [ ] Documentação e registros da FEAT-003 são atualizados.

## Requisitos obrigatórios para a Task de persistência subsequente

A implementação da migração deverá cumprir o ADR-0018: consultar as versões ativa/anterior, serializar operações concorrentes para o mesmo identificador lógico, migrar estado atomicamente, preservar todos os eventos e a progressão, gravar somente na versão ativa e falhar de forma fechada diante de estado ambíguo ou falha de banco. A chave anterior não poderá ser removida antes de 24 horas após a rotação nem enquanto houver registros que ainda a referenciem.

A normalização canônica IPv4/IPv6 e a retenção/limpeza dos estados continuam pendentes e deverão ser especificadas antes da Task de persistência; não presumir agrupamento de prefixos, pois o ADR-0013 aprovou IP exato.

## Testes previstos

| Cenário | Tipo | Resultado | Evidência |
|---|---|---|---|
| Digest determinístico para mesma entrada, finalidade e versão | Unitário | Pendente | Não implementado |
| Separação criptográfica entre ACCOUNT e IP | Unitário | Pendente | Não implementado |
| Digests distintos entre versões | Unitário | Pendente | Não implementado |
| Derivação simultânea ativa/anterior | Unitário | Pendente | Não implementado |
| Ausência/invalidade de chave necessária | Unitário | Pendente | Não implementado |
| Nenhum segredo ou identificador bruto em logs | Regressão | Pendente | Não implementado |

## Implementação e validação

Ainda não iniciadas. Esta Task está planejada; nenhuma implementação, migration ou teste funcional foi realizado nesta atualização documental.

## Limitações e riscos

- A chave anterior só poderá ser removida após a janela mínima e a migração completa dos registros que a referenciam.
- A Task não pode ser integrada como mecanismo de proteção funcional até que a persistência de estados seja implementada e validada.
- Os limites de admissão Argon2id da TASK-012 continuam sujeitos a teste de carga antes de produção.
