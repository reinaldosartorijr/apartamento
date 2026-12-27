# Implementation Plan: Cofre no catálogo

**Branch**: `feat/cofre-catalogo` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

**Note**: Este modelo é preenchido pelo comando `/speckit-plan`; a definição dele descreve o fluxo de execução.

## Summary

O catálogo ganha um **Cofre** no grupo **Quarto**: móvel de piso, 40 × 35 × 40 cm, cor escura de metal, com uma porta que abre. A medida fica no catálogo; o desenho deriva dela. O cofre não entra no arranjo atual nem nas ideias prontas, e não altera o conforto térmico.

## Technical Context

**Language/Version**: TypeScript, alvo do `modelo3d` (Node.js 22.12+ ou 24)

**Primary Dependencies**: Three.js, Vite; sem arcabouço de interface

**Storage**: o tipo novo passa a ser aceito nos arranjos salvos e exportados, como os demais. O estado da porta não é gravado.

**Testing**: Vitest, sem navegador. Medida e categoria no catálogo; porta no teste das peças que abrem.

**Target Platform**: navegador com WebGL 2, arquivo único `apartamento-3d.html`

**Project Type**: aplicação web local, Three.js + TypeScript + Vite

**Performance Goals**: colocar o cofre e abrir a porta no quadro seguinte, bem abaixo de 1 segundo

**Constraints**: tudo local; textos em português do Brasil; medidas em `modelo3d/src/data/`; identificador `cofre` estável; sem mudança de paredes, conforto ou arranjos prontos

**Scale/Scope**: um tipo no catálogo, um desenho com porta e a nota de medida de referência no manual do modelo

## Constitution Check

*GATE: DEVE passar antes da pesquisa da Phase 0. Conferir de novo depois do desenho da Phase 1.*

| Princípio | Avaliação |
|---|---|
| I. Apartamento real | O cofre não existe hoje no apartamento e não entra no arranjo atual. A medida fica marcada como referência no manual. |
| II. Restrições do imóvel e do dono | Não oferece ar-condicionado, película nem persiana externa, e não edita paredes. |
| III. Tudo local | Sem rede, medição de uso ou CDN. |
| IV. Dados, regras e cena | Largura, profundidade, altura e cor ficam no catálogo. O desenho usa essas medidas. O identificador `cofre` não será renomeado. |
| V. Testes e arquivo entregável | Testes da medida e da porta; `check` e `build` atualizam `apartamento-3d.html`. Textos em português. |
| VI. Linguagem do dono | A nota de medida de referência entra no README do modelo, não no README da raiz. |
| VII. Idioma dos documentos do Spec Kit | Especificação, plano, tarefas e checklist estão em português do Brasil, com Dado / Quando / Então e DEVE / NÃO DEVE. Títulos, rótulos fixos e códigos permanecem em inglês. |

Nenhuma violação. O gate passa.

## Project Structure

### Documentation (this feature)

```text
specs/002-cofre-catalogo/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── cofre-catalogo.md
└── tasks.md
```

### Source Code (repository root)

```text
modelo3d/
├── src/
│   ├── data/catalog.ts       # tipo cofre
│   └── scene/furniture.ts    # desenho do cofre, com porta
├── tests/
│   ├── model.test.ts         # medida e grupo Quarto
│   └── parts.test.ts         # porta que abre
├── README.md
└── apartamento-3d.html
```

**Structure Decision**: seguir o fluxo já descrito para móvel novo: tipo em `catalog.ts`, desenho em `furniture.ts` com a mesma chave, testes e manual do modelo.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Nenhuma violação a justificar.

## Constitution Check (após o desenho)

O desenho em `research.md`, `data-model.md` e `contracts/cofre-catalogo.md` mantém a medida no catálogo, o desenho derivado dela, a porta fora do arranjo salvo e os textos em português. O gate continua passando.
