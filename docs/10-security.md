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

Estratégia geral aprovada: cadastro e login por e-mail e senha, com sessão identificada por cookie `HttpOnly`, `SameSite=Lax`, `Path=/`, sem atributo `Domain` e com `Secure` habilitado em produção/HTTPS (desabilitado somente no desenvolvimento local por HTTP). O Next.js fornece as interfaces; o NestJS autentica, valida sessões e aplica autorização no backend.

Os registros de sessão serão persistidos no PostgreSQL e gerenciados pelo NestJS, com acesso à persistência integrado ao Prisma. O navegador acessará a API por um BFF/Proxy no Next.js; esse encaminhamento não transfere ao BFF a autoridade de autenticação ou autorização, que permanece no NestJS. Redis será reservado às filas BullMQ, não ao armazenamento de sessões. A política aprovada é expirar sessões após 30 minutos de inatividade, com duração máxima absoluta de 24 horas desde a criação; atividade válida renova somente o prazo de inatividade.

### Verificação de e-mail e recuperação de senha no MVP

A verificação de endereço de e-mail e a recuperação de senha fazem parte do MVP, mas não utilizarão um provedor real de envio de mensagens nesta versão:

- Os fluxos deverão gerar links/tokens por mecanismo local/simulado, disponível no ambiente de desenvolvimento para permitir validação e testes.
- A confirmação de e-mail deverá ser validada pelo backend; não poderá ser inferida por navegação ou alteração feita somente no frontend.
- O token de verificação de e-mail terá validade de 24 horas e o token de recuperação de senha, 30 minutos. Ambos serão de uso único, invalidados após utilização; emitir um novo token invalida o anterior do mesmo fluxo. Persistir somente representação protegida do token, nunca o valor original.
- Os links serão acessíveis somente por mecanismo restrito ao ambiente local de desenvolvimento, sem inclusão em respostas públicas da API ou logs comuns. Limites de solicitação e controles complementares contra abuso serão definidos na implementação.
- A recuperação deverá preservar respostas que não revelem se um endereço possui conta cadastrada.
- O envio externo de e-mail permanece desativado e fora do MVP. Não configurar nem declarar integração com provedor de e-mail nesta etapa.

### Proteção CSRF aprovada

Como a autenticação utiliza cookies enviados automaticamente pelo navegador, a aplicação adotará proteção CSRF baseada em token, complementada por validação da origem:

- O NestJS será responsável por emitir e validar um token CSRF associado à sessão autenticada.
- O Next.js obterá o token por um mecanismo disponibilizado pela API e o enviará em um cabeçalho HTTP próprio nas requisições que alteram estado. Como o Next.js atua como BFF/Proxy, o encaminhamento deverá preservar o cabeçalho CSRF e os elementos de sessão necessários de forma explícita e segura.
- O backend exigirá e validará o token nas operações mutáveis, incluindo métodos como POST, PUT, PATCH e DELETE. Requisições de leitura não deverão provocar alterações de estado.
- O backend validará o cabeçalho `Origin` contra allowlist explícita por ambiente, sem curingas. Requisições mutáveis sem `Origin` ou com origem não autorizada serão rejeitadas; não haverá fallback automático para `Referer`.
- Os atributos `SameSite`, `HttpOnly` e `Secure` permanecem como camadas complementares; não substituem a validação do token CSRF.
- A configuração CORS deverá ser restritiva e coerente com as origens efetivamente utilizadas pela aplicação.

O token CSRF permanecerá válido durante a sessão; uma nova sessão receberá token novo e logout ou revogação invalidará o token anterior. O endpoint de obtenção do token, o nome do cabeçalho próprio e a allowlist concreta de origens por ambiente serão definidos durante a implementação. A estratégia está aprovada documentalmente, mas ainda não está implementada nem testada.

A política de invalidação e gerenciamento de sessões está definida no ADR-0014. Permanecem pendentes a implementação técnica da revogação imediata transacional, a operação para encerrar outras sessões, a rotação/anti-reuso do identificador e a limpeza de sessões expiradas/revogadas. A implementação do serviço Argon2id foi concluída na TASK-009. A TASK-012 integrou à `main` um gate global de verificação coordenado por locks consultivos do PostgreSQL (quatro execuções, oito aguardando e timeout de dois segundos). A suíte de integração PostgreSQL da PR #18 validou concorrência entre quatro instâncias/pools independentes, oito posições de espera, rejeição da 13ª requisição e timeout de dois segundos; CI #185 e CI da main #186 passaram. Permanecem pendentes teste de carga e medição de custo operacional em runtime representativo. Também permanecem pendentes os detalhes técnicos do mecanismo local restrito para disponibilizar links de verificação e recuperação, os limites específicos contra abuso desses fluxos, o endpoint/nome do cabeçalho CSRF, a allowlist concreta de Origins por ambiente, os detalhes finais de CORS/proxy e os detalhes operacionais complementares da progressão de bloqueios de autenticação. O algoritmo Argon2id, a biblioteca `argon2@0.44.0` e o baseline de memória de 19 MiB (19.456 KiB), 2 iterações e paralelismo 1 foram aprovados no ADR-0012 e implementados na TASK-009; a CI #116 validou instalação frozen, testes e build. O gate de admissão/concorrência foi implementado e testado na TASK-012. A medição de custo Argon2id e o teste de carga em runtime representativo permanecem pendentes antes de produção.

- Armazenar senhas somente como hashes Argon2id, gerados no backend. A implementação usa `argon2@0.44.0`, com baseline aprovado de 19 MiB (19.456 KiB), 2 iterações e paralelismo 1 (ADR-0012/TASK-009). Nunca armazenar senhas em texto puro. O gate global de verificação foi implementado na TASK-012 e validado por integração PostgreSQL; teste de carga e calibração em runtime representativo permanecem pendentes antes de produção.
- Proteger sessões e tokens contra exposição.
- Persistir somente os dados necessários à sessão; não armazenar o identificador bruto do cookie em claro.
- Configurar Redis para acesso restrito e não incluir segredos ou dados pessoais desnecessários nos payloads de jobs.
- Aplicar autorização no backend em toda operação protegida.
- Verificar propriedade e participação em cada recurso.
- Proteger operações administrativas com permissões específicas.
- Aplicar rate limiting geral de 100 requisições por minuto por IP, retornando HTTP 429 ao exceder. Rotas de autenticação, verificação e recuperação possuem controles específicos.
- Aplicar penalidade temporária progressiva para falhas inválidas conforme ADR-0013: chaves independentes por conta e IP, janela móvel de 15 minutos, limiares 5/7/10/12/15 e durações 1/5/15/30/60 minutos; ciclos seguintes de 15 falhas aplicam 120 minutos. A progressão reinicia após 24 horas sem falhas, não após login bem-sucedido. Não há bloqueio permanente automático por falhas.
- Conforme alternativa B, penalidades automáticas não rejeitam antecipadamente credenciais corretas: o backend verifica a senha e permite autenticação válida se não houver restrição independente. Falhas adicionais durante a penalidade não prolongam o prazo. Bloqueio administrativo por comprometimento continua impedindo autenticação e revogando sessões.
- A alternativa B aumenta o risco de consumo de CPU por tentativas durante a penalidade. O gate global inicial de admissão e concorrência foi implementado na TASK-012, com quatro verificações ativas e oito posições de espera. Antes de produção, calibrar esses limites com teste de carga, sem converter a penalidade progressiva em bloqueio absoluto.
- A proposta de atraso progressivo para falhas inválidas confirmadas durante penalidade está registrada na [ADR-0016](./adr/0016-progressive-invalid-login-response-delay.md), atualmente `Proposed`. O atraso só ocorre após a verificação Argon2id confirmar senha inválida; credenciais válidas não recebem atraso artificial. O estado de cadência é independente da progressão de bloqueios do ADR-0013 e não estende penalidades.
- A espera deverá ser assíncrona, sem bloquear event loop, e limitada em quantidade de verificações simultâneas e respostas pendentes. Uma espera assíncrona ainda mantém recursos da requisição/conexão ocupados; limites, timeouts e saturação precisam ser definidos e testados.
- Permanecem sem definição/aprovação os valores e a função de progressão do atraso, teto, janela/expiração do estado de cadência, admissão pré-Argon2id, concorrência máxima, capacidade de respostas em espera e comportamento de saturação. Não implementar nem presumir parâmetros antes de calibrá-los e aprová-los.
- Derivar chaves de conta/IP com HMAC ou proteção equivalente, manter o segredo fora do banco e logs, atualizar contadores atomicamente no PostgreSQL e usar somente IP obtido de conexão confiável ou proxy explicitamente configurado. Definir IPv4/IPv6, redes compartilhadas, rotação/retention HMAC e comportamento em indisponibilidade do banco antes de codificar.
- Os controles de login não substituem limites próprios para verificação de e-mail e recuperação de senha. Não confundir limiares de bloqueio com alertas de segurança.
- Não revelar detalhes operacionais que facilitem contornar os controles.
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
- Testes CSRF: ausência de token, token inválido, token associado a outra sessão e origem não autorizada devem ser rejeitados. Requisições mutáveis sem `Origin` também devem ser rejeitadas.
- Testes de origem autorizada e comportamento para requisições sem Origin.
- Testes de validação e limites.
- Revisão de dependências e vulnerabilidades.
- Revisão de logs e mensagens de erro.
- Revisão de segredos e arquivos versionados.
- Testes de operações financeiras, idempotência e concorrência.

Este documento não representa certificação ou auditoria formal de segurança.

## 9. Parâmetros complementares aprovados em 2026-11-28

### Cookies e sessões
- Cookie com `HttpOnly`, `SameSite=Lax`, `Path=/` e sem atributo `Domain`.
- `Secure` habilitado em produção/HTTPS; pode ser desabilitado somente no desenvolvimento local por HTTP.
- Expiração por inatividade de 30 minutos e duração absoluta máxima de 24 horas, controladas pelo NestJS.

### Verificação de e-mail e recuperação
- Token de verificação de e-mail: validade de 24 horas.
- Token de recuperação de senha: validade de 30 minutos.
- Ambos são de uso único e invalidados após utilização. A emissão de novo token invalida o anterior do mesmo fluxo.
- Persistir somente representação protegida do token, nunca o valor original.
- Links acessíveis somente por mecanismo restrito ao ambiente local de desenvolvimento; não os incluir em respostas públicas da API nem em logs comuns.
- Não haverá envio real por provedor de e-mail no MVP.

### CSRF e origem
- Token CSRF associado à sessão e válido durante a sessão. Nova sessão recebe token novo; logout ou revogação invalida o token anterior.
- POST, PUT, PATCH e DELETE exigem token válido e `Origin` permitido.
- `Origin` deve corresponder a allowlist explícita por ambiente, sem curingas.
- Requisições mutáveis sem `Origin` são rejeitadas; não há fallback automático para `Referer`.

### BFF e API
- O navegador acessa somente o Next.js; o BFF encaminha chamadas server-to-server ao NestJS.
- A API NestJS será privada na rede interna no MVP.
- A comunicação interna exige credencial compartilhada configurada em variável de ambiente, não exposta ao navegador, logs ou repositório.
- Encaminhar somente cookies e cabeçalhos necessários, preservando `Origin` original e token CSRF. Não confiar em cabeçalhos de identidade enviados pelo cliente.
- Timeout padrão: 15 segundos; limite geral do corpo: 1 MB. Uploads têm limites próprios a definir na implementação.
- Rate limiting geral: 100 requisições/minuto/IP; excesso retorna HTTP 429. Rotas de autenticação e tokens mantêm limites específicos.
- Paginação: padrão de 20 e máximo de 100 registros por página, processada no backend.

### Auditoria e alertas
- Gerar alerta para 5 tentativas negadas em 5 minutos e alerta de prioridade elevada para 10 tentativas negadas em 15 minutos.
- A contagem é independente por usuário e por IP.
- Registrar alertas no PostgreSQL e disponibilizá-los na área administrativa, sem notificações externas no MVP.
- A política progressiva de bloqueio temporário permanece definida no ADR-0013; parâmetros numéricos de progressão que não estejam expressos nesta documentação não devem ser presumidos.

Os parâmetros acima são decisões aprovadas, não evidência de implementação ou auditoria concluída.


## 10. Política progressiva de autenticação aprovada — 2026-11-29

A política normativa, incluindo a alternativa B, está registrada no [ADR-0013](./adr/0013-progressive-auth-rate-limiting.md). Seus parâmetros são:

| Nível | Falhas no ciclo de 15 minutos | Penalidade |
|---|---:|---:|
| 1 | 5 | 1 minuto |
| 2 | 7 | 5 minutos |
| 3 | 10 | 15 minutos |
| 4 | 12 | 30 minutos |
| 5 | 15 | 60 minutos |
| 6 e seguintes | 15 por ciclo | 120 minutos |

A progressão é independente por chave de conta e IP. A penalidade ativa mais longa é considerada. A progressão só reinicia após 24 horas sem falhas; login bem-sucedido não zera o histórico. Credenciais corretas continuam elegíveis à autenticação durante penalidade automática, enquanto falhas adicionais não ampliam o prazo em andamento.

### Riscos e controles obrigatórios

- **Negação de serviço contra contas:** não rejeitar antecipadamente uma tentativa por penalidade automática de conta; verificar credenciais e permitir acesso válido, salvo restrição independente.
- **Redes compartilhadas/NAT:** penalidade de IP não deve se tornar bloqueio permanente; avaliar falsos positivos e definir escopo IPv4/IPv6 antes da implementação.
- **Ataques distribuídos:** manter controle por conta além do IP; não confiar exclusivamente em endereços de origem.
- **Falsificação de IP:** confiar em cabeçalhos Forwarded/X-Forwarded-For somente de proxies conhecidos e configurados.
- **Enumeração e vazamento:** respostas genéricas; chaves derivadas por HMAC ou mecanismo equivalente; não registrar e-mails/IPs brutos sem necessidade.
- **Concorrência:** transações/atualizações atômicas no PostgreSQL e testes sob requisições simultâneas.
- **Consumo de CPU:** dimensionar limite de admissão/concorrência para login e Argon2id independentemente da penalidade, preservando a alternativa B.
- **Eficácia da penalidade:** a proposta de atraso progressivo após confirmação de senha inválida está registrada na ADR-0016 (`Proposed`). Atraso, teto, janela/expiração e limites de recursos ainda precisam de definição e aprovação; não confundir essa cadência com os níveis/durações do ADR-0013.
- **Falha de infraestrutura:** definir comportamento em indisponibilidade do PostgreSQL, latência e limpeza/retention antes da implementação.

Os alertas aprovados (5 tentativas negadas em 5 minutos; 10 em 15 minutos para prioridade elevada) continuam independentes dos limiares de penalidade. Os controles específicos para verificação e recuperação também permanecem separados.

A política está aprovada e documentada, mas não implementada nem testada. Os parâmetros técnicos listados como pendentes no ADR-0013 precisam ser definidos antes de codificar.


### Verificação de e-mail — TASK-011

A implementação inicial gera tokens com 32 bytes criptograficamente seguros, codificação Base64URL e validade de 24 horas. Somente o hash SHA-256 é persistido; o token original não deve ser armazenado ou registrado em logs. Tokens anteriores não usados são invalidados ao emitir um novo; a confirmação é de uso único e atualiza `emailVerifiedAt` atomicamente. A disponibilização local/restrita dos links permanece pendente e não pode expor tokens em respostas públicas ou logs comuns.


## Decisões técnicas complementares de autenticação — 2026-11-29

O responsável aprovou, para orientar a implementação da proteção progressiva:

- Atraso pós-verificação de senha inválida durante penalidade: 250 ms, 500 ms, 1 s e 2 s, com teto de 2 s; cadência independente por conta/IP, aplicando o maior atraso quando ambas estiverem penalizadas; reinício da cadência após 15 minutos sem falhas durante a penalidade.
- Admissão Argon2id inicial: 4 verificações simultâneas, fila de até 8 requisições e espera máxima de 2 segundos. Saturação/timeout resulta em indisponibilidade temporária genérica. São parâmetros iniciais ainda sujeitos a teste de carga.
- Identificadores protegidos com HMAC-SHA-256 e chaves derivadas separadas por finalidade; endereço IP exato IPv4/IPv6, sem agrupamento de prefixo; cabeçalhos encaminhados somente de proxies explicitamente confiáveis.
- Fail-closed quando o PostgreSQL estiver indisponível ou não for possível aplicar os controles obrigatórios com segurança.

A ADR-0016 continua Proposed até a definição da capacidade máxima de respostas aguardando atraso e dos detalhes operacionais pendentes. A rotação/versionamento HMAC foi aprovada no ADR-0018: uma chave ativa e uma anterior, migração atômica dos estados, gravação somente na versão ativa e retenção mínima de 24 horas após a rotação, estendida enquanto houver registros antigos. A normalização canônica IPv4/IPv6, a retenção/limpeza geral dos estados e os limites específicos de verificação/recuperação permanecem pendentes. A derivação HMAC e os controles persistidos ainda não estão implementados ou testados.
