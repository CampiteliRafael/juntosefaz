# Estratégia de Testes e Integração Contínua

> Status: política definida; comandos executáveis e workflow serão ligados aos scripts reais após a escolha e configuração da stack.

## 1. Objetivo

Prevenir regressões e tornar verificável que cada alteração preserva os comportamentos já implementados. A suíte deve priorizar regras críticas e jornadas do produto, não apenas cobertura percentual.

## 2. Camadas de teste

| Camada | Objetivo | Exemplos |
|---|---|---|
| Unitário | Validar unidade isolada rapidamente | Cálculo 50/50, transições, validações, permissões |
| Integração | Validar colaboração entre módulos e infraestrutura | API + banco, transações, repositórios, adaptador HTTP |
| Contrato | Verificar aderência aos contratos internos/externos | Schemas, serialização, respostas do Staging |
| E2E | Validar jornada real da aplicação | Solicitação até contratação e etapas de pagamento |
| Regressão | Reexecutar cenários já corrigidos/entregues | Bugs corrigidos e fluxos críticos existentes |


## 2.1. Testes por Task e validação por Feature

A estratégia de testes acompanha os dois níveis de entrega:

- **Por Task:** criar ou atualizar e executar testes unitários e/ou de integração que cubram o comportamento efetivamente alterado, considerando risco, fronteiras e dependências. Testes de contrato e regressão também entram quando a alteração afetar contratos ou corrigir comportamento existente.
- **Por Feature:** validar os critérios de aceite no conjunto integrado. Executar testes de integração entre as partes relacionadas e E2E para jornadas completas relevantes, quando a aplicação e o ambiente estiverem disponíveis. Incluir regressão dos fluxos que possam ter sido afetados.

Não é necessário criar um teste E2E exclusivo para cada Task técnica. Um cenário pode cobrir várias Tasks e deve ser rastreável aos requisitos e comportamentos correspondentes. Da mesma forma, a conclusão de uma Task não comprova que a Feature esteja entregue.

Para cada camada não aplicável, registrar N/A e a justificativa no check-in. Testes bloqueados por infraestrutura ou dependências devem permanecer identificados como bloqueados, nunca como aprovados. Somente resultados de execuções efetivamente realizadas podem ser registrados como aprovados.

## 3. Cenários prioritários

- Cadastro, autenticação, persistência, expiração e revogação de sessão e autorização por papel.
- Enfileiramento, processamento, falha, retry e idempotência de jobs BullMQ.
- Comportamento de workers quando Redis ou dependências externas estão indisponíveis.
- Isolamento dos dados de clientes, prestadores e administradores.
- Criação, edição, publicação e cancelamento de solicitações.
- Envio, alteração, aceite e recusa de propostas.
- Criação e ciclo de vida da contratação.
- Cálculo do pagamento inicial e saldo em centavos, inclusive valores ímpares.
- Uma tentativa ativa por etapa e prevenção de cobranças duplicadas.
- Tratamento de timeout, indisponibilidade, erro HTTP e resposta inválida do gateway.
- Interpretação explícita de `environment: "staging"` e `simulated: true`.
- Persistência local do histórico de tentativas.
- Ocorrências, decisões administrativas e políticas de reembolso.
- Notificações, retenção e exclusão.
- Paginação, filtros, permissões e auditoria.

## 4. Testes do gateway

- Testes unitários do mapeamento de estados e erros não devem depender de rede.
- Testes do adaptador HTTP devem usar servidor falso/mocks controlados.
- Testes contra Staging são de integração externa e devem ser identificados separadamente.
- Nenhum teste pode usar credenciais de produção ou movimentar dinheiro real.
- Respostas simuladas não devem ser tratadas como pagamento real.
- Testes automatizados comuns não devem depender da disponibilidade do provedor.

## 5. Dados e isolamento

- Utilizar dados sintéticos.
- Cada teste deve preparar e limpar seu próprio estado.
- Testes de filas devem usar Redis isolado e verificar explicitamente tentativas, repetição, concorrência e efeitos idempotentes, sem depender de serviços externos reais.
- Evitar dependência de ordem entre testes.
- Não compartilhar estado mutável entre execuções paralelas sem isolamento.
- Credenciais devem vir de secrets/configuração segura e nunca de fixtures versionadas.

## 6. Qualidade local

Os comandos oficiais serão scripts do projeto, declarados no manifesto do gerenciador de pacotes escolhido. Nomes esperados:

| Script | Finalidade |
|---|---|
| `format` | Aplicar Prettier nos arquivos suportados |
| `format:check` | Verificar formatação sem modificar arquivos |
| `lint` | Executar análise estática |
| `typecheck` | Verificar tipos, quando aplicável |
| `test` | Executar a suíte padrão |
| `test:unit` | Executar testes unitários |
| `test:integration` | Executar testes de integração |
| `test:e2e` | Executar jornadas E2E |

Após os scripts serem configurados, o fluxo local esperado será executar formatação, lint, verificação de tipos e testes antes de abrir/atualizar um Pull Request. O comando de formatação deve ser separado do comando de verificação: `format` altera arquivos; `format:check` apenas verifica.

Não documentar um comando como disponível até ele existir e ter sido executado com sucesso no repositório.

## 7. Política de GitHub Actions

O workflow de CI deverá executar:
- Em todo Pull Request direcionado à branch principal.
- Em push na branch principal.
- Opcionalmente em branches de trabalho, conforme a configuração final.

Etapas mínimas:
1. Checkout do código.
2. Instalação da versão de runtime definida pelo projeto.
3. Instalação determinística das dependências usando lockfile.
4. Verificação de formatação Prettier.
5. Lint.
6. Typecheck, quando aplicável.
7. Testes unitários e de integração.
8. Testes E2E em job separado quando a aplicação e serviços necessários estiverem disponíveis.

Critérios:
- Jobs devem falhar quando qualquer verificação falhar.
- Não ignorar falhas de testes para permitir merge.
- Usar cache de dependências com chave baseada no lockfile.
- Fixar versões de actions quando possível e manter dependências atualizadas.
- Aplicar permissões mínimas ao token do workflow.
- Não disponibilizar segredos em eventos de Pull Request de forks.
- Não executar testes de Staging em cada PR por padrão; testes externos devem ser controlados e não bloquear a suíte determinística.
- Publicar relatórios de teste como artifacts quando houver utilidade.
- Não declarar CI concluído antes de executar o workflow no GitHub e observar resultado verde.

## 8. Proteção contra regressões

- Todo bug corrigido deve ganhar um teste que falhava antes da correção.
- Mudanças em regras existentes devem atualizar os testes relacionados.
- Pull Requests devem explicar comportamento alterado, riscos e testes executados.
- A branch principal deve receber apenas alterações que passem pelas verificações obrigatórias.
- A exigência de aprovação por revisão poderá ser ajustada conforme o fluxo de trabalho individual do repositório.

## 9. Métricas

Cobertura pode ser acompanhada como indicador auxiliar, com metas definidas após a primeira linha de base. Não reduzir qualidade a uma porcentagem. Regras críticas, autorização, cálculos financeiros e transições de estado devem possuir testes explícitos independentemente da cobertura global.
