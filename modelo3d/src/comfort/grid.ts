/** Grade vista de cima onde o ar e o calor são calculados. Pura, sem dependência da cena. */
import { CEILING, PARAPET, ROOMS, SLABS, WALLS, roomAt, slidingPassage, type Opening, type Rect, type Wall } from '../data/apartment';
import { typeOf } from '../data/catalog';
import { AIR_BLOCK, SHADES, SHUTTER, type OpenShare } from '../data/climate';
import type { Item } from '../data/currentLayout';
import { DOORS, SOLIDS, footprint, rectPoly, type Pt } from '../editor/rules';

/** Lado da célula (m). */
export const G = 0.1;
/** A grade tem uma linha vazia em cada ponta, para os cálculos não precisarem testar a borda. */
export const X0 = 0, Z0 = PARAPET.z1 - G, NX = 90, NZ = 52, N = NX * NZ;
export const cx = (c: number) => X0 + ((c % NX) + 0.5) * G;
export const cz = (c: number) => Z0 + (Math.floor(c / NX) + 0.5) * G;
export const cellAt = (x: number, z: number) => {
  const i = Math.floor((x - X0) / G), j = Math.floor((z - Z0) / G);
  return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i;
};

export interface GridInput {
  items: Item[];
  /** Portas e janelas que não estão fechadas à parte, pelo id. */
  isOpen: (id: string) => boolean;
  /** Parcela das janelas dos quartos coberta pela persiana de enrolar (0 a 1). */
  shutters: number;
  /** Parcela aberta de cada grupo de aberturas neste horário (0 a 1). */
  windows: OpenShare;
}

const WINDOWS = new Set(DOORS.filter(({ o }) => o.kind === 'janela').map(({ o }) => o.id));
/** Estado de cada vão: janela sem registro conta como aberta; porta, como fechada. */
export const openIn = (doors: Record<string, boolean>) => (id: string) => doors[id] ?? WINDOWS.has(id);

/** Ligação com o exterior (ou com o hall do prédio). */
export interface Vent {
  id: string; label: string; room: string;
  /** Células que encostam na abertura e área livre de cada uma (m²). */
  cells: number[]; areas: number[];
  area: number;
  /** Parcela do vão coberta por cortina ou persiana interna. */
  covered: number;
  hall?: boolean;
  x: number; z: number;
}

export interface Grid {
  /** 1 onde há ar. */
  air: Uint8Array;
  /** Cômodo de cada célula (índice em ROOMS, -1 = vão de porta ou fora). */
  room: Int8Array;
  /** Parcela livre da altura em cada célula e em cada face para +x e +z. */
  free: Float32Array; fx: Float32Array; fz: Float32Array;
  vents: Vent[];
  /** Faces do vão da porta do terraço, da esquerda para a direita. */
  balcony: number[];
  /** Topo do obstáculo mais alto apoiado na célula, para saber onde o sol bate. */
  top: Float32Array;
}

type Span = [number, number];
interface Block { poly: Pt[]; box: Rect; y: Span }
const bounds = (p: Pt[]): Rect => ({ x0: Math.min(...p.map((q) => q[0])), x1: Math.max(...p.map((q) => q[0])), z0: Math.min(...p.map((q) => q[1])), z1: Math.max(...p.map((q) => q[1])) });
const block = (poly: Pt[], y: Span): Block => ({ poly, box: bounds(poly), y });

/** Segmento cruza ou toca o interior de um polígono convexo. */
function crosses(b: Block, ax: number, az: number, bx: number, bz: number): boolean {
  const r = b.box;
  if (Math.max(ax, bx) < r.x0 || Math.min(ax, bx) > r.x1 || Math.max(az, bz) < r.z0 || Math.min(az, bz) > r.z1) return false;
  let t0 = 0, t1 = 1, area = 0;
  const p = b.poly;
  for (let k = 0; k < p.length; k++) { const q = p[(k + 1) % p.length]; area += p[k][0] * q[1] - q[0] * p[k][1]; }
  const s = Math.sign(area);
  for (let k = 0; k < p.length; k++) {
    const [px, pz] = p[k], [qx, qz] = p[(k + 1) % p.length], ex = qx - px, ez = qz - pz;
    const d0 = (ex * (az - pz) - ez * (ax - px)) * s, d1 = (ex * (bz - pz) - ez * (bx - px)) * s;
    if (d0 < 0 && d1 < 0) return false;
    if (d0 < 0) t0 = Math.max(t0, d0 / (d0 - d1)); else if (d1 < 0) t1 = Math.min(t1, d0 / (d0 - d1));
  }
  return t0 <= t1;
}
function openHeight(spans: Span[], H: number): number {
  if (!spans.length) return 1;
  let used = 0, at = 0;
  for (const [a, b] of [...spans].sort((p, q) => p[0] - q[0])) { const lo = Math.max(a, at), hi = Math.min(b, H); if (hi > lo) { used += hi - lo; at = hi; } }
  return Math.max(0, 1 - used / H);
}

export const airBlocks = (i: Item) => !typeOf(i.type).soft && (AIR_BLOCK[i.type] ?? 1) > 0;
const itemBlocks = (i: Item): Block[] => (airBlocks(i) ? footprint(i).map((p) => block(p, [i.y, i.y + i.h * (AIR_BLOCK[i.type] ?? 1)])) : []);
const WALL_BLOCKS = SOLIDS.map((b) => block(rectPoly(b), [b.y0, b.y1]));
/** Frestas: porta fechada e janela fechada ainda deixam passar um pouco. */
const GAP = 0.012;

/** Cortinas e persianas internas diante de um vão: trecho coberto e tipo. */
export function shadesOn(w: Wall, o: Opening, items: Item[]) {
  return items.flatMap((i) => {
    const s = SHADES[i.type]; if (!s) return [];
    const along = w.axis === 'x' ? i.x : i.z, across = w.axis === 'x' ? i.z - w.z1 : i.x - w.x1;
    const a = Math.max(o.a, along - i.w / 2), b = Math.min(o.b, along + i.w / 2);
    return Math.abs(across) < 0.3 && b - a > 0.02 && i.y < o.y1 - 0.3 && i.y + i.h > o.y0 + 0.3 ? [{ a, b, s, item: i }] : [];
  });
}

export function buildGrid(input: GridInput): Grid {
  const air = new Uint8Array(N), room = new Int8Array(N).fill(-1), free = new Float32Array(N), fx = new Float32Array(N), fz = new Float32Array(N), top = new Float32Array(N);
  const items = input.items.flatMap(itemBlocks), shut: Block[] = [];
  for (const { wall: w, o } of DOORS) {
    if (o.kind === 'janela' || o.id === 'porta-entrada') continue;
    const open = input.isOpen(o.id) && (o.kind !== 'porta-vidro' || input.windows.terraco > 0);
    const at = (a: number, b: number) => rectPoly(w.axis === 'x' ? { x0: a, x1: b, z0: w.z0, z1: w.z1 } : { x0: w.x0, x1: w.x1, z0: a, z1: b });
    if (!open) shut.push(block(at(o.a, o.b), [o.y0, o.y1 - (o.y1 - o.y0) * GAP]));
    else if (o.kind === 'porta-vidro') shut.push(block(at(o.a, slidingPassage(o).a), [o.y0, o.y1]));
  }
  const inDoor = (x: number, z: number) => DOORS.some(({ wall: w, o }) => o.kind !== 'janela' && o.id !== 'porta-entrada' && x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1 && (w.axis === 'x' ? x > o.a && x < o.b : z > o.a && z < o.b));
  const height = (c: number) => (room[c] >= 0 ? ROOMS[room[c]].ceiling ?? CEILING : CEILING);
  // Alturas barradas em cada célula (d = 0) e no trecho até a vizinha de x ou de z.
  const at: Span[][] = [], right: Span[][] = [], down: Span[][] = [];
  for (const b of [...WALL_BLOCKS, ...shut, ...items]) {
    const i0 = Math.max(0, Math.floor((b.box.x0 - X0) / G) - 1), i1 = Math.min(NX - 1, Math.ceil((b.box.x1 - X0) / G)), j0 = Math.max(0, Math.floor((b.box.z0 - Z0) / G) - 1), j1 = Math.min(NZ - 1, Math.ceil((b.box.z1 - Z0) / G));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const c = j * NX + i, x = cx(c), z = cz(c);
      if (crosses(b, x, z, x, z)) (at[c] ??= []).push(b.y);
      if (crosses(b, x, z, x + G, z)) (right[c] ??= []).push(b.y);
      if (crosses(b, x, z, x, z + G)) (down[c] ??= []).push(b.y);
    }
  }
  for (let c = 0; c < N; c++) {
    const x = cx(c), z = cz(c), r = roomAt(x, z);
    room[c] = r ? ROOMS.indexOf(r) : -1;
    if (!r && !inDoor(x, z) && !(x > 1.5 && x < 1.645 && z > 1.99 && z < 4.05)) continue;
    free[c] = openHeight(at[c] ?? [], height(c));
    air[c] = free[c] > 0.02 ? 1 : 0;
  }
  for (const b of items) if (b.y[0] < 0.9) for (let c = 0; c < N; c++) if (b.y[1] > top[c] && crosses(b, cx(c), cz(c), cx(c), cz(c))) top[c] = b.y[1];
  for (let c = 0; c < N - NX; c++) {
    if (!air[c]) continue;
    if (air[c + 1]) fx[c] = openHeight(right[c] ?? [], Math.min(height(c), height(c + 1)));
    if (air[c + NX]) fz[c] = openHeight(down[c] ?? [], Math.min(height(c), height(c + NX)));
  }
  // Porta do terraço só em parte aberta, ou com cortina, segura parte do ar.
  const terrace = DOORS.find(({ o }) => o.kind === 'porta-vidro')!, over = shadesOn(terrace.wall, terrace.o, input.items), doorway = balcony(fz);
  for (const c of doorway) fz[c] *= over.filter((s) => cx(c) >= s.a && cx(c) <= s.b).reduce((m, s) => Math.min(m, s.s.air), 1) * (input.windows.terraco || 1);
  return { air, room, free, fx, fz, top, vents: vents(air, input), balcony: doorway };
}

function vents(air: Uint8Array, input: GridInput): Vent[] {
  const out: Vent[] = [];
  const add = (v: Omit<Vent, 'cells' | 'areas' | 'area'>, a: number, b: number, z: number, height: (x: number) => number) => {
    const cells: number[] = [], areas: number[] = [];
    for (let x = a + G / 2; x < b; x += G) { const c = cellAt(x, z); if (c >= 0 && air[c] && !cells.includes(c)) { cells.push(c); areas.push(G * height(x)); } }
    if (cells.length) out.push({ ...v, cells, areas, area: areas.reduce((s, q) => s + q, 0) });
  };
  for (const { wall: w, o } of DOORS) {
    if (o.kind === 'janela') {
      const sh = shadesOn(w, o, input.items), width = o.b - o.a, H = o.y1 - o.y0 - (o.shutter ? 0.2 : 0.06);
      const at = (x: number) => sh.filter((s) => x >= s.a && x <= s.b).reduce((m, s) => Math.min(m, s.s.air), 1) * (o.shutter ? 1 - input.shutters * (1 - SHUTTER.air) : 1);
      // Duas folhas de correr: só metade da largura abre. A veneziana fixa da área de serviço ventila sempre.
      const grille = o.grille ? 0.15 : 0, sash = Math.max(GAP, 0.5 * (input.isOpen(o.id) ? input.windows[o.group!] : 0)) * (H - (o.grille ? 0.34 : 0));
      const mid = (o.a + o.b) / 2, z = w.z1 + G / 2;
      add({ id: o.id, label: o.label, room: roomAt(mid, w.z1 + 0.1)!.id, x: mid, z: w.z1 + 0.15, covered: covered(sh, width) }, o.a, o.b, z, (x) => (sash + grille) * at(x));
    } else if (o.id === 'porta-entrada' && input.isOpen(o.id)) {
      add({ id: o.id, label: o.label, room: 'estar', hall: true, x: (o.a + o.b) / 2, z: w.z0 - 0.15, covered: 0 }, o.a, o.b, w.z0 - G / 2, () => o.y1);
    }
  }
  add({ id: 'terraco', label: 'Frente do terraço', room: 'terraco', x: (PARAPET.x0 + PARAPET.x1) / 2, z: PARAPET.z1 + 0.15, covered: 0 }, PARAPET.x0, PARAPET.x1, PARAPET.z1 + G / 2, () => (CEILING - PARAPET.curb) * 0.85);
  return out;
}
/** Parcela da largura coberta, sem contar duas vezes cortinas sobrepostas. */
export function covered(sh: { a: number; b: number }[], width: number) {
  let used = 0, at = -Infinity;
  for (const s of [...sh].sort((p, q) => p.a - q.a)) { const lo = Math.max(s.a, at); if (s.b > lo) { used += s.b - lo; at = s.b; } }
  return used / width;
}


function balcony(fz: Float32Array): number[] {
  const w = WALLS.find((w) => w.id === 'fachada-estar')!, o = w.openings![0], p = slidingPassage(o), out: number[] = [];
  for (let x = p.a + G / 2; x < p.b; x += G) { const c = cellAt(x, (w.z0 + w.z1) / 2 - G / 2); if (c >= 0 && fz[c] > 0.1) out.push(c); }
  return out;
}

/** Trecho livre até o sol: nenhuma parede, laje ou mureta no caminho. */
export function seesSun(x: number, y: number, z: number, v: readonly [number, number, number]): boolean {
  const hit = (b: Rect & { y0: number; y1: number }) => {
    let t0 = 1e-4, t1 = Infinity;
    for (const [p, d, lo, hi] of [[x, v[0], b.x0, b.x1], [y, v[1], b.y0, b.y1], [z, v[2], b.z0, b.z1]]) {
      if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue; }
      const a = (lo - p) / d, c = (hi - p) / d; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
    }
    return t0 < t1;
  };
  return !SOLIDS.some(hit) && !SLABS.some((s) => hit({ ...s, y0: CEILING, y1: CEILING + 0.14 })) && !hit({ ...PARAPET, y0: 0, y1: PARAPET.curb });
}
