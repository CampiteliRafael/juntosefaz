# Registros de Implementação

Cada funcionalidade ou conjunto coeso de mudanças deverá possuir um arquivo de check-in nesta pasta, seguindo o modelo abaixo.

## Modelo

```markdown
# [ID] — [Nome da entrega]

- **Estado:** PLANNED | IN_PROGRESS | IN_REVIEW | BLOCKED | DONE
- **Data:** AAAA-MM-DD
- **Requisitos relacionados:** RF-...
- **Dependências:** ...

## Objetivo
Descrever o resultado esperado.

## Alterações
- Backend:
- Frontend:
- Banco/migrações:
- Integrações:
- Documentação:

## Critérios de aceite
- [ ] ...

## Cenários e testes
| Cenário | Tipo | Resultado | Evidência |
|---|---|---|---|
| ... | Unitário/Integração/E2E | Aprovado/Reprovado/Bloqueado | ... |

## Verificações de qualidade
- [ ] Prettier format:check
- [ ] Lint
- [ ] Typecheck, quando aplicável
- [ ] Testes unitários
- [ ] Testes de integração
- [ ] Testes E2E, quando aplicável
- [ ] CI executado

## Limitações e riscos
Registrar itens não concluídos ou não aplicáveis, com justificativa.

## Evidências
Links para commits, PRs, relatórios ou capturas sanitizadas.
```

## Registros existentes

- [DEC-003 — Escolha do banco de dados](./DEC-003-postgresql-database.md)
- [DEC-004 — Escolha do ORM e ferramenta de migrações](./DEC-004-prisma-orm.md)
- [DEC-005 — Organização do repositório e gerenciador de pacotes](./DEC-005-pnpm-workspaces-monorepo.md)
- [DEC-006 — Estratégia inicial de autenticação e governança de regras de negócio](./DEC-006-authentication-and-business-rule-governance.md)
- [DEC-007 — Armazenamento de sessões e filas assíncronas](./DEC-007-session-storage-and-async-queues.md)
- [DEC-008 — Estratégia de proteção CSRF](./DEC-008-csrf-protection-strategy.md)

A decisão de algoritmo de hash de senha está registrada no [ADR-0012 — Hash de senhas com Argon2id](../adr/0012-password-hashing-argon2id.md).

Regras:
- Não marcar testes como aprovados sem execução.
- Não incluir segredos ou dados pessoais reais.
- Só usar estado DONE após cumprir todos os critérios aplicáveis.
