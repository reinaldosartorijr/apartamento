# Implementation Plan: Aspirador robô com torre no catálogo

**Branch**: `feat/add-robot-vacuum-catalog` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

**Note**: Este modelo é preenchido pelo comando `/speckit-plan`; a definição dele descreve o fluxo de execução.

## Summary

O catálogo ganha um **Aspirador robô** no grupo **Cozinha e serviço**: torre com o robô encaixado, de piso, com 35 × 50 × 50 cm. O encaixe na parede, os avisos, a edição, a gravação e o bloqueio da caminhada já existem para os móveis de piso e valem para ele sem mudança. O trabalho é um tipo novo no catálogo, um desenho, os testes e uma nota no manual, só com acréscimos.

## Technical Context

**Language/Version**: TypeScript, alvo do `modelo3d` (Node.js 22.12+ ou 24)

**Primary Dependencies**: Three.js, Vite; sem arcabouço de interface

**Storage**: o tipo novo passa a ser aceito nos arranjos salvos e exportados, como os demais. Nenhum campo novo de item.

**Testing**: Vitest, sem navegador. Regras e catálogo em `model.test.ts`; limites do desenho em `parts.test.ts`.

**Target Platform**: navegador com WebGL 2, arquivo único `apartamento-3d.html`

**Project Type**: aplicação web local, Three.js + TypeScript + Vite

**Performance Goals**: colocar, arrastar e redimensionar o aspirador com resposta imediata, como os outros móveis de piso

**Constraints**: tudo local; textos em português do Brasil; medidas em `modelo3d/src/data/`; identificador `aspirador-robo` estável; sem mudança em outros itens, regras, materiais, conforto ou arranjos prontos

**Scale/Scope**: um tipo no catálogo, um desenho sem peças que abrem e um parágrafo no manual do modelo

## Constitution Check

*GATE: DEVE passar antes da pesquisa da Phase 0. Conferir de novo depois do desenho da Phase 1.*

| Princípio | Avaliação |
|---|---|
| I. Apartamento real | O aspirador não existe hoje no apartamento e não entra no arranjo atual. O manual diz que a medida é de referência. |
| II. Restrições do imóvel e do dono | Não edita paredes e não oferece ar-condicionado, película nem persiana externa. |
| III. Tudo local | Sem rede, medição de uso, CDN ou arquivo de modelo 3D. |
| IV. Dados, regras e cena | Medidas e cor ficam no catálogo. O desenho deriva delas. As regras puras não mudam. O identificador `aspirador-robo` não será renomeado, e os existentes não mudam. |
| V. Testes e arquivo entregável | Testes do catálogo, do espaço ocupado, da gravação e do desenho. `check` e `build` atualizam `apartamento-3d.html`. |
| VI. Linguagem do dono | A nota entra no README do modelo, não no README da raiz. |
| VII. Idioma dos documentos do Spec Kit | Documentos em português do Brasil, com Dado / Quando / Então e DEVE / NÃO DEVE. Títulos, rótulos fixos e códigos permanecem em inglês. |

Nenhuma violação. O gate passa.

## Project Structure

### Documentation (this feature)

```text
specs/004-add-robot-vacuum/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/
│   └── requirements.md
├── contracts/
│   └── aspirador-robo.md
└── tasks.md
```

### Source Code (repository root)

```text
modelo3d/
├── src/
│   ├── data/catalog.ts       # tipo aspirador-robo
│   └── scene/furniture.ts    # desenho da torre com o robô
├── tests/
│   ├── model.test.ts         # catálogo, espaço ocupado, arranjos e gravação
│   └── parts.test.ts         # desenho dentro das medidas
├── README.md                 # nota de medida, tomada e espaço à frente
└── apartamento-3d.html       # gerado pelo build
```

**Structure Decision**: seguir o fluxo já descrito para móvel novo: tipo em `catalog.ts`, desenho em `furniture.ts` com a mesma chave, testes e manual do modelo. `rules.ts`, `app.ts`, `materials.ts`, `climate.ts`, `currentLayout.ts` e `ideas.ts` não mudam.

## Pontos exatos de acréscimo

| Arquivo | Onde | O quê |
|---|---|---|
| `modelo3d/src/data/catalog.ts` | logo depois da linha de `'prateleira'`, no bloco **Cozinha e serviço** | um comentário e a linha de `data-model.md` |
| `modelo3d/src/scene/furniture.ts` | dentro de `const B`, logo depois da linha de `prateleira` | um comentário e o desenho `'aspirador-robo'` |

Nenhuma outra linha desses dois arquivos muda. Eles NÃO DEVEM ser reescritos, reformatados nem reordenados: use edição pontual, nunca a gravação do arquivo inteiro.

## Ordem de trabalho

1. Confirmar que testes e tipos passam antes de mexer.
2. Escrever os testes e ver que falham por faltar o tipo.
3. Acrescentar o tipo e o desenho da rampa com a torre. A verificação de tipos exige um desenho para cada tipo, então os dois entram juntos. Depois, escrever os testes do robô e completar o desenho.
4. Conferir que os dois arquivos só ganharam linhas.
5. Escrever a nota no README do modelo.
6. Rodar todos os testes, `check` e `build`, e conferir no navegador pelo [quickstart.md](./quickstart.md).

## Cobertura dos requisitos

| Requisito | Onde se resolve | Como se confere |
|---|---|---|
| FR-001, FR-002 | `catalog.ts` | teste do catálogo |
| FR-003 | edição que já existe | conferência no navegador |
| FR-004 | regras que já existem | testes de parede, sobreposição, porta e caminhada |
| FR-005 | `furniture.ts` | teste das peças do desenho e conferência no navegador |
| FR-006 | `furniture.ts` | teste dos limites do desenho |
| FR-007 | gravação que já existe | teste de exportar e importar; recarregar no navegador |
| FR-008 | nada a mudar | teste do arranjo atual e das ideias prontas |
| FR-009 | nada a mudar | teste de que o tipo não está nas tabelas de conforto |
| FR-010 | só acréscimos | `git diff --numstat main` sem linhas removidas, e todos os testes que já existiam |
| FR-011 | README do modelo | leitura |
| FR-012 | todos os textos | revisão |
| FR-013 | `model.test.ts` e `parts.test.ts` | os testes acima |

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

Nenhuma violação a justificar.

## Constitution Check (após o desenho)

O desenho em `research.md`, `data-model.md` e `contracts/aspirador-robo.md` mantém as medidas no catálogo, as regras puras e os materiais sem mudança, o conforto sem constantes novas e os textos em português. O gate continua passando.
