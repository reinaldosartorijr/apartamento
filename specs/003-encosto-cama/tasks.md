# Tasks: Encosto de cama de parede no catálogo

**Input**: Documentos de desenho em `/specs/003-encosto-cama/`

**Prerequisites**: plan.md (obrigatório), spec.md (obrigatório para as histórias), research.md, data-model.md, contracts/

**Tests**: Incluídos porque a constituição e FR-013 pedem teste automático da medida, do encaixe na parede e da combinação com a cama.

**Organization**: As tarefas ficam agrupadas por história, para cada uma poder ser implementada e testada sozinha.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos diferentes, sem dependências)
- **[Story]**: A qual história esta tarefa pertence (por exemplo, US1, US2)
- Os caminhos exatos dos arquivos DEVEM entrar nas descrições

## Path Conventions

- O aplicativo está em `modelo3d/src/` e `modelo3d/tests/`
- Os campos citados como `Encosto de cama.<campo>` são os da tabela "Encosto de cama" de `specs/003-encosto-cama/data-model.md`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirmar o ponto de partida

- [ ] T001 Confirmar que a branch é `feat/encosto-cama-parede` e que `npm --prefix modelo3d test` e `npm --prefix modelo3d run check`, definidos em `modelo3d/package.json`, passam antes de qualquer mudança

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Nenhuma tarefa. O encaixe na parede, os avisos, a edição e a gravação já existem. O tipo e o desenho entram juntos na User Story 1, porque a verificação de tipos exige um desenho para cada tipo do catálogo.

---

## Phase 3: User Story 1 - Colocar um encosto de cama na parede (Priority: P1) 🎯 MVP

**Goal**: O encosto aparece em **Quarto**, entra encostado em uma parede e pode ser arrastado e editado.

**Independent Test**: Escolher **Encosto de cama** no catálogo, conferir a medida e a posição, arrastá-lo pelas paredes do quarto e mudar a largura e a cor.

### Tests for User Story 1

> Escrever os testes antes da implementação e confirmar que falham.

- [ ] T002 [US1] Criar em `modelo3d/tests/model.test.ts` o grupo `encosto de cama do catálogo`, com o teste de que `typeOf('encosto-cama')` traz os valores de `data-model.md` para `Encosto de cama.rótulo`, `Encosto de cama.grupo`, `Encosto de cama.largura`, `Encosto de cama.espessura`, `Encosto de cama.altura`, `Encosto de cama.distância do piso` e `Encosto de cama.fixação`
- [ ] T003 [US1] No mesmo grupo de `modelo3d/tests/model.test.ts`, testar com `snap` as quatro paredes do dormitório 1 e as quatro do dormitório 2: a frente aponta para dentro do cômodo, as costas ficam a menos de 1 cm da parede, a distância do piso não muda e `hitsWall` é falso. Testar também que, na parede da porta do dormitório 2, `warnings` cita essa porta
- [ ] T004 [US1] No mesmo grupo de `modelo3d/tests/model.test.ts`, testar que `exportLayout` seguido de `importLayout` devolve um encosto com medidas, altura do piso e cor alteradas; que `CURRENT_ITEMS`, `COOL_ITEMS`, `OFFICE_ITEMS`, `SERVICE_AC_ITEMS` e `TERRACE_AC_ITEMS` não têm encosto; e que `HEAT`, `COOLERS`, `JETS` e `SHADES` não citam `encosto-cama`
- [ ] T005 [P] [US1] Criar em `modelo3d/tests/parts.test.ts` um grupo separado para o desenho do encosto: com `Box3`, conferir que ele não passa da largura, da espessura nem da altura do item, na medida de referência, com 1 cm em cada medida e com 4 m de largura; e que um encosto mais largo tem mais gomos
- [ ] T006 [US1] Rodar `npm --prefix modelo3d test -- -t "encosto"` e confirmar que os testes de T002 a T005 em `modelo3d/tests/model.test.ts` e `modelo3d/tests/parts.test.ts` falham por faltar o tipo. As conferências de ausência de T004 já passam, porque nada foi incluído

### Implementation for User Story 1

- [ ] T007 [US1] Acrescentar o tipo em `modelo3d/src/data/catalog.ts`, no bloco do grupo **Quarto**, com `Encosto de cama.identificador`, `Encosto de cama.rótulo`, `Encosto de cama.grupo`, `Encosto de cama.largura`, `Encosto de cama.espessura`, `Encosto de cama.altura`, `Encosto de cama.distância do piso`, `Encosto de cama.cor` e `Encosto de cama.fixação` de `data-model.md`, e um comentário de que a medida é de referência
- [ ] T008 [US1] Desenhar o encosto em `modelo3d/src/scene/furniture.ts`, sob a mesma chave, com a placa do fundo e os gomos da seção "Desenho" de `data-model.md`: origem no centro da base, frente em `+z`, tamanho vindo de `w`/`d`/`h`, espessuras e folgas proporcionais, `k.box` para a placa e `k.soft` para os gomos, sem peça que abre
- [ ] T009 [US1] Rodar `npm --prefix modelo3d test -- -t "encosto"` e `npm --prefix modelo3d run check` e corrigir `modelo3d/src/data/catalog.ts` e `modelo3d/src/scene/furniture.ts` até passarem

**Checkpoint**: User Story 1 funcional. O encosto pode ser colocado, arrastado, editado e gravado

---

## Phase 4: User Story 2 - Combinar o encosto com a cama (Priority: P2)

**Goal**: Uma cama baixa fica embaixo do encosto sem aviso, e uma cama com cabeceira no mesmo lugar é avisada.

**Independent Test**: Encostar uma cama de casal de 60 cm de altura embaixo do encosto e conferir que não há aviso; voltar a cama para 115 cm e conferir que o aviso aparece.

### Tests for User Story 2

- [ ] T010 [US2] No grupo `encosto de cama do catálogo` de `modelo3d/tests/model.test.ts`, testar com `warnings`, nos dois itens, as três situações da tabela "Relação com a cama" de `data-model.md`: cama de casal de 60 cm encostada na parede, sem aviso; de 115 cm no mesmo lugar, com "Sobrepõe"; e de 115 cm afastada 7 cm, sem aviso. O teste DEVE passar sem mudar `modelo3d/src/editor/rules.ts`; se falhar, parar e rever o plano

### Implementation for User Story 2

- [ ] T011 [P] [US2] Acrescentar em `modelo3d/README.md`, depois do parágrafo do **Cofre**, o parágrafo do **Encosto de cama** com os três pontos da seção "Manual" de `specs/003-encosto-cama/contracts/encosto-cama.md`

**Checkpoint**: User Stories 1 e 2 funcionais

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Entregável e conferência

- [ ] T012 Rodar `npm --prefix modelo3d test`, `npm --prefix modelo3d run check` e `npm --prefix modelo3d run build`, que atualiza `modelo3d/apartamento-3d.html`
- [ ] T013 Conferir no navegador os 11 passos de `specs/003-encosto-cama/quickstart.md`, inclusive a cor e os gomos na miniatura e no modelo. Se algo mudar em `modelo3d/src/`, repetir T012
- [ ] T014 Confirmar com `git diff --stat main` que `modelo3d/src/editor/rules.ts`, `modelo3d/src/app.ts`, `modelo3d/src/data/climate.ts`, `modelo3d/src/data/currentLayout.ts` e `modelo3d/src/data/ideas.ts` não mudaram, e revisar o português dos textos novos

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Sem dependências
- **Foundational (Phase 2)**: Sem tarefas
- **User Story 1 (Phase 3)**: Depende de Setup
- **User Story 2 (Phase 4)**: Depende do tipo criado em T007
- **Polish (Final Phase)**: Depende das duas histórias

### User Story Dependencies

- **User Story 1 (P1)**: Não depende de outra história
- **User Story 2 (P2)**: Usa o tipo da US1, mas é testada sozinha, só com as regras de aviso

### Within Each User Story

- T002, T003 e T004 mexem no mesmo arquivo e seguem em ordem
- T006 vem depois dos testes e antes de T007
- T007 e T008 entram juntos: um sem o outro não passa na verificação de tipos

### Parallel Opportunities

- T005 pode ser feita junto com T002 a T004, porque usa outro arquivo
- T011 pode ser feita junto com T010, porque usa outro arquivo

---

## Parallel Example: User Story 1

```bash
Task: "Escrever em modelo3d/tests/model.test.ts os testes do catálogo, do encaixe e da gravação"
Task: "Escrever em modelo3d/tests/parts.test.ts o teste dos limites do desenho"
```

## Parallel Example: User Story 2

```bash
Task: "Escrever em modelo3d/tests/model.test.ts o teste do encosto com a cama"
Task: "Escrever em modelo3d/README.md o parágrafo do Encosto de cama"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir a Phase 1
2. Concluir a Phase 3
3. Validar que o encosto entra na parede com a medida de referência e acompanha as mudanças

### Incremental Delivery

1. Setup
2. User Story 1 → encosto no catálogo e na parede
3. User Story 2 → combinação com a cama testada e explicada no manual
4. Polish → arquivo entregável e conferência no navegador

## Notes

- A User Story 2 não pede código novo: as regras de aviso já existem, e o teste impede que uma mudança futura as quebre
- FR-004 (edição na tela) e a gravação ao recarregar são conferidas em T013
- Paredes, camas, regras, conforto e arranjos prontos não entram nas tarefas
