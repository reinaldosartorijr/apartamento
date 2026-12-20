import { describe, expect, it } from 'vitest';
import { DEFAULT_SCENARIO, type Scenario } from '../src/data/climate';
import { COOL_ITEMS, COOL_SCENARIO } from '../src/data/ideas';
import { analyze } from '../src/comfort/index';
import { input } from './comfortInput';

const mean = (t: number[]) => t.reduce((a, b) => a + b, 0) / t.length;
const cool = (s: Scenario): Scenario => ({ ...s, ...COOL_SCENARIO });

describe('conforto: ideia mais fresca', { timeout: 60000 }, () => {
  const hot: Scenario = { ...DEFAULT_SCENARIO, day: 'quente' };
  const pairs = [
    [analyze(input()), analyze(input({ items: COOL_ITEMS, scenario: cool(DEFAULT_SCENARIO) }))],
    [analyze(input({ scenario: hot })), analyze(input({ items: COOL_ITEMS, scenario: cool(hot) }))],
  ];
  it('todo cômodo fica mais fresco que hoje, no dia típico e no muito quente de verão', () => {
    for (const [base, idea] of pairs) for (const r of base.rooms) {
      const q = idea.rooms.find((x) => x.id === r.id)!;
      expect(mean(q.temps), r.id).toBeLessThan(mean(r.temps)); expect(q.peak, r.id).toBeLessThan(r.peak);
    }
  });
  it('o plano só mexe no que o dono controla: dia, vento e temperatura ficam', () => {
    const s = cool(hot);
    expect([s.day, s.wind, s.from, s.temp]).toEqual([hot.day, hot.wind, hot.from, hot.temp]);
  });
  it('sugestões continuam respeitando as restrições do dono', () => {
    for (const [, a] of pairs) for (const f of a.findings) expect(`${f.title} ${f.cause} ${f.tip}`.toLowerCase()).not.toMatch(/condicionado|split|película|externa|parede nova|abrir parede/);
  });
});
