# Tasks: Cofre no catálogo

**Input**: Documentos de desenho em `/specs/002-cofre-catalogo/`

**Prerequisites**: plan.md (obrigatório), spec.md (obrigatório para as histórias), research.md, data-model.md, contracts/

**Tests**: Incluídos porque a constituição e FR-011 pedem teste automático da medida e da porta.

**Organization**: As tarefas ficam agrupadas por história, para cada uma poder ser implementada e testada sozinha.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos diferentes, sem dependências)
- **[Story]**: A qual história esta tarefa pertence (por exemplo, US1, US2)
- Os caminhos exatos dos arquivos DEVEM entrar nas descrições

## Path Conventions

- O aplicativo está em `modelo3d/src/` e `modelo3d/tests/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirmar o ponto de partida do modelo já existente

- [x] T001 Confirmar que `modelo3d/package.json` já tem os scripts `test`, `check` e `build` usados em `specs/002-cofre-catalogo/quickstart.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: O tipo do catálogo de que as duas histórias dependem

**⚠️ CRITICAL**: O trabalho de qualquer história só começa quando esta fase estiver completa

- [x] T002 Escrever em `modelo3d/tests/model.test.ts` o teste de que o catálogo traz o cofre no grupo Quarto com 0,40 × 0,35 × 0,40 m, conforme `specs/002-cofre-catalogo/data-model.md`
- [x] T003 Acrescentar o tipo `cofre` em `modelo3d/src/data/catalog.ts` com os campos de `specs/002-cofre-catalogo/data-model.md`

**Checkpoint**: O tipo existe no catálogo; o desenho ainda pode faltar

---

## Phase 3: User Story 1 - Colocar um cofre de piso a partir do catálogo (Priority: P1) 🎯 MVP

**Goal**: O cofre aparece em **Quarto**, entra no modelo no chão e ocupa espaço.

**Independent Test**: Escolher **Cofre** no catálogo e conferir o volume de 40 × 35 × 40 cm no chão.

### Tests for User Story 1

- [x] T004 [US1] O teste de T002 cobre a medida e o grupo. Confirmar que ele falha antes de T003 e passa depois de T003 e T005

### Implementation for User Story 1

- [x] T005 [US1] Desenhar o cofre em `modelo3d/src/scene/furniture.ts`, com corpo oco, origem no centro da base, frente em `+z` e tamanho vindo de `w`/`d`/`h`
- [x] T006 [US1] Confirmar que o cofre não entra em `CURRENT_ITEMS`, nas ideias prontas nem nas tabelas de conforto

**Checkpoint**: User Story 1 funcional

---

## Phase 4: User Story 2 - Abrir e fechar a porta do cofre (Priority: P2)

**Goal**: A porta do cofre abre para a frente e fecha no mesmo lugar.

**Independent Test**: Abrir a porta do cofre e conferir que ela avança para a frente, sem passar dos lados, e fecha no mesmo lugar.

### Tests for User Story 2

- [x] T007 [US2] Incluir `cofre` em `OPENS` e conferir em `modelo3d/tests/parts.test.ts` que a peça é `porta`

### Implementation for User Story 2

- [x] T008 [US2] Pôr a porta, o disco ou teclado e o puxador na folha, em `modelo3d/src/scene/furniture.ts`, com `k.door`

**Checkpoint**: User Stories 1 e 2 funcionais

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Manual, entregável e conferência

- [x] T009 Anotar em `modelo3d/README.md` que o cofre tem medida de referência e precisa ser conferido antes de comprar
- [x] T010 Rodar `npm --prefix modelo3d test`, `npm --prefix modelo3d run check` e `npm --prefix modelo3d run build` para atualizar `modelo3d/apartamento-3d.html`
- [x] T011 Conferir no navegador os passos de `specs/002-cofre-catalogo/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sem dependências
- **Foundational (Phase 2)**: Depende da conclusão de Setup; bloqueia as duas histórias
- **User Stories (Phase 3+)**: Dependem da conclusão da fase Foundational
- **Polish (Final Phase)**: Depende das duas histórias

### User Story Dependencies

- **User Story 1 (P1)**: Depois de Foundational. O desenho do corpo pode incluir a porta já fechada
- **User Story 2 (P2)**: Depois do desenho da US1, porque a porta usa o mesmo construtor

### Within Each User Story

- Os testes DEVEM ser escritos e falhar antes da implementação
- Medida no catálogo antes do desenho
- História completa antes de passar à prioridade seguinte

### Parallel Opportunities

- T009 pode começar depois que o cofre existir no catálogo
- T002 e T007 tocam arquivos diferentes, mas T007 só passa depois do desenho da porta

---

## Parallel Example: User Story 1

```bash
Task: "Escrever em modelo3d/tests/model.test.ts o teste da medida do cofre"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir a Phase 1 e a Phase 2
2. Concluir a Phase 3
3. Validar que o cofre entra no modelo com a medida de referência

### Incremental Delivery

1. Setup + Foundational
2. User Story 1 → cofre no catálogo e no modelo
3. User Story 2 → porta que abre
4. Polish → README, geração do arquivo e navegador

## Notes

- Cada tarefa cita o arquivo e, quando há restrição de campo, `data-model.md`
- Paredes, conforto e arranjos prontos não entram nas tarefas
