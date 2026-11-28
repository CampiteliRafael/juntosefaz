# Guia de Ambiente e Operação

> Status: especificação inicial. TypeScript, Next.js, NestJS, PostgreSQL, Prisma ORM e Prisma Migrate foram aprovados. Comandos, portas, serviços e versões serão preenchidos após a criação dos arquivos de infraestrutura e configuração.

## 1. Objetivo

Documentar como preparar, configurar, executar, testar e diagnosticar a aplicação localmente e em ambientes de validação.

## 2. Ambientes

| Ambiente | Finalidade | Dados |
|---|---|---|
| Local | Desenvolvimento individual | Dados sintéticos |
| Teste automatizado | Testes unitários, integração e E2E | Banco isolado e fixtures sintéticas |
| Staging do gateway | Validar chamadas externas simuladas | Dados fictícios; sem dinheiro real |
| Produção | Fora do escopo desta entrega | Não utilizar credenciais nem processar pagamentos reais |

## 3. Variáveis de ambiente

O projeto deverá manter um `.env.example` atualizado com nomes e descrições, sem valores secretos.

Variáveis já identificadas:
- `JUNTOS_SE_FAZ_API_TOKEN`: token Bearer de Staging, somente no backend.
- `DATABASE_URL`: URL de conexão utilizada pelo Prisma para acessar PostgreSQL. O formato exato, os escopos por aplicação e os valores locais serão definidos na configuração do projeto.

Não expor a URL de conexão nem o token em variáveis públicas do frontend, logs, commits ou evidências.

## 4. Docker e Docker Compose

O Compose deverá permitir iniciar os serviços necessários com um comando e manter dados persistentes apenas onde necessário. A composição deverá incluir PostgreSQL; os demais serviços dependerão das decisões restantes.

Requisitos:
- Healthchecks para serviços que suportarem.
- Volumes nomeados para persistência local.
- Rede interna para comunicação entre serviços.
- Configuração por variáveis de ambiente.
- Nenhum segredo embutido na imagem ou no arquivo Compose.
- Serviços com versões controladas.
- Instruções para inicialização, parada, logs e limpeza de dados.
- Migrações executadas de forma previsível por meio do Prisma Migrate, com comandos definidos nos scripts do projeto.
- Separar o fluxo de criação de migrações durante desenvolvimento do fluxo de aplicação de migrações já versionadas em ambientes controlados.

Não adicionar Redis, worker ou outros serviços sem requisito concreto que justifique sua presença.

## 5. Persistência e migrações

- PostgreSQL será o banco relacional da aplicação.
- Prisma ORM será utilizado como camada de acesso tipada aos dados.
- Prisma Migrate será utilizado para criar e versionar migrações.
- O schema Prisma deverá permanecer versionado no repositório.
- Migrações geradas deverão ser revisadas antes de serem aplicadas e commitadas.
- Alterações destrutivas deverão considerar dados existentes e estratégia segura de evolução.
- Constraints, índices, transações e tipos monetários deverão refletir as invariantes documentadas do domínio.
- O ambiente de testes de integração deverá utilizar banco isolado, sem dados reais.

Nenhuma dessas ferramentas foi instalada ou configurada nesta fase documental.

## 6. Comandos operacionais

Os comandos definitivos serão documentados após a criação dos scripts do projeto:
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

## 7. Diagnóstico

Documentar sintomas, causas prováveis e procedimentos seguros para:
- Porta em uso.
- Serviço indisponível ou healthcheck falhando.
- Banco sem migrações.
- Prisma Client desatualizado em relação ao schema.
- Falha ao conectar com PostgreSQL ou URL de conexão inválida.
- Variável obrigatória ausente.
- Falha de autenticação com o Staging.
- Timeout ou limite de requisições do gateway.
- Dependências/lockfile inconsistentes.
- Testes falhando por estado residual.

Nunca resolver falhas removendo validações ou desativando testes sem registrar a razão e o impacto.

## 8. Segredos e dados

- Não versionar arquivos `.env` reais.
- Manter `.env.example` sem segredos.
- Não registrar tokens ou URLs com credenciais em logs e relatórios.
- Utilizar dados fictícios.
- Rotacionar credenciais se houver exposição.
- Não usar credenciais de produção.

## 9. Atualização

Toda mudança de runtime, dependência, serviço, variável, porta, migração ou comando deve atualizar este guia e o README no mesmo ciclo.
