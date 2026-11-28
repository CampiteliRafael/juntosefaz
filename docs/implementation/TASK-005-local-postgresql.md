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
| Validação do Compose | Integração | Pendente | Aguardando `docker compose config` |
| Inicialização e healthcheck | Integração | Pendente | Aguardando execução local |
| Persistência do volume | Integração | Pendente | Aguardando execução local |

## Qualidade e documentação

- [ ] Formatação e lint verificados.
- [ ] Documentação de ambiente atualizada.
- [ ] Pendências e limitações registradas.

## Evidências

Arquivos conferidos no GitHub em 2026-11-28: `compose.yaml`, `.env.example`, `README.md` e `docs/09-environment-and-operations.md`. A validação prática continua pendente; nenhum comando Docker foi executado neste ambiente.
