import { describe, expect, it } from 'vitest';
import { OPENING_GROUPS, ROOMS } from '../src/data/apartment';
import { CATALOG } from '../src/data/catalog';
import { AIR_BLOCK, DEFAULT_SCENARIO, EXHAUST, HEAT, JETS, SHADES, duty, outdoor, tempFor, validTemp, allOpen, openingsAt, shuttersAt, windowsAt, type OpenShare, type OpeningPlan, type Scenario } from '../src/data/climate';
import { CURRENT_ITEMS } from '../src/data/currentLayout';
import { exchangeFlow, exhaustFlow, fanFlow, intake, velocity, windFlow, type Flow } from '../src/comfort/airflow';
import { N, NX, buildGrid, cellAt, cx, cz, openIn, type GridInput } from '../src/comfort/grid';
import { advance, shell, sources, type State } from '../src/comfort/heat';
import { airBonus, comfortLimit, type ComfortInput } from '../src/comfort/index';
import { readScenario } from '../src/comfort/scenario';
import { doors, input, make, withOpenings } from './comfortInput';

const inner = (id: string) => id !== 'porta-entrada';
const grid = (e: Partial<GridInput> = {}) => buildGrid({ items: [], isOpen: inner, shutters: 0, windows: allOpen(1), ...e });
const roomCells = (g: ReturnType<typeof grid>, id: string) => { const r = ROOMS.findIndex((x) => x.id === id), out: number[] = []; for (let c = 0; c < N; c++) if (g.air[c] && g.room[c] === r) out.push(c); return out; };
/** Maior desequilíbrio de vazão entre as células, em m³/s. */
const leak = (g: ReturnType<typeof grid>, f: Flow) => {
  let worst = 0;
  for (let c = 0; c < N; c++) if (g.air[c]) worst = Math.max(worst, Math.abs(f.vent[c] - f.qx[c] - f.qz[c] + (c % NX ? f.qx[c - 1] : 0) + (c >= NX ? f.qz[c - NX] : 0)));
  return worst;
};
/** Cômodos alcançados pelo ar a partir de um ponto. */
const flood = (g: ReturnType<typeof grid>, x: number, z: number, min = 0.05) => {
  const start = cellAt(x, z), seen = new Set([start]), q = [start];
  for (const c of q) for (const [n, k] of [[c + 1, g.fx[c]], [c - 1, c % NX ? g.fx[c - 1] : 0], [c + NX, g.fz[c]], [c - NX, c >= NX ? g.fz[c - NX] : 0]]) if (k > min && !seen.has(n)) { seen.add(n); q.push(n); }
  return new Set([...seen].map((c) => ROOMS[g.room[c]]?.id).filter(Boolean));
};

describe('conforto: grade e ar', () => {
  it('com as portas abertas o ar alcança todos os cômodos', () => {
    expect(flood(grid(), 3, 2).size).toBe(ROOMS.length);
  });
  it('ar não atravessa parede nem porta fechada', () => {
    for (const id of ['dorm1', 'dorm2', 'banho']) {
      const reached = flood(grid({ isOpen: (d) => inner(d) && d !== `porta-${id}` }), 3, 2);
      expect(reached.has(id), id).toBe(false); expect(reached.size).toBe(ROOMS.length - 1);
    }
    expect(flood(grid({ isOpen: (d) => inner(d) && d !== 'porta-terraco' }), 3, 2).has('terraco')).toBe(false);
  });
  it('vazão que entra é igual à que sai, na casa e em cada célula', () => {
    const g = grid({ items: CURRENT_ITEMS });
    for (const f of [windFlow(g, DEFAULT_SCENARIO), exchangeFlow(g, DEFAULT_SCENARIO), fanFlow(g, CURRENT_ITEMS).flow, fanFlow(g, [make('ventilador-teto', 5.3, 0.6), make('ventilador-teto', 2.8, 3)]).flow, exhaustFlow(g, true)]) {
      expect(Math.abs(f.vent.reduce((s, q) => s + q, 0))).toBeLessThan(1e-4);
      expect(leak(g, f)).toBeLessThan(1e-4);
    }
  });
  it('sem ventilador não há jato', () => {
    const f = fanFlow(grid(), []); expect(Math.max(...f.flow.qx, ...f.flow.qz, ...f.mix)).toBe(0);
  });
  it('abrir a porta de entrada com vento aumenta a passagem de ar', () => {
    const s = { ...DEFAULT_SCENARIO, wind: 'medio' as const };
    expect(intake(windFlow(grid({ isOpen: () => true }), s))).toBeGreaterThan(1.5 * intake(windFlow(grid(), s)));
  });
  it('mais vento passa mais ar', () => {
    const q = (['fraco', 'medio', 'forte'] as const).map((wind) => intake(windFlow(grid(), { ...DEFAULT_SCENARIO, wind })));
    expect(q[0]).toBeLessThan(q[1]); expect(q[1]).toBeLessThan(q[2]);
  });
  it('girar o ventilador 180° inverte o jato', () => {
    const at = (rot: number, z: number) => { const g = grid(), v = velocity(g, [[fanFlow(g, [make('ventilador-coluna', 7.75, 1.5, { rot })]).flow, 1]]); return v.w[cellAt(7.75, z)]; };
    expect(at(0, 2.2)).toBeGreaterThan(0.5); expect(at(180, 0.8)).toBeLessThan(-0.5);
  });
  it('ventilador compacto sopra sob as pás e alcança menos que o de 1,10 m', () => {
    const at = (type: 'ventilador-teto' | 'ventilador-plafon', x: number) => fanFlow(grid(), [make(type, 7.75, 1.27)]).mix[cellAt(x, 1.27)];
    expect(at('ventilador-plafon', 7.75)).toBeCloseTo(0.9); expect(at('ventilador-plafon', 8.5)).toBeGreaterThan(0.3); expect(at('ventilador-plafon', 8.5)).toBeLessThan(at('ventilador-teto', 8.5));
  });
  it('ar do ventilador de teto passa pela porta aberta, perde força e para na porta fechada', () => {
    const fan = [make('ventilador-teto', 7.75, 1.27, { y: 2.2 })], at = (isOpen: (id: string) => boolean) => { const g = grid({ isOpen }), f = fanFlow(g, fan), v = velocity(g, [[f.flow, 1]]); return { mix: f.mix, flow: (x: number, z: number) => Math.hypot(v.u[cellAt(x, z)], v.w[cellAt(x, z)]) }; };
    const open = at(inner), shut = at((id) => inner(id) && id !== 'porta-dorm1');
    expect(open.mix[cellAt(7.75, 1.5)]).toBeGreaterThan(0.6);
    expect(open.mix[cellAt(6.3, 2.2)]).toBeGreaterThan(open.mix[cellAt(5.3, 2.2)]); expect(open.mix[cellAt(5.3, 2.2)]).toBeGreaterThan(0); expect(open.mix[cellAt(1, 1)]).toBe(0);
    expect(open.flow(6.3, 2.05)).toBeGreaterThan(0.01);
    // A porta do dormitório 1 fica no meio da circulação, não na divisa do quarto.
    expect(shut.mix[cellAt(5.3, 2.2)]).toBe(0); expect(shut.flow(5.3, 2.05)).toBeLessThan(0.002);
  });
  it('exaustor puxa a vazão dele pela porta do banho, e só quando ligado', () => {
    const g = grid(), f = exhaustFlow(g, true), bath = ROOMS.findIndex((r) => r.id === 'banho'); let q = 0;
    for (let c = 0; c < N; c++) if (g.room[c] !== bath && g.room[c + NX] === bath) q += f.qz[c];
    expect(q * 3600).toBeCloseTo(EXHAUST, 0); expect(intake(f) * 3600).toBeCloseTo(EXHAUST, 0); expect(intake(exhaustFlow(g, false))).toBe(0);
  });
  it('persiana fechada quase corta o ar da janela', () => {
    const area = (shutters: number) => grid({ shutters }).vents.find((v) => v.id === 'janela-dorm1')!.area;
    expect(area(1)).toBeLessThan(0.2 * area(0)); expect(area(0.5)).toBeGreaterThan(area(1)); expect(area(0.5)).toBeLessThan(area(0));
  });
});

describe('conforto: calor', () => {
  const gains = (h: number, e: Partial<ComfortInput> = {}) => { const i = input({ items: [], ...e }), g = grid(); return sources(g, i, h, 0.5).gains; };
  it('sol entra de manhã e não à tarde', () => {
    const sum = (h: number) => gains(h).reduce((s, q) => s + q.watts, 0);
    expect(sum(7)).toBeGreaterThan(5 * sum(15)); expect(sum(23)).toBe(0);
  });
  it('persiana e blackout reduzem o ganho de sol, e a persiana reduz mais', () => {
    const at = (e: Partial<ComfortInput>) => gains(7, e).find((q) => q.id === 'janela-dorm1')!.watts;
    const open = at({}), shades = (e: Partial<Scenario>) => at({ scenario: { ...DEFAULT_SCENARIO, ...e } }), shut = shades({ shutters: 'fechadas' }), black = at({ items: [make('cortina-blackout', 7.73, 0.052)] });
    expect(black).toBeLessThan(0.6 * open); expect(shut).toBeLessThan(black);
    const half = shades({ shutters: 'horario', drop: 'metade' }); expect(half).toBeGreaterThan(shut); expect(half).toBeLessThan(open);
    expect(shades({ shutters: 'horario', shutFrom: 5, shutTo: 12 })).toBeCloseTo(shut); expect(shades({ shutters: 'horario', shutFrom: 19, shutTo: 6 })).toBeCloseTo(open);
  });
  it('sol pousa perto da janela, no próprio cômodo', () => {
    const g = grid(), s = sources(g, input({ items: [] }), 9, 0.5); let total = 0, near = 0;
    for (const c of roomCells(g, 'dorm1')) { total += s.sunMass[c]; if (cz(c) < 1.6) near += s.sunMass[c]; }
    expect(total).toBeGreaterThan(50); expect(near / total).toBeGreaterThan(0.6);
  });
  it('sem fontes e com temperatura externa constante, a casa fica nessa temperatura', () => {
    const g = grid(), zero = new Float32Array(N), st: State = { air: new Float64Array(N).fill(25), mass: new Float64Array(N).fill(25) };
    const q = { flows: { wind: windFlow(g, DEFAULT_SCENARIO), exchange: exchangeFlow(g, DEFAULT_SCENARIO), fans: fanFlow(g, []).flow, exhaust: exhaustFlow(g, true) }, mix: zero, windScale: 1, fanScale: 1, src: { sunMass: zero, sunAir: zero, gear: zero, gains: [] }, out: 25, hall: 25, sun: { v: [0, -1, 0] as const, beam: 0, diffuse: 0 }, dt: 1 };
    for (let k = 0; k < 12; k++) advance(g, shell(g), st, q);
    for (let c = 0; c < N; c++) if (g.air[c]) { expect(st.air[c]).toBeCloseTo(25, 1); expect(st.mass[c]).toBeCloseTo(25, 1); }
  });
  it('aparelho esquenta em volta dele', () => {
    const g = grid({ items: CURRENT_ITEMS }), s = sources(g, input(), 10, 0.5), desk = CURRENT_ITEMS.find((i) => i.type === 'monitor')!;
    let w = 0; for (let c = 0; c < N; c++) if (Math.hypot(cx(c) - desk.x, cz(c) - desk.z) < 1.2) w += s.gear[c];
    expect(w).toBeGreaterThan(200);
  });
  it('horário que atravessa a meia-noite conta dos dois lados', () => {
    const h = { watts: 1, from: 22, to: 7, what: '' }; expect([duty(h, 23, 0.5), duty(h, 3, 0.5), duty(h, 12, 0.5), duty(h, 21.75, 0.5)]).toEqual([1, 1, 0, 0.5]);
  });
  it('dia externo: mínima às 6 h, máxima às 15 h, verão mais quente', () => {
    const at = (m: number, h: number) => outdoor('tipico', { m, d: 21 }, h);
    expect(at(1, 15)).toBeGreaterThan(at(1, 6) + 8); expect(at(1, 15)).toBeGreaterThan(at(7, 15)); expect(at(1, 23.999)).toBeCloseTo(at(1, 0), 1);
  });
  it('temperatura informada define a mínima e a máxima do dia', () => {
    const t = { min: 17, max: 36, on: '2026-12-20' }, at = (h: number) => outdoor('tipico', { m: 12, d: 20 }, h, t);
    expect(at(6)).toBeCloseTo(17); expect(at(15)).toBeCloseTo(36); expect(at(10)).toBeGreaterThan(17); expect(at(10)).toBeLessThan(36);
  });
  it('temperatura informada só vale se a data for hoje e o valor for de hoje', () => {
    const hoje = { y: 2026, m: 12, d: 20 }, s = { ...DEFAULT_SCENARIO, temp: { min: 17, max: 36, on: '2026-12-20' } };
    expect(tempFor(s, hoje, hoje)).toBe(s.temp); expect(tempFor(s, { ...hoje, d: 21 }, hoje)).toBeNull(); expect(tempFor(s, { ...hoje, y: 2027 }, hoje)).toBeNull();
    const amanha = { ...hoje, d: 21 }; expect(tempFor(s, amanha, amanha)).toBeNull(); expect(tempFor(DEFAULT_SCENARIO, hoje, hoje)).toBeNull();
  });
  it('recusa temperatura vazia, invertida ou fora da faixa', () => {
    expect([[17, 36], [20, 20], [30, 20], [NaN, 20], [-6, 20], [20, 46]].map(([a, b]) => validTemp(a, b))).toEqual([true, true, false, false, false, false]);
  });
  it('limite de conforto sobe com o ar em movimento, conforme a tabela', () => {
    expect([0.1, 0.6, 0.9, 1.2, 3].map(airBonus)).toEqual([0, expect.closeTo(1.2), expect.closeTo(1.8), 2.2, 2.2]); expect(comfortLimit(23.5)).toBeCloseTo(28.585);
  });
  it('janelas: abertas, fechadas ou personalizado', () => {
    const at = (e: Partial<OpeningPlan>, hs: number[]) => hs.map((h) => windowsAt({ plan: 'abertas', gap: 'total', from: 18, to: 9, ...e }, h));
    expect(at({ plan: 'abertas', gap: 'fresta' }, [3, 12])).toEqual([1, 1]); expect(at({ plan: 'sempre-fechadas' }, [3, 12])).toEqual([0, 0]);
    expect(at({ plan: 'horario', from: 18, to: 9 }, [17, 18, 2, 9])).toEqual([0, 1, 1, 0]); expect(at({ plan: 'horario', from: 9, to: 18, gap: 'metade' }, [8, 9, 18])).toEqual([0, 0.5, 0]);
    expect(at({ plan: 'horario', from: 7, to: 7, gap: 'fresta' }, [0, 7, 23])).toEqual([0.15, 0.15, 0.15]);
  });
  it('cada grupo de aberturas segue o próprio plano', () => {
    for (const g of OPENING_GROUPS) expect(openingsAt(withOpenings({ [g]: { plan: 'horario', from: 8, to: 10, gap: 'metade' } }), 9)).toEqual({ ...allOpen(1), [g]: 0.5 });
  });
  it('persianas: abertas, fechadas ou personalizado', () => {
    const at = (e: Partial<Scenario>, hs: number[]) => hs.map((h) => shuttersAt({ ...DEFAULT_SCENARIO, ...e }, h));
    expect(at({ shutters: 'abertas', drop: 'metade' }, [8])).toEqual([0]); expect(at({ shutters: 'fechadas', drop: 'metade' }, [8])).toEqual([1]);
    expect(at({ shutters: 'horario', shutFrom: 5, shutTo: 12 }, [4, 5, 12])).toEqual([0, 1, 0]); expect(at({ shutters: 'horario', shutFrom: 19, shutTo: 6, drop: 'metade' }, [18, 19, 2, 6])).toEqual([0, 0.5, 0.5, 0]);
    expect(at({ shutters: 'horario', shutFrom: 0, shutTo: 0 }, [0, 13])).toEqual([1, 1]);
  });
  it('cenário salvo por versão antiga mantém as mesmas aberturas, hora a hora', () => {
    const on = (a: number, b: number) => (h: number) => (a < b ? h >= a && h < b : h >= a || h < b), all = () => true, none = () => false;
    const windows = { abertas: all, manha: on(6, 12), 'manha-noite': on(17, 11), fechadas: on(18, 8), horario: on(20, 7), 'sempre-fechadas': none }, gaps = { total: 1, metade: 0.5, fresta: 0.15 };
    for (const [plan, open] of Object.entries(windows)) for (const [gap, part] of Object.entries(gaps)) { const s = readScenario({ windows: plan, gap, openAt: 20, closeAt: 7 }); for (let h = 0; h < 24; h += 0.5) expect(openingsAt(s, h), `${plan} ${gap} ${h}`).toEqual(allOpen(open(h) ? part : 0)); }
    // Versão com um plano só para todas: `drop` já existia, e a abertura não valia para "abertas o dia todo".
    for (const plan of ['abertas', 'horario', 'sempre-fechadas'] as const) for (const [gap, part] of Object.entries(gaps)) { const s = readScenario({ windows: plan, gap, openAt: 20, closeAt: 7, drop: 'total' }); for (let h = 0; h < 24; h += 0.5) expect(openingsAt(s, h), `${plan} ${gap} ${h}`).toEqual(allOpen(plan === 'abertas' ? 1 : windows[plan](h) ? part : 0)); }
    const shutters: Record<string, (h: number) => number> = { abertas: () => 0, meia: () => 0.5, sol: (h) => +on(5, 12)(h), 'meia-sol': (h) => on(5, 12)(h) ? 0.5 : 0, noite: (h) => +on(19, 6)(h), fechadas: () => 1 };
    for (const [plan, want] of Object.entries(shutters)) { const s = readScenario({ shutters: plan }); for (let h = 0; h < 24; h += 0.5) expect(shuttersAt(s, h), `${plan} ${h}`).toBe(want(h)); }
  });
  it('cenário salvo volta igual, e valor inválido volta ao padrão', () => {
    const s: Scenario = { ...withOpenings({ quartos: { gap: 'metade', from: 3, to: 3 }, terraco: { plan: 'sempre-fechadas' } }), shutters: 'horario', shutFrom: 4, shutTo: 4, drop: 'metade', fans: false }; expect(readScenario(JSON.parse(JSON.stringify(s)))).toEqual(s);
    for (const bad of [null, 'x', 3, [], { windows: 'toString', shutters: 9, gap: '__proto__', drop: 'x', openAt: 25, closeAt: 'a', shutFrom: -1, shutTo: 2, day: {}, fans: 'sim', temp: 1 }, { openings: 5 }, { drop: 'total', openings: { quartos: null, cozinha: { plan: 'fechadas', gap: 1, from: 24, to: 3 }, terraco: [] } }]) expect(readScenario(bad)).toEqual(DEFAULT_SCENARIO);
  });
  it('janela fechada por clique perde o ar dela, e só ela', () => {
    const area = (g: ReturnType<typeof grid>) => Object.fromEntries(g.vents.map((v) => [v.id, v.area])), a = area(grid()), b = area(grid({ isOpen: openIn({ ...doors, 'janela-dorm1': false }) }));
    expect(b['janela-dorm1']).toBeLessThan(0.05 * a['janela-dorm1']); for (const id of Object.keys(a)) if (id !== 'janela-dorm1') expect(b[id], id).toBeCloseTo(a[id]);
  });
  it('fechar um grupo pelo cenário corta só o ar dele', () => {
    const areas = (w: Partial<OpenShare>) => { const g = grid({ windows: { ...allOpen(1), ...w } }); return { ...Object.fromEntries(g.vents.filter((v) => v.id.startsWith('janela')).map((v) => [v.id, v.area])), porta: g.balcony.reduce((s, c) => s + g.fz[c], 0) } as Record<string, number>; };
    const own = { quartos: ['janela-dorm1', 'janela-dorm2'], cozinha: ['janela-as'], terraco: ['porta'] }, full = areas({});
    for (const g of OPENING_GROUPS) for (const [id, area] of Object.entries(areas({ [g]: 0 }))) if (own[g].includes(id)) expect(area, `${g} ${id}`).toBeLessThan(0.5 * full[id]); else expect(area, `${g} ${id}`).toBeCloseTo(full[id]);
  });
  it('abrir menos as janelas deixa entrar menos ar, sem zerar', () => {
    const q = [1, 0.5, 0.15, 0].map((windows) => intake(exchangeFlow(grid({ windows: allOpen(windows) }), DEFAULT_SCENARIO)));
    for (let k = 1; k < q.length; k++) expect(q[k]).toBeLessThan(q[k - 1]); expect(q[2]).toBeGreaterThan(0);
    const door = (windows: number) => { const g = grid({ windows: allOpen(windows) }); return g.balcony.reduce((s, c) => s + g.fz[c], 0); }; expect(door(0.5)).toBeCloseTo(door(1) / 2, 4);
  });
  it('tabelas citam só tipos do catálogo', () => {
    for (const t of [HEAT, JETS, AIR_BLOCK, SHADES]) for (const k of Object.keys(t)) expect(CATALOG).toHaveProperty(k);
  });
});
