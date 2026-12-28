# Implementation Plan: Encosto de cama de parede no catálogo

**Branch**: `feat/encosto-cama-parede` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

**Note**: Este modelo é preenchido pelo comando `/speckit-plan`; a definição dele descreve o fluxo de execução.

## Summary

O catálogo ganha um **Encosto de cama** no grupo **Quarto**: painel estofado de parede, com 140 × 6 × 60 cm e base a 60 cm do piso. O encaixe na parede, os avisos, a edição e a gravação já existem para os itens de parede e valem para ele sem mudança. O trabalho é um tipo novo no catálogo, um desenho, os testes e uma nota no manual.

## Technical Context

**Language/Version**: TypeScript, alvo do `modelo3d` (Node.js 22.12+ ou 24)

**Primary Dependencies**: Three.js, Vite; sem arcabouço de interface

**Storage**: o tipo novo passa a ser aceito nos arranjos salvos e exportados, como os demais. Nenhum campo novo de item.

**Testing**: Vitest, sem navegador. Regras e catálogo em `model.test.ts`; limites do desenho em `parts.test.ts`.

**Target Platform**: navegador com WebGL 2, arquivo único `apartamento-3d.html`

**Project Type**: aplicação web local, Three.js + TypeScript + Vite

**Performance Goals**: colocar, arrastar e redimensionar o encosto com resposta imediata, como os outros itens de parede

**Constraints**: tudo local; textos em português do Brasil; medidas em `modelo3d/src/data/`; identificador `encosto-cama` estável; sem mudança em paredes, camas, regras de encaixe, conforto ou arranjos prontos

**Scale/Scope**: um tipo no catálogo, um desenho sem peças que abrem e um parágrafo no manual do modelo

## Constitution Check

*GATE: DEVE passar antes da pesquisa da Phase 0. Conferir de novo depois do desenho da Phase 1.*

| Princípio | Avaliação |
|---|---|
| I. Apartamento real | O encosto não existe hoje no apartamento e não entra no arranjo atual. O manual diz que a medida é de referência. |
| II. Restrições do imóvel e do dono | Não edita paredes e não oferece ar-condicionado, película nem persiana externa. |
| III. Tudo local | Sem rede, medição de uso ou CDN. O tecido é uma cor lisa, sem imagem nova. |
| IV. Dados, regras e cena | Medidas, distância do piso e cor ficam no catálogo. O desenho deriva delas. As regras puras não mudam. O identificador `encosto-cama` não será renomeado. |
| V. Testes e arquivo entregável | Testes do catálogo, do encaixe, da combinação com a cama e do desenho. `check` e `build` atualizam `apartamento-3d.html`. |
| VI. Linguagem do dono | A nota entra no README do modelo, não no README da raiz. |
| VII. Idioma dos documentos do Spec Kit | Documentos em português do Brasil, com DEVE / NÃO DEVE. Títulos, rótulos fixos e códigos permanecem em inglês. |

Nenhuma violação. O gate passa.

## Project Structure

### Documentation (this feature)

```text
specs/003-encosto-cama/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/
│   └── requirements.md
├── contracts/
│   └── encosto-cama.md
└── tasks.md              # criado depois, por /speckit-tasks
```

### Source Code (repository root)

```text
modelo3d/
├── src/
│   ├── data/catalog.ts       # tipo encosto-cama
│   └── scene/furniture.ts    # desenho do painel estofado
├── tests/
│   ├── model.test.ts         # catálogo, encaixe, cama, arranjos e gravação
│   └── parts.test.ts         # desenho dentro das medidas
├── README.md                 # nota de medida e de combinação com a cama
└── apartamento-3d.html       # gerado pelo build
```

**Structure Decision**: seguir o fluxo já descrito para móvel novo: tipo em `catalog.ts`, desenho em `furniture.ts` com a mesma chave, testes e manual do modelo. `rules.ts`, `app.ts`, `climate.ts`, `currentLayout.ts` e `ideas.ts` não mudam.

## Ordem de trabalho

1. Escrever os testes do catálogo, do encaixe e da combinação com a cama, e ver que falham.
2. Acrescentar o tipo em `catalog.ts` e o desenho em `furniture.ts`. O desenho é obrigatório para cada tipo, então os dois entram juntos.
3. Acrescentar o teste dos limites do desenho, com a medida de referência e com medidas extremas.
4. Escrever a nota no README do modelo.
5. Rodar todos os testes, `check` e `build`, e conferir no navegador pelo [quickstart.md](./quickstart.md).

## Cobertura dos requisitos

| Requisito | Onde se resolve | Como se confere |
|---|---|---|
| FR-001, FR-003 | `catalog.ts` | teste do catálogo |
| FR-002 | encaixe de parede que já existe | teste nas quatro paredes de cada quarto |
| FR-004 | edição que já existe | conferência no navegador |
| FR-005, FR-006 | avisos que já existem | teste com a cama a 60 cm, a 115 cm e afastada; teste na porta do dormitório 2 |
| FR-007 | `furniture.ts` | teste dos limites do desenho e conferência no navegador |
| FR-008 | gravação que já existe | teste de exportar e importar; recarregar no navegador |
| FR-009 | nada a mudar | teste do arranjo atual e das ideias prontas |
| FR-010 | nada a mudar | teste de que o tipo não está nas tabelas de calor, vento e sombra |
| FR-011 | README do modelo | leitura |
| FR-012 | todos os textos | revisão |
| FR-013 | `model.test.ts` | os testes acima |

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Nenhuma violação a justificar.

## Constitution Check (após o desenho)

O desenho em `research.md`, `data-model.md` e `contracts/encosto-cama.md` mantém as medidas no catálogo, as regras puras sem mudança, o conforto sem constantes novas e os textos em português. O gate continua passando.
