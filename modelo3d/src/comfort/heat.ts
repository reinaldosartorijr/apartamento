/** Temperatura do ar e da massa (piso, laje e paredes) ao longo do dia. Coeficientes de projeto usuais, ESTIMADOS. */
import { CEILING, ROOMS, WALLS, roomAt, slidingPassage, type Opening, type Wall } from '../data/apartment';
import { COOLERS, GLASS, GRILLE, HEAT, SHUTTER, clearness, duty, shuttersAt, type Scenario } from '../data/climate';
import type { Item } from '../data/currentLayout';
import { SITE } from '../data/site';
import { DOORS, SOLIDS } from '../editor/rules';
import { sunPosition, sunVector } from '../sun/sun';
import { H, airCells, type Flow } from './airflow';
import { G, N, NX, cellAt, cx, cz, seesSun, shadesOn, type Grid } from './grid';

/** Capacidade térmica do ar por volume (J/m³K). */
const RHOCP = 1200;
/** Mistura por turbulência e por ar quente e frio se revezando nos vãos (m²/s). */
const MIXING = 0.04;
/** Área de piso, teto e paredes por m² de piso, troca com o ar (W/m²K) e capacidade (J/K por m² de piso). */
const SURFACE = 4, H_MASS = 4, C_MASS = 4e5;
/** Transmitância da parede de concreto e do vidro (W/m²K); absorção solar da pintura clara. */
const U_WALL = 2.8, U_GLASS = 5.7, U_INNER = 2.2, PAINT = 0.4, H_OUT = 20;
/** Parte do jato do ventilador que transporta calor: ele ocupa só uma faixa da altura. */
const JET_SHARE = 0.4;

export interface SunGain { id: string; label: string; room: string; watts: number; blocked: number }
export interface Sources {
  /** W por célula, absorvidos pela massa e entregues ao ar. */
  sunMass: Float32Array; sunAir: Float32Array; gear: Float32Array;
  /** Potência solar que passa por cada abertura (W) e a que a proteção interna devolveu. */
  gains: SunGain[];
}

const DOOR_GLASS = new Set(['janela', 'porta-vidro']);
export const GLAZED: { wall: Wall; o: Opening; room: string }[] = DOORS.filter(({ o }) => DOOR_GLASS.has(o.kind)).map(({ wall, o }) => ({ wall, o, room: roomAt((o.a + o.b) / 2, wall.z1 + 0.1)!.id }));

/** Sol direto (W/m², perpendicular ao raio) e difuso em plano vertical. */
export function irradiance(altitude: number, clear: number): { beam: number; diffuse: number } {
  if (altitude <= 0.5) return { beam: 0, diffuse: 0 };
  const s = Math.sin((altitude * Math.PI) / 180), am = 1 / (s + 0.50572 * (altitude + 6.07995) ** -1.6364);
  const beam = 1353 * 0.7 ** (am ** 0.678) * clear, sky = (70 + 90 * (1 - clear)) * Math.sqrt(s);
  return { beam, diffuse: 0.5 * sky + 0.1 * (beam * s + sky) };
}

export interface HeatInput { items: Item[]; scenario: Scenario; date: { y: number; m: number; d: number }; facade: number }

/** Calor que entra na casa no intervalo [hour, hour+dt]. */
export function sources(g: Grid, inp: HeatInput, hour: number, dt: number): Sources {
  const s: Sources = { sunMass: new Float32Array(N), sunAir: new Float32Array(N), gear: new Float32Array(N), gains: [] };
  const pos = sunPosition(inp.date, hour + dt / 2, SITE), v = sunVector(pos, inp.facade), { beam, diffuse } = irradiance(pos.altitude, clearness(inp.scenario.day));
  const rooms = ROOMS.map((_, r) => { const out: number[] = []; for (let c = 0; c < N; c++) if (g.air[c] && g.room[c] === r) out.push(c); return out; });
  if (diffuse > 0) for (const { wall, o, room } of GLAZED) {
    const cover = shadesOn(wall, o, inp.items), drop = o.y1 - (o.shutter ? shuttersAt(inp.scenario, hour % 24) : 0) * (o.y1 - o.y0), zm = (wall.z0 + wall.z1) / 2, step = G / 2;
    const inside = rooms[ROOMS.findIndex((r) => r.id === room)], near = (x: number) => { for (let z = wall.z1 + G / 2; z < wall.z1 + 0.5; z += G) { const c = cellAt(x, z); if (c >= 0 && g.air[c]) return c; } return -1; };
    let watts = 0, blocked = 0;
    for (let x = o.a + step; x < o.b; x += G) {
      const sh = cover.filter((k) => x >= k.a && x <= k.b).sort((a, b) => a.s.through - b.s.through)[0]?.s ?? { through: 1, absorbed: 0 };
      const edge = near(x);
      for (let y = o.y0 + step; y < o.y1; y += G) {
        const { through, absorbed } = y > drop ? SHUTTER : sh;
        const dA = G * G * (o.grille && y > o.y1 - 0.37 ? GRILLE : GLASS), df = diffuse * dA * (o.kind === 'porta-vidro' ? 0.5 : 1);
        let E = df; for (const c of inside) s.sunMass[c] += (df * through) / inside.length;
        if (beam > 0 && v[2] < -0.01 && seesSun(x, y, wall.z0 - 0.01, v)) {
          const b = beam * -v[2] * dA; E += b;
          if (through > 0) { const c = land(g, x, y, zm, v); if (c >= 0) { s.sunMass[c] += b * through * 0.7; s.sunAir[c] += b * through * 0.3; } }
        }
        if (edge >= 0) s.sunAir[edge] += E * absorbed;
        watts += E * (through + absorbed); blocked += E * (1 - through - absorbed);
      }
    }
    s.gains.push({ id: o.id, label: o.label, room, watts, blocked });
  }
  // Piso do terraço, sem vidro.
  if (beam > 0) for (const c of rooms[ROOMS.findIndex((r) => r.id === 'terraco')]) if (seesSun(cx(c), 0.01, cz(c), v)) s.sunMass[c] += beam * v[1] * G * G * 0.7;
  for (const i of inp.items) for (const q of HEAT[i.type] ?? []) {
    const f = duty(q, hour % 24, dt); if (!f) continue;
    const cells = around(g, i); for (const c of cells) s.gear[c] += (q.watts * f) / cells.length;
  }
  return s;
}

/** Segue o raio de sol do vão para dentro até o piso, um móvel ou uma parede. */
function land(g: Grid, x: number, y: number, z: number, v: readonly [number, number, number]): number {
  const d = G / 2; let last = -1;
  for (let k = 0; k < 400; k++) {
    x -= v[0] * d; y -= v[1] * d; z -= v[2] * d;
    const c = cellAt(x, z), solid = !roomAt(x, z) && SOLIDS.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1);
    if (solid || c < 0) return last;
    if (g.air[c]) last = c;
    if (y <= 0.02 || y < g.top[c]) return last;
  }
  return last;
}
/** Células livres junto a um móvel, no mesmo cômodo: é onde o calor dele chega ao ar. */
export function around(g: Grid, i: Item, pad = 0.15): number[] {
  const a = (i.rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), home = roomAt(i.x, i.z), r = home ? ROOMS.indexOf(home) : -2, out: number[] = [];
  for (let k = 0; k < N; k++) {
    if (!g.air[k] || g.room[k] !== r) continue;
    const dx = cx(k) - i.x, dz = cz(k) - i.z;
    if (Math.abs(dx * c - dz * s) <= i.w / 2 + pad && Math.abs(dx * s + dz * c) <= i.d / 2 + pad) out.push(k);
  }
  return out;
}

/** Ligações das células com a fachada: parede opaca e vidro. */
export interface Shell { cell: number; x: number; z: number; wall: number; glass: number }
export function shell(g: Grid): Shell[] {
  const out: Shell[] = [];
  for (const w of WALLS.filter((w) => w.id.startsWith('fachada'))) for (let x = w.x0 + G / 2; x < w.x1; x += G) {
    let c = cellAt(x, w.z1 + G / 2); for (let k = 0; k < 6 && c >= 0 && !g.air[c]; k++) c += NX;
    if (c < 0 || c >= N || !g.air[c]) continue;
    const o = w.openings!.find((o) => x > o.a && x < o.b), h = o ? o.y1 - o.y0 : 0;
    out.push({ cell: c, x, z: w.z0 - 0.01, wall: (CEILING - h) * G, glass: h * G * (o?.kind === 'porta-vidro' && x > slidingPassage(o).a ? 0.3 : 1) });
  }
  return out;
}

/** Pares de células separadas por uma parede interna, por onde o calor passa devagar. */
const partitions = new WeakMap<Grid, Int32Array>();
function wallPairs(g: Grid): Int32Array {
  let out = partitions.get(g);
  if (!out) {
    const p: number[] = [], rooms = (c: number) => g.room[c] >= 0;
    for (let c = 0; c < N - 3 * NX; c++) if (g.air[c] && rooms(c)) for (const d of [1, NX]) {
      if ((d === 1 ? g.fx[c] : g.fz[c]) > 0.02) continue;
      for (let k = 1; k <= 3; k++) { const n = c + d * k; if (d === 1 && n % NX < k) break; if (g.air[n]) { if (rooms(n) && g.room[n] !== g.room[c]) p.push(c, n); break; } }
    }
    partitions.set(g, (out = Int32Array.from(p)));
  }
  return out;
}

/** Aparelho com termostato ligado neste passo: onde o frio sai, o cômodo que ele mede, potência máxima (W) e ajuste (°C). */
export interface Chiller { cells: number[]; room: number[]; watts: number; set: number }
export function chillers(g: Grid, items: Item[], hour: number, dt: number): Chiller[] {
  return items.flatMap((i) => {
    const k = COOLERS[i.type], r = roomAt(i.x, i.z), f = k ? duty(k, hour % 24, dt) : 0; if (!k || !r || !f) return [];
    const cells = around(g, i), n = ROOMS.indexOf(r), room: number[] = []; for (let c = 0; c < N; c++) if (g.air[c] && g.room[c] === n) room.push(c);
    return cells.length ? [{ cells, room, watts: k.watts * f, set: k.set }] : [];
  });
}

export interface State { air: Float64Array; mass: Float64Array }
export interface StepInput { flows: { wind: Flow; exchange: Flow; fans: Flow; exhaust: Flow }; mix: Float32Array; windScale: number; fanScale: number; src: Sources; cool?: Chiller[]; out: number; hall: number; sun: { v: readonly [number, number, number]; beam: number; diffuse: number }; dt: number }

/** Avança um passo: resolve o ar em equilíbrio e depois a massa, que responde devagar. */
export function advance(g: Grid, sh: Shell[], st: State, q: StepInput, tol = 0.004) {
  const D = new Float64Array(N), R = new Float64Array(N), E = new Float64Array(N), W = new Float64Array(N), S = new Float64Array(N), U = new Float64Array(N), hA = H_MASS * SURFACE * G * G;
  const { wind: a, exchange: b, fans: f, exhaust: e } = q.flows, kw = q.windScale, kf = q.fanScale * JET_SHARE;
  const link = (c: number, n: number, Q: number, free: number, east: boolean) => {
    const d = (MIXING + 0.12 * (q.mix[c] + q.mix[n]) * q.fanScale) * H * free * RHOCP, up = Math.max(0, Q) * RHOCP, down = Math.max(0, -Q) * RHOCP;
    // Ar que sai de c entra em n, e vice-versa.
    if (east) { E[c] = d + down; W[n] = d + up; } else { S[c] = d + down; U[n] = d + up; }
    D[c] += d + down; D[n] += d + up;
  };
  const cells = airCells(g);
  for (const c of cells) {
    if (g.fx[c]) link(c, c + 1, a.qx[c] * kw + b.qx[c] + f.qx[c] * kf + e.qx[c], g.fx[c], true);
    if (g.fz[c]) link(c, c + NX, a.qz[c] * kw + b.qz[c] + f.qz[c] * kf + e.qz[c], g.fz[c], false);
    D[c] += hA; R[c] = hA * st.mass[c] + q.src.sunAir[c] + q.src.gear[c] * 0.6;
    const v = Math.max(0, a.vent[c] * kw + b.vent[c] + f.vent[c] * kf + e.vent[c]) * RHOCP; D[c] += v; R[c] += v * (cz(c) > 3.5 ? q.hall : q.out);
  }
  for (const k of sh) { const u = U_GLASS * k.glass; D[k.cell] += u; R[k.cell] += u * q.out; }
  const T = st.air, w = 1.75;
  const solve = () => {
    for (let n = 0; n < 600; n++) {
      let worst = 0;
      for (let m = 0; m < cells.length; m++) {
        const c = cells[m], d = w * ((R[c] + E[c] * T[c + 1] + W[c] * T[c - 1] + S[c] * T[c + NX] + U[c] * T[c - NX]) / D[c] - T[c]);
        T[c] += d; if (d > worst) worst = d; else if (-d > worst) worst = -d;
      }
      if (worst < tol) break;
    }
  };
  solve();
  // O ar responde em proporção ao frio: resolve com o aparelho no máximo e fica com a parcela que leva o cômodo ao ajuste.
  for (const k of q.cool ?? []) {
    const mean = () => k.room.reduce((s, c) => s + T[c], 0) / k.room.length, warm = mean(); if (warm <= k.set) continue;
    const before = T.slice(), each = k.watts / k.cells.length;
    for (const c of k.cells) R[c] -= each;
    solve(); const part = Math.min(1, (warm - k.set) / Math.max(1e-6, warm - mean()));
    if (part < 1) { for (const c of k.cells) R[c] += each * (1 - part); for (const c of cells) T[c] = before[c] + (T[c] - before[c]) * part; }
  }
  const C = C_MASS * G * G, gain = new Float64Array(N), loss = new Float64Array(N).fill(hA);
  for (const c of cells) gain[c] = hA * T[c] + q.src.sunMass[c] + q.src.gear[c] * 0.4;
  for (const k of sh) {
    const lit = q.sun.beam > 0 && q.sun.v[2] < 0 && seesSun(k.x, 1.5, k.z, q.sun.v) ? q.sun.beam * -q.sun.v[2] : 0, u = U_WALL * k.wall;
    gain[k.cell] += u * (q.out + (PAINT * (lit + q.sun.diffuse)) / H_OUT); loss[k.cell] += u;
  }
  for (const c of cells) { const eq = gain[c] / loss[c]; st.mass[c] = eq + (st.mass[c] - eq) * Math.exp((-q.dt * 3600 * loss[c]) / C); }
  // Paredes internas passam calor entre cômodos, mesmo com as portas fechadas. Subpassos mantêm a conta estável.
  const pairs = wallPairs(g), share = (U_INNER * H * G * q.dt * 3600) / C / 8;
  for (let n = 0; n < 8; n++) for (let i = 0; i < pairs.length; i += 2) { const d = share * (st.mass[pairs[i + 1]] - st.mass[pairs[i]]); st.mass[pairs[i]] += d; st.mass[pairs[i + 1]] -= d; }
  // Superfícies próximas se igualam por radiação.
  for (let pass = 0; pass < 8 * q.dt * 2; pass++) {
    const m = st.mass.slice();
    for (const c of cells) {
      let d = 0;
      if (g.fx[c] > 0.2) d += m[c + 1] - m[c]; if (g.fx[c - 1] > 0.2) d += m[c - 1] - m[c];
      if (g.fz[c] > 0.2) d += m[c + NX] - m[c]; if (g.fz[c - NX] > 0.2) d += m[c - NX] - m[c];
      st.mass[c] += 0.2 * d;
    }
  }
}
