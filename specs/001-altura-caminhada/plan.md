# Implementation Plan: Altura na caminhada

**Branch**: `feat/altura-caminhada` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

**Note**: Este modelo é preenchido pelo comando `/speckit-plan`; a definição dele descreve o fluxo de execução.

## Summary

Na visão **Caminhar**, a pessoa pode informar a própria altura. Sem valor, a câmera continua a 1,65 m. Com valor válido, a câmera fica na altura dos olhos dessa pessoa (altura informada menos 12 cm). A regra é pura e mora junto das medidas; a interface só lê o campo, grava a preferência e aplica a altura na caminhada.

## Technical Context

**Language/Version**: TypeScript, alvo do `modelo3d` (Node.js 22.12+ ou 24)

**Primary Dependencies**: Three.js, Vite; sem arcabouço de interface

**Storage**: armazenamento local do navegador, no mesmo padrão da direção da fachada. Não entra no arranjo exportado.

**Testing**: Vitest, sem navegador. A regra de altura é testada como função pura; a câmera da caminhada é conferida depois de `Walk.update`.

**Target Platform**: navegador com WebGL 2, arquivo único `apartamento-3d.html`

**Project Type**: aplicação web local, Three.js + TypeScript + Vite

**Performance Goals**: a troca de altura aparece no quadro seguinte, bem abaixo de 1 segundo

**Constraints**: tudo local; textos em português do Brasil; medidas em `modelo3d/src/data/`; olhos sempre abaixo do forro do banho (2,24 m); vista do alto inalterada

**Scale/Scope**: um campo na visão **Caminhar**, uma preferência gravada e a altura da câmera em primeira pessoa

## Constitution Check

*GATE: DEVE passar antes da pesquisa da Phase 0. Conferir de novo depois do desenho da Phase 1.*

| Princípio | Avaliação |
|---|---|
| I. Apartamento real | A altura é da pessoa, não uma cota do imóvel. Paredes, pé-direito e forro não mudam. |
| II. Restrições do imóvel e do dono | Não oferece ar-condicionado, película nem persiana externa, e não edita paredes. |
| III. Tudo local | Só armazenamento local do navegador. Sem rede, medição de uso ou CDN. |
| IV. Dados, regras e cena | Intervalo, recuo dos olhos e perspectiva padrão ficam em `src/data/`. A conversão é pura. A cena só posiciona a câmera. |
| V. Testes e arquivo entregável | Testes da regra e da câmera; `check` e `build` atualizam `apartamento-3d.html`. Textos em português. |
| VI. Linguagem do dono | O controle entra no README do modelo, não no README da raiz. |
| VII. Idioma dos documentos do Spec Kit | Especificação, plano, tarefas e checklist estão em português do Brasil, com Dado / Quando / Então e DEVE / NÃO DEVE. Títulos, rótulos fixos e códigos permanecem em inglês. |

Nenhuma violação. O gate passa.

## Project Structure

### Documentation (this feature)

```text
specs/001-altura-caminhada/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── altura-caminhada.md
└── tasks.md
```

### Source Code (repository root)

```text
modelo3d/
├── src/
│   ├── data/walker.ts          # intervalo, padrão e conversão altura → olhos
│   ├── modes/walk.ts           # câmera usa walk.eye
│   ├── app.ts                  # aplica a altura informada
│   └── ui/
│       ├── ui.ts               # campo na visão Caminhar; remove o ajuste antigo
│       └── style.css           # campo visível só em Caminhar
├── tests/walkHeight.test.ts
├── README.md
└── apartamento-3d.html
```

**Structure Decision**: seguir a arquitetura existente de `modelo3d`: medida em `data/`, regra pura, câmera em `modes/walk.ts`, campo em `ui/ui.ts`.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Nenhuma violação a justificar.

## Constitution Check (após o desenho)

O desenho em `research.md`, `data-model.md` e `contracts/altura-caminhada.md` mantém as medidas em `src/data/`, a regra pura, a gravação só no navegador e os textos em português. O gate continua passando.
