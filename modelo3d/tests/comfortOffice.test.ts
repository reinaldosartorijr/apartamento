import { describe, expect, it } from 'vitest';
import { DEFAULT_SCENARIO } from '../src/data/climate';
import { typeOf } from '../src/data/catalog';
import { OFFICE_ITEMS, OFFICE_SCENARIO } from '../src/data/ideas';
import { analyze } from '../src/comfort/index';
import { input } from './comfortInput';

describe('conforto: quarto e escritório, dormitório 1', { timeout: 60000 }, () => {
  const bare = OFFICE_ITEMS.filter((i) => typeOf(i.type).cat !== 'Conforto térmico');
  const plain = analyze(input({ items: bare })), full = analyze(input({ items: OFFICE_ITEMS, scenario: { ...DEFAULT_SCENARIO, ...OFFICE_SCENARIO } }));
  const room = (a: typeof full) => a.rooms.find((r) => r.id === 'dorm1')!;
  it('ar portátil e persiana aliviam o quarto com o computador ligado', () => {
    expect(room(full).peak).toBeLessThan(room(plain).peak - 2); expect(room(full).over).toBeLessThan(room(plain).over);
  });
  it('com o ar portátil o quarto fica dentro do limite o dia todo', () => { expect(room(full).over).toBe(0); });
  it('sugestões continuam respeitando as restrições do dono', () => {
    for (const f of full.findings) expect(`${f.title} ${f.cause} ${f.tip}`.toLowerCase()).not.toMatch(/condicionado|split|película|externa|parede nova|abrir parede/);
  });
  it('ar portátil sopra sem obstáculo', () => {
    expect(full.findings.filter((f) => /^(jato|alvo)-/.test(f.id)).map((f) => f.title)).toEqual([]);
  });
});
