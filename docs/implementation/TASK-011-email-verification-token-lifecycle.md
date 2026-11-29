# TASK-011 — Ciclo de vida do token de verificação de e-mail

- **Feature:** FEAT-003 — Autenticação, sessão e proteção contra abuso
- **Estado:** IN_PROGRESS
- **Data:** 2026-11-29
- **Requisitos relacionados:** seção 5.6 de \`docs/02-functional-requirements.md\`; DEC-006; modelo em \`docs/07-data-model.md\`
- **Dependências:** TASK-010 — Persistência de contas e perfis de usuário

## Objetivo e escopo

Implementar a geração, persistência protegida, substituição e consumo de tokens de verificação de e-mail. A verificação bem-sucedida atualiza \`User.emailVerifiedAt\` no backend. A implementação segue as decisões aprovadas: validade de 24 horas, token de uso único, novo token invalida o anterior e somente hash do token é persistido.

### Modelo técnico adotado

- Gerar token aleatório com 32 bytes criptograficamente seguros, codificado em Base64URL.
- Persistir somente SHA-256 hexadecimal do token; nunca armazenar o valor original.
- Validade fixa de 24 horas a partir da emissão.
- Ao emitir um novo token para o mesmo usuário, invalidar tokens anteriores ainda não usados.
- Consumir token e atualizar \`emailVerifiedAt\` na mesma transação.
- Consumo atômico: chamadas concorrentes não podem validar o mesmo token mais de uma vez.
- Após confirmar o e-mail, invalidar outros tokens ainda ativos do usuário.
- O token em texto puro existe somente em memória e é retornado ao chamador interno para futura entrega; não registrar em logs nem expor em resposta pública.

## Fora do escopo

- Endpoints HTTP para cadastro, reenvio e confirmação.
- Mecanismo local/restrito de disponibilização dos links. O token service não envia e-mail e não expõe token ao navegador.
- Rate limiting específico para cadastro, reenvio e confirmação.
- Recuperação de senha e seus tokens.
- Sessões, CSRF, login, bloqueios progressivos, estados de conta e provisionamento administrativo.

O mecanismo local de entrega dos links continua pendente de especificação técnica e deve permanecer restrito ao ambiente de desenvolvimento, sem resposta pública da API ou logs comuns. Não implementar envio real de e-mail.

## Critérios de conclusão

- [ ] Prisma define \`EmailVerificationToken\` com hash único, validade, uso, invalidação e relação com User.
- [ ] Migração PostgreSQL cria tabela, índices e chave estrangeira.
- [ ] Tokens usam 256 bits aleatórios e somente SHA-256 é persistido.
- [ ] Validade de 24 horas e invalidação do token anterior são aplicadas.
- [ ] Confirmação consome o token uma única vez e atualiza \`emailVerifiedAt\` atomicamente.
- [ ] Chamadas concorrentes não conseguem consumir o mesmo token.
- [ ] Tokens expirados, usados, invalidados ou malformados são rejeitados com erro genérico.
- [ ] Testes de integração usam PostgreSQL real para emissão, substituição, validade, uso único e concorrência.
- [ ] CI aplica migrações no banco de teste antes dos testes de integração.
- [ ] Formatação, lint, typecheck, testes e build aprovados na CI remota com instalação frozen.
- [ ] Documentação e ZIP atualizados.

## Validação

O ambiente local não possui Node.js 26.13.1, pnpm 12.18.0 ou Docker e não resolve o registry npm. Executar verificações estáticas locais possíveis e usar a CI Linux oficial como alternativa controlada, conforme a seção 4.5.1 de \`docs/11-development-guidelines.md\`. A aprovação deve estar vinculada ao commit final, com instalação frozen e migração aplicada no PostgreSQL de teste. Categorias não executadas devem permanecer \`BLOQUEADO\` ou \`N/A\`.

## Arquivos e implementação inicial

- \`apps/api/prisma/schema.prisma\`: relação \`User.emailVerificationTokens\` e modelo \`EmailVerificationToken\`.
- \`apps/api/prisma/migrations/20261129203000_email_verification_tokens/migration.sql\`: persistência de tokens.
- \`apps/api/src/users/email-verification.service.ts\`: emissão, hash, invalidação e confirmação atômica.
- \`apps/api/src/users/email-verification.service.spec.ts\`: testes unitários do formato/hash.
- \`apps/api/src/users/email-verification.integration.spec.ts\`: testes de integração com PostgreSQL real.
- \`apps/api/src/app.module.ts\`: registro do serviço.

## Progresso e evidências

- TASK-009 concluída; TASK-010 concluída e integrada à \`main\` pelo commit \`5c8b3ea3af4a315106c742da676058ef334eab70\`, CI #131 aprovada.
- A implementação inicial da TASK-011 está no ZIP. Prisma validate/generate, migration, typecheck, lint, testes e build ainda aguardam execução na CI remota.
- O mecanismo local de entrega dos links permanece fora desta Task e não será improvisado.
