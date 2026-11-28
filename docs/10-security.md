# Segurança e Privacidade

> Status: requisitos e controles esperados. A conformidade só poderá ser declarada após implementação e testes.

## 1. Princípios

- Menor privilégio.
- Defesa em profundidade.
- Validação no servidor.
- Segredos fora do código.
- Coleta mínima de dados pessoais.
- Mensagens de erro sem detalhes internos.
- Auditoria de operações críticas.
- Segurança testada continuamente.

## 2. Identidade e acesso

Estratégia geral aprovada: cadastro e login por e-mail e senha, com sessão identificada por cookie `HttpOnly`, `Secure` e `SameSite`. O Next.js fornece as interfaces; o NestJS autentica, valida sessões e aplica autorização no backend.

Os registros de sessão serão persistidos no PostgreSQL e gerenciados pelo NestJS, com acesso à persistência integrado ao Prisma. O navegador acessará a API por um BFF/Proxy no Next.js; esse encaminhamento não transfere ao BFF a autoridade de autenticação ou autorização, que permanece no NestJS. Redis será reservado às filas BullMQ, não ao armazenamento de sessões. A política aprovada é expirar sessões após 30 minutos de inatividade, com duração máxima absoluta de 24 horas desde a criação; atividade válida renova somente o prazo de inatividade.

### Verificação de e-mail e recuperação de senha no MVP

A verificação de endereço de e-mail e a recuperação de senha fazem parte do MVP, mas não utilizarão um provedor real de envio de mensagens nesta versão:

- Os fluxos deverão gerar links/tokens por mecanismo local/simulado, disponível no ambiente de desenvolvimento para permitir validação e testes.
- A confirmação de e-mail deverá ser validada pelo backend; não poderá ser inferida por navegação ou alteração feita somente no frontend.
- Tokens deverão ser seguros, de uso único e com validade limitada; detalhes de validade, limites de solicitação e disponibilização local serão definidos na implementação.
- A recuperação deverá preservar respostas que não revelem se um endereço possui conta cadastrada.
- O envio externo de e-mail permanece desativado e fora do MVP. Não configurar nem declarar integração com provedor de e-mail nesta etapa.

### Proteção CSRF aprovada

Como a autenticação utiliza cookies enviados automaticamente pelo navegador, a aplicação adotará proteção CSRF baseada em token, complementada por validação da origem:

- O NestJS será responsável por emitir e validar um token CSRF associado à sessão autenticada.
- O Next.js obterá o token por um mecanismo disponibilizado pela API e o enviará em um cabeçalho HTTP próprio nas requisições que alteram estado. Como o Next.js atua como BFF/Proxy, o encaminhamento deverá preservar o cabeçalho CSRF e os elementos de sessão necessários de forma explícita e segura.
- O backend exigirá e validará o token nas operações mutáveis, incluindo métodos como POST, PUT, PATCH e DELETE. Requisições de leitura não deverão provocar alterações de estado.
- O backend validará o cabeçalho `Origin` contra uma lista explícita de origens autorizadas. A política para requisições sem Origin e eventual uso de Referer como fallback será definida na implementação, sem aceitar origem arbitrária.
- Os atributos `SameSite`, `HttpOnly` e `Secure` permanecem como camadas complementares; não substituem a validação do token CSRF.
- A configuração CORS deverá ser restritiva e coerente com as origens efetivamente utilizadas pela aplicação.

O formato exato do token, seu endpoint de obtenção, o cabeçalho escolhido, o ciclo de renovação e a lista de origens permitidas serão detalhados durante a implementação. A estratégia está aprovada documentalmente, mas ainda não está implementada nem testada.

A política de invalidação e gerenciamento de sessões está definida no ADR-0014. Permanecem pendentes a implementação técnica da revogação imediata, a operação para encerrar outras sessões, a rotação do identificador, a limpeza de sessões expiradas/revogadas, o nome/domínio/path e demais detalhes técnicos do cookie, os parâmetros finais da integração CSRF/CORS, os parâmetros operacionais do Argon2id, os detalhes técnicos dos fluxos locais/simulados de verificação e recuperação de conta e os parâmetros operacionais da limitação progressiva de tentativas. O algoritmo Argon2id foi aprovado para hash de senhas (ADR-0012), mas seus parâmetros ainda serão definidos durante a implementação. Não tratar esses detalhes como implementados até que sejam definidos, codificados e testados.

- Armazenar senhas somente como hashes Argon2id, gerados no backend; definir parâmetros de memória, iterações e paralelismo com base nas recomendações vigentes e nas condições de execução, registrando a configuração adotada. Nunca armazenar senhas em texto puro.
- Proteger sessões e tokens contra exposição.
- Persistir somente os dados necessários à sessão; não armazenar o identificador bruto do cookie em claro.
- Configurar Redis para acesso restrito e não incluir segredos ou dados pessoais desnecessários nos payloads de jobs.
- Aplicar autorização no backend em toda operação protegida.
- Verificar propriedade e participação em cada recurso.
- Proteger operações administrativas com permissões específicas.
- Limitar tentativas de autenticação e aplicar bloqueio temporário progressivo quando os limites definidos forem atingidos; não aplicar bloqueio permanente automático por tentativas de autenticação.
- Definir limites, janela de contagem, progressão, duração, escopo (por conta, origem ou combinação) e controles contra abuso direcionado/negação de serviço durante a implementação. Não revelar detalhes que facilitem contornar os controles.
- Invalidar somente a sessão atual no logout; invalidar todas as sessões após alteração de senha, recuperação de senha concluída, alteração de e-mail confirmada, bloqueio administrativo ou encerramento/desativação da conta.
- Permitir ao usuário encerrar todas as outras sessões, preservando a sessão atual; não exigir painel completo de dispositivos no MVP.
- Bloqueio temporário por tentativas de login não invalida, por si só, sessões existentes; bloqueio administrativo por suspeita de comprometimento invalida todas as sessões.
- Desativar o perfil público de prestador não invalida a sessão da conta.
- Gerar identificador de sessão novo após autenticação bem-sucedida e impedir reutilização de identificadores anteriores.

## 3. Dados e API

- Validar e normalizar entradas no backend.
- Aplicar limites de tamanho, paginação e frequência.
- Evitar SQL injection, XSS, CSRF e acesso indevido a objetos.
- Restringir CORS às origens necessárias.
- Usar HTTPS em ambientes externos.
- Não retornar stack traces ou detalhes de infraestrutura.
- Evitar exposição de dados pessoais em listagens e logs.

## 4. Credenciais do gateway

- Guardar `JUNTOS_SE_FAZ_API_TOKEN` somente no backend.
- Não enviar o token ao navegador.
- Não versionar token em `.env`, fixtures, screenshots ou documentação.
- Sanitizar cabeçalhos e corpos antes de registrar logs.
- Utilizar somente token de Staging no projeto demonstrativo.
- Se houver exposição, interromper uso e solicitar rotação pelo canal oficial.

## 5. Pagamentos

- Valores monetários em centavos inteiros.
- Recalcular valores no backend; nunca confiar em totais enviados pelo frontend.
- Impedir duplicidade e processar operações críticas de forma idempotente.
- Registrar tentativas e referências técnicas.
- Não armazenar número completo de cartão, CVV ou credenciais financeiras.
- Distinguir claramente estados simulados de estados financeiros reais.
- Não considerar o retorno do navegador como confirmação.
- Não afirmar reembolso concluído sem confirmação confiável; no Staging documentado, a operação é simulada.

## 6. Auditoria e logs

Registrar ator, ação, recurso, instante e resultado para eventos relevantes. Não registrar senhas, tokens, dados completos de cartão, códigos de segurança ou conteúdo pessoal desnecessário.

Logs devem permitir diagnóstico sem revelar segredos. Definir retenção e acesso restrito.

## 7. Uploads e conteúdo do usuário

Caso uploads sejam implementados:
- Validar tipo, tamanho e extensão real.
- Gerar nomes internos, não confiar em nomes fornecidos.
- Restringir acesso e verificar autorização.
- Impedir execução de arquivos.
- Definir retenção e exclusão.
- Proteger conteúdo exibido contra XSS e conteúdo abusivo.

## 8. Verificação

Segurança deverá ser revisada em:
- Testes de autorização por papel e propriedade.
- Testes CSRF: ausência de token, token inválido, token associado a outra sessão e origem não autorizada devem ser rejeitados.
- Testes de origem autorizada e comportamento para requisições sem Origin.
- Testes de validação e limites.
- Revisão de dependências e vulnerabilidades.
- Revisão de logs e mensagens de erro.
- Revisão de segredos e arquivos versionados.
- Testes de operações financeiras, idempotência e concorrência.

Este documento não representa certificação ou auditoria formal de segurança.
