/** Faces internas das paredes, por cômodo, derivadas da planta. Regras puras, sem a cena. */
import { CEILING, ROOMS, SOFFITS, WALLS, roomAt, type Opening, type Room, type Wall } from '../data/apartment';
import type { FaceFinish, Part } from '../data/finishes';

export interface WallFace {
  /** `parede:lado:cômodo`. É gravado nos layouts. */
  id: string;
  wall: string; room: string; label: string;
  /** Direção do comprimento, posição da face e sentido da normal. */
  axis: 'x' | 'z'; at: number; n: 1 | -1;
  a: number; b: number;
  top: number;
  openings: Opening[];
}
/** Trecho sem vãos; `a` e `b` no eixo da parede. */
export interface FaceRect { a: number; b: number; y0: number; y1: number }

const EPS = 1e-6;
/** O terraço fica de fora: é fachada, e mudar depende do condomínio. */
const INDOOR = ROOMS.filter((r) => r.id !== 'terraco');
const inWall = (x: number, z: number, but: Wall) => WALLS.some((w) => w !== but && x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1);
/** Cômodo diante da face; nos vãos sem cômodo (passagem da cozinha), o mais próximo até 8 cm. */
function roomBefore(x: number, z: number): Room | undefined {
  const r = roomAt(x, z); if (r) return r.id === 'terraco' ? undefined : r;
  let best: Room | undefined, bd = 0.08;
  for (const o of INDOOR) { const R = o.rect, d = Math.hypot(Math.max(R.x0 - x, 0, x - R.x1), Math.max(R.z0 - z, 0, z - R.z1)); if (d < bd - EPS) { bd = d; best = o; } }
  return best;
}

function build(): WallFace[] {
  const out: WallFace[] = [], ids = new Map<string, number>();
  for (const w of WALLS) for (const axis of ['x', 'z'] as const) for (const n of [1, -1] as const) {
    const X = axis === 'x', [s, e] = X ? [w.x0, w.x1] : [w.z0, w.z1], at = X ? (n === 1 ? w.z1 : w.z0) : (n === 1 ? w.x1 : w.x0);
    const cuts = [...new Set([s, e, ...[...ROOMS.map((r) => r.rect), ...WALLS].flatMap((r) => (X ? [r.x0, r.x1] : [r.z0, r.z1]))])].filter((v) => v >= s && v <= e).sort((p, q) => p - q);
    interface Run { room: string; a: number; b: number }
    let last: Run | undefined; const runs: Run[] = [];
    for (let k = 0; k + 1 < cuts.length; k++) {
      const m = (cuts[k] + cuts[k + 1]) / 2, f = at + n * 0.01, [x, z] = X ? [m, f] : [f, m];
      const room = inWall(x, z, w) ? undefined : roomBefore(x, z)?.id;
      if (!room) { last = undefined; continue; }
      if (last?.room === room) last.b = cuts[k + 1]; else { last = { room, a: cuts[k], b: cuts[k + 1] }; runs.push(last); }
    }
    for (const r of runs) {
      const base = `${w.id}:${axis === 'x' ? 'z' : 'x'}${n === 1 ? '+' : '-'}:${r.room}`, c = (ids.get(base) ?? 0) + 1; ids.set(base, c);
      const covers = (o: (typeof SOFFITS)[number]) => { const f = at + n * 0.01, [p, q, u, v] = X ? [o.x0, o.x1, o.z0, o.z1] : [o.z0, o.z1, o.x0, o.x1]; return p <= r.a + EPS && q >= r.b - EPS && f > u && f < v; };
      const top = Math.min(CEILING, ...SOFFITS.filter(covers).map((o) => o.y0));
      const openings = w.axis === axis ? (w.openings ?? []).filter((o) => o.b > r.a && o.a < r.b) : [];
      // Duas paredes no mesmo plano, encostadas (divisa direita do dormitório 1), são uma face só.
      const same = out.find((f) => f.room === r.room && f.axis === axis && f.n === n && f.top === top && Math.abs(f.at - at) < EPS && Math.abs(f.b - r.a) < EPS);
      if (same) { same.b = r.b; same.openings.push(...openings); continue; }
      out.push({ id: c > 1 ? `${base}-${c}` : base, wall: w.id, room: r.room, label: '', axis, at, n, a: r.a, b: r.b, top, openings });
    }
  }
  for (const f of out) {
    const len = f.b - f.a, side = f.axis === 'x' ? (f.n === 1 ? 'da fachada' : 'do fundo') : f.n === 1 ? 'da esquerda' : 'da direita';
    f.label = `${len < 0.36 ? 'Quina' : 'Parede'} ${side} (${len.toFixed(2).replace('.', ',')} m)`;
  }
  return out;
}
export const WALL_FACES = build();
const BY_ID = new Map(WALL_FACES.map((f) => [f.id, f]));
export const faceById = (id: string | null) => (id ? BY_ID.get(id) : undefined);
export const isFace = (id: string) => BY_ID.has(id);
export const facesOf = (room: string) => WALL_FACES.filter((f) => f.room === room);

/** Retângulos da face entre duas alturas, sem portas e janelas. */
export function faceRects(f: WallFace, y0 = 0, y1 = f.top): FaceRect[] {
  const out: FaceRect[] = [], put = (a: number, b: number, lo: number, hi: number) => {
    const r = { a: Math.max(a, f.a), b: Math.min(b, f.b), y0: Math.max(lo, y0), y1: Math.min(hi, y1) };
    if (r.b - r.a > EPS && r.y1 - r.y0 > EPS) out.push(r);
  };
  let c = f.a;
  for (const o of [...f.openings].sort((p, q) => p.a - q.a)) { put(c, o.a, 0, f.top); put(o.a, o.b, 0, o.y0); put(o.a, o.b, o.y1, f.top); c = o.b; }
  put(c, f.b, 0, f.top);
  return out;
}
export const faceArea = (f: WallFace, y0 = 0, y1 = f.top) => faceRects(f, y0, y1).reduce((s, r) => s + (r.b - r.a) * (r.y1 - r.y0), 0);
/** Alturas da parte escolhida. */
export const bandOf = (f: WallFace, v: FaceFinish | undefined, part: Part): [number, number] => (!v?.split ? [0, f.top] : part === 'low' ? [0, v.split] : [v.split, f.top]);

/** Face tocada em um ponto. Com normal vertical (topo da parede rebaixada), vale a face mais próxima. */
export function faceAt(x: number, z: number, nx: number, nz: number): WallFace | undefined {
  const flat = Math.hypot(nx, nz) > 0.5; let best: WallFace | undefined, bd = flat ? 0.03 : 0.16;
  for (const f of WALL_FACES) {
    const [t, across, m] = f.axis === 'x' ? [x, z, nz] : [z, x, nx];
    if (t < f.a - 0.001 || t > f.b + 0.001 || (flat && m * f.n < 0.7)) continue;
    const d = Math.abs(across - f.at); if (d < bd) { bd = d; best = f; }
  }
  return best;
}
