# ADR-0008 — Autenticação por e-mail, senha e sessão via cookie

- **Estado:** Accepted
- **Data:** 2026-11-28

## Contexto

A aplicação precisa identificar usuários e proteger recursos e operações conforme seus papéis e permissões. A autenticação deve funcionar entre a aplicação web Next.js e a API NestJS, mantendo a validação de identidade e autorização no servidor.

## Alternativas consideradas

- Autenticação baseada em sessão mantida pelo servidor e cookie protegido.
- Autenticação baseada em tokens armazenados pelo cliente.
- Delegação da identidade a um provedor externo.

## Decisão

Adotar cadastro e login com **e-mail e senha**, com as seguintes responsabilidades:

- O Next.js implementará as interfaces de cadastro, login e estado de autenticação.
- O NestJS será responsável por autenticar credenciais, validar sessões e aplicar autorização em cada operação protegida.
- Senhas serão armazenadas somente como hashes produzidos por algoritmo apropriado e configuração segura; algoritmo e parâmetros exatos serão definidos na implementação, após avaliação técnica.
- A sessão será identificada por cookie com atributos **HttpOnly**, **Secure** e **SameSite**.
- A interface não será fonte de autoridade para permissões. Toda autorização será aplicada no backend.

## Consequências

### Benefícios
- Credenciais de sessão não ficam diretamente acessíveis ao JavaScript da aplicação web.
- A API mantém a responsabilidade central por identidade e autorização.
- A solução é compatível com a separação aprovada entre Next.js e NestJS.

### Decisões ainda pendentes
Esta ADR não define:
- Armazenamento e ciclo de vida das sessões no servidor.
- Nome, domínio, path, duração e política de renovação do cookie.
- Estratégia de proteção CSRF e configuração final de CORS.
- Algoritmo e parâmetros exatos de hash de senha.
- Verificação de e-mail, recuperação de senha, bloqueio de conta e limitação de tentativas.
- Estratégia de comunicação Next.js ↔ NestJS (proxy/BFF ou comunicação direta).

Esses detalhes deverão ser definidos antes ou durante o planejamento técnico da implementação, sem alterar regras de negócio sem aprovação.

## Revisão

Revisar esta decisão se requisitos de segurança, implantação ou integração demonstrarem que a estratégia escolhida não atende adequadamente à aplicação.
