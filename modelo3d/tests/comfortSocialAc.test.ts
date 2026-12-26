import { describe, expect, it } from 'vitest';
import { DEFAULT_SCENARIO } from '../src/data/climate';
import { OFFICE_ITEMS, OFFICE_SCENARIO, SERVICE_AC_ITEMS, SOCIAL_AC_SCENARIO, TERRACE_AC_ITEMS } from '../src/data/ideas';
import { analyze } from '../src/comfort/index';
import { input } from './comfortInput';

describe('conforto: ar portátil na sala e cozinha, dia muito quente', { timeout: 90000 }, () => {
  const hot = { ...DEFAULT_SCENARIO, day: 'quente' as const };
  const plain = analyze(input({ items: OFFICE_ITEMS, scenario: { ...hot, ...OFFICE_SCENARIO } })), [service, terrace] = [SERVICE_AC_ITEMS, TERRACE_AC_ITEMS].map((items) => analyze(input({ items, scenario: { ...hot, ...SOCIAL_AC_SCENARIO } })));
  /** Média das 13h às 22h. */
  const mean = (a: typeof plain, id: string) => { const t = a.rooms.find((r) => r.id === id)!.temps.filter((_, k) => a.steps[k].hour > 13 && a.steps[k].hour < 22); return t.reduce((s, x) => s + x, 0) / t.length; };
  it('as duas esfriam a sala, e a da área de serviço esfria também a cozinha', () => {
    for (const a of [service, terrace]) expect(mean(a, 'estar')).toBeLessThan(mean(plain, 'estar') - 2);
    expect(mean(service, 'cozinha')).toBeLessThan(mean(plain, 'cozinha') - 3); expect(mean(service, 'cozinha')).toBeLessThan(mean(terrace, 'cozinha') - 1);
  });
  it('sopram sem obstáculo e as sugestões respeitam as restrições do dono', () => {
    for (const a of [service, terrace]) {
      expect(a.findings.filter((f) => /^(jato|alvo)-/.test(f.id)).map((f) => f.title)).toEqual([]);
      for (const f of a.findings) expect(`${f.title} ${f.cause} ${f.tip}`.toLowerCase()).not.toMatch(/condicionado|split|película|externa|parede nova|abrir parede/);
    }
  });
});
