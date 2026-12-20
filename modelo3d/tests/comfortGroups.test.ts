import { describe, expect, it } from 'vitest';
import { N, cellAt } from '../src/comfort/grid';
import { analyze } from '../src/comfort/index';
import { input, withOpenings } from './comfortInput';

describe('conforto: aberturas por grupo', { timeout: 60000 }, () => {
  const mixed = analyze(input({ scenario: withOpenings({ quartos: { plan: 'horario', from: 20, to: 8 }, cozinha: { plan: 'sempre-fechadas' }, terraco: { plan: 'horario', from: 7, to: 19, gap: 'fresta' } }) }));
  const noDoor = analyze(input({ scenario: withOpenings({ terraco: { plan: 'sempre-fechadas' } }) })), all = [mixed, noDoor];
  const groups = (a: typeof mixed) => a.findings.filter((f) => f.id.startsWith('grupo-')).map((f) => f.title).sort();
  it('horários diferentes por grupo dão um dia completo e plausível', () => {
    for (const a of all) {
      expect(a.steps).toHaveLength(48); expect(a.drift).toBeLessThan(0.8);
      for (const s of a.steps) for (let c = 0; c < N; c++) if (a.grid.air[c] && Number.isFinite(s.temp[c])) { expect(s.temp[c]).toBeGreaterThan(8); expect(s.temp[c]).toBeLessThan(50); }
    }
    expect(mixed.steps[24].windows).toEqual({ quartos: 0, cozinha: 0, terraco: 0.15 }); expect(mixed.steps[44].windows).toEqual({ quartos: 1, cozinha: 0, terraco: 0 });
  });
  it('o aviso cita só o grupo fechado ou em fresta', () => {
    expect(groups(mixed)).toEqual(['Janela da cozinha fechada o dia todo', 'Porta do terraço só com fresta']); expect(groups(noDoor)).toEqual(['Porta do terraço fechada o dia todo']);
    for (const a of all) { expect(a.findings.some((f) => /^(janelas-|fechada-)/.test(f.id))).toBe(false); for (const f of a.findings) expect(cellAt(f.x, f.z), f.id).toBeGreaterThanOrEqual(0); }
  });
});
