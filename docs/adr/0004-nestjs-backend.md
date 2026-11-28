# ADR-0004 — Framework do backend: NestJS

- **Estado:** Accepted
- **Data:** 2026-11-28

## Contexto

O projeto precisa de uma API TypeScript para concentrar regras de negócio, autenticação e autorização, persistência, validações e integração com o Juntos Se Faz Gateway Staging. A plataforma possui diversos domínios e fluxos relacionados, incluindo identidade, solicitações, propostas, contratações, pagamentos, ocorrências, notificações e administração.

A decisão complementa a escolha aprovada do Next.js para a aplicação web, sem confundir frontend e backend nem antecipar escolhas ainda não realizadas.

## Alternativas consideradas

- **NestJS:** framework Node.js com suporte nativo a TypeScript, módulos, injeção de dependências e convenções estruturais.
- **Express:** framework minimalista e flexível; exige definir mais convenções da aplicação.
- **Fastify:** framework focado em desempenho e com suporte a TypeScript; também exige decisões próprias de organização, salvo adoção de uma camada adicional.

## Decisão

Adotar **NestJS** como framework da API/backend, utilizando **TypeScript**.

O Next.js permanece responsável pela aplicação web frontend. O NestJS será responsável pela API e pelas regras de negócio do servidor. A comunicação entre frontend e backend ocorrerá por contratos HTTP a serem definidos e documentados.

Esta decisão não define ainda banco de dados, ORM ou ferramenta de migrações, gerenciador de pacotes, estratégia de monorepo, autenticação detalhada, hospedagem, necessidade de Redis/filas/worker ou eventual BFF/proxy.

## Consequências

### Benefícios
- Estrutura modular alinhada aos domínios do produto.
- Injeção de dependências para organizar serviços e adaptadores.
- Convenções consistentes para controllers, providers, módulos e testes.
- Integração com validação, documentação OpenAPI e ferramentas do ecossistema Node.js.
- Separação explícita entre a aplicação web e a API.

### Custos e cuidados
- Mais conceitos e estrutura inicial do que Express ou Fastify sem camada adicional.
- É necessário evitar módulos excessivamente fragmentados e abstrações sem necessidade.
- Regras de negócio devem permanecer independentes dos detalhes do framework sempre que razoável.
- A aplicação deve validar autenticação e autorização no backend; proteções de interface no Next.js não substituem essas verificações.

## Revisão

Revisar esta decisão se a implementação ou os requisitos demonstrarem que o framework cria complexidade desproporcional, limitações técnicas relevantes ou incompatibilidade com requisitos do desafio.