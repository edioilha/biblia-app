# 07 — Padrões de Desenvolvimento

| Campo | Valor |
|---|---|
| Versão | 0.1 (rascunho) |
| Data | 2026-11-22 |
| Status | Em revisão |

## 1. Fluxo de trabalho (GitHub Flow)

```mermaid
gitGraph
    commit id: "docs inicial"
    branch feat/leitura
    checkout feat/leitura
    commit id: "feat: Referencia"
    commit id: "test: Referencia"
    checkout main
    merge feat/leitura id: "PR #N" tag: "v0.1.0"
    branch fix/busca-acentos
    checkout fix/busca-acentos
    commit id: "fix: normaliza NFD"
    checkout main
    merge fix/busca-acentos id: "PR #M" tag: "v0.1.1"
```

1. A `main` é sempre estável e publicável (deploy automático).
2. Todo trabalho é feito em uma **branch curta** criada a partir da `main`.
3. Integração somente via **Pull Request** com CI verde.
4. Após o merge, a branch é apagada.

### Nome das branches

`<tipo>/<descricao-curta-em-kebab-case>`

| Tipo | Uso | Exemplo |
|---|---|---|
| `feat/` | Nova funcionalidade | `feat/marca-texto` |
| `fix/` | Correção de bug | `fix/busca-acentos` |
| `docs/` | Documentação | `docs/arquitetura` |
| `refactor/` | Refatoração sem mudar comportamento | `refactor/mappers-dexie` |
| `test/` | Testes | `test/e2e-planos` |
| `chore/` | Build, dependências, configuração | `chore/atualiza-vite` |
| `ci/` | Pipelines | `ci/cobertura` |

## 2. Commits — Conventional Commits

```
<tipo>(<escopo opcional>): <descrição no imperativo, minúscula, sem ponto>

<corpo opcional: o quê e por quê>

<rodapé opcional: BREAKING CHANGE, Refs #issue>
```

| Tipo | Efeito no SemVer |
|---|---|
| `feat` | MINOR (0.**1**.0) |
| `fix`, `perf` | PATCH (0.1.**1**) |
| `feat!` / `BREAKING CHANGE:` | MAJOR (**1**.0.0) |
| `docs`, `style`, `refactor`, `test`, `build`, `ci`, `chore` | sem release |

Escopos sugeridos: `biblia`, `estudo`, `planos`, `busca`, `versoes`, `leitura`, `ui`, `pwa`, `dexie`, `docs`. O commitlint valida só o formato; o escopo não é verificado.

Exemplos:
```
feat(estudo): permite fundir destaques sobrepostos
fix(busca): ignora acentos na frase exata
docs(adr): adiciona ADR 0008 hospedagem
```

Validação automática: **commitlint** + **Husky** (hook `commit-msg`).

## 3. Versionamento e releases

- **SemVer** (`MAJOR.MINOR.PATCH`); `0.x` até o MVP completo; `1.0.0` = MVP entregue.
- Tags `vX.Y.Z` na `main`; **CHANGELOG.md** gerado a partir dos commits (`release-please` ou `changesets`).
- Releases publicadas no GitHub com as notas do CHANGELOG.

## 4. Pull Requests

- Título no formato Conventional Commits (vira a mensagem no squash).
- Template (`.github/pull_request_template.md`): mudanças fora do escopo (quando houver), resumo, requisitos/UC relacionados, como testar, checklist.
- **Mudanças fora do escopo** — tudo o que o PR muda além do que a fase/issue previa, principalmente o que se nota no uso (interface, navegação, comportamento):
  - **pergunte antes** de incluir: proponha a mudança e só implemente com o ok do responsável pelo projeto;
  - destaque no **topo** da descrição do PR, num alerta `> [!IMPORTANT]`, antes do Resumo (uma linha por mudança: o que era → o que ficou);
  - aplique a label **`fora-do-escopo`** ao PR.
- PR pequeno (idealmente < 400 linhas alteradas).
- Estratégia de merge: **squash** para `feat`/`fix`; **merge commit** quando os commits contam a história (ex.: documentação por etapas).

## 5. Qualidade de código

| Ferramenta | Uso |
|---|---|
| TypeScript `strict` | `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` |
| ESLint | `typescript-eslint` (strict), `react-hooks`, `jsx-a11y`, `boundaries` |
| Prettier | Formatação única (sem discussões de estilo). Markdown fica de fora: tabelas compactas evitam diffs enormes |
| Husky + lint-staged | Lint/format nos arquivos alterados antes do commit |
| EditorConfig | Indentação e fim de linha consistentes |

### Convenções de código

- Identificadores conforme [ADR 0001](adr/0001-idioma-dos-identificadores.md).
- Arquivos de classes, tipos, casos de uso e componentes React em `PascalCase` (`Referencia.ts`, `Chip.tsx`); os demais em `camelCase` (`parametrosBusca.ts`; hooks: `useBusca.ts`); os de `tests/e2e/` em `kebab-case` (`marca-texto.spec.ts`).
- Um agregado/entidade por arquivo; testes ao lado: `Referencia.test.ts`.
- **Um caso de uso por arquivo**, com o nome da classe (`InstalarVersao.ts`). Erros, constantes e funções que vários casos de uso de um assunto compartilham ficam num arquivo de apoio em `camelCase` (`versoes.ts`, `colecoes.ts`, `backup.ts`, `planosSeguidos.ts`). Quem usa importa pelo `index.ts` da pasta.
- Value objects **imutáveis** (`readonly`, métodos retornam novas instâncias).
- Erros de domínio como classes (`ReferenciaInvalidaError`), nunca `throw "string"`.
- Sem `any`; sem `!` (non-null assertion), nem em testes (o ESLint bloqueia).

## 6. CI (GitHub Actions)

Executado em todo PR e push na `main`:

```
install → audit → format:check → lint → typecheck → test (unit + integração, com cobertura) → build → e2e (Playwright)
```

- PR só pode ser mergeado com CI verde (**branch protection** na `main`).
- Cobertura mínima de **80%** em `src/dominio/` e `src/aplicacao/` (linhas, funções, branches e statements; falha abaixo disso).
- Deploy no GitHub Pages **pelo próprio CI da `main`**, num job que depende da qualidade e do E2E (`deploy.yml` como workflow reutilizável), com o commit testado ([ADR 0008](adr/0008-hospedagem-github-pages.md)). Obrigatório para o merge é só o job de qualidade; o E2E roda em paralelo e, se falhar na `main`, bloqueia a publicação.
- **Segurança (BL-16):** `npm audit --audit-level=high` no CI; **CodeQL** (código e workflows) em todo PR, na `main` e semanalmente; **Dependabot** abre PRs semanais de atualização (npm agrupado em menores/correções; Actions). Vulnerabilidades são relatadas em privado ([SECURITY.md](../SECURITY.md)).
- **Actions fixadas por SHA** (com a versão em comentário, que o Dependabot atualiza), `permissions` mínimas **por job** (no deploy, só a publicação escreve no Pages) e `actions/checkout` com `persist-credentials: false`.
- **E2E dispensado em PR só de documentação** (`docs/**`, `*.md`, `LICENSE`): o job `escopo da mudança` decide; o job E2E pulado conta como aprovado na proteção da `main`. No push na `main`, o E2E roda sempre.
- **E2E por navegador:** o chromium roda todos os testes; firefox, webkit e mobile rodam só os marcados com `@navegadores` (layout, seleção de texto, CSS calculado, CSP, diferenças do WebKit). No push na `main` (`E2E_COMPLETO=1`), todos rodam nos 4 projetos.
- **Navegadores do Playwright em cache**, por versão do Playwright; com o cache, só as dependências de sistema são instaladas.
- Preparação comum (setup-node + `npm ci`) na action local `.github/actions/preparar-node`, usada pelo `ci` e pelo `deploy`.

## 7. Definition of Ready (DoR)

Uma história está pronta para desenvolvimento quando:
- [ ] Tem requisito(s) e/ou caso de uso relacionados.
- [ ] Critérios de aceite claros (Dado/Quando/Então).
- [ ] Wireframe definido (se houver UI).
- [ ] Impacto no modelo de domínio avaliado.

## 8. Definition of Done (DoD)

Uma história está pronta quando:
- [ ] Código segue a arquitetura e os padrões deste documento.
- [ ] Testes unitários do domínio/aplicação escritos e passando.
- [ ] Teste E2E do fluxo principal (quando houver UI).
- [ ] Lint, typecheck e build sem erros; CI verde.
- [ ] Acessível por teclado; sem violações `axe` críticas.
- [ ] Funciona offline (quando aplicável).
- [ ] Documentação atualizada (requisitos, diagramas, ADR se houve decisão nova).
- [ ] Roadmap ([09](09-roadmap.md)) e progresso do README atualizados, se o PR entrega uma fase.
- [ ] Mudanças fora do escopo combinadas antes, destacadas no topo do PR e com a label `fora-do-escopo` (§4).
- [ ] PR revisado e mergeado; CHANGELOG atualizado pela release.
