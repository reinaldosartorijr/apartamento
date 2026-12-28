# Quickstart: Robot Vacuum Implementation

## Prerequisites
- Access to `modelo3d/src/data/catalog.ts`.
- Ability to run `npm --prefix modelo3d run build` to update the deliverable.

## Implementation Steps

1. **Update Catalog**:
   Edit `modelo3d/src/data/catalog.ts` and add the new entry:
   ```typescript
   'robot-vacuum': t('Aspirador Robô', 'Cozinha e serviço', 0.35, 0.35, 0.095, '#ffffff', 'piso'),
   ```

2. **Create 3D Asset**:
   - Create a new geometry in `modelo3d/src/scene/furniture.ts` or a dedicated file.
   - The geometry should be a low-profile cylinder (diameter 0.35m, height 0.095m).
   - Use a white, slightly glossy material.

3. **Register in Scene**:
   - Add the new builder to the `FURNITURE` (or equivalent) mapping in `modelo3d/src/scene/furniture.ts`.

4. **Verify**:
   - Run `npm --prefix modelo3d run dev`.
   - Navigate to the "Cozinha e serviço" area in the 3D model.
   - Verify the object is present, correctly scaled, and white.

5. **Build**:
   - Run `npm --prefix modelo3d run build` to ensure the `apartamento-3d.html` is updated.
