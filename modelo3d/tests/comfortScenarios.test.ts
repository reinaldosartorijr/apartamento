import { describe, expect, it } from 'vitest';
import { DEFAULT_SCENARIO } from '../src/data/climate';
import { N, cellAt } from '../src/comfort/grid';
import { analyze } from '../src/comfort/index';
import { allWindows, input } from './comfortInput';

describe('conforto: cenários', { timeout: 60000 }, () => {
  const base = analyze(input());
  const all = [base, analyze(input({ scenario: { ...allWindows({ plan: 'horario', from: 18, to: 8 }), day: 'quente', wind: 'forte', from: 'direita', shutters: 'fechadas', fans: false, exhaust: true } })), analyze(input({ date: { y: 2026, m: 6, d: 21 }, scenario: { ...DEFAULT_SCENARIO, from: 'fundos', wind: 'medio' }, doors: {} }))];
  it('temperaturas plausíveis e dia que se repete, em vários cenários', () => {
    for (const a of all) {
      expect(a.steps).toHaveLength(48); expect(a.drift).toBeLessThan(0.8);
      for (const s of a.steps) for (let c = 0; c < N; c++) if (a.grid.air[c] && Number.isFinite(s.temp[c])) { expect(s.temp[c]).toBeGreaterThan(8); expect(s.temp[c]).toBeLessThan(50); }
      for (const r of a.rooms) { expect(Number.isFinite(r.peak)).toBe(true); expect(r.temps).toHaveLength(48); }
    }
  });
  it('dia quente de casa fechada é pior que o dia típico aberto', () => {
    for (const r of base.rooms) expect(all[1].rooms.find((q) => q.id === r.id)!.peak).toBeGreaterThan(r.peak);
  });
  it('sugestões respeitam as restrições do dono', () => {
    for (const a of all) for (const f of a.findings) expect(`${f.title} ${f.cause} ${f.tip}`.toLowerCase()).not.toMatch(/condicionado|split|película|externa|parede nova|abrir parede/);
  });
  it('pontos do diagnóstico caem dentro da planta', () => {
    for (const a of all) for (const f of a.findings) expect(cellAt(f.x, f.z), f.id).toBeGreaterThanOrEqual(0);
  });
});
