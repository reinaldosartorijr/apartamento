/** Junta clima, ar e calor em um dia de análise. `analyzeSteps` cede a vez entre etapas para não travar a tela. */
import { ROOMS } from '../data/apartment';
import { COOLERS, clearness, duty, outdoor, openingsAt, shuttersAt, windAt, type OpenShare, type Scenario } from '../data/climate';
import type { Item } from '../data/currentLayout';
import { SITE } from '../data/site';
import { sunPosition, sunVector } from '../sun/sun';
import { exchangeFlow, exhaustFlow, fanFlow, velocity, windFlow, type Flow } from './airflow';
import { diagnose, findPockets, type Finding, type Pocket } from './diagnose';
import { N, buildGrid, cellAt, openIn, type Grid } from './grid';
import { advance, chillers, irradiance, shell, sources, type Sources, type State } from './heat';

export interface ComfortInput { items: Item[]; doors: Record<string, boolean>; date: { y: number; m: number; d: number }; facade: number; scenario: Scenario }
export interface Step {
  hour: number; out: number;
  /** Parcela aberta de cada grupo de aberturas e coberta pelas persianas (0 a 1). */
  windows: OpenShare; shutters: number;
  /** Temperatura sentida pelo corpo parado no ar: média entre ar e superfícies (°C). */
  temp: Float32Array;
  u: Float32Array; w: Float32Array; speed: Float32Array;
  src: Sources; pockets: Pocket[];
}
export interface RoomDay { id: string; label: string; temps: number[]; peak: number; peakHour: number; over: number; speed: number }
export interface Analysis { input: ComfortInput; grid: Grid; 
  /** Estado do ar na hora com mais abertura; `windows` e `shutters` dizem qual é ela. */
  air: AirState; steps: Step[]; rooms: RoomDay[]; limit: number; outMean: number; findings: Finding[]; drift: number }
export interface AirState { windows: OpenShare; shutters: number; grid: Grid; wind: Flow; exchange: Flow; fans: Flow; exhaust: Flow; mix: Float32Array }

/** Passo do resultado (h). */
export const DT = 0.5;
/** Dias simulados antes do resultado: ao menos 3, e mais enquanto a massa ainda mudar mais que SETTLED (°C) de um dia para o outro. */
const SPIN_DAYS = 3, SPIN_MAX = 9, SETTLED = 0.5;

/** Acréscimo ao limite de conforto pelo ar em movimento (ASHRAE 55-2013), interpolado a partir de 0,3 m/s. */
export function airBonus(v: number): number {
  const t = [[0.3, 0], [0.6, 1.2], [0.9, 1.8], [1.2, 2.2]];
  for (let k = 1; k < t.length; k++) if (v < t[k][0]) return Math.max(0, t[k - 1][1] + ((v - t[k - 1][0]) / (t[k][0] - t[k - 1][0])) * (t[k][1] - t[k - 1][1]));
  return 2.2;
}
/** Limite superior do conforto adaptativo, faixa de 80% (ASHRAE 55). */
export const comfortLimit = (outMean: number) => 0.31 * Math.min(33.5, Math.max(10, outMean)) + 21.3;

function* airState(input: ComfortInput, windows: OpenShare, shutters: number, ducts: Item[], done: number): Generator<number, AirState> {
  const grid = buildGrid({ items: input.items, isOpen: openIn(input.doors), shutters, windows }); yield done;
  const fans = fanFlow(grid, input.scenario.fans ? input.items : []); yield done;
  const wind = windFlow(grid, input.scenario); yield done;
  return { windows, shutters, grid, wind, exchange: exchangeFlow(grid, input.scenario), fans: fans.flow, exhaust: exhaustFlow(grid, input.scenario.exhaust, ducts.map((i) => ({ cell: cellAt(i.x, i.z), q: COOLERS[i.type]!.exhaust / 3600 }))), mix: fans.mix };
}

export function* analyzeSteps(input: ComfortInput): Generator<number, Analysis> {
  const sc = input.scenario, hours = Array.from({ length: 24 / DT }, (_, k) => k * DT);
  // Cada combinação de janela, persiana e ar portátil ligado que ocorre no dia pede um cálculo de ar.
  const ducts = (h: number) => input.items.filter((i) => COOLERS[i.type] && duty(COOLERS[i.type]!, h, DT) > 0);
  const states = new Map<string, AirState>(), key = (h: number) => `${Object.values(openingsAt(sc, h))}|${shuttersAt(sc, h)}|${ducts(h).map((i) => i.id)}`;
  for (const h of hours) if (!states.has(key(h))) states.set(key(h), yield* airState(input, openingsAt(sc, h), shuttersAt(sc, h), ducts(h), 0.02 + states.size * 0.02));
  yield 0.1;
  // Referência do dia: a hora mais aberta. A porta do terraço pesa mais porque só ela acrescenta células de ar à grade.
  const score = (s: AirState) => (s.windows.terraco > 0 ? 10 : 0) + Object.values(s.windows).reduce((p, q) => p + q, 0) - s.shutters / 100;
  const at = (h: number) => states.get(key(h))!, open = [...states.values()].reduce((p, q) => (score(q) > score(p) ? q : p));
  const outMean = hours.reduce((s, h) => s + outdoor(sc.day, input.date, h, sc.temp), 0) / hours.length;
  const src: Sources[] = []; for (const h of hours) { src.push(sources(open.grid, input, h, DT)); if (h % 4 === 0) yield 0.1 + (h / 24) * 0.1; }
  const st: State = { air: new Float64Array(N).fill(outMean + 2), mass: new Float64Array(N).fill(outMean + 2) }, sh = shell(open.grid);
  const run = (h: number, dt: number, tol: number) => {
    const s = at(h), m = h + dt / 2, pos = sunPosition(input.date, m, SITE), k = Math.floor(h / DT);
    const a = src[k], b = dt > DT ? src[k + 1] : a, mean = (x: Float32Array, y: Float32Array) => (x === y ? x : x.map((v, c) => (v + y[c]) / 2));
    const now: Sources = { sunMass: mean(a.sunMass, b.sunMass), sunAir: mean(a.sunAir, b.sunAir), gear: mean(a.gear, b.gear), gains: a.gains };
    advance(s.grid, sh, st, { flows: s, mix: s.mix, windScale: windAt(m), fanScale: 1, src: now, cool: chillers(s.grid, input.items, h, dt), out: outdoor(sc.day, input.date, m, sc.temp), hall: outMean + 1, sun: { v: sunVector(pos, input.facade), ...irradiance(pos.altitude, clearness(sc.day)) }, dt }, tol);
  };
  let past = st.mass.slice(), step = 0;
  for (let d = 0; d < SPIN_MAX; d++) {
    for (let h = 0; h < 24; h++) { run(h, 1, 0.01); yield 0.2 + (1 - 0.35 ** (d + h / 24)) * 0.4; }
    // A casa leva dias para entrar em regime. A queda da variação de um dia para o outro mostra aonde ela chegaria.
    const move = st.mass.map((m, c) => m - past[c]), size = Math.hypot(...move), r = d ? Math.min(0.85, size / (step || 1)) : 0, jump = d % 2 && r < 1 ? r / (1 - r) : 0;
    if (d >= SPIN_DAYS - 1 && move.every((m, c) => !open.grid.air[c] || Math.abs(m) < SETTLED)) break;
    for (let c = 0; c < N; c++) st.mass[c] += move[c] * jump;
    step = size; past = st.mass.slice();
  }
  // Último dia de aquecimento já no passo do resultado: trocar de passo mexe um pouco na temperatura.
  for (const h of hours) { run(h, DT, 0.01); if (h % 1 === 0) yield 0.6; }
  const start = st.mass.slice(), steps: Step[] = [], vel = new Map<string, { u: Float32Array; w: Float32Array; speed: Float32Array }>();
  for (const h of hours) {
    run(h, DT, 0.004);
    const s = at(h), k = Math.round(windAt(h + DT / 2) * 20) / 20, id = `${key(h)}|${k}`;
    if (!vel.has(id)) {
      const { u, w } = velocity(s.grid, [[s.wind, k], [s.exchange, 1], [s.fans, 1], [s.exhaust, 1]]), speed = new Float32Array(N);
      for (let c = 0; c < N; c++) speed[c] = Math.hypot(u[c], w[c], s.mix[c]);
      vel.set(id, { u, w, speed });
    }
    const temp = new Float32Array(N); for (let c = 0; c < N; c++) temp[c] = s.grid.air[c] ? (st.air[c] + st.mass[c]) / 2 : NaN;
    const v = vel.get(id)!;
    steps.push({ hour: h + DT / 2, out: outdoor(sc.day, input.date, h + DT / 2, sc.temp), windows: s.windows, shutters: s.shutters, temp, ...v, src: src[h / DT], pockets: findPockets(s.grid, temp, v.speed) });
    yield 0.6 + (h / 24) * 0.3;
  }
  let drift = 0; for (let c = 0; c < N; c++) if (open.grid.air[c]) drift = Math.max(drift, Math.abs(st.mass[c] - start[c]));
  const limit = comfortLimit(outMean), g = open.grid;
  const rooms = ROOMS.map((r, n): RoomDay => {
    const cells: number[] = []; for (let c = 0; c < N; c++) if (g.air[c] && g.room[c] === n) cells.push(c);
    const avg = (x: Float32Array) => cells.reduce((s, c) => s + x[c], 0) / Math.max(1, cells.length), temps = steps.map((s) => avg(s.temp)), peak = Math.max(...temps);
    const speed = avg(steps[Math.floor(steps.length / 2)].speed);
    return { id: r.id, label: r.label, temps, peak, peakHour: steps[temps.indexOf(peak)].hour, over: temps.filter((t, k) => t > limit + airBonus(avg(steps[k].speed))).length * DT, speed };
  });
  const base = { input, grid: g, air: open, steps, rooms, limit, outMean, drift }; yield 0.9;
  const findings = yield* diagnose(base);
  return { ...base, findings };
}
/** Versão direta, para testes. */
export function analyze(input: ComfortInput): Analysis { const it = analyzeSteps(input); for (;;) { const r = it.next(); if (r.done) return r.value; } }
