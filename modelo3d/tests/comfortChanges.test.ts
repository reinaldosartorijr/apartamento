import { describe, expect, it } from 'vitest';
import { DEFAULT_SCENARIO } from '../src/data/climate';
import { analyze } from '../src/comfort/index';
import { input } from './comfortInput';

// Arquivo à parte para rodar em paralelo com os demais cenários.
describe('conforto: efeito de cada mudança', { timeout: 60000 }, () => {
  const base = analyze(input());
  it('exaustor ligado alivia o banho', () => {
    const peak = (a: typeof base) => a.rooms.find((r) => r.id === 'banho')!.peak;
    expect(peak(analyze(input({ scenario: { ...DEFAULT_SCENARIO, exhaust: true } })))).toBeLessThan(peak(base));
  });
  it('temperatura informada mais alta esquenta todos os cômodos', () => {
    const hot = analyze(input({ scenario: { ...DEFAULT_SCENARIO, temp: { min: 24, max: 36, on: '2026-12-21' } } }));
    expect(Math.max(...hot.steps.map((s) => s.out))).toBeCloseTo(36, 0); hot.rooms.forEach((r, k) => expect(r.peak).toBeGreaterThan(base.rooms[k].peak + 2));
  });
});
