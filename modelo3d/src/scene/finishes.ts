/** Desenha os acabamentos das paredes: texturas com relevo e molduras, sempre em medidas reais. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { finishOf, type FaceFinish, type Finish, type FinishId } from '../data/finishes';
import { faceRects, type FaceRect, type WallFace } from '../editor/faces';
import type { Images, WallImage } from '../editor/images';
import { canvas, rnd, shade, texMat, textures } from './materials';

/** À frente dos revestimentos originais (4 mm) e atrás dos batentes (12 mm). */
const OFF = 0.008;
type Ctx = CanvasRenderingContext2D;
/** `map` é cinza e recebe a cor do material; com `own`, a cor entra no próprio desenho (o rejunte não muda). */
interface Look { map: (c: Ctx, color: string) => void; bump: (c: Ctx) => void; own?: boolean; rough: number; relief: number; size(s: number): [number, number] }

const S = 512, N = 4, B = S / N;
const grey = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;
const fill = (c: Ctx, style: string | CanvasGradient) => { c.fillStyle = style; c.fillRect(0, 0, S, S); };
/** Gira o desenho: tábuas feitas na horizontal viram verticais. */
const turned = (f: (c: Ctx) => void) => (c: Ctx) => { c.save(); c.transform(0, 1, 1, 0, 0, 0); f(c); c.restore(); };
/** Faixas horizontais repetidas; as paradas vão de 0 a 1 dentro de cada tábua. */
const strips = (stops: [number, number][]) => (c: Ctx) => {
  for (let k = 0; k < N; k++) { const g = c.createLinearGradient(0, k * B, 0, (k + 1) * B); for (const [t, v] of stops) g.addColorStop(t, grey(v)); c.fillStyle = g; c.fillRect(0, k * B, S, B + 1); }
};
const grain = (c: Ctx, n: number, a: number, y0 = 0, y1 = B) => {
  for (let k = 0; k < N; k++) for (let i = 0; i < n; i++) { c.fillStyle = grey(i % 2 ? 60 : 255, a * rnd()); c.fillRect(0, k * B + y0 + rnd() * (y1 - y0), S, 1 + rnd() * 2); }
};
const boards = (stops: [number, number][], relief: [number, number][]) => ({ map: (c: Ctx) => { strips(stops)(c); grain(c, 8, 0.05, 6, B - 6); }, bump: strips(relief) });
const flat = boards([[0, 120], [0.012, 120], [0.022, 255], [0.05, 246], [0.95, 246], [0.985, 226], [1, 150]], [[0, 0], [0.018, 0], [0.026, 255], [0.985, 255], [1, 0]]);
const vee = boards([[0, 150], [0.07, 252], [0.12, 246], [0.88, 246], [0.93, 214], [1, 150]], [[0, 0], [0.07, 255], [0.93, 255], [1, 0]]);
const bead = boards([[0, 130], [0.03, 250], [0.12, 250], [0.15, 165], [0.19, 250], [0.95, 246], [1, 130]], [[0, 0], [0.04, 220], [0.08, 255], [0.12, 220], [0.15, 0], [0.19, 230], [0.96, 230], [1, 0]]);
const slat = { map: (c: Ctx) => { strips([[0, 48], [0.32, 62], [0.35, 235], [0.4, 250], [0.93, 236], [0.98, 180], [1, 48]])(c); grain(c, 12, 0.16, B * 0.36, B * 0.97); }, bump: strips([[0, 0], [0.33, 0], [0.36, 255], [0.97, 255], [1, 0]]) };

/** Peças em fiadas: retângulo de cada peça, com amarração. */
function courses(rows: number, cols: number): [number, number, number, number][] {
  const h = S / rows, w = S / cols, out: [number, number, number, number][] = [];
  for (let r = 0; r < rows; r++) for (let k = -1; k < cols; k++) out.push([k * w + (r % 2 ? w / 2 : 0), r * h, w, h]);
  return out;
}
/** Filetes de pedra: larguras fixas por fiada, para o desenho e o relevo coincidirem. */
const LEDGE: [number, number, number, number][] = (() => {
  const out: [number, number, number, number][] = [], hs = [38, 54, 30, 62, 44, 34, 58, 42, 50, 36, 64]; let y = 0;
  hs.forEach((h, r) => { const ws = [[180, 120, 212], [90, 250, 172], [240, 130, 142], [150, 190, 172]][r % 4]; let x = -((r * 67) % 150); for (let pass = 0; pass < 2; pass++) for (const w of ws) { out.push([x, y, w, h]); x += w; } y += h; });
  return out;
})();
const laid = (pieces: [number, number, number, number][], joint: string, gap: number, vary: number, rough = 10): Pick<Look, 'map' | 'bump' | 'own'> => ({
  own: true,
  map: (c, color) => {
    fill(c, joint);
    // Peças que atravessam a borda da textura precisam do mesmo tom dos dois lados.
    const tone = new Map<string, number>();
    for (const [x, y, w, h] of pieces) {
      const k = `${((x % S) + S) % S}|${y}`; if (!tone.has(k)) tone.set(k, 1 + (rnd() - 0.5) * vary);
      c.fillStyle = shade(color, tone.get(k)!); c.fillRect(x + gap / 2, y + gap / 2, w - gap, h - gap);
      c.fillStyle = grey(255, 0.12); c.fillRect(x + gap / 2, y + gap / 2, w - gap, 2); c.fillStyle = grey(0, 0.16); c.fillRect(x + gap / 2, y + h - gap / 2 - 2, w - gap, 2);
    }
    for (let i = 0; i < rough * 60; i++) { c.fillStyle = grey(i % 2 ? 0 : 255, 0.05); c.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 5, 1 + rnd() * 2); }
  },
  bump: (c) => { fill(c, '#000'); for (const [x, y, w, h] of pieces) { c.fillStyle = grey(200 + ((Math.abs(((x % S) + S) % S) * 7 + y * 3) % 55)); c.fillRect(x + gap / 2, y + gap / 2, w - gap, h - gap); } },
});
const cement = (c: Ctx, base: number, a: number) => {
  fill(c, grey(base));
  for (let i = 0; i < 130; i++) {
    const x = rnd() * S, y = rnd() * S, r = 30 + rnd() * 90, v = i % 2 ? 255 : 120;
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); g.addColorStop(0, grey(v, a)); g.addColorStop(1, grey(v, 0)); c.fillStyle = g; c.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); }
  }
};

const across = (s: number): [number, number] => [N * s, N * s];
const LOOKS: Partial<Record<FinishId, Look>> = {
  shiplap: { ...flat, rough: 0.6, relief: 1.5, size: across },
  'shiplap-vertical': { map: turned(flat.map), bump: turned(flat.bump), rough: 0.6, relief: 1.5, size: across },
  'shiplap-v': { ...vee, rough: 0.6, relief: 1.5, size: across },
  lambri: { map: turned(bead.map), bump: turned(bead.bump), rough: 0.55, relief: 1.5, size: across },
  ripado: { map: turned(slat.map), bump: turned(slat.bump), rough: 0.6, relief: 2, size: across },
  tijolo: { ...laid(courses(8, 3), '#b9b0a3', 9, 0.34, 14), rough: 0.95, relief: 1.5, size: () => [0.72, 0.56] },
  tijolinho: { ...laid(courses(8, 3), '#c9c6bf', 6, 0.05, 3), rough: 0.7, relief: 1.5, size: () => [0.72, 0.56] },
  pedra: { ...laid(LEDGE, '#4e4840', 4, 0.4, 16), rough: 0.95, relief: 2.5, size: () => [0.9, 0.9] },
  cimento: { map: (c) => cement(c, 232, 0.09), bump: (c) => cement(c, 128, 0.04), rough: 0.7, relief: 0.4, size: () => [2, 2] },
};

// ---------- Materiais ----------
const maps = new Map<string, THREE.CanvasTexture>();
/** Mantém as `max` mais recentes: arrastar o seletor de cor cria muitas. */
function cached<T extends { dispose(): void }>(m: Map<string, T>, key: string, max: number, make: () => T): T {
  let v = m.get(key); if (v) m.delete(key); else v = make();
  m.set(key, v); if (m.size > max) { const [k, old] = m.entries().next().value!; m.delete(k); old.dispose(); }
  return v;
}
const drawn = (type: FinishId, color: string) => { const l = LOOKS[type]!; return cached(maps, l.own ? `${type}|${color}` : type, 40, () => canvas(S, S, (c) => l.map(c, color))); };
const bumps = new Map<FinishId, THREE.CanvasTexture>();
const bumpOf = (type: FinishId) => { let b = bumps.get(type); if (!b) { b = canvas(S, S, LOOKS[type]!.bump); b.colorSpace = THREE.NoColorSpace; bumps.set(type, b); } return b; };

const mats = new Map<string, THREE.MeshStandardMaterial>();
function material(f: Finish): THREE.MeshStandardMaterial {
  const color = f.color ?? finishOf(f.type).color, l = LOOKS[f.type];
  return cached(mats, `${f.type}|${color}`, 120, () => (l
    ? new THREE.MeshStandardMaterial({ map: drawn(f.type, color), color: l.own ? '#ffffff' : color, bumpMap: bumpOf(f.type), bumpScale: l.relief, roughness: l.rough })
    : new THREE.MeshStandardMaterial({ color, roughness: f.type === 'pintura' ? 0.92 : 0.6 })));
}
const papers = new Map<string, THREE.MeshStandardMaterial>();
function paper(id: string, img: WallImage) {
  let m = papers.get(id);
  if (!m) {
    const t = new THREE.TextureLoader().load(img.data); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); papers.set(id, m);
  }
  return m;
}
/** Libera a textura de uma imagem excluída. */
export function dropPaper(id: string) { const m = papers.get(id); if (m) { m.map?.dispose(); m.dispose(); papers.delete(id); } }

// ---------- Geometria ----------
/** Coordenadas locais da face: x da esquerda para a direita de quem olha, y do piso, z para dentro do cômodo. */
function local(f: WallFace, r: FaceRect) {
  const right = (f.axis === 'x') === (f.n === 1);
  return right ? { x0: r.a - f.a, x1: r.b - f.a, y0: r.y0, y1: r.y1 } : { x0: f.b - r.b, x1: f.b - r.a, y0: r.y0, y1: r.y1 };
}
type R = ReturnType<typeof local>;
function frame(f: WallFace) {
  const g = new THREE.Group(), right = (f.axis === 'x') === (f.n === 1), start = right ? f.a : f.b;
  if (f.axis === 'x') { g.position.set(start, 0, f.at); g.rotation.y = f.n === 1 ? 0 : Math.PI; } else { g.position.set(f.at, 0, start); g.rotation.y = (f.n * Math.PI) / 2; }
  return g;
}
function plane(r: R, uv: (x: number, y: number) => [number, number]) {
  const g = new THREE.PlaneGeometry(r.x1 - r.x0, r.y1 - r.y0).translate((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, OFF), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, ...uv(p.getX(i), p.getY(i)));
  return g;
}
const bar = (x0: number, x1: number, y0: number, y1: number, d: number) => new THREE.BoxGeometry(x1 - x0, y1 - y0, d).translate((x0 + x1) / 2, (y0 + y1) / 2, OFF + d / 2);

/** Boiserie: molduras em cada trecho; nos altos, uma baixa e uma alta. */
function mouldings(r: R, size: number, out: THREE.BufferGeometry[]) {
  const W = r.x1 - r.x0, H = r.y1 - r.y0, gap = 0.1, t = 0.03; if (W < 0.3 || H < 0.35) return;
  const n = Math.max(1, Math.round((W - gap) / (size + gap))), w = (W - gap * (n + 1)) / n, y0 = r.y0 + (r.y0 < 0.01 ? 0.16 : gap), y1 = r.y1 - gap;
  const rows = y1 - y0 > 1.5 ? [[y0, y0 + 0.65], [y0 + 0.65 + gap, y1]] : [[y0, y1]];
  for (let k = 0; k < n; k++) for (const [a, b] of rows) {
    const x0 = r.x0 + gap + k * (w + gap), x1 = x0 + w;
    out.push(bar(x0, x1, a, a + t, 0.014), bar(x0, x1, b - t, b, 0.014), bar(x0, x0 + t, a + t, b - t, 0.014), bar(x1 - t, x1, a + t, b - t, 0.014));
  }
}
/** Ripa e sarrafo: ripas de 5 cm em toda a altura, mais a barra de baixo e a de cima. */
function battens(r: R, len: number, step: number, top: number, out: THREE.BufferGeometry[]) {
  const t = 0.05, n = Math.max(1, Math.round((len - t) / step)), s = (len - t) / n;
  for (let k = 0; k <= n; k++) { const x = k * s, a = Math.max(x, r.x0), b = Math.min(x + t, r.x1); if (b - a > 0.01) out.push(bar(a, b, r.y0, r.y1, 0.014)); }
  if (r.y0 < 0.01 && r.y1 > 0.2) out.push(bar(r.x0, r.x1, 0, 0.1, 0.016));
  if (r.y1 > top - 0.001 && r.y1 - r.y0 > 0.2) out.push(bar(r.x0, r.x1, r.y1 - 0.08, r.y1, 0.016));
}

function band(g: THREE.Group, f: WallFace, fin: Finish, y0: number, y1: number, cap: boolean, images: Images, lowTop: number | null) {
  const low = lowTop !== null, rects = faceRects(f, y0, low ? Math.min(y1, lowTop) : y1).map((r) => local(f, r)); if (!rects.length) return;
  const len = f.b - f.a, size = fin.size ?? finishOf(fin.type).size?.value ?? 1; let m: THREE.MeshStandardMaterial, uv: (x: number, y: number) => [number, number] = (x, y) => [x, y];
  if (fin.type === 'papel') {
    const img = images.get(fin.image);
    // Imagem ainda carregando ou excluída: fica o acabamento original.
    if (fin.image && !img) return;
    if (!img) { m = texMat('papel'); const [sx, sy] = textures().papel.size, k = size / finishOf('papel').size!.value; uv = (x, y) => [x / sx / k, y / sy / k]; }
    else {
      m = paper(fin.image!, img); const asp = img.w / img.h;
      if (fin.fit === 'mural') { const H = y1 - y0, w = Math.max(len, H * asp), h = w / asp; uv = (x, y) => [0.5 + (x - len / 2) / w, 0.5 + (y - (y0 + y1) / 2) / h]; }
      else { const h = size / asp; uv = (x, y) => [x / size, (y - y1) / h]; }
    }
  } else { m = material(fin); const l = LOOKS[fin.type]; if (l) { const [sx, sy] = l.size(size); uv = (x, y) => [x / sx, y / sy]; } }
  const put = (gs: THREE.BufferGeometry[]) => { if (!gs.length) return; const o = new THREE.Mesh(mergeGeometries(gs), m); for (const x of gs) x.dispose(); o.receiveShadow = !low; g.add(o); };
  put(rects.map((r) => plane(r, uv)));
  if (low) return;
  const extra: THREE.BufferGeometry[] = [];
  if (fin.type === 'boiserie') for (const r of rects) mouldings(r, size, extra);
  if (fin.type === 'ripa-sarrafo') for (const r of rects) battens(r, len, size, y1, extra);
  if (cap) for (const r of rects) if (r.y1 > y1 - 0.001) extra.push(bar(r.x0, r.x1, y1 - 0.045, y1, 0.022));
  // Dentro de casa quase não há luz direta: sem um contorno mais escuro, o relevo não aparece.
  if (extra.length) {
    const edge = extra.map((x) => { x.computeBoundingBox(); const b = x.boundingBox!, e = 0.005; return new THREE.PlaneGeometry(b.max.x - b.min.x + 2 * e, b.max.y - b.min.y + 2 * e).translate((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2 - 0.002, OFF + 0.0015); });
    const o = new THREE.Mesh(mergeGeometries(edge), material({ type: 'pintura', color: shade(fin.color ?? finishOf(fin.type).color, 0.66) })); for (const x of edge) x.dispose(); o.receiveShadow = true; g.add(o);
  }
  // As peças em relevo usam a mesma cor, sem o desenho das tábuas.
  if (extra.length) { const o = new THREE.Mesh(mergeGeometries(extra), material({ type: 'boiserie', color: fin.color ?? finishOf(fin.type).color })); for (const x of extra) x.dispose(); o.receiveShadow = true; g.add(o); }
}

/** Peças de uma face, para a parede inteira e para a versão rebaixada. */
export function buildFinish(f: WallFace, v: FaceFinish, images: Images, lowTop: number): { full: THREE.Group; low: THREE.Group } {
  const full = frame(f), low = frame(f), cut = v.split;
  for (const [g, h] of [[full, null], [low, lowTop]] as [THREE.Group, number | null][]) {
    if (cut && v.low) band(g, f, v.low, 0, cut, !!finishOf(v.low.type).panel, images, h);
    if (v.high) band(g, f, v.high, cut ?? 0, f.top, false, images, h);
  }
  return { full, low };
}
export function disposeFinish(g: THREE.Object3D) { g.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); }

/** Miniatura do acabamento para o painel. */
export function finishSwatch(type: FinishId, color: string): string {
  const e = document.createElement('canvas'); e.width = e.height = 96; const c = e.getContext('2d')!, l = LOOKS[type];
  if (l) { c.drawImage(drawn(type, color).image as HTMLCanvasElement, 0, 0, 96, 96); if (!l.own) { c.globalCompositeOperation = 'multiply'; c.fillStyle = color; c.fillRect(0, 0, 96, 96); } }
  else if (type === 'papel') c.drawImage(textures().papel.map.image as HTMLCanvasElement, 0, 0, 256, 256, 0, 0, 96, 96);
  else {
    c.fillStyle = color; c.fillRect(0, 0, 96, 96);
    const line = (x: number, y: number, w: number, h: number) => { c.strokeStyle = shade(color, 0.72); c.lineWidth = 2; c.strokeRect(x, y, w, h); c.strokeStyle = shade(color, 1.1); c.strokeRect(x + 3, y + 3, w - 6, h - 6); };
    if (type === 'boiserie') for (const x of [8, 52]) { line(x, 8, 36, 46); line(x, 62, 36, 26); }
    if (type === 'ripa-sarrafo') { for (const x of [6, 43, 80]) line(x, 12, 10, 72); line(0, 2, 96, 10); line(0, 84, 96, 10); }
  }
  return e.toDataURL();
}
