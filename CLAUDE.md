# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

The owner's real apartment: reference material plus a 3D model used to try out furniture and thermal-comfort changes. All code is in `modelo3d/`; there is no package at the root.

Project principles live in `.specify/memory/constitution.md`. Behavior changes follow Spec Kit (`/speckit-specify`, `/speckit-plan`, `/speckit-tasks`, `/speckit-implement`, `/speckit-converge`). Skills are in `.grok/skills/` and `.claude/skills/`. Do not edit Spec Kit generated skills by hand.

- `modelo3d/`: the app. Its own CLAUDE.md, imported below, has the architecture, conventions and owner constraints. Those constraints (no air conditioning except the portable unit the owner asked for, no window film or external blinds, walls not editable) also apply to advice given in conversation, not only to code.
- `Planta/`: the source floor plan (PDF), which is the reference for every wall, room, electrical and plumbing position. The video beside it is git-ignored and may be missing.
- `.claude/launch.json`: preview config `apartamento-3d`, which starts the dev server from the root on port 5199.

From the root, add `--prefix modelo3d` instead of changing directory:

```bash
npm --prefix modelo3d test
npm --prefix modelo3d test -- -t "TV apoia no rack"   # single test by name
npm --prefix modelo3d run build                       # also refreshes apartamento-3d.html
```

There are two READMEs, both in Brazilian Portuguese and written for the owner: the root one is the overview, and `modelo3d/README.md` has the controls and the list of measurements still to be checked. Keep details in the second and do not repeat them in the first.

## Fluxo de trabalho com Git

- Nunca faça alterações diretamente na branch `main`.
- Antes de editar qualquer arquivo, verifique a branch atual com `git branch --show-current`.
- Se estiver em `main`, atualize-a e crie uma nova branch:
  - `git checkout main && git pull`
  - `git checkout -b <tipo>/<descricao-curta>`
- Use o prefixo `fix/` para correções e `feat/` para novas funcionalidades.
  Exemplo: `fix/calculo-iptu`, `feat/relatorio-mensal`.
- Cada solicitação termina com um pull request contra `main`. O commit e o push fazem parte desse fechamento.

@modelo3d/CLAUDE.md
