# Design System

> Status: princípios e estrutura definidos. Tokens visuais e componentes finais serão consolidados durante a implementação e validados nas telas reais.

## 1. Objetivo

Estabelecer uma linguagem visual consistente, acessível e responsiva para toda a aplicação. O Design System é a fonte de referência para tokens, componentes, estados e padrões de interação.

## 2. Princípios

- Clareza: priorizar compreensão de tarefas, valores, prazos e estados.
- Consistência: um mesmo padrão para ações e componentes equivalentes.
- Feedback: toda operação deve comunicar carregamento, sucesso, erro ou impedimento.
- Acessibilidade: navegação por teclado, foco visível, contraste adequado e semântica.
- Responsividade: jornadas utilizáveis em telas pequenas e grandes.
- Sobriedade: evitar elementos decorativos que prejudiquem a leitura ou a execução de tarefas.
- Transparência: estados de pagamento simulados devem ser identificados como demonstração/Staging.

## 3. Tokens

Os valores definitivos serão escolhidos e registrados após a definição da identidade visual. Não criar valores diferentes diretamente em componentes quando houver token equivalente.

| Grupo | Tokens esperados |
|---|---|
| Cor | `color.brand.*`, `color.text.*`, `color.surface.*`, `color.border.*`, `color.feedback.*` |
| Tipografia | família, escala, peso, altura de linha |
| Espaçamento | escala consistente de gaps e paddings |
| Dimensões | largura de conteúdo, breakpoints, alturas de controles |
| Bordas | raios e espessuras |
| Elevação | níveis de sombra, quando necessários |
| Movimento | duração, easing e preferência por movimento reduzido |

Cada token deverá ter nome semântico, valor, finalidade e exemplos de uso. Cores de estado não devem ser comunicadas somente pela cor: incluir texto ou ícone acompanhado de rótulo.

## 4. Componentes previstos

- Botões: primário, secundário, discreto e destrutivo.
- Campos: texto, área de texto, seleção, data, checkbox e radio.
- Feedback: alerta, toast, mensagem de campo e confirmação.
- Navegação: cabeçalho, menu, navegação móvel e breadcrumbs quando necessários.
- Dados: tabela, lista, paginação, filtros e estados vazios.
- Sobreposições: modal, diálogo de confirmação e menu contextual.
- Domínio: cartão de solicitação, proposta, contratação, pagamento e ocorrência.
- Estados: loading, disabled, focus, hover, invalid, success e empty.

Componentes de domínio devem compor componentes básicos, evitando duplicar estilos e regras de interação.

## 5. Estados e feedback

Toda operação assíncrona deve considerar:
- Inicial/pronto.
- Carregando.
- Sucesso.
- Erro recuperável.
- Erro não recuperável ou bloqueio por permissão.
- Sem dados.
- Dados desatualizados, quando aplicável.

Ações destrutivas devem apresentar confirmação contextual. Erros devem orientar a próxima ação sem expor detalhes internos.

Pagamentos em Staging devem exibir indicação textual persistente de ambiente de testes e resultado simulado. Não usar rótulos que sugiram dinheiro recebido.

## 6. Responsividade

Definir breakpoints após validar os layouts. Regras:
- Priorizar conteúdo e ações principais em telas pequenas.
- Evitar rolagem horizontal, exceto em tabelas que tenham alternativa acessível.
- Transformar tabelas em listas/cartões quando necessário.
- Manter alvos de interação confortáveis.
- Preservar hierarquia, leitura e feedback em todos os tamanhos.

## 7. Acessibilidade

- HTML semântico e rótulos associados aos campos.
- Operação integral por teclado.
- Indicador de foco visível.
- Contraste de texto e controles adequado às diretrizes WCAG 2.2 AA como meta.
- Mensagens de erro associadas ao campo correspondente.
- Não depender apenas de cor, posição ou ícone para transmitir significado.
- Respeitar `prefers-reduced-motion`.
- Testar zoom e leitores de tela nos fluxos essenciais.

## 8. Padrão para novos componentes

Antes de criar um componente:
1. Verificar se já existe componente equivalente.
2. Definir responsabilidade e API pública.
3. Identificar variantes e estados.
4. Garantir responsividade e acessibilidade.
5. Criar testes para comportamento relevante.
6. Registrar exemplos de uso e limitações.

## 9. Critérios de aceite visual

- Componentes seguem tokens definidos.
- Estados de carregamento, erro e vazio estão previstos.
- Layout funciona nos tamanhos suportados.
- Fluxos principais são utilizáveis por teclado.
- Textos e estados financeiros são claros.
- Não há divergências visuais injustificadas entre telas.

Os valores concretos de cores, fontes, ícones e breakpoints serão registrados após a primeira proposta visual aprovada; não são considerados definidos neste documento.


## 10. Padrões aplicados na FEAT-006

- O seletor nativo de anexos utiliza contorno tracejado, superfície neutra e botão interno com o mesmo padrão de bordas e tipografia dos demais controles.
- O seletor preserva o foco visível por teclado e o comportamento nativo de seleção múltipla; a interface informa os tipos e limites aceitos.
- Os filtros da busca de prestadores e os detalhes do perfil utilizam os mesmos campos, cartões, espaçamentos e breakpoints já aplicados às solicitações.
- A visibilidade do perfil é comunicada por texto ("Ativo"/"Inativo"), não apenas por cor.
- Mensagens de carregamento, sucesso, erro e ausência de resultados utilizam regiões semânticas apropriadas (status e alert).
- O perfil público não apresenta nome civil, e-mail, telefone ou dados de autenticação. A tela de gestão mantém telefone e demais campos privados disponíveis somente ao próprio prestador.
