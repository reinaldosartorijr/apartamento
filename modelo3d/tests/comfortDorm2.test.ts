import { describe, expect, it } from 'vitest';
import { roomAt } from '../src/data/apartment';
import { typeOf } from '../src/data/catalog';
import { DEFAULT_SCENARIO } from '../src/data/climate';
import { OFFICE_ITEMS, OFFICE_SCENARIO } from '../src/data/ideas';
import { analyze } from '../src/comfort/index';
import { input } from './comfortInput';

describe('conforto: quarto e escritório, dormitório 2', { timeout: 60000 }, () => {
  const scenario = { ...DEFAULT_SCENARIO, ...OFFICE_SCENARIO, day: 'quente' as const };
  const bare = OFFICE_ITEMS.filter((i) => roomAt(i.x, i.z)?.id !== 'dorm2' || typeOf(i.type).cat !== 'Conforto térmico');
  const plain = analyze(input({ items: bare, scenario })), full = analyze(input({ items: OFFICE_ITEMS, scenario }));
  const room = (a: typeof full) => a.rooms.find((r) => r.id === 'dorm2')!;
  it('em dia muito quente, o ar portátil tira o dormitório 2 do limite', () => {
    expect(room(plain).over).toBeGreaterThan(0); expect(room(full).over).toBe(0); expect(room(full).peak).toBeLessThan(room(plain).peak - 3);
  });
  it('os dois aparelhos sopram sem obstáculo e as sugestões respeitam as restrições do dono', () => {
    expect(full.findings.filter((f) => /^(jato|alvo)-/.test(f.id)).map((f) => f.title)).toEqual([]);
    for (const f of full.findings) expect(`${f.title} ${f.cause} ${f.tip}`.toLowerCase()).not.toMatch(/condicionado|split|película|externa|parede nova|abrir parede/);
  });
});
