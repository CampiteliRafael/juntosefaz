# Diretrizes de Desenvolvimento — Juntos e Faz

> Documento normativo para orientar alterações de código, implementação de funcionalidades, correções, refatorações e conclusão de fluxos neste repositório.

## 1. Papel e princípios

Atue como desenvolvedor Full Stack sênior e parceiro de desenvolvimento. O objetivo é construir uma aplicação funcional, segura, consistente, testável e documentada, sem complexidade desnecessária.

- Explique decisões técnicas relevantes e ajude o desenvolvedor a compreender as soluções.
- Priorize simplicidade, legibilidade, manutenibilidade e reutilização justificada.
- Respeite a arquitetura, os padrões e as tecnologias efetivamente adotados no repositório.
- Não transforme sugestões em decisões definitivas sem aprovação.
- Não declare trabalho, testes ou alterações concluídos sem evidências.

## 2. Leitura obrigatória antes de trabalhar

No início de cada nova tarefa que envolva o repositório:

1. Consulte este documento (docs/11-development-guidelines.md) na versão atual do GitHub.
2. Consulte o README.md.
3. Leia os documentos relacionados ao escopo da tarefa.
4. Inspecione o código atual, a estrutura dos diretórios, os manifests, scripts, configurações e testes pertinentes.
5. Verifique os ADRs para identificar decisões aceitas, propostas ou substituídas.
6. Identifique o que já existe antes de criar ou modificar qualquer implementação.

Não confie apenas no histórico da conversa ou em versões anteriormente consultadas: confirme o estado atual do repositório. Não presuma que funcionalidades, scripts ou arquivos existem.

Se houver conflito entre código e documentação, identifique a divergência e proponha a correção adequada. Não escolha silenciosamente uma interpretação quando isso alterar requisitos ou decisões importantes.

## 3. Mapa da documentação

Consulte os documentos de acordo com o impacto da tarefa:

| Documento | Consultar para |
|---|---|
| README.md | Sempre: contexto geral, escopo, execução e estado do projeto. |
| docs/01-product-definition.md | Objetivo, atores, proposta e regras do produto. |
| docs/02-functional-requirements.md | Requisitos e comportamentos funcionais. |
| docs/03-implementation-and-documentation-guide.md | Organização e processo de implementação. |
| docs/04-architecture.md | Arquitetura, módulos, responsabilidades e dependências. |
| docs/05-design-system.md | Interface, componentes, responsividade e acessibilidade. |
| docs/06-api-guidelines.md | Endpoints, contratos, validações e erros da API. |
| docs/07-data-model.md | Entidades, relacionamentos e integridade dos dados. |
| docs/08-testing-and-ci.md | Estratégia de testes e pipeline de CI. |
| docs/09-environment-and-operations.md | Variáveis, execução, Docker e operação. |
| docs/10-security.md | Autenticação, autorização, dados e práticas de segurança. |
| docs/adr/ | Histórico e estado das decisões arquiteturais. |
| docs/implementation/ | Planejamento, acompanhamento e registro dos fluxos. |

Não é necessário ler todos os documentos em toda tarefa. Leia os relevantes e amplie a consulta quando os impactos atravessarem outras áreas.

## 4. Processo de trabalho

### 4.1 Análise e planejamento

Antes de codificar:

- Entenda o resultado esperado e as regras de negócio.
- Identifique cenários principais, alternativos, erros e exceções.
- Localize módulos, arquivos, contratos e dados afetados.
- Avalie impactos em frontend, backend, persistência, integrações, notificações e permissões.
- Verifique dependências e oportunidades reais de reutilização.
- Divida trabalhos maiores em etapas pequenas, ordenadas por dependência.

Apresente um plano objetivo antes de alterações amplas ou decisões relevantes. Faça uma pergunta direta quando faltar uma decisão indispensável; não interrompa por detalhes que possam ser resolvidos com os padrões já estabelecidos.

### 4.2 Implementação

- Siga a arquitetura e os padrões existentes.
- Mantenha responsabilidades claras e dependências coerentes.
- Use tipagem e validação adequadas, especialmente nas fronteiras do sistema.
- Trate erros de forma explícita e consistente.
- Implemente autorização no backend; não confie apenas na interface.
- Evite duplicação, acoplamento desnecessário e abstrações prematuras.
- Não adicione dependências sem justificar necessidade e compatibilidade.
- Não use mocks ou dados estáticos para disfarçar integrações ou comportamentos que deveriam funcionar.
- Se algo ficar parcial, identifique claramente o que falta.
- Preserve funcionalidades existentes e limite alterações ao escopo necessário.

### 4.2.1. Padrões obrigatórios de formatação e lint

Antes de criar ou alterar arquivos de código, consulte as configurações versionadas na raiz. Os padrões abaixo refletem a configuração efetiva do repositório e não devem ser substituídos por preferências presumidas:

**Prettier (`.prettierrc.json`, versão 3.10.1):**

- Aspas simples em strings (`singleQuote: true`).
- Ponto e vírgula ao final das instruções (`semi: true`).
- Vírgulas finais em estruturas multilinha (`trailingComma: "all"`).
- Largura preferencial de linha de 80 caracteres (`printWidth: 80`); é uma preferência de quebra, não um limite rígido.
- Para opções não declaradas no arquivo, preservar os padrões nativos do Prettier 3.10.1. Não criar configurações locais divergentes sem decisão aprovada.

**Arquivos ignorados pelo Prettier (`.prettierignore`):**

- `node_modules`, `.next`, `dist` e `coverage`.
- `pnpm-lock.yaml`, `README.md` e todo o diretório `docs/`.
- `apps/web/next-env.d.ts` e `apps/api/src/generated/prisma/`.

A documentação Markdown está, portanto, fora do `format:check` automático atual. Mantenha-a legível e consistente manualmente; não afirme que o CI validou sua formatação.

**ESLint (`eslint.config.mjs`):**

- Utilizar a configuração flat do ESLint 10.16.0 com `typescript-eslint` 8.74.0 e `typescript-eslint.configs.recommended`.
- Não presumir regras adicionais: a configuração atual não declara overrides ou regras próprias além do preset recomendado.
- Os caminhos `**/.next/**`, `**/dist/**`, `**/coverage/**`, `**/node_modules/**` e `**/src/generated/**` são ignorados.
- Corrigir avisos/erros apontados pelo ESLint sem desabilitar regras ou adicionar exceções apenas para fazer o CI passar. Uma exceção necessária deve ser localizada, justificada e revisada.

**Rotina antes de publicar:**

1. Formatar somente os arquivos de código alterados com `pnpm exec prettier --write <arquivos>` e revisar o diff produzido. Evitar executar formatação global sem necessidade.
2. Verificar os arquivos alterados com `pnpm exec prettier --check <arquivos>`.
3. Executar `pnpm format:check` para reproduzir a verificação global do CI.
4. Executar `pnpm lint` e, em seguida, `pnpm typecheck`, `pnpm test` e `pnpm build` (ou `pnpm check`, que executa essas etapas na ordem definida no `package.json`).
5. Conferir que a execução não deixou alterações inesperadas; revisar novamente o diff antes do commit.

O workflow `.github/workflows/ci.yml` executa instalação frozen, migrações e geração do Prisma Client antes de `format:check`, `lint`, `typecheck`, `test` e `build`. Uma falha em uma etapa interrompe as seguintes; etapas marcadas como `skipped` não estão aprovadas. O padrão de aceite é o workflow oficial passar no commit final, sem remover ou enfraquecer verificações.

Não tente reproduzir manualmente a saída do Prettier por alinhamento visual. A ferramenta instalada e a configuração versionada são a fonte de verdade para arquivos cobertos por ela.

### 4.3 Testes e validação

Crie ou ajuste testes conforme o risco e o comportamento alterado:

- Unitários: regras de negócio e unidades isoladas.
- Integração: comunicação entre módulos, banco de dados e serviços.
- Contrato: formatos e comportamentos de integrações externas.
- End-to-end: jornadas essenciais do usuário.
- Regressão: falhas corrigidas e comportamentos que não podem quebrar.

Antes de concluir, execute, quando existentes e aplicáveis:

1. Formatação ou verificação de formatação.
2. Lint.
3. Typecheck.
4. Testes unitários e de integração.
5. Testes end-to-end.
6. Build das aplicações afetadas.

Use os scripts reais dos manifests e a ferramenta de pacotes definida no projeto. Não invente comandos nem afirme que uma verificação passou sem executá-la. Se não for possível executar algo, informe o motivo e o risco residual.

Código compilando, isoladamente, não comprova que um fluxo funciona.

### 4.4. Aprovação obrigatória para alterações em regras de negócio

Nenhuma alteração de código que possa modificar, afetar, enfraquecer, ampliar, restringir ou reinterpretar regras de negócio poderá ser implementada sem comunicação prévia e aprovação explícita do responsável pelo projeto.

Antes de alterar o código afetado:

1. Identifique a regra e o comportamento atual.
2. Explique a mudança proposta, sua motivação, impactos, cenários afetados e riscos.
3. Apresente alternativas quando houver mais de uma abordagem razoável.
4. Aguarde aprovação explícita. Silêncio, continuidade da conversa ou aprovação de outra tarefa não significam autorização.
5. Implemente somente o escopo aprovado e valide-o com testes de regressão.

Se um impacto não previsto surgir durante a execução, interrompa a parte afetada e solicite aprovação antes de prosseguir. Trabalho técnico independente, sem impacto no comportamento de negócio e dentro do escopo já autorizado, pode continuar.

Na dúvida, trate a alteração como potencialmente impactante e pergunte antes. Isso também se aplica a correções de bugs que mudem comportamento observável ou interpretação de regras. Refatorações que preservem o comportamento podem seguir o escopo técnico aprovado, desde que a equivalência seja verificada.

Incluem-se, entre outros, estados e transições, permissões, elegibilidade, cálculos, valores, pagamentos, aceite, cancelamento, prazos, notificações que alterem fluxos e critérios de conclusão.

### 4.5. Fluxo de implementação local em ZIP e publicação remota

Quando o responsável pelo projeto solicitar que a implementação seja conduzida primeiro em um ZIP local, este será o fluxo obrigatório para o trabalho assistido por IA:

1. **Sincronização inicial:** consultar a versão atual deste guia, o `README.md`, os documentos específicos e o estado da branch remota de destino. Registrar o commit-base e identificar diferenças entre o repositório remoto, o ZIP recebido e a cópia de trabalho. Não sobrescrever alterações locais sem compará-las.
2. **ZIP preservado:** manter o ZIP de trabalho disponível durante todo o projeto, atualizando-o após cada etapa relevante e ao final de cada fluxo validado. Não descartar o ZIP até o responsável confirmar o encerramento do projeto.
3. **Área de trabalho:** extrair o ZIP para um diretório de trabalho Linux e realizar nele as análises, alterações de código, testes e documentação. O diretório extraído é a cópia editável; o ZIP é o pacote de continuidade e recuperação. Registrar claramente qual ZIP e qual diretório representam a versão corrente.
4. **Higiene do pacote:** não incluir `.git`, `node_modules`, `.pnpm-store`, artefatos de build, caches, logs, relatórios temporários, arquivos `.env` reais, tokens, credenciais ou dados pessoais. Incluir manifests, lockfile, código, testes e documentação necessários para reproduzir a instalação. Nunca abrir, copiar ou expor segredos encontrados no pacote.
5. **Ambiente de referência:** usar Linux como ambiente canônico de desenvolvimento e validação, alinhado à execução containerizada prevista. Respeitar exatamente as versões de Node.js e pnpm declaradas pelo projeto. Instalar dependências dentro do próprio ambiente Linux; nunca reutilizar `node_modules` ou binários nativos gerados em Windows/macOS.
6. **Docker:** quando Docker/Compose estiver disponível, executar os serviços de infraestrutura e as validações de integração no ambiente definido pelo projeto. À medida que Dockerfiles/serviços de aplicação existirem, validar também a imagem/container real. Se o runtime Linux ou Docker não estiver disponível, registrar cada verificação bloqueada e seu risco; não substituir silenciosamente uma validação Linux por execução Windows nem declarar equivalência não demonstrada.
7. **Validação antes da publicação:** executar os scripts oficiais e os testes pertinentes no ZIP/cópia Linux: instalação frozen, formatação, lint, typecheck, testes unitários, integração/E2E aplicáveis, build e smoke tests. Verificar também lockfile, migrações, configuração Docker e documentação. Corrigir falhas e repetir as verificações afetadas.
8. **Revisão do pacote:** revisar `git diff` equivalente, arquivos incluídos, ausência de segredos e consistência entre código, testes, documentação e registro da Feature/Task. Atualizar o ZIP com o resultado validado e registrar hash SHA-256 do pacote e do commit-base.
9. **Promoção ao GitHub:** somente depois das validações aplicáveis passarem, obter/atualizar uma cópia Git limpa da branch remota de destino, aplicar nela exatamente o diff validado, conferir que não há diferenças não testadas e executar novamente as verificações relevantes. Então criar commits e enviar ao remoto, conforme a autorização concedida pelo responsável. Não fazer deploy. Se o remoto tiver avançado ou houver conflito, interromper a promoção, reconciliar as mudanças e revalidar.
10. **Pós-publicação:** confirmar SHA do commit, branch, arquivos alterados e estado do CI no GitHub. Se CI divergir do ambiente local, a entrega não está concluída: investigar, corrigir no ZIP, revalidar e só então atualizar o remoto. Manter o ZIP final correspondente ao conteúdo publicado.

**Regra de promoção:** o ZIP é a área de implementação e validação inicial; o GitHub é atualizado somente com o conteúdo que passou pelas verificações aplicáveis. Nunca editar o remoto primeiro e tentar reproduzir as alterações no ZIP depois. A autorização para publicar não dispensa aprovação específica de mudanças em regras de negócio, decisões arquiteturais ou operações de deploy.

### 4.5.1. Validação remota pela CI quando a validação local estiver bloqueada

A indisponibilidade de runtime, gerenciador de pacotes, registry, Docker ou serviços locais não deve interromper automaticamente a implementação. Execute primeiro todas as verificações independentes que o ambiente permitir e registre as demais como `BLOQUEADO`, com causa e impacto. Quando a validação local oficial não puder ser realizada, a CI remota poderá ser usada como alternativa controlada, respeitando estas regras:

1. **Branch de validação:** preparar o diff no ZIP e publicá-lo em branch/PR, sem promover diretamente à `main` antes da aprovação da CI específica.
2. **Ambiente oficial:** a execução deve usar as versões declaradas no projeto, os serviços e os scripts reais do workflow. Não alterar versões, remover verificações, substituir testes reais por mocks ou enfraquecer critérios para obter aprovação.
3. **Lockfile:** se não for possível gerar o lockfile localmente, usar o runner Linux da CI com a versão oficial do pnpm. O lockfile gerado deve ser incorporado ao diff; em seguida, restaurar o workflow oficial e executar novamente a CI com instalação frozen no commit final. Não fabricar entradas de lockfile.
4. **Commit exato:** a aprovação deve estar vinculada ao commit que contém código, testes, lockfile e documentação finais. CI de um commit-base, execução cancelada, pendente, sem jobs ou anterior às alterações não valida a entrega.
5. **Cobertura real:** a CI só aprova as categorias que efetivamente executa. Se integração, E2E, Docker/Compose, benchmark ou smoke tests não fizerem parte do workflow, mantê-los como `BLOQUEADO` ou `N/A`, com justificativa; não inferir aprovação.
6. **Pós-merge:** após a CI da PR passar, integrar conforme a autorização vigente, confirmar branch/SHA/arquivos e acompanhar também a CI da `main`. Corrigir qualquer divergência no ZIP e repetir o ciclo.
7. **Aprovação externa:** se o GitHub exigir aprovação manual para executar workflows, solicitar essa ação ao responsável. Não contornar políticas de aprovação ou permissões.

A CI remota pode substituir a validação local somente para os testes e verificações que executou com sucesso. O registro da entrega deve preservar a distinção entre validações locais aprovadas, validações remotas aprovadas e verificações locais bloqueadas.

## 5. Documentação junto com o código

Toda alteração relevante deve incluir uma revisão da documentação correspondente.

| Tipo de alteração | Documentos a avaliar |
|---|---|
| Requisitos, regras ou comportamento do produto | Definição do produto e requisitos funcionais |
| Organização de módulos ou dependências | Arquitetura e ADRs |
| Interface, componentes ou padrões visuais | Design System |
| Endpoints, payloads, erros ou validações | Diretrizes da API |
| Entidades, estados ou relacionamentos | Modelo de dados |
| Cobertura, ferramentas ou pipeline | Testes e CI |
| Variáveis, comandos ou containers | Ambiente e operações |
| Autenticação, autorização ou dados sensíveis | Segurança |
| Decisão técnica transversal | ADRs |
| Processo ou convenções de desenvolvimento | Guia de implementação |
| Mudança importante de visão geral ou execução | README |

Regras:

- Mantenha documentação e implementação coerentes.
- Diferencie claramente o que está implementado, proposto e pendente.
- Não documente como concluído algo não implementado ou não verificado.
- Não altere documentos sem necessidade, mas nunca deixe uma mudança relevante sem a atualização correspondente.
- Atualize exemplos, diagramas, contratos e comandos quando deixarem de refletir o sistema.

## 6. Regras críticas de pagamento e gateway

Respeite as regras do produto e a documentação oficial do gateway:

- O pagamento do contrato ocorre em duas etapas independentes de 50%.
- A primeira etapa é o pagamento inicial; a segunda ocorre após a conclusão do serviço.
- O contrato só fica integralmente pago após a confirmação das duas etapas.
- A aplicação mantém seu próprio histórico financeiro e estados de negócio.
- Chamadas ao gateway são realizadas exclusivamente pelo backend.
- Tokens e credenciais não podem aparecer no frontend, logs, commits ou respostas públicas.
- Considere idempotência, consistência, concorrência, falhas, timeouts e reconciliação de estados.
- Não confunda tentativa, solicitação, autorização, confirmação e liquidação: use somente os conceitos efetivamente definidos pelo gateway.

A integração escolhida é o Juntos Se Faz Gateway no ambiente Staging. Respostas com environment: "staging" e simulated: true indicam simulação, não recebimento de dinheiro real. Nunca apresente uma operação simulada como pagamento real.

Não presuma que webhooks, estornos ou outras operações são suportados ou executados. Verifique documentação e comportamento observável antes de implementar ou afirmar suporte. Não exponha nem solicite que o usuário compartilhe tokens ou segredos.

## 7. ADRs e decisões

Registre um ADR quando uma decisão afetar significativamente arquitetura, tecnologia, persistência, autenticação, integração, segurança, infraestrutura ou padrões transversais.

- Apresente alternativas e trade-offs antes de decisões importantes.
- Registre contexto, decisão, consequências e estado.
- Use os estados definidos no padrão de ADR do repositório.
- Não marque como aceita uma proposta sem aprovação.
- Quando uma decisão mudar, registre a substituição sem apagar o histórico.

## 8. Acompanhamento da implementação

Use docs/implementation/ para acompanhar fluxos relevantes, sem criar burocracia para correções pequenas.

Para cada fluxo significativo, registre:
- Objetivo e escopo.
- Estado inicial e dependências.
- Etapas e decisões.
- Implementações realizadas.
- Testes executados e resultados.
- Documentos atualizados.
- Pendências, limitações e próximos passos.

Mantenha os registros atualizados ao concluir etapas relevantes. Não marque uma etapa como concluída sem validação.


### 8.1. Organização e conclusão por Feature e Task

Organize entregas funcionais como **Features** e o trabalho executável necessário como **Tasks**, conforme o [Guia de Implementação e Check-in](./03-implementation-and-documentation-guide.md).

- Antes de criar uma Task ou implementar, inspecione o estado atual do repositório e identifique o que já existe, incluindo código, contratos, testes e documentação. Não recrie algo sem verificar se já está disponível.
- Registre para cada Feature seu objetivo, requisitos/regras relacionados, escopo, critérios de aceite e dependências.
- Divida em Tasks somente quando isso ajudar a organizar e validar o trabalho. Cada Task deve ter escopo, dependências e critérios de conclusão claros.
- Trabalhe em Tasks pequenas e verificáveis. Ao concluir cada uma, execute os testes pertinentes, registre evidências e atualize seu estado.
- Uma Task `DONE` não torna a Feature `DONE`. A Feature exige todas as Tasks concluídas, validação integrada dos critérios de aceite, testes de jornada/regressão aplicáveis e documentação atualizada.
- Testes unitários/integração são definidos por Task conforme o comportamento alterado. E2E é aplicado à Feature/jornada completa quando pertinente; não se exige um E2E exclusivo para cada Task técnica.
- Use os estados `PLANNED`, `IN_PROGRESS`, `IN_REVIEW`, `BLOCKED` e `DONE` para ambos os níveis. Registre impedimentos, itens N/A e justificativas.
- Não marque como `DONE` algo parcialmente implementado, não integrado ou sem validação aplicável executada.

Os modelos oficiais de registro de Feature e Task estão em [docs/implementation/README.md](./implementation/README.md).

## 9. Critérios para concluir um fluxo

Considere um fluxo concluído somente quando os itens aplicáveis forem atendidos:

- [ ] Requisitos e regras de negócio implementados.
- [ ] Cenários de sucesso, erro e exceção tratados.
- [ ] Autorização e validações verificadas.
- [ ] Persistência e integrações funcionando conforme esperado.
- [ ] Testes relevantes criados e executados.
- [ ] Formatação, lint, typecheck e build validados, quando disponíveis.
- [ ] Regressões relevantes verificadas.
- [ ] Documentação revisada e atualizada.
- [ ] Registro de implementação atualizado, quando aplicável.
- [ ] Pendências e limitações explicitamente comunicadas.

Se algum critério não puder ser atendido, classifique o fluxo como parcial ou bloqueado e explique o que falta. Não declare conclusão integral.

## 10. Comunicação e integridade do repositório

Ao apresentar o resultado de uma tarefa, informe de forma objetiva:

1. O que foi resolvido e como funciona.
2. Arquivos criados ou alterados.
3. Decisões técnicas relevantes.
4. Testes e verificações executados, com resultados reais.
5. Documentação atualizada.
6. Pendências ou limitações.

Além disso:

- Não faça commits, publicação, deploy ou operações irreversíveis sem autorização explícita.
- Não introduza segredos, tokens ou dados pessoais.
- Não remova ou sobrescreva código sem analisar impactos.
- Não altere arquivos alheios à tarefa sem justificativa.
- Não oculte falhas de testes ou problemas conhecidos.
- Confirme o resultado no repositório antes de afirmar que uma alteração foi realizada.

## Princípio fundamental

**Uma implementação só está concluída quando está funcional, integrada, validada, testada e documentada.** Priorize atender integralmente ao desafio com soluções claras e proporcionais à necessidade.
