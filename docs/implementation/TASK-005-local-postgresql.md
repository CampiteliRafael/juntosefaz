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
| Inicialização e healthcheck | Integração | Aprovado | `docker compose up -d postgres` iniciou o serviço na porta `127.0.0.1:5433`; `docker compose ps` mostrou `Up 5 seconds (healthy)` |
| Persistência do volume | Integração | Pendente | Aguardando reinício do serviço para confirmar retenção dos dados |

## Qualidade e documentação

- [ ] Formatação e lint verificados.
- [x] Documentação de ambiente atualizada.
- [ ] Pendências e limitações registradas.

## Evidências

Em 2026-11-28, após ajustar o `.env` local para utilizar a porta `5433`, o responsável executou `docker compose up -d postgres` e `docker compose ps`. O container `testevagajunior-postgres-1` da imagem `postgres:17-alpine` ficou `Up` e `healthy`, publicado em `127.0.0.1:5433->5432/tcp`. A tentativa inicial de comando `docker compose psdocker compose up -d postgres` foi apenas um erro de digitação no terminal; a execução seguinte dos comandos separados foi bem-sucedida. Próximo passo: validar persistência do volume após reiniciar o serviço. A senha local não foi compartilhada e não deve ser registrada.
