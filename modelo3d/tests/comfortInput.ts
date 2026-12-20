/** Entradas comuns aos testes de conforto. */
import { CATALOG, typeOf } from '../src/data/catalog';
import type { OpeningGroup } from '../src/data/apartment';
import { DEFAULT_SCENARIO, eachOpening, type OpeningPlan, type Scenario } from '../src/data/climate';
import { CURRENT_ITEMS, type Item } from '../src/data/currentLayout';
import type { ComfortInput } from '../src/comfort/index';

export const make = (type: keyof typeof CATALOG, x: number, z: number, e: Partial<Item> = {}): Item => {
  const t = typeOf(type);
  return { id: `t-${type}-${x}`, type, x, z, y: t.y ?? 0, rot: 0, w: t.w, d: t.d, h: t.h, color: t.color, ...e };
};
export const doors = { 'porta-terraco': true, 'porta-dorm1': true, 'porta-dorm2': true, 'porta-banho': true, 'porta-entrada': false };
export const input = (e: Partial<ComfortInput> = {}): ComfortInput => ({ items: CURRENT_ITEMS, doors, date: { y: 2026, m: 12, d: 21 }, facade: 140, scenario: DEFAULT_SCENARIO, ...e });
/** Cenário padrão com mudanças em alguns grupos de aberturas. */
export const withOpenings = (p: Partial<Record<OpeningGroup, Partial<OpeningPlan>>>): Scenario => ({ ...DEFAULT_SCENARIO, openings: eachOpening((g) => ({ ...DEFAULT_SCENARIO.openings[g], ...p[g] })) });
export const allWindows = (p: Partial<OpeningPlan>) => withOpenings({ quartos: p, cozinha: p, terraco: p });
