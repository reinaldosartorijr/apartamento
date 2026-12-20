import { describe, expect, it } from 'vitest';
import { N, cellAt } from '../src/comfort/grid';
import { analyze } from '../src/comfort/index';
import { allWindows, doors, input } from './comfortInput';

describe('conforto: janelas e persianas', { timeout: 60000 }, () => {
  const base = analyze(input()), shut = analyze(input({ scenario: { ...allWindows({ plan: 'sempre-fechadas' }), shutters: 'horario', shutFrom: 19, shutTo: 6 } }));
  const gap = analyze(input({ scenario: { ...allWindows({ plan: 'horario', gap: 'fresta' }), shutters: 'horario', drop: 'metade' } })), one = analyze(input({ doors: { ...doors, 'janela-dorm1': false } })), all = [shut, gap, one];
  it('temperaturas plausíveis e dia que se repete', () => {
    for (const a of all) {
      expect(a.steps).toHaveLength(48); expect(a.drift).toBeLessThan(0.8);
      for (const s of a.steps) for (let c = 0; c < N; c++) if (a.grid.air[c] && Number.isFinite(s.temp[c])) { expect(s.temp[c]).toBeGreaterThan(8); expect(s.temp[c]).toBeLessThan(50); }
      for (const r of a.rooms) { expect(Number.isFinite(r.peak)).toBe(true); expect(r.temps).toHaveLength(48); }
    }
  });
  it('casa sempre fechada esquenta mais e ganha aviso; fresta também avisa', () => {
    const dorm = (a: typeof base) => a.rooms.find((r) => r.id === 'dorm1')!.peak, ids = (a: typeof base) => a.findings.map((f) => f.id);
    expect(dorm(shut)).toBeGreaterThan(dorm(base) + 1); expect(ids(shut)).toContain('janelas-fechadas'); expect(ids(gap)).toContain('janelas-fresta'); expect(ids(base)).not.toContain('janelas-fechadas');
  });
  it('janela do dormitório 1 fechada por clique ganha aviso e esquenta o quarto', () => {
    const peak = (a: typeof base) => a.rooms.find((r) => r.id === 'dorm1')!.peak, f = (a: typeof base) => a.findings.filter((q) => q.id.startsWith('fechada-janela')).map((q) => q.title);
    expect(f(one)).toEqual(['Janela do dormitório 1 fechada']); expect(f(base)).toEqual([]); expect(f(shut)).toEqual([]); expect(peak(one)).toBeGreaterThan(peak(base));
  });
  it('persiana baixa nas horas de sol reduz o calor que entra no quarto', () => {
    const sun = (a: typeof base) => a.steps.reduce((s, q) => s + (q.src.gains.find((g) => g.id === 'janela-dorm1')?.watts ?? 0), 0); expect(sun(gap)).toBeLessThan(0.75 * sun(base));
  });
  it('sugestões respeitam as restrições do dono', () => {
    for (const a of all) for (const f of a.findings) expect(`${f.title} ${f.cause} ${f.tip}`.toLowerCase()).not.toMatch(/condicionado|split|película|externa|parede nova|abrir parede/);
  });
  it('pontos do diagnóstico caem dentro da planta', () => {
    for (const a of all) for (const f of a.findings) expect(cellAt(f.x, f.z), f.id).toBeGreaterThanOrEqual(0);
  });
});
