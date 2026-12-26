import { describe, expect, it } from 'vitest';
import { COOLERS } from '../src/data/climate';
import { analyze } from '../src/comfort/index';
import { exhaustFlow, intake } from '../src/comfort/airflow';
import { buildGrid, cellAt } from '../src/comfort/grid';
import { allOpen } from '../src/data/climate';
import { CURRENT_ITEMS } from '../src/data/currentLayout';
import { doors, input, make, withOpenings } from './comfortInput';

describe('conforto: ar-condicionado portátil', { timeout: 60000 }, () => {
  const ac = make('ar-portatil', 6.8, 2.1, { rot: 90 }), c = COOLERS['ar-portatil']!, shut = withOpenings({ quartos: { plan: 'horario', from: c.to, to: c.from } });
  const closed = { ...doors, 'porta-dorm1': false };
  const day = (items = CURRENT_ITEMS, d = closed, scenario = shut) => analyze(input({ items, doors: d, scenario }));
  const work = (a: ReturnType<typeof day>, id = 'dorm1') => { const t = a.rooms.find((r) => r.id === id)!.temps.filter((_, k) => a.steps[k].hour > c.from + 1 && a.steps[k].hour < c.to); return t.reduce((s, x) => s + x, 0) / t.length; };
  const off = day(), on = day([...CURRENT_ITEMS, ac]);
  it('esfria o cômodo dele e respeita o termostato', () => {
    expect(work(on)).toBeLessThan(work(off) - 1.5);
    expect(Math.min(...on.rooms.find((r) => r.id === 'dorm1')!.temps)).toBeGreaterThan(Math.min(c.set, Math.min(...off.rooms.find((r) => r.id === 'dorm1')!.temps)) - 1);
  });
  it('esfria menos o quarto com a porta aberta do que com ela fechada', () => {
    expect(work(day([...CURRENT_ITEMS, ac], doors))).toBeGreaterThan(work(on));
  });
  it('o duto tira ar do cômodo e a mesma vazão entra de fora', () => {
    const g = buildGrid({ items: CURRENT_ITEMS, isOpen: () => true, shutters: 0, windows: allOpen(1) }), q = c.exhaust / 3600;
    expect(intake(exhaustFlow(g, false, [{ cell: cellAt(ac.x, ac.z), q }]))).toBeCloseTo(q, 3);
    expect(intake(exhaustFlow(g, false))).toBe(0);
  });
});
