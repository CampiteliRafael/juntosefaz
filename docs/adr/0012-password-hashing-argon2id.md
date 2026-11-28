# ADR-0012 — Hash de senhas com Argon2id

- **Estado:** Accepted
- **Data:** 2026-11-28

## Contexto

A aplicação terá cadastro e autenticação por e-mail e senha. É necessário definir o algoritmo utilizado para armazenar senhas de forma que uma eventual exposição do banco de dados não revele diretamente as credenciais dos usuários.

A estratégia geral de autenticação e sessão já foi aprovada no ADR-0008. Esta decisão trata exclusivamente do algoritmo de hash de senhas; não altera requisitos de cadastro, login, sessão, autorização ou políticas de conta.

## Alternativas consideradas

- **Argon2id:** função de derivação de chave resistente a ataques por GPU e adequada ao armazenamento de senhas, combinando proteção contra ataques por canais laterais e ataques de memória.
- **bcrypt:** alternativa amplamente adotada, mas com menor flexibilidade quanto ao custo de memória.
- **scrypt:** função de derivação com custo de memória, também adequada ao armazenamento de senhas.

## Decisão

Adotar **Argon2id** para gerar os hashes das senhas no backend NestJS.

- Senhas nunca serão armazenadas em texto puro.
- O processamento do hash e a verificação de senha ocorrerão exclusivamente no backend.
- O hash persistido deverá incluir os metadados necessários para identificar algoritmo e parâmetros usados, conforme o formato suportado pela biblioteca escolhida.
- Os parâmetros de memória, iterações e paralelismo não são fixados nesta ADR. Serão definidos durante a implementação, considerando recomendações de segurança vigentes, capacidade do ambiente e testes de desempenho.
- A implementação deverá permitir verificar hashes existentes e planejar atualização de parâmetros quando necessário, sem expor senhas ou hashes em logs e respostas.
- A escolha da biblioteca deverá considerar manutenção ativa, compatibilidade com Node.js e suporte confiável a Argon2id.

## Consequências

### Benefícios
- Adoção de um algoritmo moderno e apropriado para armazenamento de senhas.
- Custo de memória configurável, elevando o custo de ataques offline contra hashes expostos.
- Decisão centralizada no backend, sem expor detalhes de autenticação ao navegador.

### Custos e cuidados
- O custo computacional deve ser calibrado para evitar impacto excessivo na latência e facilitar proteção contra abuso de endpoints de autenticação.
- Parâmetros inadequados podem reduzir a proteção ou consumir recursos excessivos; precisam ser medidos e documentados.
- A biblioteca nativa/dependência escolhida deve ser compatível com os ambientes de desenvolvimento, CI e execução.

## Fora do escopo

Esta ADR não define:
- Regras de complexidade, tamanho ou expiração de senha.
- Verificação de e-mail ou recuperação de conta.
- Bloqueio de conta, limitação de tentativas ou políticas antiabuso.
- Política de rotação de sessão ou alterações no fluxo de autenticação.

Esses assuntos permanecem sujeitos às decisões e requisitos próprios, sem alteração implícita por esta escolha.

## Revisão

Revisar se recomendações de segurança reconhecidas mudarem, se a biblioteca escolhida deixar de ser mantida ou se medições demonstrarem que os parâmetros adotados são inadequados.

Esta ADR registra uma decisão técnica. Argon2id ainda não foi implementado, configurado ou testado na aplicação.
