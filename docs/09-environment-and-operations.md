# Guia de Ambiente e Operação

> Status: especificação inicial. TypeScript, Next.js, NestJS e PostgreSQL foram aprovados. Comandos, portas, serviços e versões serão preenchidos após a definição das ferramentas restantes e a criação dos arquivos de infraestrutura.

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

PostgreSQL foi escolhido; variáveis de conexão, autenticação, frontend e infraestrutura serão definidas junto ao esqueleto da aplicação. Não duplicar segredos em variáveis públicas do frontend.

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
- Migrações executadas de forma previsível.

Não adicionar Redis, worker ou outros serviços sem requisito concreto que justifique sua presença.

## 5. Comandos operacionais

Os comandos definitivos serão documentados após a criação dos scripts do projeto:
- Instalar dependências.
- Iniciar infraestrutura.
- Aplicar migrações.
- Executar aplicação.
- Executar testes.
- Executar lint e Prettier.
- Parar serviços.
- Consultar logs.
- Resetar dados locais.

Cada comando deverá informar pré-requisitos e efeitos, especialmente quando apagar volumes ou dados.

## 6. Diagnóstico

Documentar sintomas, causas prováveis e procedimentos seguros para:
- Porta em uso.
- Serviço indisponível ou healthcheck falhando.
- Banco sem migrações.
- Variável obrigatória ausente.
- Falha de autenticação com o Staging.
- Timeout ou limite de requisições do gateway.
- Dependências/lockfile inconsistentes.
- Testes falhando por estado residual.

Nunca resolver falhas removendo validações ou desativando testes sem registrar a razão e o impacto.

## 7. Segredos e dados

- Não versionar arquivos `.env` reais.
- Manter `.env.example` sem segredos.
- Não registrar tokens em logs ou relatórios.
- Utilizar dados fictícios.
- Rotacionar credenciais se houver exposição.
- Não usar credenciais de produção.

## 8. Atualização

Toda mudança de runtime, dependência, serviço, variável, porta, migração ou comando deve atualizar este guia e o README no mesmo ciclo.
