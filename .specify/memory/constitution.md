# Apartamento Constitution

## Core Principles

### I. Apartamento real
The model represents the owner's real 42 m² apartment. Wall, room, electrical and
plumbing positions MUST come from the floor plan in `Planta/`. Furniture positions
and finishes come from the reference video, which is git-ignored and may be missing.
Values that have not been measured on site MUST stay marked as estimates until the
owner confirms them. Tests MUST keep rooms within 3 cm of the plan.

### II. Restrições do imóvel e do dono
Walls MUST NOT be opened, removed or otherwise edited. The project MUST NOT offer
fixed or split air conditioning, window film or external blinds. The only cooling
units allowed are the portable ones the owner asked for: `ar-portatil` with
`duto-janela` or `duto-janela-direita`, and `ar-portatil-12` with
`duto-area-servico` or `duto-porta-terraco`. The service-area duct MUST NOT cover
the fixed gas grille. Ceiling fans are allowed. The whole floor is ceramic.
Advice text, including conversation that is not a code change, MUST follow the
same constraints.

### III. Tudo local
The app MUST run in the browser with no backend. It MUST NOT add network calls,
analytics or CDN assets. The plan PDF and the reference video MUST NOT be bundled
into the deliverable. Uploaded wallpapers stay in the browser; import MUST accept
only `data:` images so a layout file cannot trigger a network request.

### IV. Dados, regras e cena
Every measurement MUST live in `modelo3d/src/data/`. Geometry, collisions, comfort
analysis and tests MUST derive from that data. A dimension is fixed in the data,
never by special-casing scene code. Rules that do not need the scene MUST stay
pure. Item type ids stored in saved layouts and exported files MUST NOT be
renamed or removed.

### V. Testes e arquivo entregável
A change under `modelo3d/src/` is not done until `npm --prefix modelo3d test` and
`npm --prefix modelo3d run check` pass, and `npm --prefix modelo3d run build`
refreshes `apartamento-3d.html`. UI text, comments and test names MUST stay in
Brazilian Portuguese. `CURRENT_ITEMS` MUST stay free of warnings and MUST leave
every room reachable on foot from the entrance.

### VI. Linguagem do dono
The two READMEs MUST stay in Brazilian Portuguese and written for the owner. The
root README is the overview. Controls and the checklist of measurements still to
confirm belong in `modelo3d/README.md` and MUST NOT be repeated in the root file.

## Restrições do produto

The app is Three.js, TypeScript and Vite, with no UI framework. Coordinates are
metres: origin at the inner corner of the laundry area, `+x` right, `+z` down on
the plan, `y` up, façade toward `-z`. Hidden geometry MUST keep casting shadows.
Comfort constants MUST change only for a physical reason or a measurement, never
to match an expected room ranking. New `Item` fields MUST be optional and listed
in `importLayout`, or older saved layouts are rejected.

## Fluxo de desenvolvimento

Behavior changes follow Spec Kit: `/speckit-specify`, `/speckit-plan`,
`/speckit-tasks`, `/speckit-implement` and `/speckit-converge`. Use
`/speckit-clarify`, `/speckit-checklist` and `/speckit-analyze` when the change
is ambiguous or crosses several parts of the model. Do not write a retroactive
specification of the whole existing apartment; the next spec describes the
bounded change.

No change is made directly on `main`. Work starts from an updated `main` on a
`feat/` or `fix/` branch. Each request ends with a pull request against `main`.
The commit and the push are part of finishing that request.

## Governance

This constitution supersedes conflicting informal practice. `CLAUDE.md` and
`modelo3d/CLAUDE.md` remain the runtime guidance for architecture and commands,
and MUST stay consistent with these principles. A pull request MUST be checked
against the owner constraints, the local-only rule, the tests and the rebuilt
`apartamento-3d.html` when source changed.

Amendments are made by editing this file in a pull request, with the version and
`Last Amended` date updated. Versioning follows semantic rules: MAJOR for a
removed or redefined principle, MINOR for a new or materially expanded principle,
PATCH for wording that does not change the rule.

**Version**: 1.0.0 | **Ratified**: 2026-12-27 | **Last Amended**: 2026-12-27
