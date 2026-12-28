# Data Model: Robot Vacuum

## Entities

### Robot Vacuum (Asset)
- **Type**: ItemType
- **Attributes**:
  - `label`: "Aspirador Robô"
  - `cat`: "Cozinha e serviço"
  - `w`: 0.35
  - `d`: 0.35
  - `h`: 0.095
  - `color`: "#ffffff"
  - `mount`: "piso"
  - `soft`: false (solid object)

## Relationships
- Belongs to `Catalog Category: Cozinha e serviço`.
- Positioned on the floor (`piso`).
