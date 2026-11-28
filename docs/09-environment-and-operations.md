# Guia de Ambiente e Operação

> Status: configuração inicial do workspace pnpm criada na raiz. Lockfile, manifests das aplicações, comandos executáveis, portas, serviços e infraestrutura permanecem pendentes.

## 1. Objetivo

Documentar como preparar, configurar, executar, testar e diagnosticar a aplicação localmente e em ambientes de validação.

## 2. Organização do repositório e workspace

O repositório adotará pnpm workspaces com a seguinte organização:
- `apps/web`: aplicação Next.js.
- `apps/api`: API NestJS.
- `packages/shared`: opcional, somente para código compartilhado que tenha consumidores reais nos dois lados.

O workspace centralizará a instalação e a coordenação de scripts, mas cada aplicação manterá suas responsabilidades e configurações. O `pnpm-workspace.yaml` e o manifesto raiz `package.json` foram criados na branch `feat/001-initial-app-skeleton`, com pnpm 12.18.0 e Node.js 26.13.1. O lockfile ainda precisa ser gerado e validado com a versão fixada. Os manifests de `apps/web` e `apps/api` e os scripts serão criados nas próximas etapas. A existência da configuração raiz não significa que as aplicações estejam prontas.

## 3. Ambientes

| Ambiente | Finalidade | Dados |
|---|---|---|
| Local | Desenvolvimento individual | Dados sintéticos |
| Teste automatizado | Testes unitários, integração e E2E | Banco isolado e fixtures sintéticas |
| Staging do gateway | Validar chamadas externas simuladas | Dados fictícios; sem dinheiro real |
| Produção | Fora do escopo desta entrega | Não utilizar credenciais nem processar pagamentos reais |

## 4. Variáveis de ambiente

O projeto deverá manter um `.env.example` atualizado com nomes e descrições, sem valores secretos.

Variáveis já identificadas:
- `JUNTOS_SE_FAZ_API_TOKEN`: token Bearer de Staging, somente no backend.
- `DATABASE_URL`: URL de conexão utilizada pelo Prisma para acessar PostgreSQL. O formato exato, os escopos por aplicação e os valores locais serão definidos na configuração do projeto.
- `REDIS_URL`: URL de conexão do BullMQ com o Redis. Formato, autenticação e valores locais serão definidos na configuração da aplicação.

Não expor a URL de conexão nem o token em variáveis públicas do frontend, logs, commits ou evidências.

## 5. Docker e Docker Compose

O Compose deverá permitir iniciar os serviços necessários com um comando e manter dados persistentes apenas onde necessário. A composição deverá incluir PostgreSQL e Redis, utilizado pelo BullMQ; os demais serviços dependerão das decisões restantes.

Requisitos:
- Healthchecks para serviços que suportarem, incluindo PostgreSQL e Redis.
- Redis acessível somente pelos serviços internos que precisarem publicar ou consumir jobs; não expor a porta publicamente por padrão.
- Volumes nomeados para persistência local.
- Rede interna para comunicação entre serviços.
- Configuração por variáveis de ambiente.
- Nenhum segredo embutido na imagem ou no arquivo Compose.
- Serviços com versões controladas.
- Instruções para inicialização, parada, logs e limpeza de dados.
- Migrações executadas de forma previsível por meio do Prisma Migrate, com comandos definidos nos scripts do projeto.
- Separar o fluxo de criação de migrações durante desenvolvimento do fluxo de aplicação de migrações já versionadas em ambientes controlados.

Redis está aprovado como infraestrutura do BullMQ. A topologia e a quantidade de workers serão definidas conforme os casos de uso; não adicionar outros serviços sem requisito concreto.

## 6. Persistência e migrações

- PostgreSQL será o banco relacional da aplicação.
- Prisma ORM será utilizado como camada de acesso tipada aos dados.
- Prisma Migrate será utilizado para criar e versionar migrações.
- O schema Prisma deverá permanecer versionado no repositório.
- Migrações geradas deverão ser revisadas antes de serem aplicadas e commitadas.
- Alterações destrutivas deverão considerar dados existentes e estratégia segura de evolução.
- Constraints, índices, transações e tipos monetários deverão refletir as invariantes documentadas do domínio.
- O ambiente de testes de integração deverá utilizar banco isolado, sem dados reais.

Nenhuma dessas ferramentas foi instalada ou configurada nesta fase documental.

## 7. Comandos operacionais

Os comandos definitivos serão documentados após a criação e execução dos scripts do projeto. No estado atual, ainda não há scripts de aplicação disponíveis:
- Instalar dependências.
- Iniciar infraestrutura.
- Gerar o Prisma Client.
- Criar e revisar migrações no ambiente de desenvolvimento.
- Aplicar migrações versionadas.
- Executar aplicação.
- Executar testes.
- Executar lint e Prettier.
- Parar serviços.
- Consultar logs.
- Resetar dados locais.

Cada comando deverá informar pré-requisitos e efeitos, especialmente quando apagar volumes ou dados.

## 8. Diagnóstico

Documentar sintomas, causas prováveis e procedimentos seguros para:
- Porta em uso.
- Serviço indisponível ou healthcheck falhando.
- Banco sem migrações.
- Prisma Client desatualizado em relação ao schema.
- Falha ao conectar com PostgreSQL ou URL de conexão inválida.
- Falha ao conectar com Redis ou URL de conexão inválida.
- Jobs acumulados, falhas de worker ou tentativas repetidas.
- Variável obrigatória ausente.
- Falha de autenticação com o Staging.
- Timeout ou limite de requisições do gateway.
- Dependências/lockfile inconsistentes.
- Testes falhando por estado residual.

Nunca resolver falhas removendo validações ou desativando testes sem registrar a razão e o impacto.

## 9. Segredos e dados

- Não versionar arquivos `.env` reais.
- Manter `.env.example` sem segredos.
- Não registrar tokens ou URLs com credenciais em logs e relatórios.
- Utilizar dados fictícios.
- Rotacionar credenciais se houver exposição.
- Não usar credenciais de produção.

## 10. Atualização

Toda mudança de runtime, dependência, serviço, variável, porta, migração ou comando deve atualizar este guia e o README no mesmo ciclo.

## 11. Decisões complementares de comunicação e configuração

As seguintes configurações foram aprovadas para orientar a implementação:

- A API NestJS não será exposta publicamente no MVP; deverá ser acessível ao Next.js pela rede interna.
- Next.js → NestJS utilizará credencial interna configurada por variável de ambiente, nunca exposta ao cliente, registrada em logs ou versionada.
- A URL interna da API e a credencial de comunicação serão configurações exclusivas do servidor.
- Timeout padrão entre BFF e API: 15 segundos.
- Limite geral de corpo das requisições: 1 MB. Uploads de anexos exigirão limites próprios definidos na implementação.
- Cookie: `HttpOnly`, `SameSite=Lax`, `Path=/`, sem `Domain`; `Secure` em produção/HTTPS e desativado somente para desenvolvimento HTTP local.
- Allowlist de `Origin` explícita por ambiente; não usar curingas.
- O BFF deverá preservar os cabeçalhos/cookies necessários ao contrato de sessão e CSRF e remover cabeçalhos hop-by-hop ou não confiáveis.
- Rate limiting geral: 100 requisições/minuto/IP; controles específicos de autenticação e tokens são independentes.
- Os links locais de verificação de e-mail e recuperação de senha deverão ser disponibilizados somente por mecanismo restrito ao ambiente de desenvolvimento, sem respostas públicas da API ou logs comuns.

Os nomes finais das variáveis, portas, topologia de rede, configuração de proxy confiável e comandos serão definidos quando a infraestrutura for criada. Nenhum serviço ou variável é considerado implementado nesta fase.
