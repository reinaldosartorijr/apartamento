# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Interactive 3D model of a real 42 m² apartment, used to try out furniture and thermal-comfort changes. Two views: Sims-like from above, and first-person walking. Three.js + TypeScript + Vite, no framework, no backend. UI text, comments and test names are in Brazilian Portuguese; keep it that way. Project principles are in `../.specify/memory/constitution.md`.

## Commands

Run from `modelo3d/`; the git root is its parent folder.

```bash
npm install                              # first time, or in a fresh clone/worktree
npm run dev                              # dev server
npm test                                 # all tests (Vitest, no browser needed)
npx vitest run -t "TV apoia no rack"     # single test by name
npm run check                            # type-check (there is no linter)
npm run build                            # type-check + single-file build
```

`npm run build` also writes `apartamento-3d.html`, the self-contained file the user opens with a double click. It is the deliverable: rebuild it after any change in `src/`.

`../.claude/launch.json` has a preview config, `apartamento-3d`, on port 5199. In dev mode only, `window.app` exposes the `App` instance for inspection.

## Constraints from the owner

- Never offer fixed or split air conditioning, window film or external blinds: the first cannot be installed, the condominium forbids the others. A test enforces this on the catalogue. The one exception, asked for by the owner, is the portable unit (`ar-portatil`) with its window duct (`duto-janela`, or `duto-janela-direita` when the unit stands right of the window), and its 12,000 BTU/h version for the living area (`ar-portatil-12`, with `duto-area-servico` or `duto-porta-terraco`; the first must never cover the fixed grille, which vents the gas); advice text still never suggests air conditioning. Ceiling fans are allowed, and the bedroom windows already have built-in roller shutters.
- The whole floor is ceramic; `finish: 'madeira'` is only the look.
- Walls are not editable: the floor plan forbids opening or removing them.
- Everything runs locally. Do not add network calls, analytics or CDN assets, and do not bundle the video or the plan from `../Planta`. Coordinates in `site.ts` are rounded on purpose.

## Coordinates

Metres. The origin is the inner corner of the laundry area (A.S.); +x goes right and +z goes down on the plan, y is up. The façade (terrace and all windows) faces **-z**. Items are positioned by the centre of their base; `rot` is in degrees and 0 means the front faces +z. `SITE.facadeAzimuth` links this frame to true north for the sun.

## Architecture

Data → pure rules → scene. `src/data/` holds every measurement, and geometry, collisions and tests all derive from it. Fix a dimension there, never in scene code.

- `src/editor/rules.ts` is pure and does not depend on the scene: overlap, wall snapping, door clearance, warnings, and the solids used for walking. `doorGeometry` and `chaiseParts` are also used by the scene, so what is drawn and what collides stay in agreement. A swing door's leaf is the wall opening minus `JAMB` on each side, as measured on the plan, and `blocksDoor` tests the whole swept sector, tip included; a bed in bedroom 2 clears the door by only centimetres, so do not loosen either. An item whose real outline is not its bounding rectangle (the L-shaped sofa) needs a case in `footprint`.
- `src/editor/store.ts` holds the layouts. Item arrays are immutable: change them through `commit`/`patch`/`add`/`remove`, which record undo, save to `localStorage` and notify. `App.sync` then diffs items and rebuilds only the meshes whose type, size or colour changed.
- `src/app.ts` owns renderer, cameras, sun, modes and pointer editing. `src/ui/ui.ts` builds the DOM and calls into `App` and `Store`; `App` reports back through `onSun`, `onMode`, `onTip` and `onFrame`.
- `src/scene/house.ts` builds the shell from the data. Each wall has a full and a lowered version.

- `src/comfort/` is the thermal analysis, pure like `rules.ts`: `grid.ts` (10 cm plan grid; obstruction is tested on the *face* between cells so 9 cm walls do not leak), `airflow.ts` (pressure solve for wind, single-sided exchange, fans and the bathroom exhaust, kept separate and summed; `spill` carries ceiling-fan air through open doorways), `heat.ts` (air and mass temperature), `diagnose.ts` (pockets, bottlenecks, advice) and `index.ts` (`analyze`). Inputs such as weather, wattages and fan jets live in `src/data/climate.ts` and are all estimates. `src/modes/comfort.ts` compares the inputs every frame, waits for drags to end and runs `worker.ts` (inlined by Vite, so the single file still works); `src/scene/comfort.ts` draws and `src/ui/comfort.ts` is the panel.
- **Wall finishes:** `src/data/finishes.ts` (catalogue, types, `readWalls` validation), `src/editor/faces.ts` (pure: indoor wall faces derived from `WALLS` and `ROOMS`, openings removed, click lookup), `src/scene/finishes.ts` (textures, relief, mouldings), `src/ui/walls.ts` (panel). `House.setFinishes` diffs faces and rebuilds only the changed ones, 8 mm in front of the wall: above `CLADDINGS` (4 mm), below door frames (12 mm). They are visual only: no effect on comfort or collisions. The terrace is excluded because it is façade.

Behaviour that is easy to break:

- **Hidden geometry must keep casting shadows.** The view from above hides walls and ceiling, but sun patches on the floor must stay true. Use `setGhost` (swaps in a material that draws nothing but still casts a shadow), not `visible = false`. Picking ignores ghosted meshes through `userData.real`.
- **Shadows are not updated automatically** (`shadowMap.autoUpdate = false`). Call `app.dirty()` after moving anything that casts one.
- **Materials are shared and cached** in `materials.ts`. `disposeItem` frees geometries only; do not mutate or dispose a material obtained from `mat()`.
- **Saved layouts override the data.** Once anything is saved, "Atual" is loaded from `localStorage` (key `apartamento-3d:layouts`), so edits to `currentLayout.ts` only show after Layout > Restaurar móveis originais. The dev server and the built file have separate storage.
- **Face ids and finish ids are saved in layouts.** A face id is `wall:side:room`, so renaming a wall or room, or removing a finish, drops the owner's choices. `Store.walls` is immutable like `items`; change it through `setFace`/`setRoom`/`resetWalls`.
- **Uploaded wallpapers live in IndexedDB** (`src/editor/images.ts`), never in `localStorage`, and load after the first `sync`. Exported files embed the ones in use. Import accepts only `data:` images, so a layout file cannot trigger a network request.
- **New `Item` fields are dropped on reload unless listed in `importLayout`.** `Store` passes saved layouts through `importLayout` (`src/editor/layoutFile.ts`), which validates and copies only known fields. Make new fields optional, or layouts saved before the change are rejected.

- **The comfort grid needs its empty border rows** (`Z0`, `NZ`): the solvers read neighbours without bounds checks.
- **Shutter position comes only from the scenario** (`shuttersAt(scenario.shutters, hour)`): `App.frame` sets the 3D target and the thermal analysis reads the same function. Do not set `house.shutters` targets elsewhere.
- **User-typed temperature counts only for today.** `tempFor` (`climate.ts`) is the single rule; `Comfort.scenarioFor` applies it and must return a stable object, because inputs are compared by identity every frame.
- **Windows and the terrace door have two states.** In `House.doors`, `plan` is how far the scenario opens them at this hour (always 1 while Comfort is off, so only clicks count) and `open` is false only after a click; the leaf goes to `open ? plan : 0`. The analysis receives `open` through `doors` and the plan through the scenario (`openIn` treats a window missing from `doors` as open). The scenario has one plan per `OpeningGroup` (`quartos`, `cozinha`, `terraco`), set in `Opening.group`. Change it through `App.setWindowPlan`, which also releases the clicked ones of that group.
- **Saved scenarios go through `readScenario`** (`src/comfort/scenario.ts`), which converts older shapes: plans removed from the list and the single plan that used to cover every opening. Do not reuse a removed plan id with another meaning.
- **The side panel follows the header's width** from 1300 px up, through the `--side` variable set in `ui.ts`. `App.setSide` receives the result, and the view from above is centred and zoomed for the free area beside it.
- **Do not tune comfort constants to match an expected room ranking.** Change them only for a physical reason or a measurement. Advice text must respect the owner's constraints; a test checks it.

## Adding furniture

1. Add the type to `CATALOG` in `src/data/catalog.ts`. `mount` drives snapping: `parede` items turn to face away from the nearest wall, `teto` items go only to existing light points, `apoio` items sit on `table` items and move with them. `soft` items (rugs, curtains) never collide.
2. Add a builder under the same key in `B` in `src/scene/furniture.ts`: origin at the centre of the base, front at +z, sized from the item's `w`/`d`/`h`. Catalogue thumbnails use the same builder.

   Cabinets and drawers open: build the case with `k.body` (hollow) and put each front, with its handle, in the kit returned by `k.door`, `k.drawer` or `k.move`; `k.fronts` already does it. `src/scene/parts.ts` animates them. The open state lives in `App`, not in `Item`, so it is never saved, and it has no collision.

3. If it heats the room, moves air, shades a window or lets air pass under it, add it to `HEAT`, `COOLERS`, `JETS`, `SHADES` or `AIR_BLOCK` in `src/data/climate.ts`. `COOLERS` is for units with a thermostat and an exhaust duct: `advance` scales their power to hold the room at `set`, and `exhaustFlow` takes the duct air out of the house.

Type ids are stored in saved layouts and exported files, and import rejects unknown ones, so do not rename or remove them.

## Measured and estimated values

Furniture positions and finishes come from a video in `../Planta` that is git-ignored, so it exists only on the owner's machine. Wall and room dimensions come from the plan, and tests hold rooms to within 3 cm of it. These are estimates until the owner measures them: ceiling height (`CEILING`, 2.50 m), window heights and sills, outlet heights, façade azimuth, and every item with `estimated: true`. The README has the checklist.

Changing `CEILING` moves ceiling fans too, and one test expects the 2.20 m blade height that results from 2.50 m; update it along with the constant.

`CURRENT_ITEMS` must stay free of warnings and leave every room reachable on foot from the entrance; tests check both.
