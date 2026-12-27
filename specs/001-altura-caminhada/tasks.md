# Tasks: Altura na caminhada

**Input**: Design documents from `/specs/001-altura-caminhada/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Incluídos porque a constituição e FR-011 pedem teste automático da regra.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- O aplicativo está em `modelo3d/src/` e `modelo3d/tests/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirmar o ponto de partida do modelo já existente

- [x] T001 Confirmar que `modelo3d/package.json` já tem os scripts `test`, `check` e `build` usados em `specs/001-altura-caminhada/quickstart.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Constantes e regra pura de que todas as histórias dependem

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T002 Criar `modelo3d/src/data/walker.ts` com `AlturaDaPessoa.min`, `AlturaDaPessoa.max`, `AlturaDaPessoa.olhosAbaixo` e `AlturaDaPessoa.olhosPadrao` definidos em `specs/001-altura-caminhada/data-model.md`
- [x] T003 Implementar em `modelo3d/src/data/walker.ts` a leitura do texto informado e a altura dos olhos a partir de `AlturaDaPessoa.altura`, conforme a validação de `specs/001-altura-caminhada/data-model.md`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Informar a altura e caminhar nessa perspectiva (Priority: P1) 🎯 MVP

**Goal**: Com uma altura válida, a caminhada usa a perspectiva dessa altura.

**Independent Test**: Informar `1,70` e conferir a câmera a 1,58 m; informar `1,20` e conferir a câmera a 1,08 m.

### Tests for User Story 1

- [x] T004 [P] [US1] Escrever em `modelo3d/tests/walkHeight.test.ts` os testes de altura válida, centímetros e câmera da caminhada, citando `AlturaDaPessoa.altura`, `AlturaDaPessoa.olhosAbaixo` e `PerspectivaDaCaminhada.eye` de `specs/001-altura-caminhada/data-model.md`

### Implementation for User Story 1

- [x] T005 [US1] Fazer `modelo3d/src/modes/walk.ts` posicionar a câmera em `PerspectivaDaCaminhada.eye`
- [x] T006 [US1] Aplicar a altura informada em `modelo3d/src/app.ts` e mostrar o campo **Sua altura** em `modelo3d/src/ui/ui.ts`, visível em **Caminhar** conforme `specs/001-altura-caminhada/contracts/altura-caminhada.md`
- [x] T007 [US1] Estilizar o campo em `modelo3d/src/ui/style.css` para aparecer só na visão **Caminhar**
- [x] T008 [US1] Recusar valor inválido em `modelo3d/src/ui/ui.ts`, avisando o intervalo de `AlturaDaPessoa.min` a `AlturaDaPessoa.max` e mantendo a perspectiva anterior

**Checkpoint**: User Story 1 funcional

---

## Phase 4: User Story 2 - Caminhar sem informar a altura (Priority: P2)

**Goal**: Sem altura, a caminhada permanece na perspectiva padrão; apagar o campo devolve essa perspectiva.

**Independent Test**: Campo vazio mantém a câmera a 1,65 m; apagar uma altura informada volta a 1,65 m.

### Tests for User Story 2

- [x] T009 [P] [US2] Escrever em `modelo3d/tests/walkHeight.test.ts` os testes de campo vazio e de volta ao padrão, citando `AlturaDaPessoa.olhosPadrao` de `specs/001-altura-caminhada/data-model.md`

### Implementation for User Story 2

- [x] T010 [US2] Tratar campo vazio em `modelo3d/src/ui/ui.ts` e em `modelo3d/src/app.ts`, restaurando `AlturaDaPessoa.olhosPadrao`
- [x] T011 [US2] Remover o ajuste **Altura dos olhos** de **Ajustes** em `modelo3d/src/ui/ui.ts`

**Checkpoint**: User Stories 1 e 2 funcionais

---

## Phase 5: User Story 3 - Lembrar a altura na próxima visita (Priority: P3)

**Goal**: A altura válida volta depois de recarregar a página; apagar o campo também apaga o valor gravado.

**Independent Test**: Gravar `1,70`, reler a preferência e obter de novo a câmera a 1,58 m; apagar e reler sem valor.

### Tests for User Story 3

- [x] T012 [P] [US3] Escrever em `modelo3d/tests/walkHeight.test.ts` os testes de gravação e remoção da altura, citando `AlturaDaPessoa.altura` de `specs/001-altura-caminhada/data-model.md`

### Implementation for User Story 3

- [x] T013 [US3] Gravar e reler a altura em `localStorage` a partir de `modelo3d/src/ui/ui.ts`, e aplicar o valor ao iniciar `modelo3d/src/app.ts`

**Checkpoint**: All user stories independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Manual, entregável e conferência

- [x] T014 Atualizar os controles de **Caminhar** em `modelo3d/README.md`
- [x] T015 Rodar `npm --prefix modelo3d test`, `npm --prefix modelo3d run check` e `npm --prefix modelo3d run build` para atualizar `modelo3d/apartamento-3d.html`
- [x] T016 Conferir no navegador os passos de `specs/001-altura-caminhada/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: Depend on Foundational phase completion
- **Polish (Final Phase)**: Depends on all user stories

### User Story Dependencies

- **User Story 1 (P1)**: After Foundational
- **User Story 2 (P2)**: After Foundational; usa o mesmo campo da US1
- **User Story 3 (P3)**: After Foundational; grava o valor das US1 e US2

### Within Each User Story

- Tests MUST be written and FAIL before implementation
- Data rules before camera and UI
- Story complete before moving to next priority

### Parallel Opportunities

- T004, T009 and T012 touch the same test file, so they run in order with the story they belong to
- T014 can start after the UI text of US1 exists

---

## Parallel Example: User Story 1

```bash
Task: "Escrever em modelo3d/tests/walkHeight.test.ts os testes de altura válida"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 and Phase 2
2. Complete Phase 3
3. Validate camera height for a informed stature

### Incremental Delivery

1. Setup + Foundational
2. User Story 1 → perspectiva da altura informada
3. User Story 2 → opcional e volta ao padrão
4. User Story 3 → lembra a altura
5. Polish → README, build e navegador

## Notes

- Cada tarefa cita o arquivo e, quando há restrição de campo, `data-model.md`
- A câmera do alto não entra nas tarefas: a altura não a altera
