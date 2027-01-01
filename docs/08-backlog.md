# 08 — Backlog

Lista de ideias e melhorias **ainda não planejadas** em nenhuma fase. Um item sai daqui quando é discutido e entra numa fase do [Roadmap](09-roadmap.md) (vira requisito/caso de uso, PR e, se for o caso, ADR).

| Campo | Significado |
|---|---|
| **ID** | `BL-nn`, sequencial, nunca reaproveitado |
| **Origem** | De onde veio a ideia (fase, feedback, teste em dispositivo) |
| **Relação** | Requisitos/casos de uso já existentes que o item toca |
| **Status** | `ideia` → `em análise` → `planejado (fase X)` → `feito` / `descartado` |

## Resumo

| ID | Item | Relação | Status |
|---|---|---|---|
| BL-01 | Largura ajustável da área de leitura | RF01.6, UC12 | feito |
| BL-02 | Tamanho e família da fonte | RF01.7, UC12 | feito |
| BL-03 | Tipo de folha (tema da página) | RF01.6, RF01.7, UC12 | feito |
| BL-04 | Aproveitar o espaço lateral no desktop | UC01, UC04, UC06, UC12 | feito |
| BL-05 | Persistência garantida do armazenamento (`navigator.storage.persist()`) | backup | feito (fase 7.9) |
| BL-06 | Teste E2E de uso offline | RNF (PWA) | ideia |
| BL-07 | Modo foco de leitura | UC01, UC12 | ideia |
| BL-08 | Histórico das últimas buscas | RF02.10, UC03 | ideia |
| BL-09 | Filtro por intervalo de livros na busca | RF02.5, UC03 | ideia |
| BL-10 | Abas de Meus Estudos cabendo no celular | RNF03, UC13 | feito |
| BL-11 | Wiki do projeto no GitHub | documentação | ideia |
| BL-12 | Monitorar acessos ao site publicado | RNF05, ADR 0008 | descartado |
| BL-13 | Plano de leitura personalizado | RF06.6, UC07 | ideia |
| BL-14 | Trocar de versão pela tela de leitura | RF07.4, UC10 | ideia |
| BL-15 | Importar tradução de um arquivo do usuário | RF07, ADR 0007 | feito |
| BL-16 | Verificação de segurança em camadas | RNF, docs/07 §6 | feito |
| BL-17 | Migrar para TypeScript 7 e ESLint 10 | docs/07 (ferramentas) | em análise (ESLint 10 feito; TypeScript 7 pendente) |
| BL-18 | Coleções de passagens por tema | RF10, UC14 | feito |

## Itens

### BL-01 — Largura ajustável da área de leitura

- **Origem:** feedback após a fase 7.1. No celular está ótima; em telas grandes (notebook/desktop) fica a sensação de sobrar espaço nas laterais.
- **Situação atual:** a página de papel tem largura máxima fixa de `max-w-2xl` (~672 px) em `src/ui/componentes/PaginaPapel.tsx`. A escolha foi intencional: linhas de ~60–75 caracteres são o ponto ótimo de legibilidade para texto corrido.
- **Ideia:** opção de largura *estreita / média / larga* (ex.: `2xl` / `3xl` / `4xl`), aumentando junto a fonte e as margens internas em telas grandes para manter o comprimento de linha confortável.
- **Decidido e feito:** três larguras fixas no painel **Aa** (Estreita 672 px, Média 768 px, Larga 896 px), com as margens internas crescendo junto; só a partir de 768 px (iPad em pé para cima); salva neste aparelho, com o tema. Regras no UC12.

### BL-02 — Tamanho e família da fonte

- **Origem:** mesmo feedback; tamanho já previsto em RF01.7.
- **Ideia:** ajuste de tamanho (A− / A+, com limites) e escolha de família (ex.: serifada clássica, serifada moderna, sem serifa, fonte para dislexia).
- **A decidir:** quais fontes empacotar (impacto no tamanho do PWA/cache offline e licenças).
- **Fase 7.9:** o tamanho (A− / A+, 7 níveis) foi entregue com o UC12 (RF01.7); a escolha de família continua aqui.
- **Decidido e feito (2026-11-26):** quatro famílias no painel **Aa**: Clássica (padrão), Moderna e Sem serifa (fontes do sistema, sem peso) e Legível (Atkinson Hyperlegible, OFL, a única embarcada: peso 400, ~17 KB no cache offline). Regras no UC12.

### BL-03 — Tipo de folha (tema da página)

- **Origem:** mesmo feedback; temas claro/sépia/escuro já previstos em RF01.7.
- **Ideia:** além dos temas, variar o "papel": liso, com textura, envelhecido, pautado, modo noturno com baixo contraste.
- **A decidir:** quanto da textura vira imagem (peso) vs. CSS; contraste mínimo WCAG AA em todos os tipos.
- **Decidido e feito (2026-11-26):** Lisa, Textura (padrão), Envelhecida e Pautada, só com CSS, em qualquer tema, com contraste AA conferido no pior ponto. O "noturno de baixo contraste" ficou de fora: seria um quarto tema, não um tipo de folha, e esbarra no AA. Regras no UC12.

### BL-04 — Aproveitar o espaço lateral no desktop

- **Origem:** derivado do BL-01.
- **Ideia:** em vez de (ou além de) alargar a página, usar as laterais em telas `lg+`:
  - painel lateral com anotações, favoritos ou referências do capítulo; ou
  - modo **livro aberto** (duas páginas lado a lado).
- **A decidir:** encaixar depois das fases de favoritos/anotações, quando já houver conteúdo para o painel.
- **Avaliação (2026-11-25, com prévia):** as duas ideias foram aprovadas para seguir.
  - **Livro aberto:** duas páginas lado a lado, só em telas largas (a partir de ~1100 px, iPad deitado e desktop); nas menores, a leitura continua em uma página.
  - **Painel de anotações:** anotações, favoritos e destaques do capítulo ao lado da página em telas largas; nas menores, abrem numa gaveta por baixo.
- **Decidido (2026-11-29):** dois PRs, o painel primeiro. O painel abre e fecha por um botão e mostra anotações, favoritos e destaques. O livro aberto vai **folhear de verdade** (cada par de páginas mostra uma parte do capítulo; setas, teclado e gesto viram a página).
- **Painel feito:** botão **Estudos do capítulo** na barra da leitura; ao lado da página a partir de 1100 px, gaveta abaixo disso. Regras no UC01 A3 (RF01.8).
- **Livro aberto feito:** opção **Páginas: Uma / Duas** no painel Aa (decidido em 2026-11-29: opção, não automático), a partir de 1100 px; com o painel ao lado e menos de 1440 px, volta a uma página. Regras no UC12 (RF01.9).

### BL-05 — Persistência garantida do armazenamento

- **Origem:** adiado da fase 7.1.
- **Ideia:** chamar `navigator.storage.persist()` para reduzir o risco de o navegador apagar o IndexedDB.
- **Relação:** fase de backup/configurações.
- **Feito na fase 7.9:** ao abrir, se ainda não é persistente, o app chama `persist()` (ver docs/06 §6).

### BL-06 — Teste E2E de uso offline

- **Origem:** adiado da fase 7.1.
- **Ideia:** teste Playwright que instala o service worker, corta a rede e confirma que a leitura continua funcionando.

### BL-07 — Modo foco de leitura

- **Origem:** feedback após a fase 7.1.
- **Ideia:** modo de leitura sem distrações: esconde barra superior, botões de navegação e demais controles, deixando só a página de papel. Os controles reaparecem ao tocar/mover o mouse ou com uma tecla (ex.: `F` para entrar, `Esc` para sair). Pode combinar com tela cheia (Fullscreen API) e com BL-01/BL-03 (largura e folha próprias para o foco).
- **Avaliação (2026-11-25, com prévia):** o modo foco ocupa a **tela inteira**, como um vídeo em tela cheia: some tudo e fica só o texto; o botão de sair reaparece ao mexer o mouse ou tocar, e `Esc` sai.
- **A decidir:** se o modo foco é um botão próprio ou um preset do UC12; manter navegação por teclado/swipe ativa enquanto os controles estão ocultos; acessibilidade (o controle de sair precisa ser sempre alcançável por teclado e leitor de tela).

### BL-08 — Histórico das últimas buscas

- **Origem:** RF02.10 (prioridade *Could*), adiado na fase 7.5.
- **Ideia:** mostrar as últimas buscas sob o campo quando ele está vazio (wireframe da busca), guardadas localmente.
- **A decidir:** quantas guardar, como apagar, se entram no backup (UC11).

### BL-09 — Filtro por intervalo de livros na busca

- **Origem:** RF02.5 ("intervalo de livros"), adiado na fase 7.5: marcar vários livros no diálogo cobre o uso.
- **Ideia:** atalho "de … até …" (ex.: Mateus a João) no diálogo de livros.

### BL-10 — Abas de Meus Estudos cabendo no celular

- **Origem:** revisão da fase 7.6. A linha das abas precisa de 375 px; numa tela de 393 px (iPhone 15) sobram só 361 px depois das margens, e a aba "Anotações" fica cortada uns 14 px. No iPhone a barra de rolagem lateral fica escondida até rolar, então o contador parece cortado sem aviso de que dá para rolar.
- **Medição (fase 7.6):** cabe no desktop (1280 px); rola para o lado em 393, 375, 360 e 320 px. Nunca há rolagem vertical (corrigido na 7.6).
- **Ideia:** no celular, diminuir o espaço interno das abas e entre elas (≈ 30 px a menos) para caber a partir de 375 px; abaixo disso, manter a rolagem lateral, talvez com um esmaecido na borda indicando que há mais.
- **Fase 7.7:** a navegação foi para a *tab bar* inferior no celular (a barra superior da leitura estourava a largura desde a 7.6), e o E2E `layout.spec.ts` confere que nenhuma tela fica mais larga que a janela. As abas de Meus Estudos continuam rolando para o lado dentro da própria linha.
- **Relação:** RNF03 (responsivo, mobile-first). Vale definir a **largura mínima suportada** (ex.: 360 px) e um teste E2E que confira que as abas e a navegação cabem nela.
- **Feito (com BL-18):** a aba Coleções trouxe a quarta aba. Abaixo de 640 px as abas dividem a largura em quatro colunas, com o total embaixo do nome, sem rolagem lateral; o E2E `layout.spec.ts` confere isso no iPhone 15.

### BL-11 — Wiki do projeto no GitHub

- **Origem:** pedido do mantenedor após a fase 7.6.
- **Situação:** a wiki está habilitada no repositório, mas ainda **sem nenhuma página** (2026-11-24).
- **Ideia:** usar a wiki para o que é do **leitor e de quem chega ao projeto**, deixando em `docs/` o que é de engenharia: guia de uso (ler, buscar, marcar, anotar, Meus Estudos, instalar como app, uso offline), perguntas frequentes, versões e licenças das traduções, e como contribuir.
- **A decidir:** o que fica só na wiki e o que fica em `docs/` (evitar conteúdo duplicado que desatualiza); se as páginas apontam para os docs ou os resumem; quem atualiza a wiki a cada fase (entrar no DoD, docs/07 §8?). A wiki é um repositório git à parte (`biblia-app.wiki.git`), sem PR nem CI.

### BL-12 — Monitorar acessos ao site publicado

- **Origem:** pedido do mantenedor após a fase 7.6.
- **Status:** **descartado** (2026-11-24).
- **Motivo:** o GitHub Pages (ADR 0008) não oferece estatísticas de acesso ao site; o *Insights → Traffic* conta só visitas ao repositório. Medir exigiria um serviço de terceiros carregado no navegador do leitor, o que contraria o RNF05 ("sem rastreamento"). Decisão do mantenedor: não implementar.

### BL-13 — Plano de leitura personalizado

- **Origem:** RF06.6 (prioridade *Could*), adiado na fase 7.7.
- **Ideia:** o leitor escolhe livros (ou um intervalo) e a duração em dias; o app divide os capítulos como nos planos pré-definidos (`dividir`).
- **A decidir:** onde guardar o plano criado (hoje os planos são gerados no código e a inscrição guarda só os números dos dias); edição depois de iniciado; se entra no backup.

### BL-14 — Trocar de versão pela tela de leitura

- **Origem:** discussão da fase 7.8 (fora do escopo; o wireframe prevê a troca só na tela Versões).
- **Ideia:** a sigla da versão ativa (ex.: "BLIVRE ▾") no topo da leitura abre a lista das versões instaladas para trocar sem sair do capítulo.
- **A decidir:** lugar na barra superior do celular, que já está cheia; se mostra só as instaladas.

### BL-15 — Importar tradução de um arquivo do usuário

- **Origem:** discussão da fase 7.8; é a opção 3 da [ADR 0007](adr/0007-traducoes-dominio-publico.md), deixada para avaliação futura.
- **Ideia:** o leitor carrega um arquivo (ou pasta/ZIP) no formato canônico do `biblia.data` com uma tradução que ele tenha direito de usar; o app valida e importa como as versões instaláveis.
- **A decidir:** nova ADR sobre licença e responsabilidade (o app não distribui o texto, só lê o arquivo do leitor); formato aceito (66 JSON, ZIP ou arquivo único); validação e mensagens de erro de arquivos de terceiros; se a tradução importada entra no backup.
- **Candidato para:** depois da v1.0.
- **Entregue (2026-12-01):** importação de um arquivo JSON único, com os 66 livros e até 20 MB, pela tela **Versões** (#37); suporte local à ARA, com o script `dados:ara` (#38). O texto fica só no aparelho, sem entrar no repositório (ADR 0007).

### BL-16 — Verificação de segurança em camadas

- **Origem:** discussão após a v1.0.0.
- **Ideia:** proteger o projeto em camadas, da mais barata para a mais trabalhosa:
  1. **Dependabot** — alertas e PRs de atualização (npm e GitHub Actions).
  2. **CodeQL** — análise estática do código e dos workflows a cada PR e semanalmente.
  3. **`npm audit`** no CI — falha com vulnerabilidade alta ou crítica.
  4. **Content-Security-Policy** — limitar de onde o app carrega scripts e para onde se conecta.
  5. **Endurecer as Actions** — fixar por SHA e manter `permissions` mínimas.
  6. **Testes de entrada hostil** — arquivos importados com conteúdo malicioso ou grandes demais.
  7. **`SECURITY.md`** — canal privado para relatar vulnerabilidades.
- **Feito:** camadas 1, 2, 3 e 7 (#18), com o relato privado de vulnerabilidades e os alertas do Dependabot ligados no repositório; camadas 4, 5 e 6 (#24): CSP, Actions fixadas por SHA com permissões mínimas, limite de 20 MB no backup e testes de entrada hostil. Detalhes em docs/06 (Segurança) e docs/07 §6.
- **Regra:** uma vulnerabilidade concreta nunca é descrita em issue, PR ou neste backlog antes de corrigida; é tratada por *security advisory* privado (ver `SECURITY.md`).

### BL-17 — Migrar para TypeScript 7 e ESLint 10

- **Origem:** primeiros PRs do Dependabot (BL-16), em 2026-11-24: #20 (`@eslint/js` 10), #21 (`typescript` 7) e #22 (`eslint` 10).
- **Situação:** as versões major falharam no `npm ci` (`ERESOLVE`): o `typescript-eslint` ainda não aceita o TypeScript 7, e o `eslint-plugin-jsx-a11y` ainda não aceita o ESLint 10. Os três PRs foram fechados com `@dependabot ignore this major version`; as atualizações menores continuam chegando normalmente.
- **Ideia:** quando os plugins suportarem as novas versões, migrar numa tarefa planejada: TypeScript 7 sozinho; depois ESLint 10 junto com `@eslint/js` 10 e os plugins (`typescript-eslint`, `jsx-a11y`, `react-hooks`, `react-refresh`, `boundaries`), conferindo regras que mudaram.
- **Como acompanhar:** o Dependabot não reabre essas majors; checar de tempos em tempos os changelogs dos plugins ou rodar `npm outdated`.
- **Teste de migração (2026-11-26):** cada major instalada numa cópia isolada, com o resto do projeto como está:

  | Major | Typecheck | Testes | Build | Lint | Bloqueio |
  |---|---|---|---|---|---|
  | `typescript` 7.0.2 | ✅ sem erros (0,6 s) | ✅ 476 | ✅ | ❌ | o `typescript-eslint` 8.74 (peer `typescript <6.1`) **recusa rodar** com o TS 7 (`typescript-eslint does not support TS 7.0`) |
  | `eslint` 10.15 + `@eslint/js` 10 | — | — | — | ✅ sem avisos | só a faixa de peer do `eslint-plugin-jsx-a11y` 6.10.2 (`^9`); o plugin roda e as regras disparam (conferido com um `<img>` sem `alt`) |

  `typescript-eslint`, `react-hooks`, `react-refresh` e `boundaries` já aceitam o ESLint 10.
- **Preparação feita:** `@testing-library/dom` virou dependência explícita (era só peer do `@testing-library/react`). Sem isso, instalar com `--legacy-peer-deps` remove o pacote e quebra 35 checagens de tipo nos testes de UI, o que parece culpa do TS 7, mas não é.
- **Receita e andamento:**
  1. **ESLint 10 (migrado em 2026-11-30, #35):** `eslint` 10.16 e `@eslint/js` 10.0.1, com um `overrides` para a peer do `eslint-plugin-jsx-a11y` 6.10.2, que só declara suporte até o ESLint 9. **Remover o `overrides`** quando sair uma versão compatível do plugin. `eslint.config.js` e o código não precisaram mudar.
     - **Regras:** nenhuma saiu; entraram `no-unassigned-vars`, `no-useless-assignment` e `preserve-caught-error`; mudaram as opções de `no-constant-binary-expression` e `no-shadow-restricted-names`.
     - **Conferência:** código com erros propositais confirmou que `jsx-a11y` (10 regras), `react-hooks`, `react-refresh`, `boundaries` e `typescript-eslint` continuam detectando problemas.
     - **Dependabot (conferido em 2026-12-31):** o `ignore` de `eslint` e `@eslint/js` 10.x **continua ativo** depois do #35, como mostra o log de um job de segurança do Dependabot. Para removê-lo, comentar `@dependabot unignore eslint` e `@dependabot unignore @eslint/js` num PR agrupado do Dependabot (não testado); até lá, acompanhar as versões 10.x com `npm outdated`.
  2. **TypeScript 7:** esperar o `typescript-eslint` aceitar TS 7 (acompanhar a issue de suporte no repositório deles). Aí atualizar os dois juntos; o código não precisa de mudança.
  3. Em cada passo: `npm ci`, `lint`, `typecheck`, `test:coverage`, `build` e e2e no CI.

### BL-18 — Coleções de passagens por tema

- **Origem:** uso pelo mantenedor (2026-12-02). Anotações e marcações ficam presas cada uma ao seu versículo; não há como reunir textos de um mesmo tema e achá-los depois.
- **Decidido:** a coleção é **separada das anotações**: título e lista de passagens (versículo ou intervalo seguido, como Sl 34:9–10), na ordem em que entraram. Nasce pela leitura (versículo, seleção ou destaque) ou pela própria coleção (escolhendo livro, capítulo e versículos). Uma passagem pode estar em várias coleções. A lista mostra a referência e só a primeira linha do texto. Reordenar fica para depois.
- **Entrega em dois PRs:** (1) coleções, as duas formas de adicionar, renomear, excluir, remover passagem, backup (formato 2) e as abas no celular (BL-10); (2) navegação **Anterior/Próximo** entre as passagens quando a leitura é aberta pela coleção (RF10.7).
- **Feito:** parte 1 em #40; parte 2 (faixa da coleção na leitura, com a passagem inteira realçada) em #41.
- **Regras:** RF10 (docs/02) e UC14 (docs/03).
