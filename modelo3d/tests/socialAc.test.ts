/** Ideias prontas com ar portátil de 12.000 BTU/h na sala e cozinha: na área de serviço e na porta do terraço. */
import { describe, expect, it } from 'vitest';
import { roomAt } from '../src/data/apartment';
import { typeOf } from '../src/data/catalog';
import { COOLERS, openingsAt, DEFAULT_SCENARIO } from '../src/data/climate';
import type { Item } from '../src/data/currentLayout';
import { OFFICE_ITEMS, SERVICE_AC_ITEMS, SOCIAL_AC_SCENARIO, TERRACE_AC_ITEMS } from '../src/data/ideas';
import { POINTS } from '../src/data/utilities';
import { exportLayout, importLayout } from '../src/editor/layoutFile';
import { DOORS, DUCTS, corners, ductEnds, isFree, walkSolids, warnings } from '../src/editor/rules';
import { doors } from './comfortInput';

const only = (items: Item[], type: string) => { const l = items.filter((i) => i.type === type); expect(l, type).toHaveLength(1); return l[0]; };
const opening = (id: string) => DOORS.find((d) => d.o.id === id)!.o;
/** Pontas do duto na casa e a saída no alto do aparelho. */
const ends = (duct: Item, ac: Item) => {
  const { start, hole, strip, panel } = ductEnds(duct.w, duct.d, duct.h, DUCTS[duct.type]!), a = (ac.rot * Math.PI) / 180, at = (p: number[]) => [duct.x + p[0], duct.y + p[1], duct.z + p[2]];
  return { start: at(start), hole: at(hole), strip, bottom: duct.y + duct.h - panel, top: duct.y + duct.h, outlet: [ac.x - (ac.d / 2 - 0.1) * Math.sin(a), ac.y + ac.h, ac.z - (ac.d / 2 - 0.1) * Math.cos(a)] };
};
const ideas = [['Ar na área de serviço', SERVICE_AC_ITEMS, 'duto-area-servico'], ['Ar na porta do terraço', TERRACE_AC_ITEMS, 'duto-porta-terraco']] as const;

describe.each(ideas)('ideia pronta: %s', (name, items, ductType) => {
  it('nenhum móvel em conflito', () => { for (const i of items) expect(warnings(i, items), i.name ?? i.type).toEqual([]); });
  it('sobrevive a exportar e importar, com ids únicos', () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(importLayout(exportLayout(name, items))).toEqual({ name, items });
  });
  it('dá para andar da entrada até a pia, o sofá, a mesa e os quartos', () => {
    const solids = walkSolids(items, (id) => id !== 'porta-entrada' && (doors as Record<string, boolean>)[id] !== false), S = 0.05, key = (a: number, b: number) => `${a},${b}`, seen = new Set<string>(), queue: [number, number][] = [[Math.round(2.2 / S), Math.round(3.6 / S)]];
    while (queue.length) { const [a, b] = queue.pop()!; if (seen.has(key(a, b)) || a * S < -1 || a * S > 10 || b * S < -2 || b * S > 5 || !isFree(a * S, b * S, solids)) continue; seen.add(key(a, b)); queue.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
    const reach = (x: number, z: number) => [...seen].some((k) => { const [a, b] = k.split(',').map(Number); return Math.hypot(a * S - x, b * S - z) < 0.3; });
    for (const [x, z] of [[0.9, 2.7], [3.3, 1.2], [2.3, 3], [7.4, 1.7], [5.15, 0.9]]) expect(reach(x, z), `${x}, ${z}`).toBe(true);
  });
  it('mantém os aparelhos dos quartos e acrescenta um de 12.000 BTU/h', () => {
    expect(items.filter((i) => i.type === 'ar-portatil')).toEqual(OFFICE_ITEMS.filter((i) => i.type === 'ar-portatil'));
    const ac = only(items, 'ar-portatil-12'); expect(['cozinha', 'estar']).toContain(roomAt(ac.x, ac.z)!.id);
    expect(COOLERS['ar-portatil-12']!.watts).toBeGreaterThan(COOLERS['ar-portatil']!.watts); expect(COOLERS['ar-portatil-12']!.exhaust).toBeGreaterThan(COOLERS['ar-portatil']!.exhaust);
  });
  it('o duto sai do aparelho e chega à vedação, com menos de 1,5 m', () => {
    const { start, hole, outlet } = ends(only(items, ductType), only(items, 'ar-portatil-12'));
    start.forEach((v, k) => expect(Math.abs(v - outlet[k]), 'xyz'[k]).toBeLessThan(0.04));
    // Sobe na vertical e depois segue em linha reta até o furo.
    expect(Math.abs(hole[1] - start[1]) + Math.hypot(hole[0] - start[0], hole[2] - start[2])).toBeLessThan(1.65); expect(Math.hypot(...hole.map((v, k) => v - start[k]))).toBeLessThan(1.3);
  });
});

describe('ideia pronta: ar na área de serviço', () => {
  const ac = only(SERVICE_AC_ITEMS, 'ar-portatil-12'), o = opening('janela-as'), by = (t: string) => only(SERVICE_AC_ITEMS, t);
  it('a vedação cabe na folha da janela e não cobre a veneziana, que ventila o gás', () => {
    const { hole, strip, bottom, top } = ends(by('duto-area-servico'), ac);
    expect(top).toBeLessThanOrEqual(o.y1 - 0.37 + 0.001); expect(bottom).toBeGreaterThanOrEqual(o.y0 - 0.001);
    expect(hole[0] - strip / 2).toBeGreaterThanOrEqual(o.a); expect(hole[0] + strip / 2).toBeLessThanOrEqual(o.b + 0.001);
  });
  it('o duto passa por cima da lava e seca', () => { const w = by('lava-seca'); expect(ends(by('duto-area-servico'), ac).hole[1] - 0.07).toBeGreaterThan(w.y + w.h); });
  it('sopra pelo corredor, sem a bancada de apoio na frente da saída de ar', () => {
    const counter = by('bancada-apoio'), out = ac.w * 0.4; expect(ac.rot).toBe(0);
    expect(ac.x + out).toBeLessThanOrEqual(counter.x - counter.d / 2 + 0.001);
    for (const t of ['bancada-cooktop', 'bancada-pia', 'balcao-nicho']) { const i = by(t); expect(ac.x - out, t).toBeGreaterThan(i.x + i.d / 2); }
  });
  it('tem 10 cm atrás para o ar entrar e uma tomada de 20 A ao alcance', () => {
    const w = by('lava-seca'); expect(ac.z - ac.d / 2 - (w.z + w.d / 2)).toBeGreaterThanOrEqual(0.1);
    const plug = POINTS.find((p) => p.kind === 'tomada20' && p.x === 1.5)!; expect(Math.hypot(plug.x - ac.x, plug.z - ac.z)).toBeLessThan(0.8);
  });
  it('a fruteira sai e o lugar dela serve para guardar o aparelho', () => {
    expect(SERVICE_AC_ITEMS.some((i) => i.type === 'fruteira')).toBe(false);
    const parked = SERVICE_AC_ITEMS.map((i) => (i.id === ac.id ? { ...i, x: 1.285, z: 0.86 } : i)); expect(warnings(parked.find((i) => i.id === ac.id)!, parked)).toEqual([]);
  });
});

describe('ideia pronta: ar na porta do terraço', () => {
  const ac = only(TERRACE_AC_ITEMS, 'ar-portatil-12'), o = opening('porta-terraco'), by = (t: string) => only(TERRACE_AC_ITEMS, t);
  it('a vedação vai do piso ao alto do vão, encostada no batente direito', () => {
    const { hole, strip, bottom, top } = ends(by('duto-porta-terraco'), ac);
    expect(bottom).toBeCloseTo(o.y0); expect(top).toBeCloseTo(o.y1); expect(hole[0] + strip / 2).toBeCloseTo(o.b, 2);
  });
  it('sobra passagem entre o aparelho e a chaise, e o rack só anda uns centímetros com a TV', () => {
    const sofa = by('sofa-chaise'), left = Math.min(...corners(ac).map(([x]) => x)); expect(left - (sofa.x + sofa.d / 2)).toBeGreaterThan(0.4);
    for (const t of ['rack', 'tv']) { const d = by(t).z - only(OFFICE_ITEMS, t).z; expect(d, t).toBeGreaterThan(0); expect(d, t).toBeLessThanOrEqual(0.1001); }
  });
  it('a cortina direita sai, porque o duto passa ali, e a da esquerda fica', () => {
    expect(TERRACE_AC_ITEMS.filter((i) => typeOf(i.type).label === 'Cortina').map((i) => i.name)).toEqual(['Cortina esquerda']);
  });
});

describe('cenário das ideias com ar na sala', () => {
  it('janela da cozinha e porta do terraço fechadas só enquanto o aparelho funciona', () => {
    const s = { ...DEFAULT_SCENARIO, ...SOCIAL_AC_SCENARIO }, c = COOLERS['ar-portatil-12']!;
    for (let h = 0; h < 24; h += 0.5) { const on = h >= c.from && h < c.to, now = openingsAt(s, h); expect(now.cozinha, `${h}`).toBe(on ? 0 : 1); expect(now.terraco, `${h}`).toBe(on ? 0 : 1); }
  });
});
