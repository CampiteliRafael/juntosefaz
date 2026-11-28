# ADR-0011 — Comunicação do navegador com a API por BFF no Next.js

- **Estado:** Accepted
- **Data:** 2026-11-28

## Contexto

A aplicação utiliza Next.js na camada web e NestJS como API, com autenticação baseada em sessão por cookie e proteção CSRF por token associado à sessão. É necessário definir o caminho de comunicação entre o navegador e a API sem duplicar regras de negócio nem enfraquecer os controles de segurança já aprovados.

## Alternativas consideradas

- **Acesso direto do navegador ao NestJS:** exige que o navegador conheça a origem da API e demanda configuração cuidadosa de CORS e cookies entre origens.
- **BFF/Proxy no Next.js:** o navegador comunica-se com a aplicação web Next.js na mesma origem, e o Next.js encaminha as requisições à API NestJS.
- **Lógica de negócio duplicada no Next.js:** não adotada, pois criaria duas autoridades para regras, autenticação e autorização.

## Decisão

Adotar o Next.js como BFF/Proxy entre o navegador e o NestJS:

1. O navegador fará requisições à camada Next.js na mesma origem da aplicação web.
2. O Next.js encaminhará as requisições pertinentes à API NestJS por comunicação servidor-servidor.
3. O BFF terá responsabilidade de encaminhamento e adaptação estritamente necessária à fronteira HTTP; não será responsável por implementar regras de negócio nem substituir a autorização do backend.
4. O NestJS continuará sendo a autoridade para autenticação, validação de sessão, autorização, validação de dados e execução dos casos de uso.
5. A integração deverá preservar de forma segura os elementos necessários ao fluxo de sessão e CSRF, sem expor credenciais internas ou segredos ao navegador.
6. O acesso à API não deverá depender de confiar em verificações feitas exclusivamente pelo BFF ou pela interface.

## Consequências

### Benefícios
- O navegador utiliza uma única origem, simplificando a comunicação web e reduzindo a necessidade de CORS exposto ao navegador.
- A camada web pode centralizar o encaminhamento HTTP sem duplicar regras de domínio.
- Mantém a autoridade de segurança e negócio no NestJS.
- Oferece uma fronteira clara entre experiência web e API.

### Custos e cuidados
- O BFF adiciona uma etapa de encaminhamento e deve tratar timeouts, erros e limites de payload de forma previsível.
- Cabeçalhos e cookies devem ser encaminhados de forma explícita e segura; não se deve repassar indiscriminadamente cabeçalhos hop-by-hop ou dados sensíveis.
- A configuração final deve evitar loops de proxy, exposição direta desnecessária da API e confiança em cabeçalhos de origem não validados.

### Detalhes pendentes para implementação
- Escolha do mecanismo concreto no Next.js (por exemplo, Route Handlers ou proxy/rewrite) e organização dos handlers.
- URL interna da API, configuração por ambiente e topologia local/produção.
- Tratamento exato de Cookie, Set-Cookie, Origin, Referer e cabeçalho CSRF no encaminhamento.
- Política de timeouts, limites de corpo, streaming, upload e tratamento de erros.
- Política de exposição/restrição de acesso direto à API e configuração final de CORS.
- Testes de integração para sessão, CSRF, autorização, erros e encaminhamento.

Esta ADR registra uma decisão arquitetural. O BFF ainda não está implementado nem testado.

## Revisão

Revisar se a aplicação passar a exigir outros clientes além da web, se a topologia de hospedagem mudar ou se evidências demonstrarem que o proxy adiciona complexidade ou limitações desproporcionais.

## Complemento aprovado — 2026-11-28

1. A API NestJS não será acessível publicamente no MVP; somente serviços internos autorizados, especialmente o Next.js, poderão alcançá-la.
2. A comunicação Next.js → NestJS utilizará uma credencial interna compartilhada, configurada por variável de ambiente no servidor. Ela não será enviada ao navegador, registrada em logs ou versionada.
3. O BFF encaminhará o cookie de sessão ao NestJS e repassará ao navegador os cabeçalhos `Set-Cookie` emitidos pelo backend.
4. O BFF preservará o `Origin` original do navegador e encaminhará o cabeçalho CSRF sem alterações.
5. O BFF não confiará em cabeçalhos de identidade fornecidos pelo navegador e não repassará indiscriminadamente cabeçalhos hop-by-hop.
6. Timeout padrão de chamadas ao NestJS: 15 segundos.
7. Limite geral do corpo da requisição: 1 MB. Uploads terão política específica a definir no módulo correspondente.
8. Erros serão encaminhados com códigos HTTP relevantes e mensagens seguras; detalhes internos não serão expostos.
9.. Não haverá repetição automática de operações mutáveis após timeout.

Estes parâmetros substituem as pendências correspondentes da seção anterior. Permanecem para implementação: Route Handlers versus rewrites, URL e topologia interna, configuração de proxy confiável/IP, limites específicos de upload, CORS final e testes de integração.
