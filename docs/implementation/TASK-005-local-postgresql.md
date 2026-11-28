# TASK-005 — PostgreSQL local com Docker Compose

- **Feature:** FEAT-002
- **Estado:** IN_PROGRESS
- **Data:** 2026-11-28
- **Requisitos relacionados:** infraestrutura técnica de persistência
- **Dependências:** FEAT-001 concluída; ADR-0005 aceita

## Objetivo e escopo

Disponibilizar PostgreSQL para desenvolvimento local por Docker Compose, com versão controlada, volume nomeado, healthcheck e exposição da porta somente no loopback.

Não inclui Redis, dados de domínio, migrações ou banco remoto.

## Critérios de conclusão

- [ ] `docker compose config` valida a composição.
- [ ] `docker compose up -d postgres` inicia o serviço.
- [ ] O healthcheck do PostgreSQL fica saudável.
- [ ] `docker compose down` mantém os dados no volume nomeado.
- [ ] `docker compose down -v` remove os dados somente quando solicitado.
- [ ] `.env.example` documenta as variáveis necessárias sem segredos reais.
- [ ] README e guia de operação descrevem os comandos e o comportamento do serviço.

## Implementação

Arquivos criados na `main`:
- `compose.yaml`
- `.env.example`
- `docs/09-environment-and-operations.md`
- `README.md`

A porta publicada deverá usar o endereço `127.0.0.1`, evitando exposição do banco na rede local. A senha de exemplo é exclusivamente para desenvolvimento local e deve ser substituída no arquivo `.env` ignorado pelo Git.

## Testes da Task

| Cenário | Tipo | Resultado | Evidência |
|---|---|---|---|
| Validação do Compose | Integração | Parcialmente aprovado | `docker compose config` validou a composição; saída mostrou publicação em `127.0.0.1:5432` |
| Inicialização e healthcheck | Integração | Bloqueado | Container criado, mas daemon não conseguiu vincular `127.0.0.1:5432` por restrição de acesso do Windows; healthcheck não executado |
| Persistência do volume | Integração | Pendente | Aguardando execução local |

## Qualidade e documentação

- [ ] Formatação e lint verificados.
- [ ] Documentação de ambiente atualizada.
- [ ] Pendências e limitações registradas.

## Evidências

Em 2026-11-28, o responsável executou `docker compose config` com sucesso. `docker compose up -d postgres` criou a rede, o volume e o container, mas falhou ao vincular `127.0.0.1:5432` (erro do Windows: acesso ao socket proibido). `docker compose ps` não mostrou serviço em execução. A variável `POSTGRES_PASSWORD` ainda estava no placeholder do exemplo. Próximo passo: definir senha local própria e trocar `POSTGRES_PORT` para `5433` no `.env`; então repetir inicialização e healthcheck.
