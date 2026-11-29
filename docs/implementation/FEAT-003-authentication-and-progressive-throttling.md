# FEAT-003 — Autenticação, sessão e proteção contra abuso

- **Estado:** IN_PROGRESS
- **Data:** 2026-11-29
- **Requisitos/regras:** seção 5 de [Requisitos Funcionais](../02-functional-requirements.md); ADR-0008; ADR-0012; ADR-0013; ADR-0014; ADR-0016
- **Tasks:** [TASK-009 — Serviço de hash de senhas Argon2id](./TASK-009-password-hashing-argon2id.md) — IN_PROGRESS
- **Dependências:** fundação de persistência PostgreSQL/Prisma (FEAT-002); decisões específicas de segurança necessárias a cada fluxo. A implementação isolada do hash não depende de persistência.

## Objetivo e escopo

Implementar cadastro, autenticação por e-mail e senha, verificação de e-mail, recuperação de senha, sessões persistidas, autorização e proteção contra abuso, respeitando as decisões aprovadas nos ADRs.

A Feature foi iniciada pela implementação isolada do serviço Argon2id. A TASK-009 está em validação; nenhum mecanismo de login, contador, penalidade, sessão ou alerta descrito aqui deve ser considerado implementado.

## Decisões aprovadas relevantes

- Autenticação por e-mail e senha; hash de senha Argon2id no backend, com biblioteca e parâmetros registrados no ADR-0012.
- Sessão persistida no PostgreSQL, cookie HttpOnly, SameSite=Lax, Path=/, sem Domain; Secure em HTTPS/produção.
- Sessão com 30 minutos de inatividade e duração absoluta de 24 horas.
- Bloqueio administrativo impede autenticação e revoga todas as sessões, conforme ADR-0014.
- Penalidade automática progressiva por falhas inválidas conforme ADR-0013: contadores independentes por conta e IP; janela móvel de 15 minutos; limiares/durações 5/1 min, 7/5 min, 10/15 min, 12/30 min, 15/60 min e 15/120 min nos ciclos seguintes; reinício após 24 horas sem falhas; login bem-sucedido não reinicia; falhas durante penalidade não prolongam o prazo ativo.
- Alternativa B: credenciais corretas continuam elegíveis à autenticação durante penalidade automática, desde que não exista restrição independente.
- Alertas de 5 falhas em 5 minutos e 10 falhas em 15 minutos permanecem separados dos limiares de penalidade.
- A proposta do ADR-0016 prevê atraso progressivo somente após confirmar senha inválida durante penalidade automática; credenciais válidas não recebem esse atraso.
- O ADR-0016 está `Proposed`: valores do atraso, progressão, teto, expiração, limites de admissão/concorrência, capacidade de respostas em espera e comportamento de saturação ainda precisam ser definidos e aprovados antes da implementação.

## Critérios de aceite da Feature

- [ ] Cadastro, verificação, login, logout e recuperação de senha implementados.
- [ ] Senhas protegidas por Argon2id conforme ADR-0012.
- [ ] Sessões persistidas, protegidas, expiradas e revogadas conforme ADR-0008/0014.
- [ ] Autorização aplicada no backend.
- [ ] Progressão por conta e IP implementada com atualização atômica e persistência PostgreSQL.
- [ ] Credenciais corretas autenticam durante penalidade automática, salvo restrição independente.
- [ ] Controles de admissão/concorrência protegem o custo Argon2id.
- [ ] Atraso progressivo implementado somente após senha inválida durante penalidade, após aprovação dos parâmetros ADR-0016.
- [ ] Alertas persistidos e consultáveis separadamente das penalidades.
- [ ] Testes unitários, integração, concorrência, segurança e jornada executados.
- [ ] Documentação e registros atualizados com evidências.

## Pendências técnicas antes dos fluxos de autenticação

- Aprovar os parâmetros do atraso progressivo e os controles de admissão/concorrência do ADR-0016.
- Definir normalização de e-mail, chaves HMAC, rotação e retenção.
- Definir tratamento de IPv4/IPv6, proxies confiáveis e redes compartilhadas.
- Definir comportamento em indisponibilidade do PostgreSQL, limpeza de estados e limites de verificação/recuperação.
- Definir modelagem, índices, migrations e estratégia de concorrência.

## Evidências e próximos passos

- A especificação documental e a política progressiva foram consolidadas em 2026-11-29.
- TASK-009 contém o serviço e os testes unitários iniciais. A instalação frozen, execução de testes Argon2id e CI específica da alteração ainda precisam ser confirmadas.
- Não há fluxo de cadastro/login, migration ou persistência de usuários implementado.
- Próxima etapa: validar TASK-009 na CI com Node.js 26.13.1, pnpm 12.18.0 e instalação frozen; corrigir falhas antes de concluir a Task.


## Progresso da implementação — 2026-11-29

- TASK-009 implementou o serviço Argon2id, a configuração centralizada e 9 testes unitários.
- CI #116 passou no commit `d96be4af6b011423eb4ab2dc5782154498186739`, com instalação frozen, geração do Prisma Client, formatação, lint, typecheck, 15 testes em 5 arquivos e build. [Execução](https://github.com/CampiteliRafael/juntosefaz/actions/runs/46277385754).
- A implementação de cadastro/login, usuários, sessões, penalidade progressiva, atraso, alertas e endpoints permanece fora desta Task e ainda não foi realizada.
