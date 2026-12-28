# Catalog API Contract (Conceptual)

## Adding New Item

To add the robot vacuum to the runtime catalog, the following structure must be added to `modelo3d/src/data/catalog.ts`:

```typescript
'robot-vacuum': t('Aspirador Robô', 'Cozinha e serviço', 0.35, 0.35, 0.095, '#ffffff', 'piso'),
```

### Validation Rules
- `cat` must be one of the values in `Category`.
- `mount` must be one of the values in `Mount`.
- `w`, `d`, `h` must be positive numbers.
