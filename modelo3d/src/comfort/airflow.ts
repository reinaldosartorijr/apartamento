/**
 * Fluxo de ar na planta. Resolve a pressão com vazão conservada em cada célula, u = K (F − ∇p):
 * o vento entra como pressão nas aberturas e o ventilador como força F ao longo do jato.
 * É uma aproximação para comparar disposições, não uma simulação de túnel de vento.
 */
import { ROOMS } from '../data/apartment';
import { typeOf } from '../data/catalog';
import { EXHAUST, JETS, SPILL, WIND_ANGLE, WIND_SPEED, type Scenario } from '../data/climate';
import type { Item } from '../data/currentLayout';
import { POINTS } from '../data/utilities';
import { G, N, NX, cellAt, cx, cz, type Grid, type Vent } from './grid';

const RHO = 1.2, CD = 0.6;
/** Velocidade (m/s) por Pa de diferença entre células vizinhas. ESTIMADO pela perda típica de um vão de porta. */
const K = 20;
export const H = 2.5;

/** Vazões (m³/s) pelas faces +x e +z e entrada por célula vinda de fora. */
export interface Flow { qx: Float64Array; qz: Float64Array; vent: Float64Array }
export interface AirField {
  wind: Flow; exchange: Flow; fans: Flow; exhaust: Flow;
  /** Velocidade extra sem direção (ventilador de teto). */
  mix: Float32Array;
}
const empty = (): Flow => ({ qx: new Float64Array(N), qz: new Float64Array(N), vent: new Float64Array(N) });

export const airCells = (g: Grid) => { const out = new Int32Array(g.air.reduce((s, a) => s + a, 0)); let n = 0; for (let c = 0; c < N; c++) if (g.air[c]) out[n++] = c; return out; };
/** Gradiente conjugado para −∇·(k∇p) + g p = b nas células com ar. */
export function solvePressure(g: Grid, kx: Float64Array, kz: Float64Array, sink: Float64Array, b: Float64Array, p = new Float64Array(N), tol = 1e-5): Float64Array {
  const D = new Float64Array(N), r = new Float64Array(N), z = new Float64Array(N), d = new Float64Array(N), q = new Float64Array(N), cells = airCells(g);
  for (const c of cells) D[c] = sink[c] + kx[c] + kz[c] + kx[c - 1] + kz[c - NX] + 1e-12;
  const mul = (v: Float64Array, out: Float64Array) => {
    for (let n = 0; n < cells.length; n++) { const c = cells[n]; out[c] = D[c] * v[c] - kx[c] * v[c + 1] - kz[c] * v[c + NX] - kx[c - 1] * v[c - 1] - kz[c - NX] * v[c - NX]; }
  };
  mul(p, q); let rz = 0, b2 = 0;
  for (const c of cells) { r[c] = b[c] - q[c]; z[c] = r[c] / D[c]; d[c] = z[c]; rz += r[c] * z[c]; b2 += (b[c] * b[c]) / D[c]; }
  const stop = Math.max(b2, 1e-30) * tol * tol;
  for (let n = 0; n < 1500 && rz > stop; n++) {
    mul(d, q); let dq = 0; for (let m = 0; m < cells.length; m++) { const c = cells[m]; dq += d[c] * q[c]; }
    if (dq <= 0) break;
    const a = rz / dq; let next = 0;
    for (let m = 0; m < cells.length; m++) { const c = cells[m]; p[c] += a * d[c]; r[c] -= a * q[c]; z[c] = r[c] / D[c]; next += r[c] * z[c]; }
    const be = next / rz; rz = next; for (let m = 0; m < cells.length; m++) { const c = cells[m]; d[c] = z[c] + be * d[c]; }
  }
  return p;
}

export function conduct(g: Grid) {
  const kx = new Float64Array(N), kz = new Float64Array(N), a = K * G * H;
  for (let c = 0; c < N; c++) { kx[c] = g.fx[c] * a; kz[c] = g.fz[c] * a; }
  return { kx, kz };
}

/** Pressão do vento em cada abertura (coeficientes ESTIMADOS para uma fachada plana). */
function windPressure(v: Vent, s: Scenario): number {
  const a = (WIND_ANGLE[s.from] * Math.PI) / 180, c = Math.cos(a), e = (v.x - 4.5) / 4.5, q = 0.5 * RHO * WIND_SPEED[s.wind] ** 2;
  // O hall é interno: fica perto da pressão média do prédio.
  if (v.hall) return (c > 0 ? -0.1 : 0.1) * q;
  const front = c > 0 ? 0.6 * c - 0.1 * e * e + (v.id === 'terraco' ? 0.05 : 0) : 0.3 * c;
  return (front + 0.3 * Math.sin(a) * e) * q;
}

export function windFlow(g: Grid, s: Scenario): Flow {
  const { kx, kz } = conduct(g), sink = new Float64Array(N), b = new Float64Array(N), p = new Float64Array(N);
  const P = g.vents.map((v) => windPressure(v, s)), f = empty();
  for (let pass = 0; pass < 5; pass++) {
    sink.fill(0); b.fill(0);
    g.vents.forEach((v, n) => v.cells.forEach((c, i) => {
      const dp = Math.max(1e-4, pass ? Math.abs(P[n] - p[c]) : Math.abs(P[n]) / 2), k = CD * v.areas[i] * (v.hall ? 0.2 : 1) * Math.sqrt(2 / (RHO * dp));
      sink[c] += k; b[c] += k * P[n];
    }));
    solvePressure(g, kx, kz, sink, b, p, pass < 4 ? 1e-3 : 1e-5);
  }
  for (let c = 0; c < N; c++) if (g.air[c]) {
    if (kx[c]) f.qx[c] = kx[c] * (p[c] - p[c + 1]);
    if (kz[c]) f.qz[c] = kz[c] * (p[c] - p[c + NX]);
    f.vent[c] = b[c] - sink[c] * p[c];
  }
  return f;
}

const BATH = ROOMS.findIndex((r) => r.id === 'banho');
/** Ponto que joga ar da casa para fora: célula e vazão (m³/s). */
export interface Drain { cell: number; q: number }
/** O exaustor do banho e o duto do ar portátil tiram ar da casa, e a reposição entra pelas aberturas, conforme a facilidade de cada uma. */
export function exhaustFlow(g: Grid, on: boolean, ducts: Drain[] = []): Flow {
  const f = empty(), e = POINTS.find((p) => p.kind === 'exaustor')!, drains = [...(on ? [{ cell: cellAt(e.x, e.z), q: EXHAUST / 3600 }] : []), ...ducts].filter((d) => d.cell >= 0 && g.air[d.cell]);
  if (!drains.length || !g.vents.length) return f;
  const { kx, kz } = conduct(g), sink = new Float64Array(N), b = new Float64Array(N), p = new Float64Array(N);
  for (const d of drains) b[d.cell] -= d.q;
  for (let pass = 0; pass < 5; pass++) {
    sink.fill(0);
    for (const v of g.vents) v.cells.forEach((c, i) => { sink[c] += CD * v.areas[i] * (v.hall ? 0.2 : 1) * Math.sqrt(2 / (RHO * Math.max(1e-4, Math.abs(p[c])))); });
    solvePressure(g, kx, kz, sink, b, p, pass < 4 ? 1e-3 : 1e-6);
  }
  for (let c = 0; c < N; c++) if (g.air[c]) {
    if (kx[c]) f.qx[c] = kx[c] * (p[c] - p[c + 1]);
    if (kz[c]) f.qz[c] = kz[c] * (p[c] - p[c + NX]);
    f.vent[c] = b[c] - sink[c] * p[c];
  }
  return f;
}

/**
 * Troca de ar por um vão único (m³/s), em função do vento e da diferença de temperatura.
 * Expressão empírica do tipo de Gids e Phaff; coeficientes de memória, não conferidos na fonte.
 */
export const singleSided = (area: number, height: number, wind: number, dT = 2) => 0.5 * area * Math.sqrt(0.001 * wind * wind + 0.0035 * height * dT + 0.01);

/** Cada vão respira sozinho: entra ar por metade da largura e sai pela outra. */
export function exchangeFlow(g: Grid, s: Scenario): Flow {
  const { kx, kz } = conduct(g), b = new Float64Array(N), f = empty(), V = WIND_SPEED[s.wind];
  for (const v of g.vents) {
    if (v.cells.length < 2) continue;
    const q = singleSided(v.area, v.area / (v.cells.length * G), V) * (v.hall ? 0.5 : 1), half = split(v.areas);
    v.cells.forEach((c, i) => { const d = q * half[i]; b[c] += d; f.vent[c] += d; });
  }
  const door = g.balcony.map((c) => g.fz[c] * G * H), area = door.reduce((x, y) => x + y, 0), imposed = new Map<number, number>();
  if (g.balcony.length > 1) {
    const half = split(door), q = singleSided(area, area / (door.length * G), V);
    g.balcony.forEach((c, i) => { const d = q * half[i]; imposed.set(c, d); kz[c] = 0; b[c] -= d; b[c + NX] += d; });
  }
  const p = solvePressure(g, kx, kz, new Float64Array(N), b);
  for (let c = 0; c < N; c++) if (g.air[c]) {
    if (kx[c]) f.qx[c] = kx[c] * (p[c] - p[c + 1]);
    f.qz[c] = imposed.get(c) ?? (kz[c] ? kz[c] * (p[c] - p[c + NX]) : 0);
  }
  return f;
}
/** Pesos que somam +1 na primeira metade da área e −1 na segunda. */
function split(areas: number[]): number[] {
  const total = areas.reduce((a, b) => a + b, 0); let at = 0;
  return areas.map((a) => { const lo = at, hi = (at += a), m = total / 2, left = Math.max(0, Math.min(hi, m) - lo); return (left - (a - left)) / m; });
}

export const fanDir = (rot: number): [number, number] => [Math.sin((rot * Math.PI) / 180), Math.cos((rot * Math.PI) / 180)];
/** Velocidade do jato livre de um ventilador em um ponto, sem obstáculos. */
export function jetSpeed(i: Item, x: number, z: number, rot = i.rot): number {
  const j = JETS[i.type]; if (!j) return 0;
  const [dx, dz] = fanDir(rot), s = (x - i.x) * dx + (z - i.z) * dz, t = (x - i.x) * dz - (z - i.z) * dx;
  if (s < 0 || s > j.reach + 0.8) return 0;
  const w = j.r + 0.13 * s, fade = Math.min(1, Math.max(0, (j.reach + 0.8 - s) / 0.8));
  return (j.v / (1 + s * 0.75)) * Math.exp(-((t / w) ** 2)) * fade;
}
/** Distância livre (m) à frente do ventilador até um obstáculo que barre a maior parte do ar. */
export function clearAhead(g: Grid, i: Item, rot = i.rot, max = 4): number {
  const [dx, dz] = fanDir(rot); let prev = -1;
  for (let s = i.d / 2 + 0.1; s < max; s += 0.05) {
    const c = cellAt(i.x + dx * s, i.z + dz * s);
    if (c === prev) continue;
    if (c < 0 || !g.air[c] || g.free[c] < 0.4 || (prev >= 0 && !linked(g, prev, c))) return s;
    prev = c;
  }
  return max;
}
/** Há passagem entre duas células vizinhas (aceita diagonal)? */
export function linked(g: Grid, a: number, b: number): boolean {
  const step = (p: number, d: number) => (d === 1 ? g.fx[p] : d === -1 ? g.fx[p - 1] : d === NX ? g.fz[p] : g.fz[p - NX]) > 0.3;
  const di = (b % NX) - (a % NX), dj = Math.floor(b / NX) - Math.floor(a / NX);
  if (Math.abs(di) > 1 || Math.abs(dj) > 1) return false;
  if (!di || !dj) return step(a, di || dj * NX);
  return (step(a, di) && step(a + di, dj * NX)) || (step(a, dj * NX) && step(a + dj * NX, di));
}

export function fanFlow(g: Grid, items: Item[]): { flow: Flow; mix: Float32Array } {
  const { kx, kz } = conduct(g), f = empty(), mix = new Float32Array(N), ux = new Float64Array(N), uz = new Float64Array(N), b = new Float64Array(N), sink = new Float64Array(N);
  let any = false;
  for (const i of items) {
    if (JETS[i.type]) {
      any = true; const [dx, dz] = fanDir(i.rot), from = cellAt(i.x + dx * (i.d / 2 + 0.06), i.z + dz * (i.d / 2 + 0.06));
      // O jato só alcança células ligadas em linha reta ao ventilador.
      for (let c = 0; c < N; c++) if (g.air[c]) {
        const v = jetSpeed(i, cx(c), cz(c)); if (v < 0.03 || from < 0 || !sight(g, from, c)) continue;
        ux[c] += v * dx; uz[c] += v * dz;
      }
    } else if (typeOf(i.type).ceilingFan) {
      const home = cellAt(i.x, i.z), R = i.w / 2; if (home < 0) continue; any = true;
      for (let c = 0; c < N; c++) if (g.air[c] && g.room[c] === g.room[home]) {
        const x = cx(c) - i.x, z = cz(c) - i.z, r = Math.hypot(x, z) || 0.01, v = r < R * 1.2 ? 0.9 : Math.max(0.15, 0.9 - 0.45 * (r - R * 1.2));
        mix[c] = Math.max(mix[c], v); ux[c] += (-z / r) * v * 0.3; uz[c] += (x / r) * v * 0.3;
      }
      spill(g, g.room[home], mix, ux, uz);
    }
  }
  if (!any) return { flow: f, mix };
  for (let c = 0; c < N; c++) if (g.air[c]) {
    if (kx[c]) { const q = ((ux[c] + ux[c + 1]) / 2) * g.fx[c] * G * H; f.qx[c] = q; b[c] -= q; b[c + 1] += q; }
    if (kz[c]) { const q = ((uz[c] + uz[c + NX]) / 2) * g.fz[c] * G * H; f.qz[c] = q; b[c] -= q; b[c + NX] += q; }
  }
  // Um ventilador solto no cômodo faz o ar girar, mas não empurra a casa contra a rua: nada passa pelas aberturas.
  const p = solvePressure(g, kx, kz, sink, b);
  for (let c = 0; c < N; c++) if (g.air[c]) {
    if (kx[c]) f.qx[c] += kx[c] * (p[c] - p[c + 1]);
    if (kz[c]) f.qz[c] += kz[c] * (p[c] - p[c + NX]);
  }
  return { flow: f, mix };
}

/**
 * O ar mexido por um ventilador de teto passa pelos vãos abertos e perde força com a distância.
 * Em cada vão ele sai por uma metade e volta pela outra, porque o cômodo não pode encher nem esvaziar.
 */
function spill(g: Grid, home: number, mix: Float32Array, ux: Float64Array, uz: Float64Array) {
  const steps = [1, -1, NX, -NX], open = (c: number, d: number) => (d > 0 ? (d === 1 ? g.fx : g.fz)[c] : (d === -1 ? g.fx : g.fz)[c + d]);
  const out = new Float32Array(N), queue: number[] = [];
  const give = (c: number, v: number) => { if (v > 0.005 && v > out[c]) { out[c] = v; queue.push(c); } };
  for (const d of steps) {
    const edge: number[] = []; for (let c = 0; c < N; c++) if (g.air[c] && g.room[c] === home && g.air[c + d] && g.room[c + d] !== home && open(c, d) > 0.3) edge.push(c);
    const along = Math.abs(d) === 1 ? NX : 1;
    for (let a = 0; a < edge.length;) {
      let b = a + 1; while (b < edge.length && edge[b] === edge[b - 1] + along) b++;
      const gap = edge.slice(a, b), mean = (gap.reduce((s, c) => s + mix[c], 0) / gap.length) * SPILL.share; a = b;
      for (const c of gap) give(c + d, mix[c] * SPILL.share * open(c, d));
      if (gap.length < 2) continue;
      gap.forEach((c0, k) => {
        const way = -Math.sin(((k + 0.5) / gap.length - 0.5) * 2 * Math.PI) * mean;
        for (let n = 0, c = c0; n * G < SPILL.reach && g.air[c]; n++, c += d) {
          const v = way * Math.exp((-n * G) / SPILL.reach); if (Math.abs(d) === 1) ux[c] += v * d; else uz[c] += v * Math.sign(d);
          if (open(c, d) <= 0.3) break;
        }
      });
    }
  }
  const fade = Math.exp(-G / SPILL.reach);
  for (let k = 0; k < queue.length; k++) { const c = queue[k]; for (const d of steps) if (g.air[c + d] && g.room[c + d] !== home && open(c, d) > 0.3) give(c + d, out[c] * fade); }
  for (let c = 0; c < N; c++) mix[c] = Math.max(mix[c], out[c]);
}
function sight(g: Grid, a: number, b: number): boolean {
  const ax = cx(a), az = cz(a), dx = cx(b) - ax, dz = cz(b) - az, n = Math.ceil(Math.hypot(dx, dz) / (G * 0.7)); let prev = a;
  for (let k = 1; k <= n; k++) { const c = cellAt(ax + (dx * k) / n, az + (dz * k) / n); if (c === prev) continue; if (c < 0 || !g.air[c] || !linked(g, prev, c)) return false; prev = c; }
  return true;
}

/** Velocidade (m/s) no centro das células, somando as parcelas com os pesos dados. O ar que entra pela fachada corre para +z; o exaustor puxa para cima. */
export function velocity(g: Grid, parts: [Flow, number][]): { u: Float32Array; w: Float32Array } {
  const u = new Float32Array(N), w = new Float32Array(N);
  for (let c = 0; c < N; c++) if (g.air[c]) {
    let l = 0, r = 0, a = 0, b = 0;
    for (const [f, k] of parts) { r += k * f.qx[c]; b += k * f.qz[c]; l += k * (f.qx[c - 1] || 0); a += k * (f.qz[c - NX] + (cz(c) > 3.5 || g.room[c] === BATH ? 0 : f.vent[c])); }
    const A = G * H * Math.max(0.15, g.free[c]); u[c] = (l + r) / 2 / A; w[c] = (a + b) / 2 / A;
  }
  return { u, w };
}
/** Vazão de ar novo que entra na casa vinda de fora (m³/s). */
export const intake = (f: Flow) => f.vent.reduce((s, q) => s + Math.max(0, q), 0);

/** Dificuldade do ar em ir das aberturas até um cômodo: só a geometria conta. `cellsOf` fixa as células comparadas. */
export function pathResistance(g: Grid, roomId: string, cellsOf = g): number {
  const { kx, kz } = conduct(g), sink = new Float64Array(N), b = new Float64Array(N), r = ROOMS.findIndex((x) => x.id === roomId);
  for (const v of g.vents) v.cells.forEach((c, i) => { sink[c] += K * v.areas[i]; });
  const cells: number[] = []; for (let c = 0; c < N; c++) if (cellsOf.air[c] && g.air[c] && g.room[c] === r) cells.push(c);
  if (!cells.length) return Infinity;
  for (const c of cells) b[c] = 1 / cells.length;
  const p = solvePressure(g, kx, kz, sink, b, undefined, 1e-3); let s = 0; for (const c of cells) s += p[c]; return s / cells.length;
}
