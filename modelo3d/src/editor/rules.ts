/** Regras puras de encaixe, sobreposição e circulação. Sem dependência da cena. */
import { CEILING, PARAPET, ROOMS, SOFFITS, WALLS, roomAt, slidingPassage, wallBoxes, type Box, type Opening, type Rect, type Room, type Wall } from '../data/apartment';
import { typeOf, type TypeId } from '../data/catalog';
import type { Item } from '../data/currentLayout';
import { CEILING_LIGHTS } from '../data/utilities';

export type Pt = [number, number];
const R = Math.PI / 180;
export const round = (v: number, s: number) => Math.round(Math.round(v / s) * s * 1e4) / 1e4;

export function corners(i: Pick<Item, 'x' | 'z' | 'w' | 'd' | 'rot'>, shrink = 0): Pt[] {
  const c = Math.cos(i.rot * R), s = Math.sin(i.rot * R);
  const hw = Math.max(i.w / 2 - shrink, 0.001), hd = Math.max(i.d / 2 - shrink, 0.001);
  return ([[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]] as Pt[]).map(([a, b]) => [i.x + a * c + b * s, i.z - a * s + b * c]);
}
/** Medidas das partes do sofá em L: assento principal e chaise no lado +x. */
export function chaiseParts(w: number, d: number) {
  const arm = Math.min(0.18, w * 0.16), seat = Math.min(0.95, d), inner = w - 2 * arm, n = Math.max(1, Math.round(inner / 0.62));
  return { arm, seat, inner, n, chaise: inner / n + arm };
}
/** Medidas do canto alemão: banco principal ao longo de `w`, no fundo, e braço no lado -x até a frente. */
export function cornerBenchParts(w: number, d: number) {
  const seat = Math.min(0.45, w * 0.45, d * 0.45);
  return { seat, arm: d - seat };
}
/** Formato do duto: lado da janela (1 = +x), altura da vedação, altura do furo a partir da base da vedação e altura da saída do aparelho a partir da base do item. */
export interface DuctShape { side: 1 | -1; panel?: number; hole?: number; start?: number }
export const DUCTS: Partial<Record<TypeId, DuctShape>> = {
  'duto-janela': { side: 1 }, 'duto-janela-direita': { side: -1 },
  // A vedação para embaixo da veneziana fixa, que não pode ser coberta: ela ventila o gás.
  'duto-area-servico': { side: 1, panel: 0.73, hole: 0.365 },
  // Porta de correr: a vedação ocupa a altura toda do vão, e o furo fica abaixo do interruptor ao lado.
  'duto-porta-terraco': { side: -1, panel: 2.07, hole: 0.87, start: 0.64 },
};
/** Pontas do duto do ar portátil, no referencial do item: saída do aparelho na frente e furo da vedação da janela no fundo, do outro lado. */
export function ductEnds(w: number, d: number, h: number, shape: DuctShape | 1 | -1 = 1) {
  const s: DuctShape = typeof shape === 'number' ? { side: shape } : shape, { side } = s;
  const r = 0.07, strip = 0.2, panel = Math.min(s.panel ?? 1.2, h), hole = [side * (w / 2 - strip / 2), h - panel + Math.min(s.hole ?? 0.4, panel / 2), -d / 2 + 0.02];
  return { r, strip, panel, start: [side * (-w / 2 + r + 0.02), s.start ?? 0.05, d / 2 - r - 0.01] as [number, number, number], hole: hole as [number, number, number] };
}
/** Contornos ocupados no piso; o sofá em L e o canto alemão têm dois. */
export function footprint(i: Item, shrink = 0): Pt[][] {
  if (i.type !== 'sofa-chaise' && i.type !== 'canto-alemao') return [corners(i, shrink)];
  const c = Math.cos(i.rot * R), s = Math.sin(i.rot * R);
  const part = (lx: number, lz: number, w: number, d: number) => corners({ x: i.x + lx * c + lz * s, z: i.z - lx * s + lz * c, w, d, rot: i.rot }, shrink);
  if (i.type === 'canto-alemao') {
    const { seat } = cornerBenchParts(i.w, i.d);
    return [part(0, -(i.d - seat) / 2, i.w, seat), part(-(i.w - seat) / 2, 0, seat, i.d)];
  }
  const { seat, chaise } = chaiseParts(i.w, i.d);
  return [part(0, -(i.d - seat) / 2, i.w, seat), part((i.w - chaise) / 2, 0, chaise, i.d)];
}
const touches = (a: Pt[][], b: Pt[][]) => a.some((p) => b.some((q) => polysOverlap(p, q)));
export const rectPoly = (r: Rect): Pt[] => [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]];

/** Teste de eixos separadores entre dois polígonos convexos. */
export function polysOverlap(a: Pt[], b: Pt[]): boolean {
  for (const p of [a, b]) for (let i = 0; i < p.length; i++) {
    const [x0, z0] = p[i], [x1, z1] = p[(i + 1) % p.length];
    const nx = z1 - z0, nz = x0 - x1;
    const range = (q: Pt[]) => { const v = q.map(([x, z]) => x * nx + z * nz); return [Math.min(...v), Math.max(...v)]; };
    const [a0, a1] = range(a), [b0, b1] = range(b);
    if (a1 <= b0 || b1 <= a0) return false;
  }
  return true;
}
const TOL = 0.015;
const vertical = (a0: number, a1: number, b0: number, b1: number) => a0 < b1 - TOL && b0 < a1 - TOL;
export const inside = (i: Item, x: number, z: number) => {
  const c = Math.cos(i.rot * R), s = Math.sin(i.rot * R), dx = x - i.x, dz = z - i.z;
  return Math.abs(dx * c - dz * s) <= i.w / 2 && Math.abs(dx * s + dz * c) <= i.d / 2;
};

export const SOLIDS: (Box & { wall: string })[] = WALLS.flatMap((w) => wallBoxes(w).map((b) => ({ ...b, wall: w.id })));
export const DOORS: { wall: Wall; o: Opening }[] = WALLS.flatMap((w) => (w.openings ?? []).map((o) => ({ wall: w, o })));

export const hitsWall = (i: Item): boolean =>
  SOLIDS.some((b) => vertical(i.y, i.y + i.h, b.y0, b.y1) && touches(footprint(i, TOL), [rectPoly(b)]))
  || SOFFITS.some((b) => i.y + i.h > b.y0 + TOL && touches(footprint(i, TOL), [rectPoly(b)]));

export function itemsOverlap(a: Item, b: Item): boolean {
  const ta = typeOf(a.type), tb = typeOf(b.type);
  if (ta.soft || tb.soft) return false;
  if ((ta.tucks && tb.table) || (tb.tucks && ta.table)) return false;
  return vertical(a.y, a.y + a.h, b.y, b.y + b.h) && touches(footprint(a, TOL), footprint(b, TOL));
}

/** Largura do batente de cada lado do vão, medida no desenho da planta. */
export const JAMB = 0.045;
/** Dobradiça, folha fechada e folha aberta de uma porta de giro, já descontado o batente. */
export function doorGeometry(w: Wall, o: Opening) {
  const x = w.axis === 'x';
  const len = o.b - o.a - 2 * JAMB, dir = o.hinge === 'b' ? -1 : 1, hingeAt = (o.hinge === 'b' ? o.b : o.a) + dir * JAMB;
  const face = x ? (o.swing === 1 ? w.z1 : w.z0) : (o.swing === 1 ? w.x1 : w.x0);
  const hinge: Pt = x ? [hingeAt, face] : [face, hingeAt];
  const closed: Pt = x ? [dir, 0] : [0, dir];
  const open: Pt = x ? [0, o.swing!] : [o.swing!, 0];
  return { len, hinge, closed, open };
}

/** Área varrida pela folha, da porta fechada à aberta (setor de 90°, convexo). */
export function doorSweep(w: Wall, o: Opening): Pt[] {
  const g = doorGeometry(w, o), out: Pt[] = [g.hinge];
  for (let a = 0; a <= 90; a += 3) {
    const c = g.len * Math.cos(a * R), s = g.len * Math.sin(a * R);
    out.push([g.hinge[0] + c * g.closed[0] + s * g.open[0], g.hinge[1] + c * g.closed[1] + s * g.open[1]]);
  }
  return out;
}
export function blocksDoor(i: Item, w: Wall, o: Opening): boolean {
  if (o.kind !== 'porta' || typeOf(i.type).soft || i.y > o.y1 || i.y + i.h < 0.03) return false;
  return touches(footprint(i), [doorSweep(w, o)]);
}

export const BLADE_MIN = 2.3;
export function warnings(i: Item, all: Item[]): string[] {
  const out: string[] = [];
  const t = typeOf(i.type);
  if (hitsWall(i)) out.push('Atravessa parede, sanca ou forro.');
  if (!roomAt(i.x, i.z)) out.push('Está fora dos cômodos.');
  for (const o of all) if (o.id !== i.id && itemsOverlap(i, o)) out.push(`Sobrepõe: ${o.name ?? typeOf(o.type).label}.`);
  for (const { wall, o } of DOORS) if (blocksDoor(i, wall, o)) out.push(`Atrapalha a abertura: ${o.label}.`);
  if (t.ceilingFan && i.y < BLADE_MIN - 0.001)
    out.push(`Pás a ${i.y.toFixed(2).replace('.', ',')} m do piso. Fabricantes costumam pedir ${BLADE_MIN.toFixed(2).replace('.', ',')} m ou mais: confira o manual.`);
  if (t.mount === 'teto' && i.y + i.h > CEILING + 0.001) out.push('Passa do teto.');
  return out;
}

interface Face { axis: 'x' | 'z'; at: number; n: 1 | -1; a: number; b: number }
const FACES: Face[] = WALLS.flatMap((w): Face[] => [
  { axis: 'x', at: w.z1, n: 1, a: w.x0, b: w.x1 }, { axis: 'x', at: w.z0, n: -1, a: w.x0, b: w.x1 },
  { axis: 'z', at: w.x1, n: 1, a: w.z0, b: w.z1 }, { axis: 'z', at: w.x0, n: -1, a: w.z0, b: w.z1 },
]);
/** Distância da face até o ponto; só vale se o ponto estiver diante dela, no mesmo cômodo. */
function faceDistance(f: Face, x: number, z: number): number {
  const along = f.axis === 'x' ? x : z, across = f.axis === 'x' ? z : x;
  const dist = (across - f.at) * f.n;
  if (along < f.a || along > f.b || dist < -0.12) return Infinity;
  const p: Pt = f.axis === 'x' ? [x, f.at + f.n * 0.03] : [f.at + f.n * 0.03, z];
  const room = roomAt(p[0], p[1]);
  return room && room === (roomAt(x, z) ?? room) ? Math.abs(dist) : Infinity;
}

/** Encaixa o item na posição pedida conforme o tipo de fixação. */
export function snap(i: Item, x: number, z: number, all: Item[], grid = 0.05): Item {
  const mount = typeOf(i.type).mount;
  const out = { ...i, x: round(x, grid), z: round(z, grid) };
  if (mount === 'teto') {
    const l = CEILING_LIGHTS.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b));
    const top = ROOMS.find((r) => r.id === l.room)?.ceiling ?? CEILING;
    return { ...out, x: l.x, z: l.z, y: round(top - i.h, 0.001) };
  }
  if (mount === 'parede') {
    let best: Face | undefined, bd = Infinity;
    for (const f of FACES) { const d = faceDistance(f, x, z); if (d < bd) { bd = d; best = f; } }
    if (!best) return out;
    const off = best.at + best.n * (i.d / 2 + 0.002);
    const lim = (v: number) => (best!.b - best!.a < i.w ? (best!.a + best!.b) / 2 : Math.min(best!.b - i.w / 2, Math.max(best!.a + i.w / 2, v)));
    return best.axis === 'x'
      ? { ...out, x: lim(round(x, grid)), z: off, rot: best.n === 1 ? 0 : 180 }
      : { ...out, z: lim(round(z, grid)), x: off, rot: best.n === 1 ? 90 : -90 };
  }
  // Piso e apoio: encosta a lateral mais próxima nas paredes, sem girar.
  const cs = corners({ ...out, x: 0, z: 0 });
  const ex = Math.max(...cs.map((c) => c[0])), ez = Math.max(...cs.map((c) => c[1]));
  let dx = 0.1, dz = 0.1, sx = out.x, sz = out.z;
  for (const f of FACES) {
    if (faceDistance(f, x, z) === Infinity) continue;
    if (f.axis === 'z') { const t = f.at + f.n * (ex + 0.002); if (Math.abs(t - x) < dx) { dx = Math.abs(t - x); sx = t; } }
    else { const t = f.at + f.n * (ez + 0.002); if (Math.abs(t - z) < dz) { dz = Math.abs(t - z); sz = t; } }
  }
  out.x = sx; out.z = sz;
  if (mount === 'apoio') {
    out.y = 0;
    for (const o of all) if (o.id !== i.id && typeOf(o.type).table && inside(o, out.x, out.z)) out.y = Math.max(out.y, o.y + o.h);
  }
  return out;
}

/** Itens apoiados sobre outro, que devem acompanhá-lo. */
export const riders = (base: Item, all: Item[]): Item[] =>
  typeOf(base.type).table ? all.filter((o) => o.id !== base.id && typeOf(o.type).mount === 'apoio' && Math.abs(o.y - (base.y + base.h)) < 0.03 && inside(base, o.x, o.z)) : [];

// ---------- Caminhada ----------
export const WALKER_RADIUS = 0.18;
export function walkSolids(items: Item[], isOpen: (doorId: string) => boolean): Pt[][] {
  const out = SOLIDS.filter((b) => b.y0 < 1.7 && b.y1 > 0.2).map(rectPoly);
  for (const { wall: w, o } of DOORS) {
    if (o.kind === 'janela') continue;
    const at = (a: number, b: number): Pt[] => rectPoly(w.axis === 'x' ? { x0: a, x1: b, z0: w.z0, z1: w.z1 } : { x0: w.x0, x1: w.x1, z0: a, z1: b });
    if (o.id === 'porta-entrada') out.push(at(o.a, o.b)); // o hall do prédio não é modelado
    else if (!isOpen(o.id)) out.push(at(o.a, o.b));
    else if (o.kind === 'porta-vidro') out.push(at(o.a, slidingPassage(o).a));
  }
  out.push(rectPoly(PARAPET));
  for (const i of items) if (!typeOf(i.type).soft && i.y < 1.6 && i.y + i.h > 0.15) out.push(...footprint(i));
  return out;
}
/** Empurra um círculo para fora dos sólidos, permitindo deslizar ao longo deles. */
export function resolve(x: number, z: number, solids: Pt[][], r = WALKER_RADIUS): Pt {
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (const p of solids) {
      let inner = true, bd = Infinity, bx = 0, bz = 0;
      let area = 0;
      for (let k = 0; k < p.length; k++) { const q = p[(k + 1) % p.length]; area += p[k][0] * q[1] - q[0] * p[k][1]; }
      const sign = Math.sign(area);
      for (let k = 0; k < p.length; k++) {
        const [ax, az] = p[k], [cx, cz] = p[(k + 1) % p.length];
        const ex = cx - ax, ez = cz - az;
        if ((ex * (z - az) - ez * (x - ax)) * sign < 0) inner = false;
        const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
        const px = ax + t * ex, pz = az + t * ez, d = Math.hypot(x - px, z - pz);
        if (d < bd) { bd = d; bx = px; bz = pz; }
      }
      if (!inner && bd >= r - 1e-6) continue;
      const len = bd || 1e-6, push = inner ? -(r + bd) : r - bd;
      x += ((x - bx) / len) * push; z += ((z - bz) / len) * push;
      moved = true;
    }
    if (!moved) break;
  }
  return [x, z];
}
export const isFree = (x: number, z: number, solids: Pt[][], r = WALKER_RADIUS) => {
  const [a, b] = resolve(x, z, solids, r);
  return Math.hypot(a - x, b - z) < 1e-4;
};
/** Ponto livre mais próximo da referência do cômodo, para não surgir dentro de um móvel. */
export function freeSpot({ rect: r, spot }: Room, solids: Pt[][]): Pt {
  let best: Pt = [spot.x, spot.z], bd = Infinity;
  if (isFree(spot.x, spot.z, solids)) return best;
  for (let x = r.x0; x <= r.x1; x += 0.04) for (let z = r.z0; z <= r.z1; z += 0.04) {
    const d = Math.hypot(x - spot.x, z - spot.z);
    if (d < bd && isFree(x, z, solids)) { bd = d; best = [x, z]; }
  }
  return best;
}
