# Tasks: Add Robot Vacuum to Catalog

**Input**: Design documents from `/specs/004-add-robot-vacuum/`

**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `research.md`, `data-model.md`, `contracts/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create project structure per implementation plan in `modelo3d/`
- [ ] T002 [P] Add robot vacuum entry to `modelo3d/src/data/catalog.ts`

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T003 [P] Define robot vacuum geometry and materials in `modelo3d/src/scene/furniture.ts`
- [ ] T004 [P] Register robot vacuum builder in `modelo3d/src/scene/furniture.ts`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Add robot vacuum to Kitchen and Service catalog (Priority: P1) 🎯 MVP

**Goal**: The user can see the new robot vacuum model in the "Cozinha e Serviço" section of the 3D model.

**Independent Test**: Navigate to "Cozinha e Serviço" area and verify the robot vacuum is visible.

### Implementation for User Story 1

- [ ] T005 [US1] Create robot vacuum geometry (cylinder) and white material in `modelo3d/src/scene/furniture.ts`
- [ ] T006 [US1] Implement builder/registration for robot vacuum in `modelo3d/src/scene/furniture.ts`
- [ ] T007 [US1] Place robot vacuum in the "Cozinha e serviço" area in the initial scene/layout

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Visual Consistency (Priority: P2)

**Goal**: The robot vacuum looks realistic and fits the scale/aesthetic of the environment.

**Independent Test**: Visual inspection of the object in context with surrounding furniture.

### Implementation for User Story 2

- [ ] T008 [US2] Refine robot vacuum materials for realistic lighting response in `modelo3d/src/scene/materials.ts`
- [ ] T009 [US2] Fine-tune robot vacuum scale to match real-world dimensions in `modelo3d/src/data/catalog.ts`

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T010 [P] Update `apartamento-3d.html` via build script
- [ ] T011 [P] Documentation update in `modelo3d/README.md` if applicable
- [ ] T012 [P] Verify all assets in `specs/004-add-robot-vacuum/` are correctly linked

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### Within Each User Story

- Implement scale/geometry → Implement registration → Verify presence

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- All tests for a user story marked [P] can run in parallel
- Models within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Each story adds value without breaking previous stories
