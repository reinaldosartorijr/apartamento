# Tasks: Aspirador robô com torre no catálogo

**Input**: Documentos de desenho em `/specs/004-add-robot-vacuum/`

**Prerequisites**: plan.md (obrigatório), spec.md (obrigatório para as histórias), research.md, data-model.md, contracts/

**Tests**: Incluídos porque a constituição e FR-013 pedem teste automático da medida, do espaço ocupado, da gravação e dos limites do desenho.

**Organization**: As tarefas ficam agrupadas por história, para cada uma poder ser implementada e testada sozinha.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos diferentes, sem dependências)
- **[Story]**: A qual história esta tarefa pertence (por exemplo, US1, US2)
- Os caminhos exatos dos arquivos DEVEM entrar nas descrições

## Path Conventions

- O aplicativo está em `modelo3d/src/` e `modelo3d/tests/`
- Os campos citados como `Aspirador robô.<campo>` são os da tabela "Aspirador robô" de `specs/004-add-robot-vacuum/data-model.md`

## Regras para todas as tarefas

- `modelo3d/src/data/catalog.ts` e `modelo3d/src/scene/furniture.ts` só ganham linhas. NÃO DEVEM ser regravados por inteiro, reformatados nem reordenados.
- Se um teste que já existia falhar, a tarefa DEVE parar. A mudança é desfeita ou corrigida; o teste antigo não muda.
- Nenhuma tarefa mexe em `rules.ts`, `app.ts`, `materials.ts`, `climate.ts`, `currentLayout.ts` ou `ideas.ts`.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirmar o ponto de partida

- [ ] T001 Confirmar que a branch é `feat/add-robot-vacuum-catalog`, que `git diff --stat main -- modelo3d` não mostra nada e que `npm --prefix modelo3d test` e `npm --prefix modelo3d run check`, definidos em `modelo3d/package.json`, passam antes de qualquer mudança

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Nenhuma tarefa. O encaixe, os avisos, a edição, a gravação e a caminhada já existem. O tipo e o desenho entram juntos na User Story 1, porque a verificação de tipos exige um desenho para cada tipo do catálogo.

---

## Phase 3: User Story 1 - Colocar o aspirador robô a partir do catálogo (Priority: P1) 🎯 MVP

**Goal**: O aspirador aparece em **Cozinha e serviço**, entra no chão, ocupa espaço e pode ser editado e gravado. O desenho ainda é só a rampa com a torre.

**Independent Test**: Escolher **Aspirador robô** no catálogo, conferir a medida, encostá-lo em uma parede, pô-lo sobre outro móvel e caminhar até ele.

### Tests for User Story 1

> Escrever os testes antes da implementação e confirmar que falham.

- [ ] T002 [US1] Criar em `modelo3d/tests/model.test.ts`, depois do grupo `encosto de cama do catálogo`, o grupo `aspirador robô do catálogo`, com o teste de que `typeOf('aspirador-robo')` traz os valores de `data-model.md` para `Aspirador robô.rótulo`, `Aspirador robô.grupo`, `Aspirador robô.largura`, `Aspirador robô.profundidade`, `Aspirador robô.altura`, `Aspirador robô.cor` e `Aspirador robô.fixação`, e que `soft`, `table` e `tucks` não estão ligados (FR-001, FR-002)
- [ ] T003 [US1] No mesmo grupo de `modelo3d/tests/model.test.ts`, testar com `snap` as quatro paredes do dormitório 2: a distância até a parede fica entre 0 e 1 cm, `y` é 0 e `hitsWall` é falso. Testar que `warnings` cita a porta do dormitório 2 quando o aspirador está na área da folha (FR-004)
- [ ] T004 [US1] No mesmo grupo de `modelo3d/tests/model.test.ts`, testar que `warnings` traz "Sobrepõe" nos dois itens com o aspirador embaixo de uma mesa de jantar, e que `isFree` com `walkSolids` é falso no centro dele e verdadeiro sem ele (FR-004)
- [ ] T005 [US1] No mesmo grupo de `modelo3d/tests/model.test.ts`, testar que `exportLayout` seguido de `importLayout` devolve um aspirador com posição, giro, medidas e cor alterados (FR-007); que `CURRENT_ITEMS`, `COOL_ITEMS`, `OFFICE_ITEMS`, `SERVICE_AC_ITEMS` e `TERRACE_AC_ITEMS` não têm aspirador (FR-008); e que `HEAT`, `COOLERS`, `JETS` e `SHADES` não citam `aspirador-robo` (FR-009)
- [ ] T006 [P] [US1] Criar em `modelo3d/tests/parts.test.ts` o grupo `desenho do aspirador robô`: com `Box3`, conferir que o desenho ocupa exatamente a largura, a profundidade e a altura do item, com a base em 0, na medida de referência, com 1 cm em cada medida e com 2 m de largura (FR-006). `aspirador-robo` NÃO DEVE entrar em `OPENS`, porque nada nele abre
- [ ] T007 [US1] Rodar `npm --prefix modelo3d test -- -t "aspirador"` e confirmar que os testes de T002 a T006 em `modelo3d/tests/model.test.ts` e `modelo3d/tests/parts.test.ts` falham por faltar o tipo. As conferências de ausência de T005 já passam, porque nada foi incluído

### Implementation for User Story 1

- [ ] T008 [US1] Acrescentar em `modelo3d/src/data/catalog.ts`, logo depois da linha de `'prateleira'`, um comentário de que a medida é de referência e a linha pronta de `data-model.md`, com `Aspirador robô.identificador`, `Aspirador robô.rótulo`, `Aspirador robô.grupo`, `Aspirador robô.largura`, `Aspirador robô.profundidade`, `Aspirador robô.altura`, `Aspirador robô.cor` e `Aspirador robô.fixação`. A fixação é a padrão, piso, e não precisa ser escrita (FR-001, FR-002)
- [ ] T009 [US1] Acrescentar em `modelo3d/src/scene/furniture.ts`, dentro de `const B` e logo depois da linha de `prateleira`, o desenho `'aspirador-robo'` com a rampa e a torre da seção "Desenho" de `data-model.md`, com `k.box` e `k.soft`. O `y` dessas funções é a base da peça, não o centro (FR-005, FR-006)
- [ ] T010 [US1] Rodar `npm --prefix modelo3d test -- -t "aspirador"` e `npm --prefix modelo3d run check` e corrigir só o que foi acrescentado em `modelo3d/src/data/catalog.ts` e `modelo3d/src/scene/furniture.ts`, até passarem

**Checkpoint**: User Story 1 funcional. O aspirador pode ser colocado, arrastado, editado e gravado

---

## Phase 4: User Story 2 - Reconhecer a torre e o robô no desenho (Priority: P2)

**Goal**: O desenho mostra torre, vão, rampa e robô redondo, dentro das medidas do item.

**Independent Test**: Mudar as três medidas e a cor e conferir que o desenho acompanha, sem passar delas, e que o robô continua redondo.

### Tests for User Story 2

- [ ] T011 [US2] No grupo `desenho do aspirador robô` de `modelo3d/tests/parts.test.ts`, conferir que o maior cilindro do desenho, o robô, está na metade da frente, tem a mesma medida em `x` e em `z`, apoia na rampa e fica abaixo do alto do vão, na medida de referência e com outras proporções (FR-005, FR-006)
- [ ] T012 [US2] No mesmo grupo de `modelo3d/tests/parts.test.ts`, conferir que mudar a cor do item muda a cor da torre e do robô e mantém a dos detalhes escuros (FR-003, FR-005)
- [ ] T013 [US2] Rodar `npm --prefix modelo3d test -- -t "aspirador"` e confirmar que T011 e T012 falham por faltar o robô no desenho

### Implementation for User Story 2

- [ ] T014 [US2] Completar o desenho `'aspirador-robo'` em `modelo3d/src/scene/furniture.ts` com o vão, o robô, o sensor e os detalhes da seção "Desenho" de `data-model.md`. Usar `k.box` para o fundo e as laterais do vão e `k.cyl` para o robô; o `y` de `k.cyl` também é a base da peça (FR-005, FR-006)
- [ ] T015 [US2] Rodar `npm --prefix modelo3d test -- -t "aspirador"` e `npm --prefix modelo3d run check` e corrigir só o desenho acrescentado em `modelo3d/src/scene/furniture.ts`, até passarem

**Checkpoint**: User Stories 1 e 2 funcionais

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Manual, entregável e conferência

- [ ] T016 [P] Acrescentar em `modelo3d/README.md`, antes de "O que conferir com trena", uma seção curta sobre o **Aspirador robô** com os três pontos da seção "Manual" de `specs/004-add-robot-vacuum/contracts/aspirador-robo.md` (FR-011)
- [ ] T017 Conferir com `git diff --numstat main -- modelo3d/src` que só `modelo3d/src/data/catalog.ts` e `modelo3d/src/scene/furniture.ts` mudaram, os dois com zero linhas removidas. Se houver linha removida, desfazer e refazer com edição pontual (FR-010)
- [ ] T018 Rodar `npm --prefix modelo3d test`, `npm --prefix modelo3d run check` e `npm --prefix modelo3d run build`, que atualiza `modelo3d/apartamento-3d.html` (FR-010, FR-013)
- [ ] T019 Conferir no navegador os 11 passos de `specs/004-add-robot-vacuum/quickstart.md`, inclusive a edição na tela (FR-003). Se algo mudar em `modelo3d/src/`, repetir T017 e T018
- [ ] T020 Revisar o português dos textos novos (FR-012) e atualizar o pull request da branch contra `main`

---

## Dependencies & Execution Order

A numeração é a ordem de execução. Quem trabalha sozinho segue de T001 a T020.

### Phase Dependencies

- **Setup (Phase 1)**: Sem dependências
- **Foundational (Phase 2)**: Sem tarefas
- **User Story 1 (Phase 3)**: Depende de Setup
- **User Story 2 (Phase 4)**: Depende do desenho criado em T009
- **Polish (Final Phase)**: Depende das duas histórias

### User Story Dependencies

- **User Story 1 (P1)**: Não depende de outra história
- **User Story 2 (P2)**: Completa o desenho da US1, mas é testada sozinha

### Within Each User Story

- T002 a T005 mexem no mesmo arquivo e seguem em ordem
- T007 e T013 vêm depois dos testes e antes da implementação
- T008 e T009 entram juntas: uma sem a outra não passa na verificação de tipos

### Parallel Opportunities

- T006 pode ser feita junto com T002 a T005, porque usa outro arquivo
- T016 pode ser feita a qualquer momento depois de T008

---

## Parallel Example: User Story 1

```bash
Task: "Escrever em modelo3d/tests/model.test.ts os testes do catálogo, do espaço ocupado e da gravação"
Task: "Escrever em modelo3d/tests/parts.test.ts o teste dos limites do desenho"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir a Phase 1
2. Concluir a Phase 3
3. Validar que o aspirador entra no chão com a medida de referência e ocupa espaço

### Incremental Delivery

1. Setup
2. User Story 1 → aspirador no catálogo, com o volume da torre
3. User Story 2 → vão, robô e detalhes no desenho
4. Polish → manual, arquivo entregável e conferência no navegador

## Notes

- FR-003 (edição na tela) e a gravação ao recarregar são conferidas em T019
- Regras, materiais, conforto, arranjos prontos e outros itens do catálogo não entram nas tarefas
