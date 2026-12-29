/** Geometria paramétrica dos móveis. Origem no centro da base; frente em +z. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { typeOf, type TypeId } from '../data/catalog';
import type { Item } from '../data/currentLayout';
import { DUCTS, chaiseParts, cornerBenchParts, ductEnds } from '../editor/rules';
import type { Move, PartKind } from './parts';
import { darkGlass, mat, shade, texMat, texPlane, textures } from './materials';

type M = THREE.Material;
const WHITE = '#f3f2ee', INOX = '#b9bdbf', DARK = '#1f2125', BLACK = '#15161a';

class Kit {
  /** `o` é a origem do grupo: as peças móveis usam as mesmas coordenadas do móvel, embora girem em torno da dobradiça. */
  constructor(public g = new THREE.Group(), private o: [number, number, number] = [0, 0, 0]) {}
  add(geo: THREE.BufferGeometry, m: M, x: number, y: number, z: number) {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x - this.o[0], y - this.o[1], z - this.o[2]); o.castShadow = o.receiveShadow = true; this.g.add(o);
    return o;
  }
  /** Peça que abre com clique ou com E; `at` é a dobradiça ou o ponto de partida. */
  move(kind: PartKind, to: number, at: [number, number, number] = [0, 0, 0]): Kit {
    const g = new THREE.Group(); g.position.set(at[0] - this.o[0], at[1] - this.o[1], at[2] - this.o[2]);
    g.userData.move = { kind, to } satisfies Move; this.g.add(g); return new Kit(g, at);
  }
  /** Porta de giro fechada diante de `z`. Gira na quina da frente, para a folha aberta não sair da largura do móvel. */
  door(x: number, w: number, z: number, hinge: 1 | -1) { return this.move('porta', (hinge * Math.PI) / 2, [x + (hinge * w) / 2, 0, z + 0.018]); }
  /** Gaveta com caixa atrás da frente; a frente em si é de quem chama. */
  drawer(x: number, y: number, z: number, w: number, h: number, deep: number) {
    const k = this.move('gaveta', deep * 0.7), m = mat('#e4ddd0', 0.7), T = 0.012, bw = w - 0.05, bh = h * 0.6, L = deep - 0.04, y0 = y + 0.025;
    k.box(bw, T, L, m, x, y0, z - L / 2); k.box(bw, bh, T, m, x, y0, z - L + T / 2);
    for (const s of [-1, 1]) k.box(T, bh, L, m, x + s * (bw / 2 - T / 2), y0, z - L / 2);
    return k;
  }
  /** Corpo oco, aberto na frente; por fora mede o mesmo que `box`. Prateleiras em altura a partir da base, divisórias em x. */
  body(w: number, h: number, d: number, m: M, x = 0, y = 0, z = 0, { shelves = [], split = [], rod }: { shelves?: number[]; split?: number[]; rod?: number } = {}) {
    const T = 0.018, iw = w - 2 * T;
    for (const s of [-1, 1]) this.box(T, h, d, m, x + s * (w / 2 - T / 2), y, z);
    this.box(iw, h, T, m, x, y, z - d / 2 + T / 2);
    for (const q of [0, h - T]) this.box(iw, T, d - T, m, x, y + q, z + T / 2);
    for (const q of shelves) this.box(iw, T, d - T - 0.02, m, x, y + q, z + T / 2 - 0.01);
    for (const q of split) this.box(T, h - 2 * T, d - T - 0.004, m, q, y + T, z + T / 2 - 0.002);
    if (rod) { const r = this.add(new THREE.CylinderGeometry(0.012, 0.012, iw, 12), mat(INOX, 0.3, 0.6), x, y + rod, z); r.rotation.z = Math.PI / 2; }
  }
  /** Caixa; y é a base. */
  box(w: number, h: number, d: number, m: M, x = 0, y = 0, z = 0) { return this.add(new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z); }
  soft(w: number, h: number, d: number, m: M, x = 0, y = 0, z = 0, r = 0.05) {
    return this.add(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y + h / 2, z);
  }
  cyl(r: number, h: number, m: M, x = 0, y = 0, z = 0, r2 = r) { return this.add(new THREE.CylinderGeometry(r2, r, h, 24), m, x, y + h / 2, z); }
  ball(r: number, m: M, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) { const o = this.add(new THREE.SphereGeometry(r, 20, 14), m, x, y, z); o.scale.set(sx, sy, sz); return o; }
  legs(w: number, d: number, h: number, m: M, t = 0.04) { for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(t, h, t, m, a * (w / 2 - t / 2), 0, b * (d / 2 - t / 2)); }
  /** Frentes de porta ou gaveta em grade, com puxador. `drawers` é a profundidade das gavetas; sem ela são portas. */
  fronts(w: number, h: number, z: number, cols: number, rows: number, m: M, y = 0, x = 0, knob: 'ponto' | 'barra' = 'ponto', drawers = 0) {
    const gap = 0.008, cw = w / cols, rh = h / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const cx = x - w / 2 + cw * (i + 0.5), cy = y + rh * j;
      const k = drawers ? this.drawer(cx, cy, z, cw, rh, drawers) : this.door(cx, cw - gap, z, i % 2 ? 1 : -1);
      k.box(cw - gap, rh - gap, 0.018, m, cx, cy + gap / 2, z + 0.009);
      if (knob === 'barra') k.box(Math.min(0.12, cw * 0.4), 0.014, 0.02, mat(DARK, 0.4, 0.5), cx, cy + rh * 0.72, z + 0.027);
      else k.ball(0.013, mat(DARK, 0.4, 0.5), cols > 1 ? cx + (i % 2 ? -1 : 1) * (cw / 2 - 0.05) : cx + cw / 2 - 0.05, cy + (y > 0.8 ? 0.07 : rh - 0.09), z + 0.028);
    }
  }
}

/** Hélice que gira na cena (userData.spin = eixo). */
function rotor(k: Kit, r: number, blades: number, m: M, at: [number, number, number], axis: 'y' | 'z', width = 0.12) {
  const g = new THREE.Group(); g.position.set(...at);
  for (let i = 0; i < blades; i++) {
    const p = new THREE.Group(); p.rotation[axis] = (i / blades) * Math.PI * 2;
    const b = new THREE.Mesh(axis === 'y' ? new THREE.BoxGeometry(r * 0.8, 0.012, width) : new THREE.BoxGeometry(r * 0.8, width, 0.01), m);
    b.position.x = r * 0.58; b.rotation.x = axis === 'y' ? 0.2 : 0.5; b.castShadow = true; p.add(b); g.add(p);
  }
  g.userData.spin = axis; k.g.add(g);
}
function fanHead(k: Kit, r: number, y: number, z: number, color: string) {
  const m = mat(color, 0.5);
  for (const dz of [-0.05, 0.05]) for (const s of [1, 0.68, 0.36]) { const t = k.add(new THREE.TorusGeometry(r * s, s === 1 ? 0.01 : 0.004, 8, 40), m, 0, y, z + dz); t.receiveShadow = false; }
  for (let a = 0; a < 12; a++) for (const dz of [-0.05, 0.05]) { const b = k.add(new THREE.BoxGeometry(r * 2, 0.004, 0.004), m, 0, y, z + dz); b.rotation.z = (a / 12) * Math.PI; }
  const hub = k.add(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 20), mat('#8d9194', 0.4, 0.3), 0, y, z); hub.rotation.x = Math.PI / 2;
  rotor(k, r * 0.95, 5, m, [0, y, z], 'z', r * 0.42);
}
function folds(k: Kit, w: number, h: number, d: number, m: M) {
  const n = Math.max(24, Math.round(w * 60)), s = new THREE.PlaneGeometry(w, h, n, 1), p = s.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / 0.13) * Math.PI * 2) * d * 0.32);
  s.computeVertexNormals();
  const c = k.add(s, m, 0, h / 2, 0);
  const rod = k.add(new THREE.CylinderGeometry(0.012, 0.012, w + 0.06, 12), mat('#d8d6d0', 0.4, 0.4), 0, h + 0.005, 0); rod.rotation.z = Math.PI / 2;
  return c;
}
function doubleSided(color: string, rough = 0.95) { const m = mat(color, rough).clone(); m.side = THREE.DoubleSide; return m; }
function bed(k: Kit, { w, d, h }: Item, c: string, pillows: number) {
  const L = d - 0.08;
  k.soft(w, 0.28, L, mat(shade(c, 1.1), 0.9), 0, 0.04, 0.04, 0.03);
  k.soft(w - 0.02, 0.22, L - 0.02, mat('#f4f1ea', 0.95), 0, 0.32, 0.04, 0.07);
  k.soft(w + 0.02, 0.1, L * 0.62, mat('#e6e0d4', 0.95), 0, 0.47, d / 2 - L * 0.31 - 0.005, 0.045);
  k.soft(w + 0.03, 0.06, L * 0.2, mat('#34508a', 0.95), 0, 0.54, d / 2 - L * 0.2, 0.028);
  for (let i = 0; i < pillows; i++) { const p = k.soft(w / pillows - 0.1, 0.13, 0.38, mat(i % 2 ? '#34508a' : '#fbfaf6', 0.95), (i - (pillows - 1) / 2) * (w / pillows), 0.54, -d / 2 + 0.33, 0.06); p.rotation.x = 0.22; }
  k.soft(w + 0.02, h, 0.08, mat(c, 0.85), 0, 0, -d / 2 + 0.04, 0.02);
  for (let y = 0.6; y < h - 0.05; y += 0.12) k.box(w - 0.02, 0.006, 0.004, mat(shade(c, 0.6)), 0, y, -d / 2 + 0.082);
}
/** Beliche ao longo de z, com travesseiros em -z. A escada fica na lateral +x, junto da cabeceira; a grade de cima dá a volta e só abre ali. `low` é a altura do estrado de baixo e `foot`, a do pé da escada. */
function bunk(k: Kit, w: number, d: number, h: number, c: string, low = 0.2, foot = 0) {
  const m = mat(c, 0.6), P = 0.06, T = 0.03, iw = w - 2 * T, L = d - 2 * P, gap = 0.4, white = mat('#f4f1ea', 0.95), linen = mat('#8fb0c4', 0.95);
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.soft(P, h, P, m, a * (w / 2 - P / 2), 0, b * (d / 2 - P / 2), 0.01);
  for (const [y, th] of [[low, 0.18], [h - 0.48, 0.12]]) {
    for (const s of [-1, 1]) { k.box(T, 0.14, L, m, s * (w / 2 - T / 2), y - 0.04); k.box(w - 2 * P, 0.14, T, m, 0, y - 0.04, s * (d / 2 - T / 2)); }
    k.box(iw, 0.02, d - 2 * T, mat(shade(c, 0.85), 0.7), 0, y - 0.01); k.soft(iw - 0.02, th, d - 2 * T - 0.02, white, 0, y + 0.01, 0, 0.04);
    k.soft(iw - 0.01, 0.035, L * 0.55, linen, 0, y + th - 0.005, d / 2 - P - L * 0.275, 0.016); k.soft(iw * 0.7, 0.08, 0.3, mat('#fbe3c2', 0.95), 0, y + th, -d / 2 + 0.24, 0.035);
  }
  const rail = (y: number) => {
    for (const s of [-1, 1]) k.box(w - 2 * P, 0.05, 0.02, m, 0, y, s * (d / 2 - 0.02));
    k.box(0.02, 0.05, L, m, -w / 2 + 0.02, y); k.box(0.02, 0.05, L - gap, m, w / 2 - 0.02, y, gap / 2);
  };
  rail(h - 0.06); rail(h - 0.2);
  const z0 = -d / 2 + P, x = w / 2 - 0.015;
  k.box(T, h - foot, 0.04, m, x, foot, z0 + gap);
  for (let y = low + 0.3; y < h - 0.5; y += 0.25) k.box(T, 0.03, gap, m, x, y, z0 + gap / 2);
}
function counter(k: Kit, { w, d, h }: Item, inside?: { shelves?: number[]; split?: number[] }) {
  if (inside) k.body(w, h - 0.14, d - 0.04, mat(WHITE), 0, 0.1, -0.02, inside); else k.box(w, h - 0.14, d - 0.04, mat(WHITE), 0, 0.1, -0.02);
  k.box(w, 0.1, d - 0.1, mat('#d9d7d1'), 0, 0, -0.05);
  k.box(w, 0.04, d, mat('#17181b', 0.18), 0, h - 0.04, 0);
}

type Build = (k: Kit, i: Item, c: string) => void;
const B: Record<TypeId, Build> = {
  sofa: (k, { w, d, h }, c) => sofa(k, w, d, h, c, 0),
  'sofa-chaise': (k, { w, d, h }, c) => sofa(k, w, d, h, c, 1),
  poltrona: (k, { w, d, h }, c) => sofa(k, w, d, h, c, 0),
  rack: (k, { w, d, h }, c) => {
    const f = mat(WHITE, 0.4);
    k.box(w, 0.03, d, mat(c, 0.6), 0, h - 0.03); k.box(w - 0.08, 0.025, d - 0.04, mat(c, 0.6), 0, h * 0.42);
    k.legs(w, d, h - 0.03, f, 0.035);
    for (const s of [-1, 1]) { k.box(w, 0.03, 0.03, f, 0, h - 0.06, s * (d / 2 - 0.017)); k.box(0.03, 0.03, d, f, s * (w / 2 - 0.017), h * 0.38, 0); }
  },
  tv: (k, { w, d, h }, c) => {
    k.box(w, h - 0.07, 0.035, mat(c, 0.3), 0, 0.07); k.box(w - 0.03, h - 0.1, 0.004, mat('#20303c', 0.12), 0, 0.085, 0.0195);
    for (const s of [-1, 1]) k.box(0.03, 0.07, d, mat(c), s * w * 0.32);
  },
  'tv-parede': (k, { w, d, h }, c) => {
    k.box(w * 0.4, h * 0.4, d - 0.03, mat(DARK), 0, h * 0.3, -0.015);
    k.box(w, h, 0.03, mat(c, 0.3), 0, 0, d / 2 - 0.018); k.box(w - 0.03, h - 0.03, 0.004, mat('#20303c', 0.12), 0, 0.015, d / 2 - 0.002);
  },
  // Baú fechado sob assentos que levantam; encosto estofado nas duas paredes. O braço fica no lado -x.
  'canto-alemao': (k, { w, d, h, cushion }, c) => {
    const { seat, arm } = cornerBenchParts(w, d), wood = mat(c, 0.6), line = mat(shade(c, 0.6)), cloth = mat(cushion ?? typeOf('canto-alemao').cushion!, 0.95), kick = mat(DARK, 0.6), B = 0.07, sh = 0.39, up = h - 0.47;
    const x = -w / 2 + seat / 2, z = -d / 2 + seat / 2, az = d / 2 - arm / 2;
    k.box(w - 0.02, 0.06, seat - 0.05, kick, 0, 0, z - 0.02); k.box(seat - 0.05, 0.06, arm, kick, x - 0.02, 0, az - 0.02);
    k.box(w, sh - 0.06, seat, wood, 0, 0.06, z); k.box(seat, sh - 0.06, arm, wood, x, 0.06, az);
    // Emendas das tampas do baú.
    k.box(0.004, sh - 0.08, 0.004, line, seat / 2, 0.07, -d / 2 + seat); k.box(0.004, sh - 0.08, 0.004, line, -w / 2 + seat, 0.07, az);
    const n = Math.max(1, Math.round((w - seat) / 0.5)), m = Math.max(1, Math.round(arm / 0.5)), cw = (w - seat) / n, cd = arm / m, bw = (w - B) / (n + 1);
    k.soft(seat - B, 0.06, seat - B, cloth, x + B / 2, sh, z + B / 2, 0.025);
    for (let i = 0; i < n; i++) k.soft(cw - 0.006, 0.06, seat - B, cloth, -w / 2 + seat + cw * (i + 0.5), sh, z + B / 2, 0.025);
    for (let i = 0; i < m; i++) k.soft(seat - B, 0.06, cd - 0.006, cloth, x + B / 2, sh, -d / 2 + seat + cd * (i + 0.5), 0.025);
    k.box(w, h - sh, 0.02, wood, 0, sh, -d / 2 + 0.01); k.box(0.02, h - sh, d - 0.02, wood, -w / 2 + 0.01, sh, 0.01);
    for (let i = 0; i <= n; i++) k.soft(bw - 0.006, up, B - 0.02, cloth, -w / 2 + B + bw * (i + 0.5), 0.46, -d / 2 + 0.02 + (B - 0.02) / 2, 0.02);
    const bd = (d - B) / (m + 1); for (let i = 0; i <= m; i++) k.soft(B - 0.02, up, bd - 0.006, cloth, -w / 2 + 0.02 + (B - 0.02) / 2, 0.46, -d / 2 + B + bd * (i + 0.5), 0.02);
  },
  'mesa-centro': (k, { w, d, h }, c) => { k.soft(w, 0.04, d, mat(c, 0.55), 0, h - 0.04, 0, 0.015); k.legs(w - 0.06, d - 0.06, h - 0.04, mat(DARK)); },
  aparador: (k, { w, d, h }, c) => {
    k.box(w, 0.03, d, mat(c, 0.55), 0, h - 0.03); k.body(w - 0.04, h - 0.13, d - 0.03, mat(WHITE), 0, 0.1, -0.01, { split: [0] });
    k.legs(w - 0.08, d - 0.06, 0.1, mat(WHITE)); k.fronts(w - 0.05, h - 0.15, d / 2 - 0.025, 2, 2, mat(WHITE), 0.11, 0, 'barra', d - 0.05);
  },
  estante: (k, { w, d, h }, c) => shelf(k, w, d, h, c, Math.max(2, Math.round(h / 0.36)), true),
  'estante-baixa': (k, { w, d, h }, c) => shelf(k, w, d, h, c, 2, true),
  'estante-parede': (k, { w, d, h }, c) => shelf(k, w, d, h, c, Math.max(1, Math.round(h / 0.2)), true),
  tapete: (k, { w, d, h }, c) => { k.box(w, h, d, mat(c, 1)); k.box(w - 0.14, 0.002, d - 0.14, mat(shade(c, 1.12), 1), 0, h); },
  luminaria: (k, { w, h }, c) => { k.cyl(w * 0.42, 0.02, mat(c)); k.cyl(0.012, h - 0.25, mat(c), 0, 0.02); k.cyl(w / 2, 0.26, mat('#f5e9cf', 0.9, 0, '#ffdf9e'), 0, h - 0.26, 0, w * 0.34); },
  planta: (k, { w, h }, c) => {
    const ph = Math.min(0.34, h * 0.75); k.cyl(w * 0.33, ph, mat(c, 0.85), 0, 0, 0, w * 0.46); k.cyl(w * 0.42, 0.01, mat('#3d2c20', 1), 0, ph - 0.02);
    for (let a = 0; a < 11 && h - ph > 0.2; a++) {
      const l = (h - ph) * (0.65 + (a % 3) * 0.17), s = k.ball(0.5, mat(a % 2 ? '#4d7a4a' : '#6a9658', 0.8), Math.sin(a * 2.4) * w * 0.17, ph + l / 2, Math.cos(a * 2.4) * w * 0.17, 0.09, l, 0.03);
      s.rotation.set(Math.cos(a * 2.4) * 0.4, a * 2.4, -Math.sin(a * 2.4) * 0.4);
    }
  },
  quadro: (k, { w, d, h }, c) => { k.box(w, h, d, mat(DARK)); k.box(w - 0.06, h - 0.06, 0.004, mat('#f6f2e8'), 0, 0.03, d / 2); k.ball(0.5, mat(c, 0.9), 0, h * 0.55, d / 2 + 0.002, w * 0.42, w * 0.42, 0.004); k.box(w * 0.55, h * 0.16, 0.006, mat('#3f6b66'), 0, h * 0.16, d / 2 + 0.002); },
  cortina: (k, { w, d, h }, c) => { folds(k, w, h, d, doubleSided(c)); },
  'cortina-blackout': (k, { w, d, h }, c) => { folds(k, w, h, d, doubleSided(c)); },
  'persiana-interna': (k, { w, d, h }, c) => { k.box(w, 0.05, d, mat(shade(c, 0.9)), 0, h - 0.05); for (let y = 0.02; y < h - 0.07; y += 0.032) { const s = k.box(w - 0.02, 0.003, 0.034, mat(c), 0, y); s.rotation.x = 1.05; } },
  'rolo-interno': (k, { w, d, h }, c) => { const r = k.add(new THREE.CylinderGeometry(d / 2, d / 2, w, 16), mat(WHITE), 0, h - d / 2, 0); r.rotation.z = Math.PI / 2; k.box(w - 0.04, h - 0.05, 0.004, mat(c, 1), 0, 0.02); k.box(w - 0.04, 0.02, 0.016, mat(WHITE)); },

  'mesa-jantar': (k, { w, d, h }, c) => { k.soft(w, 0.035, d, mat(c, 0.55), 0, h - 0.035, 0, 0.012); k.legs(w - 0.08, d - 0.08, h - 0.035, mat(shade(c, 0.75)), 0.055); },
  'mesa-redonda': (k, { w, d, h }, c) => { const t = k.cyl(0.5, 0.03, mat(c, 0.5), 0, h - 0.03); t.scale.set(w, 1, d); k.cyl(0.035, h - 0.04, mat(DARK), 0, 0.02); const f = k.cyl(0.5, 0.02, mat(DARK)); f.scale.set(w * 0.55, 1, d * 0.55); },
  'mesa-pe-central': (k, { w, d, h }, c) => {
    k.soft(w, 0.035, d, mat(c, 0.55), 0, h - 0.035, 0, 0.015); const m = mat(DARK, 0.5, 0.3);
    k.cyl(0.04, h - 0.055, m, 0, 0.02); k.box(w * 0.5, 0.02, 0.07, m); k.box(0.07, 0.02, d * 0.6, m); k.box(w * 0.5, 0.02, 0.05, m, 0, h - 0.055);
  },
  'mesa-dobravel': (k, { w, d, h }, c) => {
    k.box(w, 0.02, d, mat(c), 0, h - 0.02);
    for (const s of [-1, 1]) for (const e of [-1, 1]) { const l = k.add(new THREE.CylinderGeometry(0.01, 0.01, Math.hypot(h, d * 0.8), 8), mat(DARK), s * (w / 2 - 0.04), h / 2 - 0.01, 0); l.rotation.x = e * Math.atan2(d * 0.8, h); }
  },
  cadeira: (k, { w, d, h }, c) => { const m = mat(c, 0.6); k.soft(w, 0.04, d - 0.04, m, 0, 0.43, 0.02, 0.015); k.legs(w - 0.02, d - 0.04, 0.43, m, 0.035); for (const s of [-1, 1]) k.box(0.035, h - 0.46, 0.03, m, s * (w / 2 - 0.03), 0.46, -d / 2 + 0.03); k.soft(w, 0.2, 0.025, m, 0, h - 0.2, -d / 2 + 0.03, 0.01); },
  banqueta: (k, { w, d, h }, c) => { const m = mat(c, 0.7); k.box(w, 0.035, d, m, 0, h - 0.035); k.legs(w - 0.02, d - 0.02, h - 0.035, m, 0.035); for (const s of [-1, 1]) { k.box(w - 0.05, 0.03, 0.02, m, 0, h * 0.3, s * (d / 2 - 0.03)); k.box(0.02, 0.03, d - 0.05, m, s * (w / 2 - 0.03), h * 0.4); } },
  escrivaninha: (k, { w, d, h }, c) => { k.box(w, 0.03, d, mat(c, 0.55), 0, h - 0.03); const f = mat(WHITE, 0.5); k.legs(w - 0.02, d - 0.02, h - 0.03, f); const D = d - 0.078, x = w * 0.31, y = h - 0.17, z = D / 2 - 0.009; k.body(w * 0.32, 0.14, D, f, x, y, -0.009); k.drawer(x, y, z, w * 0.32, 0.14, D).box(w * 0.32, 0.14, 0.018, f, x, y, z + 0.009); },
  'cadeira-gamer': (k, { w, d, h }, c) => {
    const m = mat(c, 0.7), a = mat('#4a4d55', 0.6);
    for (let i = 0; i < 5; i++) { const r = new THREE.Group(); r.rotation.y = (i / 5) * Math.PI * 2; const l = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, w * 0.44), a); l.position.set(0, 0.07, w * 0.22); l.castShadow = true; r.add(l); k.g.add(r); k.ball(0.03, mat(BLACK), Math.sin((i / 5) * Math.PI * 2) * w * 0.43, 0.03, Math.cos((i / 5) * Math.PI * 2) * w * 0.43); }
    k.cyl(0.03, 0.32, a, 0, 0.09); k.soft(w * 0.76, 0.12, d * 0.74, m, 0, 0.42, 0.02, 0.05);
    const b = k.soft(w * 0.7, h - 0.55, 0.12, m, 0, 0.53, -d * 0.36, 0.05); b.rotation.x = -0.1;
    k.soft(w * 0.36, 0.14, 0.06, a, 0, h - 0.22, -d * 0.31, 0.025);
    for (const s of [-1, 1]) { k.box(0.06, 0.03, 0.26, a, s * w * 0.43, 0.68, 0.01); k.box(0.03, 0.2, 0.04, a, s * w * 0.41, 0.48, 0); }
  },
  monitor: (k, { w, d, h }, c) => { k.box(w * 0.4, 0.012, d, mat(c)); k.box(0.04, 0.12, 0.03, mat(c), 0, 0.01, -0.03); k.box(w, h - 0.11, 0.03, mat(c, 0.35), 0, 0.11); k.box(w - 0.02, h - 0.13, 0.003, mat('#24384a', 0.12), 0, 0.12, 0.0165); },

  // Tampo solto da parede atrás: o vão recebe os cabos. Nicho central aberto e elevado para os gabinetes.
  // Dois pés em T com colunas telescópicas: a altura do item é a do tampo.
  'mesa-elevatoria': (k, { w, d, h }, c) => {
    const m = mat(BLACK, 0.45, 0.4), T = 0.025, fw = Math.min(1.8, w - 0.12), under = h - T, foot = Math.min(0.7, d), low = Math.min(0.56, under * 0.8);
    k.box(w, T, d, mat(c, 0.6), 0, under); k.box(fw - 0.1, 0.04, 0.06, m, 0, under - 0.045);
    for (const s of [-1, 1]) { const x = s * (fw / 2 - 0.045); k.box(0.09, 0.03, foot, m, x); k.box(0.09, low, 0.06, m, x, 0.03); k.box(0.07, under - low - 0.03, 0.045, m, x, low + 0.03); k.box(0.05, 0.025, d * 0.82, m, x, under - 0.025); }
    k.box(0.13, 0.018, 0.035, m, w / 2 - 0.16, under - 0.018, d / 2 - 0.02); k.box(0.05, 0.006, 0.004, mat('#4fb3c8', 0.5, 0, '#2f8fa6'), w / 2 - 0.17, under - 0.012, d / 2 - 0.002);
  },
  'bancada-dupla': (k, { w, d, h }, c) => {
    const top = mat(c, 0.55), side = mat(WHITE, 0.5), T = 0.02, gap = 0.04, nw = Math.min(0.58, w * 0.3), nd = d - 0.06, y = h - 0.035;
    k.box(w, 0.035, d - gap, top, 0, y, gap / 2); k.box(w, 0.05, T, top, 0, y - 0.05, d / 2 - 0.03);
    k.box(w, 0.1, T, mat(DARK, 0.6), 0, y - 0.14, -d / 2 + 0.05);
    for (const s of [-1, 1]) { k.box(T, y, nd, side, s * (w / 2 - T / 2)); k.box(T, y, nd, side, s * (nw / 2 - T / 2)); }
    k.box(nw - 2 * T, T, nd, side, 0, 0.058);
  },
  'gabinete-gamer': (k, { w, d, h }, c) => {
    k.soft(w, h, d - 0.01, mat(c, 0.5, 0.2), 0, 0, -0.005, 0.012); k.box(w * 0.86, h * 0.9, 0.006, mat('#0d0e11', 0.3), 0, h * 0.05, d / 2 - 0.004);
    for (const f of [0.25, 0.52, 0.79]) k.add(new THREE.TorusGeometry(Math.min(w * 0.33, h * 0.12), 0.005, 8, 28), mat('#4fb3c8', 0.5, 0, '#2f8fa6'), 0, h * f, d / 2 - 0.001);
  },
  'monitor-braco': (k, { w, d, h }, c) => {
    const a = mat(DARK, 0.4, 0.4), z = d / 2 - 0.02;
    k.box(0.09, 0.02, 0.07, a, 0, 0, -d / 2 + 0.035); k.cyl(0.014, h * 0.6, a, 0, 0.02, -d / 2 + 0.035); k.box(0.03, 0.03, d - 0.07, a, 0, h * 0.58, -0.005);
    k.box(w, h - 0.11, 0.03, mat(c, 0.35), 0, 0.11, z); k.box(w - 0.02, h - 0.13, 0.003, mat('#24384a', 0.12), 0, 0.12, z + 0.0165);
  },
  notebook: (k, { w, d, h }, c) => {
    const m = mat(c, 0.35, 0.4), t = 0.25, L = h / Math.cos(t);
    k.box(w, 0.016, d * 0.86, m, 0, 0, d * 0.07); k.box(w * 0.86, 0.002, d * 0.4, mat(DARK), 0, 0.016, 0);
    const g = new THREE.Group(); g.position.set(0, 0.012, -d * 0.26); g.rotation.x = -t; k.g.add(g);
    for (const [q, dw, z] of [[m, 0, 0], [mat('#24384a', 0.12), 0.02, 0.005]] as const) { const o = new THREE.Mesh(new THREE.BoxGeometry(w - dw, L - 0.012 - dw, 0.006), q); o.position.set(0, (L - 0.012) / 2, z); o.castShadow = true; g.add(o); }
  },

  geladeira: (k, { w, d, h }, c) => {
    const m = mat(c, 0.32, 0.55), s = h * 0.68;
    k.box(w, h - 0.03, d - 0.06, mat(shade(c, 0.8), 0.5, 0.3), 0, 0.03, -0.03);
    k.soft(w, s - 0.04, 0.06, m, 0, 0.035, d / 2 - 0.03, 0.015); k.soft(w, h - s - 0.005, 0.06, m, 0, s + 0.005, d / 2 - 0.03, 0.015);
    k.box(0.1, s * 0.42, 0.006, mat(BLACK, 0.15), -w / 2 + 0.16, s * 0.5, d / 2); k.box(0.1, (h - s) * 0.7, 0.006, mat(BLACK, 0.15), -w / 2 + 0.16, s + 0.06, d / 2);
    k.box(0.025, s * 0.42, 0.012, mat('#dfe2e3', 0.25, 0.7), -w / 2 + 0.1, s * 0.5, d / 2); k.box(0.025, (h - s) * 0.7, 0.012, mat('#dfe2e3', 0.25, 0.7), -w / 2 + 0.1, s + 0.06, d / 2);
  },
  'bancada-pia': (k, i) => {
    const { w, d, h } = i, mid = -w * 0.135, bowl = Math.max(-0.21, mid + 0.012); counter(k, i, { split: [mid] });
    k.box(0.21 - bowl, 0.15, 0.3, mat(INOX, 0.3, 0.6), (0.21 + bowl) / 2, h - 0.2, 0.02);
    k.box(0.46, 0.012, 0.34, mat(INOX, 0.3, 0.6), 0, h - 0.008, 0.02); k.box(0.4, 0.006, 0.28, mat('#6f7375', 0.35, 0.6), 0, h + 0.003, 0.02);
    k.cyl(0.012, 0.24, mat(INOX, 0.25, 0.7), 0, h, -d / 2 + 0.08); const a = k.add(new THREE.TorusGeometry(0.07, 0.011, 10, 20, Math.PI), mat(INOX, 0.25, 0.7), 0, h + 0.24, -d / 2 + 0.15); a.rotation.y = Math.PI / 2;
    // De frente para a pia: gavetas à esquerda (-x), portas à direita.
    k.fronts(w * 0.36, h - 0.16, d / 2 - 0.04, 1, 3, mat(WHITE), 0.11, -w * 0.32, 'barra', d - 0.06); k.fronts(w * 0.62, h - 0.16, d / 2 - 0.04, 2, 1, mat(WHITE), 0.11, w * 0.18);
  },
  'bancada-cooktop': (k, i) => { const { w, d, h } = i; counter(k, i); burners(k, w * 0.84, d * 0.78, h); oven(k, w * 0.82, h * 0.48, h * 0.32, d / 2 - 0.04); },
  balcao: (k, i) => { const { w, d, h } = i; counter(k, i, { shelves: [(h - 0.14) / 2] }); k.fronts(w, h - 0.16, d / 2 - 0.04, Math.max(1, Math.round(w / 0.42)), 1, mat(i.color), 0.11); },
  'bancada-apoio': (k, { w, d, h }, c) => { k.box(w, 0.03, d, mat(c, 0.55), 0, h - 0.03); k.body(w - 0.02, h - 0.03, d - 0.02, mat(WHITE), 0, 0, -0.005, { shelves: [0.05, h * 0.5] }); k.fronts(w - 0.02, h - 0.1, d / 2 - 0.015, Math.max(1, Math.round(w / 0.45)), 1, mat(WHITE), 0.06); },
  // Prateleiras na frente (+z), painel no meio e vão aberto atrás.
  'bancada-vazada': (k, { w, d, h }, c) => {
    const f = mat(WHITE, 0.45), top = mat(c, 0.55), T = 0.035, H = h - 0.03, split = -d * 0.03, deep = d / 2 - split, mid = H * 0.52;
    k.box(w, 0.03, d, top, 0, H); k.legs(w, d, H, f, T);
    for (const s of [-1, 1]) {
      k.box(w, T, T, f, 0, H - T, s * (d / 2 - T / 2)); k.box(T, T, d, f, s * (w / 2 - T / 2), 0.02); k.box(T, T, d, f, s * (w / 2 - T / 2), H - T);
      k.box(T, H, T, f, s * (w / 2 - T / 2), 0, split);
    }
    k.box(w - 2 * T, mid, 0.012, f, 0, 0.03, split);
    for (const y of [0.04, mid - 0.06]) k.box(w - 2 * T, 0.02, deep - 0.01, top, 0, y, split + deep / 2);
    // Chapa perfurada: ripas finas cruzadas, para deixar passar luz e vista.
    const y0 = mid + 0.03, ph = H - T - y0, iw = w - 2 * T, step = 0.03;
    for (let x = -iw / 2 + step / 2; x < iw / 2; x += step) k.box(0.013, ph, 0.004, f, x, y0, split);
    for (let y = y0; y < y0 + ph; y += step) k.box(iw, 0.013, 0.004, f, 0, y, split);
  },
  // Carrinho com dois cestos de tela; o tampo se apoia nas alças laterais.
  fruteira: (k, { w, d, h }, c) => {
    const f = mat(WHITE, 0.45), wheel = mat(BLACK, 0.6), T = 0.018, R = 0.025, H = h - 0.02, bw = w - 0.04, bd = d - 0.05, x0 = bw / 2 - T / 2, z0 = bd / 2 - T / 2;
    k.soft(w, 0.02, d, mat(c, 0.55), 0, H, 0, 0.008);
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) { k.cyl(T / 2, H - 2 * R, f, a * x0, 2 * R, b * z0); const r = k.add(new THREE.CylinderGeometry(R, R, 0.02, 16), wheel, a * x0, R, b * z0); r.rotation.x = Math.PI / 2; }
      k.box(T, T, bd, f, a * x0, H - T);
    }
    const fruit = ['#e0902f', '#7a3350', '#c9b23a', '#e0902f', '#6f9a3c'], step = 0.03;
    [h * 0.2, h * 0.52].forEach((y, n) => {
      for (const s of [-1, 1]) { k.box(bw, 0.045, 0.006, f, 0, y, s * (bd / 2 - 0.003)); k.box(0.006, 0.045, bd, f, s * (bw / 2 - 0.003), y); }
      for (let x = -bw / 2 + step; x < bw / 2; x += step) k.box(0.005, 0.003, bd, f, x, y);
      for (let z = -bd / 2 + step; z < bd / 2; z += step) k.box(bw, 0.003, 0.005, f, 0, y, z);
      fruit.forEach((o, i) => k.ball(0.034, mat(fruit[(i + n * 2) % fruit.length], 0.7), (i - 2) * bw * 0.18, y + 0.037, (i % 2 ? 1 : -1) * bd * 0.2));
    });
  },
  fogao: (k, { w, d, h }, c) => { k.box(w, h - 0.05, d, mat(c, 0.35, 0.2), 0, 0.05); burners(k, w * 0.94, d * 0.8, h); oven(k, w * 0.86, h * 0.5, h * 0.16, d / 2); for (let i = 0; i < 5; i++) { const b = k.add(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 12), mat(DARK), (i - 2) * w * 0.16, h - 0.1, d / 2 + 0.012); b.rotation.x = Math.PI / 2; } },
  'lava-seca': (k, { w, d, h }, c) => {
    k.soft(w, h, d - 0.03, mat(c, 0.4, 0.35), 0, 0, -0.015, 0.015); k.box(w - 0.04, 0.1, 0.01, mat(shade(c, 1.15), 0.4, 0.3), 0, h - 0.13, d / 2 - 0.03);
    const r = Math.min(w, h) * 0.32, y = h * 0.43;
    const t = k.add(new THREE.TorusGeometry(r, 0.03, 12, 36), mat('#b8bcbe', 0.3, 0.6), 0, y, d / 2 - 0.028); t.scale.z = 0.7; const g = k.add(new THREE.CylinderGeometry(r, r, 0.02, 36), mat(BLACK, 0.1), 0, y, d / 2 - 0.02); g.rotation.x = Math.PI / 2;
    const n = k.add(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 20), mat('#cfd2d3', 0.3, 0.6), 0, h - 0.08, d / 2 - 0.015); n.rotation.x = Math.PI / 2;
  },
  tanque: (k, { w, d, h }, c) => { const m = mat(c, 0.25); k.box(0.16, h - 0.3, 0.16, m, 0, 0, -d / 2 + 0.1); basin(k, w, d, 0.3, h, c); },
  // Nicho aberto no lado -x e porta no restante.
  'balcao-nicho': (k, { w, d, h }, c) => {
    const m = mat(c), T = 0.018, nw = w * 0.4, dw = w - nw, bd = d - 0.04, x = -w / 2 + nw / 2, body = h - 0.14;
    k.box(w, 0.04, d, mat('#17181b', 0.18), 0, h - 0.04); k.box(w, 0.1, d - 0.1, mat('#d9d7d1'), 0, 0, -0.05);
    k.body(dw, body, bd, mat(WHITE), w / 2 - dw / 2, 0.1, -0.02, { shelves: [body / 2] }); k.fronts(dw, h - 0.16, d / 2 - 0.04, 1, 1, m, 0.11, w / 2 - dw / 2, 'barra');
    for (const s of [-1, 1]) k.box(T, body, bd, m, x + s * (nw / 2 - T / 2), 0.1, -0.02);
    for (const y of [0.1, h - 0.04 - T]) k.box(nw, T, bd, m, x, y, -0.02);
    k.box(nw, body, T, m, x, 0.1, -d / 2 + T / 2);
  },
  // Tampo recortado em volta da cuba; vão livre embaixo.
  'bancada-tanque': (k, { w, d, h }, c) => {
    const stone = mat('#17181b', 0.18), m = mat(c, 0.2), y = h - 0.04, bw = w * 0.66, bd = d - 0.14, deep = 0.26, T = 0.015;
    for (const s of [-1, 1]) { k.box((w - bw) / 2, 0.04, d, stone, s * (w + bw) / 4, y); k.box(bw, 0.04, (d - bd) / 2, stone, 0, y, s * (d + bd) / 4); }
    k.box(bw, T, bd, m, 0, y - deep);
    for (const s of [-1, 1]) { k.box(T, deep, bd, m, s * (bw / 2 - T / 2), y - deep); k.box(bw, deep, T, m, 0, y - deep, s * (bd / 2 - T / 2)); }
    k.cyl(0.022, 0.2, mat(WHITE), 0, y - deep - 0.2); k.cyl(0.025, 0.003, mat(INOX, 0.3, 0.6), 0, y - deep + T);
    k.cyl(0.012, 0.16, mat(INOX, 0.25, 0.7), 0, h, -d / 2 + 0.035); k.box(0.02, 0.02, 0.15, mat(INOX, 0.25, 0.7), 0, h + 0.15, -d / 2 + 0.1);
  },
  'armario-aereo': (k, { w, d, h }, c) => { k.body(w, h, d - 0.02, mat(shade(c, 0.95)), 0, 0, -0.01, { shelves: h > 0.5 ? [h / 2] : [] }); k.fronts(w, h, d / 2 - 0.02, Math.max(1, Math.round(w / 0.42)), 1, mat(c), 0); },
  // Rodapé recuado, prateleiras a cada 40 cm mais ou menos e portas da mesma largura das do armário aéreo.
  'armario-portas': (k, { w, d, h }, c) => {
    const base = 0.08, bh = h - base, n = Math.max(1, Math.round(bh / 0.4));
    k.box(w, base, d - 0.07, mat(shade(c, 0.7)), 0, 0, -0.035);
    k.body(w, bh, d - 0.02, mat(shade(c, 0.95)), 0, base, -0.01, { shelves: Array.from({ length: n - 1 }, (_, i) => (bh * (i + 1)) / n) });
    k.fronts(w, bh, d / 2 - 0.02, Math.max(1, Math.round(w / 0.42)), 1, mat(c), base, 0, 'barra');
  },
  // Duas folhas de correr em trilhos: serve onde não há espaço na frente para porta de abrir. Puxador embutido, para uma passar atrás da outra.
  'armario-correr': (k, { w, d, h }, c) => {
    const base = 0.06, bh = h - base, cw = w / 2;
    k.box(w, base, d - 0.07, mat(shade(c, 0.7)), 0, 0, -0.035); k.body(w, bh, d - 0.05, mat(shade(c, 0.95)), 0, base, -0.025, { shelves: [bh / 2] });
    for (const s of [-1, 1]) {
      const p = k.move('correr', -s * cw), x = (s * cw) / 2, z = d / 2 - (s > 0 ? 0.012 : 0.034);
      p.box(cw - 0.004, bh - 0.05, 0.018, mat(c), x, base + 0.025, z); p.box(0.018, 0.14, 0.003, mat(DARK, 0.4, 0.5), x + s * (cw / 2 - 0.035), base + bh * 0.55, z + 0.01);
    }
    for (const y of [base, h - 0.025]) k.box(w, 0.025, 0.048, mat('#b9b6b0', 0.4, 0.4), 0, y, d / 2 - 0.024);
  },
  // Porta única que abre para cima, com puxador embaixo no centro.
  'armario-basculante': (k, { w, d, h }, c) => { k.body(w, h, d - 0.02, mat(shade(c, 0.95)), 0, 0, -0.01); const p = k.move('basculante', -Math.PI / 2, [0, h - 0.004, d / 2 - 0.002]); p.box(w - 0.008, h - 0.008, 0.018, mat(c), 0, 0.004, d / 2 - 0.011); p.ball(0.013, mat(DARK, 0.4, 0.5), 0, 0.05, d / 2 + 0.008); },
  'nicho-microondas': (k, { w, d, h }, c) => {
    const m = mat(c), T = 0.018; k.box(w, T, d, m); k.box(w, T, d, m, 0, h - T); for (const x of [-w / 2 + T / 2, w / 2 - T / 2, w * 0.28]) k.box(T, h, d, m, x); k.box(w, h, 0.01, m, 0, 0, -d / 2 + 0.005);
    const mw = w * 0.72; k.soft(mw, h * 0.72, d - 0.05, mat('#e4e6e6', 0.35, 0.3), -w * 0.115, T, 0.01, 0.012); k.box(mw * 0.74, h * 0.55, 0.006, mat('#9aa5a8', 0.12, 0.4), -w * 0.115 - mw * 0.09, T + h * 0.08, d / 2 - 0.013);
    k.box(w * 0.2, T, d - 0.02, m, w * 0.39, h * 0.5);
  },
  prateleira: (k, { w, d, h }, c) => { k.box(w, h, d, mat(c, 0.6)); },
  // Torre no fundo, com vão embaixo, e robô redondo encaixado à frente, sobre a rampa por onde ele sai. Tudo proporcional, para caber em qualquer medida.
  'aspirador-robo': (k, { w, d, h }, c) => {
    const ramp = h * 0.03, gap = h * 0.33, td = d * 0.45, tz = (td - d) / 2, front = tz + td / 2, side = Math.min(0.02, w * 0.06);
    const shell = mat(c, 0.35), dark = mat(DARK, 0.35), r = Math.min(w * 0.96, d * 0.68) / 2, rz = d * 0.49 - r, rh = h * 0.17;
    k.box(w, ramp, d, mat('#d9d7d1', 0.6));
    k.soft(w, h - gap, td, shell, 0, gap, tz, 0.03);
    for (const s of [-1, 1]) k.box(side, gap - ramp + h * 0.06, td, shell, s * (w / 2 - side / 2), ramp, tz);
    k.box(w - 2 * side, gap - ramp, d * 0.1, shell, 0, ramp, -d * 0.45); k.box(w - 2 * side, gap - ramp, d * 0.02, dark, 0, ramp, -d * 0.39);
    k.box(w * 0.82, h * 0.006, d * 0.008, dark, 0, h * 0.76, front); k.box(w * 0.2, h * 0.045, d * 0.008, dark, 0, h * 0.63, front);
    k.cyl(r, rh, shell, 0, ramp, rz); k.cyl(r * 1.006, rh * 0.12, dark, 0, ramp + rh * 0.55, rz);
    k.cyl(r * 0.27, h * 0.03, dark, 0, ramp + rh, rz);
  },

  'cama-casal': (k, i, c) => bed(k, i, c, 2),
  'cama-solteiro': (k, i, c) => bed(k, i, c, 1),
  // Base fechada até o piso, com o colchão sobre tampa que levanta; a cabeceira é só um painel fino.
  'cama-bau': (k, { w, d, h }, c) => {
    const P = 0.03, L = d - P, z = P / 2, wood = mat(c, 0.6), linen = mat('#e6e0d4', 0.95);
    k.box(w, h, P, wood, 0, 0, -d / 2 + P / 2); for (let i = 1; i < 6; i++) k.box(0.006, h - 0.5, 0.004, mat(shade(c, 0.6)), -w / 2 + (i / 6) * w, 0.5, -d / 2 + P + 0.001);
    k.box(w - 0.06, 0.05, L - 0.04, mat(DARK), 0, 0, z - 0.01); k.box(w, 0.27, L, wood, 0, 0.05, z); k.box(w + 0.002, 0.006, L + 0.002, mat(shade(c, 0.6)), 0, 0.29, z);
    k.soft(w - 0.02, 0.22, L - 0.02, mat('#f4f1ea', 0.95), 0, 0.32, z, 0.07);
    k.soft(w - 0.004, 0.1, L * 0.62, linen, 0, 0.47, d / 2 - L * 0.31 - 0.005, 0.045); k.soft(w, 0.06, L * 0.2, mat('#6f8f86', 0.95), 0, 0.54, d / 2 - L * 0.2, 0.028);
    for (const s of [-1, 1]) { const p = k.soft(w / 2 - 0.1, 0.13, 0.38, mat('#fbfaf6', 0.95), s * w / 4, 0.54, -d / 2 + 0.28, 0.06); p.rotation.x = 0.22; }
  },
  // Maleiro em cima, portas embaixo e nicho na lateral -x, na altura do travesseiro, no lugar do criado-mudo.
  'roupeiro-planejado': (k, { w, d, h }, c) => {
    const body = mat(shade(c, 0.95)), m = mat(c, 0.45), base = 0.08, y0 = 0.6, y1 = 0.95, deep = Math.min(0.2, w * 0.3), bd = d - 0.02, split = h - 0.5, z = d / 2 - 0.02;
    k.box(w, base, bd - 0.05, mat(shade(c, 0.7)), 0, 0, -0.035); k.body(w, y0 - base, bd, body, 0, base, -0.01); k.body(w, h - y1, bd, body, 0, y1, -0.01, { shelves: [split - y1 - 0.009], rod: split - y1 - 0.08 });
    k.body(w - deep, y1 - y0, bd, body, deep / 2, y0, -0.01); k.box(deep, y1 - y0, 0.02, body, -w / 2 + deep / 2, y0, z - 0.01); k.box(deep, y1 - y0, 0.02, body, -w / 2 + deep / 2, y0, -d / 2 + 0.01);
    k.box(deep, 0.01, bd, mat('#c8975f', 0.55), -w / 2 + deep / 2, y0, -0.01);
    k.fronts(w, split - base, z, Math.max(1, Math.round(w / 0.48)), 1, m, base, 0, 'barra'); k.fronts(w, h - split, z, Math.max(1, Math.round(w / 0.48)), 1, m, split, 0, 'barra');
  },
  // Duas gavetas e barra a 1,15 m ao alcance da criança; as portas de cima, com prateleiras, são dos adultos.
  'roupeiro-infantil': (k, { w, d, h }, c) => {
    const body = mat(shade(c, 0.95)), m = mat(c, 0.45), base = 0.08, y0 = 0.44, y1 = Math.min(1.3, h * 0.6), bd = d - 0.02, z = d / 2 - 0.02, n = Math.max(1, Math.round(w / 0.35));
    k.box(w, base, bd - 0.05, mat(shade(c, 0.7)), 0, 0, -0.035);
    k.body(w, y0 - base, bd, body, 0, base, -0.01); k.body(w, y1 - y0, bd, body, 0, y0, -0.01, { rod: y1 - y0 - 0.15 }); k.body(w, h - y1, bd, body, 0, y1, -0.01, { shelves: [(h - y1) / 3, ((h - y1) * 2) / 3] });
    k.fronts(w, y0 - base, z, 1, 2, mat('#8fb0a3', 0.5), base, 0, 'barra', d - 0.04);
    k.fronts(w, y1 - y0, z, n, 1, m, y0, 0, 'barra'); k.fronts(w, h - y1, z, n, 1, m, y1);
  },
  beliche: (k, { w, d, h }, c) => bunk(k, w, d, h, c),
  // Gavetões do meio até a cabeceira, no lado +x; o trecho dos pés é painel fixo, porque ali costuma ficar um aparelho ou a parede da janela.
  'beliche-gavetas': (k, { w, d, h }, c) => {
    const g = new THREE.Group(); g.rotation.y = -Math.PI / 2; k.g.add(g); bunk(new Kit(g), d, w, h, c, 0.3, 0.26);
    const m = mat(c, 0.6), fixed = 0.45, P = 0.06, len = w - 2 * P - fixed, x = fixed / 2;
    k.box(fixed, 0.2, 0.018, m, -w / 2 + P + fixed / 2, 0.05, d / 2 - 0.011); k.fronts(len, 0.2, d / 2 - 0.02, 2, 1, mat('#8fb0a3', 0.5), 0.05, x, 'barra', Math.min(0.6, d - 0.1));
  },
  // Portas sem puxador e fita de luz embaixo.
  'armario-ponte': (k, { w, d, h }, c) => {
    const n = Math.max(1, Math.round(w / 0.46)), cw = w / n;
    k.body(w, h, d - 0.02, mat(shade(c, 0.95)), 0, 0, -0.01, { shelves: h > 0.5 ? [h / 2] : [] });
    for (let i = 0; i < n; i++) { const x = -w / 2 + cw * (i + 0.5); k.door(x, cw - 0.006, d / 2 - 0.02, i % 2 ? 1 : -1).box(cw - 0.006, h - 0.02, 0.018, mat(c, 0.45), x, 0.016, d / 2 - 0.011); }
    k.box(w - 0.06, 0.006, 0.02, mat('#fff6df', 0.6, 0, '#ffe6b0'), 0, -0.004, -d / 2 + 0.06);
  },
  // Cofre de piso: corpo oco, porta de abrir, disco e puxador na folha.
  cofre: (k, { w, d, h }, c) => {
    const m = mat(c, 0.38, 0.62), face = mat(shade(c, 1.12), 0.3, 0.7), steel = mat('#c5c8cc', 0.22, 0.85), foot = Math.min(0.025, h * 0.08), z = d / 2 - 0.02;
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.035, foot, 0.035, mat(shade(c, 0.65), 0.4, 0.5), a * (w / 2 - 0.04), 0, b * (d / 2 - 0.04));
    k.body(w, h - foot, d - 0.024, m, 0, foot, -0.012);
    const p = k.door(0, w - 0.036, z, -1);
    p.box(w - 0.028, h - foot - 0.028, 0.022, face, 0, foot + 0.014, z + 0.011);
    const dialY = foot + (h - foot) * 0.52, dial = p.cyl(Math.min(0.032, w * 0.09), 0.012, steel, -w * 0.06, dialY, z + 0.028);
    dial.rotation.x = Math.PI / 2; dial.position.y = dialY;
    p.box(0.012, Math.min(0.08, h * 0.22), 0.014, steel, w * 0.28, foot + (h - foot) * 0.42, z + 0.03);
  },
  // Placa fina na parede e gomos verticais estofados na frente. Tudo proporcional, para caber em qualquer espessura.
  'encosto-cama': (k, { w, d, h }, c) => {
    const back = d * 0.25, n = Math.max(1, Math.round(w / 0.2)), cw = w / n, m = mat(c, 0.95);
    k.box(w, h, back, mat(shade(c, 0.6), 0.9), 0, 0, -d / 2 + back / 2);
    for (let i = 0; i < n; i++) k.soft(cw * 0.98, h * 0.99, d - back, m, -w / 2 + cw * (i + 0.5), h * 0.005, back / 2, 0.02);
  },
  berco: (k, { w, d, h }, c) => {
    const m = mat(c, 0.6); for (const s of [-1, 1]) k.soft(0.04, h, d, m, s * (w / 2 - 0.02), 0, 0, 0.018);
    const sh = h * 0.85;
    for (const s of [-1, 1]) { k.box(w - 0.08, 0.04, 0.03, m, 0, sh - 0.04, s * (d / 2 - 0.02)); k.box(w - 0.08, 0.05, 0.03, m, 0, 0.25, s * (d / 2 - 0.02)); for (let x = -w / 2 + 0.11; x < w / 2 - 0.06; x += 0.085) k.box(0.02, sh - 0.3, 0.015, m, x, 0.28, s * (d / 2 - 0.02)); }
    k.soft(w - 0.1, 0.12, d - 0.08, mat('#f7f3e8', 0.95), 0, 0.32, 0, 0.04); k.soft(0.2, 0.06, d * 0.55, mat('#cfdcc9', 0.95), -w / 2 + 0.2, 0.43, 0, 0.028);
  },
  'criado-mudo': (k, { w, d, h }, c) => { k.body(w, h, d - 0.02, mat(c), 0, 0, -0.01); k.fronts(w, h - 0.04, d / 2 - 0.02, 1, 2, mat(c), 0.01, 0, 'barra', d - 0.04); },
  'guarda-roupa': (k, { w, d, h }, c) => {
    const n = Math.max(2, Math.round(w / 1.0)), cw = w / n;
    k.body(w, h, d - 0.05, mat(shade(c, 0.94)), 0, 0, -0.025, { shelves: [h - 0.4], split: Array.from({ length: n - 1 }, (_, i) => -w / 2 + cw * (i + 1)), rod: h - 0.48 });
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + cw * (i + 0.5), z = d / 2 - (i % 2 ? 0.012 : 0.034), p = k.move('correr', (i % 2 || i === n - 1 ? -1 : 1) * cw);
      if (i === n - 1) { p.box(cw - 0.01, h - 0.08, 0.02, mat('#2c2723', 0.5), x, 0.04, z); p.box(cw - 0.09, h - 0.16, 0.004, mat('#cfd9dc', 0.06, 0.85), x, 0.08, z + 0.011); }
      else { p.box(cw + 0.02, h - 0.08, 0.02, mat(c, 0.4), x, 0.04, z); for (const f of [0.36, 0.7]) p.box(cw + 0.02, 0.012, 0.004, mat('#9b9892', 0.4, 0.4), x, h * f, z + 0.011); }
    }
    for (const y of [0, h - 0.04]) k.box(w, 0.04, 0.05, mat('#b9b6b0', 0.4, 0.4), 0, y, d / 2 - 0.025);
  },
  'guarda-roupa-portas': (k, { w, d, h }, c) => {
    const n = Math.max(1, Math.round(w / 0.4)), cw = w / n, low = Math.min(0.39, h * 0.22), base = 0.06, z = d / 2 - 0.02, m = mat(c), knob = mat('#ffffff', 0.4);
    k.body(w, h, d - 0.02, mat(shade(c, 0.94)), 0, 0, -0.01, { shelves: [low - 0.018, h - 0.35], rod: h - 0.43 });
    const g = k.drawer(0, base, z, w, low - base, d - 0.04); g.box(w - 0.006, low - base - 0.008, 0.018, m, 0, base, z + 0.009); g.ball(0.016, knob, 0, low - 0.07, z + 0.03);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + cw * (i + 0.5), side = n === 1 || i % 2 === 0 ? 1 : -1, p = k.door(x, cw - 0.006, z, side === 1 ? -1 : 1);
      p.box(cw - 0.006, h - low - 0.004, 0.018, m, x, low, z + 0.009); p.ball(0.016, knob, x + side * (cw / 2 - 0.03), low + (h - low) * 0.42, z + 0.03);
    }
  },
  comoda: (k, { w, d, h }, c) => { k.body(w, h, d - 0.02, mat(c), 0, 0, -0.01, { split: w > 1 ? [0] : [] }); k.fronts(w, h - 0.05, d / 2 - 0.02, w > 1 ? 2 : 1, 4, mat(c), 0.02, 0, 'barra', d - 0.04); },
  // `h` vai do piso ao topo do colchão. Travesseiro no lado -x; a grade removível, de tela,
  // sobe além dele só nessa metade da frente, e a outra é a saída.
  'cama-box': (k, { w, d, h }, c) => {
    const foot = Math.min(0.06, h * 0.12), mh = Math.min(0.22, h * 0.4), base = h - mh, m = mat(c, 0.95);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl(0.022, foot, mat(DARK, 0.6), a * (w / 2 - 0.08), 0, b * (d / 2 - 0.08));
    k.soft(w, base - foot, d, m, 0, foot, 0, 0.02); k.box(w - 0.01, 0.006, d + 0.002, mat(shade(c, 0.75), 0.95), 0, base - 0.02);
    k.soft(w - 0.01, mh, d - 0.03, mat('#f7f1e4', 0.95), 0, base, 0, 0.045);
    k.soft(w * 0.38, 0.03, d - 0.02, mat('#8fb0c4', 0.95), w * 0.29, h - 0.015, 0, 0.014);
    k.soft(0.3, 0.08, d * 0.62, mat('#fbe3c2', 0.95), -w / 2 + 0.2, h - 0.01, -0.04, 0.035);
    teddy(k, -w / 2 + 0.46, h, -d * 0.24, 0.22, '#b99a78');
    const len = w * 0.54, x = -w / 2 + 0.06 + len / 2, z = d / 2 - 0.012, up = 0.4, bar = mat('#e9e7e1', 0.4, 0.2), tube = (tw: number, th: number, tx: number, ty: number) => k.soft(tw, th, 0.02, bar, tx, ty, z, 0.009);
    for (const s of [-1, 1]) tube(0.02, up + mh * 0.6, x + s * (len / 2 - 0.01), h - mh * 0.6);
    tube(len, 0.02, x, h + up - 0.02); tube(len, 0.02, x, h + 0.01);
    const net = k.add(texPlane(len - 0.04, up - 0.05, 'rede'), texMat('rede'), x, h + up / 2 + 0.005, z); net.castShadow = false;
  },
  // Travesseiro no lado -x. A grade da frente cobre só essa metade; a outra é a saída.
  'mini-cama': (k, { w, d, h }, c) => {
    const m = mat(c, 0.6), T = 0.035, base = h * 0.32, top = h * 0.53, iw = w - 2 * T, guard = iw * 0.5;
    for (const s of [-1, 1]) k.soft(T, s < 0 ? h : h * 0.82, d, m, s * (w / 2 - T / 2), 0, 0, 0.012);
    k.body(iw, base, d - 0.07, mat(shade(c, 0.85), 0.7), 0, 0, -0.015, { split: [0] });
    k.fronts(iw, base - 0.05, d / 2 - 0.05, 2, 1, m, 0.03, 0, 'barra', d - 0.09);
    for (const s of [-1, 1]) k.box(iw, 0.05, 0.02, m, 0, base - 0.01, s * (d / 2 - 0.01));
    const rail = (len: number, x: number, z: number, y1: number) => {
      k.box(len, 0.035, 0.02, m, x, y1 - 0.035, z); const n = Math.max(2, Math.round(len / 0.1));
      for (let i = 0; i <= n; i++) k.box(0.022, y1 - base - 0.035, 0.014, m, x - len / 2 + 0.011 + (i / n) * (len - 0.022), base, z);
    };
    rail(iw, 0, -d / 2 + 0.01, h * 0.88); rail(guard, -iw / 2 + guard / 2, d / 2 - 0.01, h * 0.88);
    k.soft(iw - 0.01, top - base, d - 0.05, mat('#f7f1e4', 0.95), 0, base, 0, 0.035);
    k.soft(iw * 0.36, 0.035, d - 0.045, mat('#8fb0c4', 0.95), iw * 0.3, top - 0.015, 0, 0.016);
    k.soft(0.24, 0.06, d * 0.6, mat('#fbe3c2', 0.95), -iw / 2 + 0.15, top - 0.01, 0, 0.028);
    teddy(k, -iw / 2 + 0.36, top, -d * 0.22, 0.2, '#b99a78');
  },
  // Portas aos pares: cada par fecha um módulo de uns 60 cm.
  'guarda-roupa-palhinha': (k, { w, d, h }, c) => {
    const wood = mat(c, 0.6), white = mat('#f4f1ea', 0.5), S = 0.025, base = 0.065, head = 0.075, iw = w - 2 * S, n = 2 * Math.max(1, Math.round(w / 0.6)), cw = iw / n, dh = h - base - head, z = d / 2 - 0.028;
    k.body(w, h, d - 0.03, wood, 0, 0, -0.015, { shelves: [h - head - 0.35], split: Array.from({ length: n / 2 - 1 }, (_, i) => -iw / 2 + 2 * cw * (i + 1)), rod: h - head - 0.43 });
    for (const s of [-1, 1]) k.box(S, h, d, wood, s * (w / 2 - S / 2)); k.box(w, S, d, wood, 0, h - S);
    k.box(iw, base, d - 0.01, wood); k.box(iw, head, d - 0.01, wood, 0, h - head);
    for (let i = 0; i < n; i++) {
      const x = -iw / 2 + cw * (i + 0.5), side = i % 2 ? -1 : 1, p = k.door(x, cw - 0.005, z, i % 2 ? 1 : -1);
      p.box(cw - 0.005, dh - 0.005, 0.018, white, x, base, z + 0.009);
      const ph = dh * 0.86, y = base + dh / 2;
      p.add(pill(cw * 0.6 + 0.02, ph + 0.02), mat('#d8d0c0', 0.6), x, y, z + 0.019); p.add(pill(cw * 0.6, ph), texMat('palhinha'), x, y, z + 0.0205);
      p.soft(0.02, 0.11, 0.022, mat('#d0a76c', 0.5), x + side * (cw / 2 - 0.035), base + dh * 0.45, z + 0.028, 0.009);
    }
  },
  // Colunas em L e chapas dobradas, aberta dos quatro lados.
  'estante-aco': (k, { w, d, h }, c) => {
    const m = mat(c, 0.45, 0.15), foot = mat(BLACK, 0.7), L = 0.03, T = 0.003, ys = [h * 0.12, h * 0.55, h - 0.03];
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      k.box(L, h - 0.012, T, m, a * (w / 2 - L / 2), 0.012, b * (d / 2 - T / 2)); k.box(T, h - 0.012, L, m, a * (w / 2 - T / 2), 0.012, b * (d / 2 - L / 2));
      k.box(L, 0.014, L, foot, a * (w / 2 - L / 2), 0, b * (d / 2 - L / 2));
      for (const y of ys) k.ball(0.005, mat(INOX, 0.3, 0.6), a * (w / 2 - L / 2), y + 0.014, b * d / 2);
    }
    for (const y of ys) { k.box(w - 2 * T, 0.004, d - 2 * T, m, 0, y + 0.026); for (const s of [-1, 1]) { k.box(w - 2 * T, 0.028, T, m, 0, y, s * (d / 2 - 1.5 * T)); k.box(T, 0.028, d - 2 * T, m, s * (w / 2 - 1.5 * T), y); } }
    const [y1, y2] = ys.map((y) => y + 0.03);
    // Brinquedos: blocos e livros embaixo, carrinho e ursinho no meio.
    [['#e6b92f', -0.36], ['#2f6fb0', -0.27], ['#3f8f52', -0.315]].forEach(([q, x], i) => k.box(0.055, 0.055, 0.055, mat(String(q), 0.5), Number(x) * w, y1 + (i === 2 ? 0.055 : 0), 0));
    ['#3f6b66', '#e0b65c', '#44546e', '#c46a4a', '#e9e3d6'].forEach((q, i) => k.box(0.02, 0.17 + (i % 3) * 0.015, d * 0.6, mat(q, 0.9), w * 0.12 + i * 0.023, y1));
    k.box(0.13, 0.035, 0.06, mat('#2f6fb0', 0.4), -w * 0.2, y2 + 0.018, 0); k.box(0.065, 0.03, 0.054, mat('#e9e6df', 0.4), -w * 0.21, y2 + 0.053, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const r = k.add(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 16), foot, -w * 0.2 + a * 0.042, y2 + 0.018, b * 0.03); r.rotation.x = Math.PI / 2; }
    teddy(k, w * 0.24, y2, 0, 0.17, '#b99a78');
  },
  'mesa-infantil': (k, { w, d, h }, c) => { const m = mat(c, 0.45); k.soft(w, 0.025, d, m, 0, h - 0.025, 0, 0.01); for (const s of [-1, 1]) { k.box(w - 0.08, 0.05, 0.015, m, 0, h - 0.075, s * (d / 2 - 0.035)); k.box(0.015, 0.05, d - 0.08, m, s * (w / 2 - 0.035), h - 0.075); } k.legs(w - 0.03, d - 0.03, h - 0.025, m, 0.04); },
  'cadeira-infantil': (k, { w, d, h }, c) => {
    const m = mat(c, 0.5), seat = h * 0.5, T = 0.026; k.soft(w, 0.02, d, m, 0, seat - 0.02, 0, 0.008); k.legs(w - 0.02, d - 0.02, seat - 0.02, m, T);
    for (const s of [-1, 1]) { k.box(T, h - seat, T, m, s * (w / 2 - 0.01 - T / 2), seat, -d / 2 + 0.01 + T / 2); k.box(0.014, 0.022, d - 0.06, m, s * (w / 2 - 0.01 - T / 2), seat * 0.35); }
    k.soft(w - 0.01, (h - seat) * 0.5, 0.018, m, 0, seat + (h - seat) * 0.5, -d / 2 + 0.035, 0.008);
  },
  // Caçamba em nichos à esquerda, cabine à direita.
  'porta-carrinhos': (k, { w, d, h }, c) => {
    const m = mat(c, 0.6), T = 0.012, r = h * 0.12, y0 = h * 0.18, tw = w * 0.7, th = h - y0, x0 = -w / 2, cx = x0 + tw / 2, cols = Math.max(2, Math.round(tw / 0.085)), rows = Math.max(2, Math.round(th / 0.075));
    k.box(tw, th, T, mat('#7a5232', 0.8), cx, y0, -d / 2 + T / 2); k.box(w * 0.94, h * 0.06, d * 0.6, mat(shade(c, 0.7), 0.6), 0, y0 - h * 0.06);
    for (let i = 0; i <= cols; i++) { const edge = i === 0 || i === cols; k.box(edge ? T : 0.005, th, edge ? d : d * 0.6, m, x0 + T / 2 + (i / cols) * (tw - T), y0, edge ? 0 : -d * 0.2); }
    for (let j = 0; j <= rows; j++) { const edge = j === 0 || j === rows; k.box(tw, edge ? T : 0.005, edge ? d : d * 0.6, m, cx, y0 + (j / rows) * (th - T), edge ? 0 : -d * 0.2); }
    const pal = ['#c8372d', '#e6b92f', '#2f6fb0', '#3f8f52', '#e07a2c', '#e9e6df', '#7a4b9a'], cell = tw / cols;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const p = mat(pal[(i * 3 + j * 5) % pal.length], 0.35), x = x0 + cell * (i + 0.5), y = y0 + (j / rows) * (th - T) + 0.016;
      k.box(cell * 0.72, 0.014, 0.03, p, x, y, -d * 0.1); k.box(cell * 0.36, 0.012, 0.026, p, x - cell * 0.04, y + 0.014, -d * 0.1);
    }
    const bw = w * 0.15, bx = x0 + tw + w * 0.02 + bw / 2, nose = w / 2 - bx - bw / 2;
    k.box(bw, th * 0.78, d * 0.9, m, bx, y0); k.box(bw * 0.7, th * 0.28, 0.004, mat('#dfeaee', 0.2), bx, y0 + th * 0.42, d * 0.45); k.box(nose, th * 0.4, d * 0.9, m, w / 2 - nose / 2, y0);
    for (const x of [x0 + tw * 0.16, x0 + tw * 0.4, w / 2 - w * 0.12]) for (const [q, o, col] of [[r, 0, BLACK], [r * 0.5, 0.004, '#d9dcdd']] as const) { const t = k.add(new THREE.CylinderGeometry(q, q, d * 0.5, 24), mat(col, 0.6), x, r, d * 0.22 + o); t.rotation.x = Math.PI / 2; }
  },
  cesto: (k, { w, d, h }, c) => {
    const r = Math.min(w, d) / 2, H = h * 0.74, n = 20, a = (Math.PI * 2) / n, stripes = [doubleSided('#f1ede3'), doubleSided(c)];
    k.cyl(r - 0.012, H - 0.03, mat('#cfc6b4', 0.95));
    for (let i = 0; i < n; i++) k.add(new THREE.CylinderGeometry(r, r * 0.94, H, 2, 1, true, i * a, a), stripes[i % 2], 0, H / 2, 0);
    teddy(k, -r * 0.42, H - 0.05, r * 0.2, h * 0.42, '#d9d3c6'); teddy(k, r * 0.42, H - 0.05, r * 0.12, h * 0.4, '#c9b79c'); teddy(k, 0, H - 0.03, -r * 0.42, h * 0.42, '#e6e0d4');
  },

  'vaso-sanitario': (k, { w, d, h }, c) => {
    const m = mat(c, 0.2); k.soft(w, h - 0.4, 0.17, m, 0, 0.4, -d / 2 + 0.085, 0.03); k.cyl(w * 0.28, 0.36, m, 0, 0, 0, w * 0.36);
    const b = k.cyl(0.5, 0.08, m, 0, 0.33, 0.07); b.scale.set(w, 1, d * 0.72); const s = k.cyl(0.5, 0.025, mat('#ffffff', 0.25), 0, 0.41, 0.07); s.scale.set(w * 0.98, 1, d * 0.7);
  },
  lavatorio: (k, { w, d, h }, c) => { k.cyl(0.08, h - 0.16, mat(c, 0.2), 0, 0, -d / 2 + 0.14, 0.1); basin(k, w, d, 0.16, h, c); },
  espelheira: (k, { w, d, h }, c) => {
    k.body(w, h, d - 0.01, mat(c), 0, 0, -0.005, { shelves: [h * 0.34, h * 0.67] }); k.box(w * 0.26, h, 0.01, mat(c), -w * 0.37, 0, d / 2 - 0.015);
    k.move('porta', Math.PI / 2, [w * 0.48, 0, d / 2 - 0.003]).box(w * 0.72, h - 0.04, 0.006, mat('#d3dee0', 0.05, 0.9), w * 0.12, 0.02, d / 2 - 0.006); k.box(w + 0.02, 0.015, d, mat(c));
  },
  box: (k, { w, d, h }, c) => {
    const m = mat(c, 0.4, 0.3), f = 0.03; for (const x of [-w / 2 + f / 2, 0, w / 2 - f / 2]) k.box(f, h, d, m, x); k.box(w, f, d, m); k.box(w, f, d, m, 0, h - f);
    const g = k.box(w - f, h - f, 0.008, darkGlass, 0, f / 2); g.castShadow = false; k.ball(0.02, m, 0.08, 1.0, d / 2 + 0.02);
  },
  chuveiro: (k, { w, d, h }, c) => { const m = mat(c, 0.25, 0.7); k.box(0.03, 0.03, d - w / 2, m, 0, h - 0.03, -w / 4); k.box(w, 0.025, w, m, 0, 0, d / 2 - w / 2); k.box(w - 0.04, 0.004, w - 0.04, mat('#3a3d40'), 0, -0.002, d / 2 - w / 2); },

  'ventilador-teto': (k, { w, h }, c) => { const m = mat(c, 0.5); k.cyl(0.07, 0.05, m, 0, h - 0.05, 0, 0.055); k.cyl(0.015, h - 0.15, m, 0, 0.1); k.cyl(0.1, 0.1, m, 0, 0.02, 0, 0.08); k.ball(0.09, mat('#fff6df', 0.6, 0, '#ffe6b0'), 0, 0.02, 0, 1, 0.5, 1); rotor(k, w / 2, 3, mat(shade(c, 0.92), 0.6), [0, 0.07, 0], 'y', 0.13); },
  // Base no teto, aro de luz e hélice exposta embaixo: a hélice é a parte mais baixa (y = 0).
  'ventilador-plafon': (k, { w, h }, c) => {
    const m = mat(c, 0.5), r = w / 2, y = h * 0.3, ring = h * 0.4, light = mat('#fff6df', 0.6, 0, '#ffe6b0');
    k.cyl(r * 0.4, h - y - ring, m, 0, y + ring); k.cyl(r, ring, m, 0, y); k.cyl(r * 0.94, 0.006, light, 0, y - 0.005);
    k.cyl(r * 0.16, y - 0.004, m, 0, 0.002); rotor(k, r * 0.86, 7, mat(shade(c, 0.78), 0.6), [0, 0.02, 0], 'y', w * 0.14);
  },
  'ventilador-parede': (k, { w, d, h }, c) => { k.box(0.12, 0.18, 0.04, mat(c), 0, 0, -d / 2 + 0.02); const a = k.box(0.035, h * 0.45, 0.035, mat(c), 0, 0.08, -d / 2 + 0.07); a.rotation.x = 0.3; fanHead(k, Math.min(w, h) / 2 - 0.01, h - Math.min(w, h) / 2, d / 2 - 0.1, c); },
  'ventilador-coluna': (k, { w, h }, c) => { k.cyl(w * 0.45, 0.03, mat(c)); k.cyl(0.016, h - w / 2 - 0.03, mat(c), 0, 0.03, -0.04); fanHead(k, w / 2 - 0.01, h - w / 2, 0, c); },
  'ventilador-torre': (k, { w, h }, c) => { k.cyl(w / 2, 0.03, mat(c)); k.cyl(w * 0.3, h - 0.03, mat(c, 0.5), 0, 0.03); for (let y = 0.2; y < h - 0.15; y += 0.03) k.box(w * 0.34, 0.01, 0.01, mat('#777b80'), 0, y, w * 0.28); },
  circulador: (k, { w, d, h }, c) => { k.box(w * 0.7, 0.03, d * 0.7, mat(c)); for (const s of [-1, 1]) k.box(0.025, h * 0.55, 0.04, mat(c), s * w * 0.46, 0.02); fanHead(k, Math.min(w, h) / 2 - 0.02, h - Math.min(w, h) / 2 + 0.01, 0, c); },
  climatizador: (k, { w, d, h }, c) => { k.soft(w, h - 0.06, d, mat(c, 0.5), 0, 0.06, 0, 0.03); k.box(w * 0.8, h * 0.26, 0.01, mat('#50585d'), 0, h * 0.62, d / 2); for (let i = 0; i < 6; i++) k.box(w * 0.78, 0.008, 0.014, mat('#c8ced1'), 0, h * (0.65 + i * 0.038), d / 2 + 0.004); k.box(w * 0.5, 0.14, 0.008, mat('#9fc7d4', 0.2), 0, 0.14, d / 2); for (const s of [-1, 1]) k.ball(0.03, mat(DARK), s * w * 0.38, 0.03, 0); },
  desumidificador: (k, { w, d, h }, c) => { k.soft(w, h, d, mat(c, 0.5), 0, 0, 0, 0.03); for (let i = 0; i < 5; i++) k.box(w * 0.7, 0.01, 0.01, mat('#9aa2a6'), 0, h * (0.6 + i * 0.06), d / 2); k.box(w * 0.5, 0.08, 0.008, mat('#9fc7d4', 0.2), 0, 0.08, d / 2); },
  'ar-portatil': portableAc, 'ar-portatil-12': portableAc,
  'duto-janela': duct, 'duto-janela-direita': duct, 'duto-area-servico': duct, 'duto-porta-terraco': duct,
  'sob-medida': (k, { w, d, h }, c) => { k.soft(w, h, d, mat(c, 0.7), 0, 0, 0, 0.012); },
};

function portableAc(k: Kit, { w, d, h }: Item, c: string) {
  const m = mat(c, 0.45), dark = mat('#50585d'); k.soft(w, h - 0.05, d, m, 0, 0.05, 0, 0.04);
  // Saída de ar no alto da frente, visor em cima e bocal do duto atrás.
  k.box(w * 0.8, h * 0.13, 0.01, dark, 0, h * 0.76, d / 2 - 0.002); for (let i = 0; i < 4; i++) k.box(w * 0.78, 0.008, 0.016, mat('#dfe4e6'), 0, h * (0.78 + i * 0.03), d / 2 + 0.002);
  k.box(w * 0.34, 0.004, 0.06, mat(BLACK, 0.15), 0, h - 0.002, d * 0.22); k.box(w * 0.7, h * 0.3, 0.006, mat(shade(c, 0.93), 0.6), 0, h * 0.22, d / 2 - 0.001);
  k.cyl(0.08, 0.03, dark, 0, h - 0.02, -d / 2 + 0.1); for (const a of [-1, 1]) for (const b of [-1, 1]) k.ball(0.026, mat(DARK), a * w * 0.38, 0.026, b * d * 0.34);
}
/** Duto sanfonado que sobe do aparelho e entra na vedação da janela, no fundo. Se o item é comprido, corre rente ao lado do aparelho. */
function duct(k: Kit, { type, w, d, h }: Item, c: string) {
  const { r, strip, panel, start: [sx, sy, sz], hole: [ex, ey, ez] } = ductEnds(w, d, h, DUCTS[type]), m = mat(c, 0.6), v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), dx = ex - sx, rise = v(sx, sy + (ey - sy) * 0.6, sz);
  const way = d > 0.8 ? [v(sx, ey, sz - d * 0.22), v(sx, ey, ez + d * 0.25), v(sx + dx * 0.6, ey, ez + 0.16)] : [v(sx + dx * 0.22, ey - 0.03, sz), v(sx + dx * 0.7, ey, sz - (sz - ez) * 0.25)];
  const path = new THREE.CatmullRomCurve3([v(sx, sy, sz), rise, ...way, v(ex, ey, ez)], false, 'catmullrom', 0.5);
  k.add(new THREE.TubeGeometry(path, 72, r * 0.9, 16), m, 0, 0, 0);
  const ring = mat(shade(c, 0.86), 0.6), n = Math.max(8, Math.round(path.getLength() / 0.045));
  for (let i = 1; i < n; i++) { const p = path.getPointAt(i / n), o = k.add(new THREE.TorusGeometry(r * 0.9, r * 0.1, 6, 18), ring, p.x, p.y, p.z); o.quaternion.setFromUnitVectors(v(0, 0, 1), path.getTangentAt(i / n)); }
  k.box(strip, panel, 0.018, m, ex, h - panel, -d / 2 + 0.01); k.box(strip * 0.88, r * 2.3, 0.02, ring, ex, ey - r * 1.15, -d / 2 + 0.022);
}
function sofa(k: Kit, w: number, d: number, h: number, c: string, chaise: 0 | 1) {
  const m = mat(c, 0.95), m2 = mat(shade(c, 1.1), 0.95), P = chaiseParts(w, d), { arm, inner: iw, n } = P, seat = chaise ? P.seat : d, zb = -d / 2;
  k.soft(w, 0.26, seat, m, 0, 0.06, zb + seat / 2, 0.04);
  k.soft(w, h - 0.1, 0.2, m, 0, 0.1, zb + 0.1, 0.07);
  for (const s of [-1, 1]) k.soft(arm, 0.54, seat, m, s * (w / 2 - arm / 2), 0.06, zb + seat / 2, 0.06);
  // A chaise fica no lado +x do móvel.
  if (chaise) k.soft(P.chaise, 0.26, d, m, (w - P.chaise) / 2, 0.06, 0, 0.05);
  for (let i = 0; i < n; i++) {
    const x = -iw / 2 + (iw / n) * (i + 0.5), deep = chaise && i === n - 1, len = (deep ? d : seat) - 0.22;
    k.soft(iw / n - 0.01, 0.15, len, m2, x, 0.31, zb + 0.2 + len / 2, 0.05);
    const b = k.soft(iw / n - 0.02, 0.4, 0.17, m2, x, 0.44, zb + 0.27, 0.07); b.rotation.x = -0.14;
  }
  for (const x of [-1, 1]) k.box(0.05, 0.06, 0.05, mat(DARK), x * (w / 2 - 0.08), 0, zb + 0.08);
}
/** Placa de cantos totalmente redondos, centrada; UV em metros para a textura de palhinha. */
function pill(w: number, h: number) {
  const r = w / 2, y = Math.max(0, h / 2 - r), s = new THREE.Shape();
  s.moveTo(-r, -y); s.absarc(0, -y, r, Math.PI, Math.PI * 2, false); s.lineTo(r, y); s.absarc(0, y, r, 0, Math.PI, false); s.closePath();
  const g = new THREE.ShapeGeometry(s, 16), uv = g.attributes.uv, [sx, sy] = textures().palhinha.size;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / sx, uv.getY(i) / sy);
  return g;
}
/** Ursinho sentado, de frente para +z; `s` é a altura. */
function teddy(k: Kit, x: number, y: number, z: number, s: number, c: string) {
  const m = mat(c, 1), b = (r: number, dx: number, dy: number, dz: number) => k.ball(r * s, m, x + dx * s, y + dy * s, z + dz * s);
  b(0.27, 0, 0.27, 0); b(0.22, 0, 0.7, 0.03); k.ball(0.09 * s, mat(shade(c, 1.2), 1), x, y + 0.65 * s, z + 0.22 * s);
  for (const e of [-1, 1]) { b(0.085, e * 0.18, 0.89, 0); b(0.1, e * 0.28, 0.36, 0.1); b(0.115, e * 0.18, 0.11, 0.24); }
}
function shelf(k: Kit, w: number, d: number, h: number, c: string, n: number, stuff: boolean) {
  const m = mat(c, 0.6), T = 0.022; for (const s of [-1, 1]) k.box(T, h, d, m, s * (w / 2 - T / 2)); k.box(w, h, 0.008, m, 0, 0, -d / 2 + 0.004);
  for (let i = 0; i <= n; i++) k.box(w - 2 * T, T, d, m, 0, (i / n) * (h - T));
  const pal = ['#3f6b66', '#c46a4a', '#e0b65c', '#44546e', '#e9e3d6', '#8a4b5c'];
  if (stuff) for (let i = 0; i < n; i++) { let x = -w / 2 + 0.06; const gap = h / n - 0.05; for (let b = 0; b < 40 && x < w * (i % 2 ? 0.36 : 0.12); b++) { const t = 0.02 + ((b * 7 + i * 3) % 4) * 0.008; k.box(t, gap * (0.62 + ((b * 5 + i) % 4) * 0.08), d * 0.65, mat(pal[(b + i * 2) % 6], 0.9), x, (i / n) * (h - T) + T, -0.01); x += t + 0.002; } }
}
function burners(k: Kit, w: number, d: number, y: number) {
  k.box(w, 0.012, d, mat('#101114', 0.12), 0, y);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { k.cyl(0.045, 0.015, mat('#3b3d41'), a * w * 0.27, y + 0.012, b * d * 0.25); const t = k.add(new THREE.TorusGeometry(0.075, 0.006, 6, 20), mat('#25272a'), a * w * 0.27, y + 0.035, b * d * 0.25); t.rotation.x = Math.PI / 2; }
}
function oven(k: Kit, w: number, h: number, y: number, z: number) { k.box(w, h, 0.02, mat('#2a2c30', 0.35, 0.3), 0, y, z + 0.01); k.box(w * 0.82, h * 0.55, 0.006, mat(BLACK, 0.1), 0, y + h * 0.14, z + 0.022); k.box(w * 0.8, 0.02, 0.03, mat(INOX, 0.25, 0.7), 0, y + h * 0.8, z + 0.035); }
function basin(k: Kit, w: number, d: number, deep: number, h: number, c: string) {
  const m = mat(c, 0.2), T = 0.04; k.box(w, deep * 0.4, d, m, 0, h - deep); for (const s of [-1, 1]) { k.box(T, deep * 0.65, d, m, s * (w / 2 - T / 2), h - deep * 0.65); }
  k.box(w, deep * 0.65, T, m, 0, h - deep * 0.65, d / 2 - T / 2); k.box(w, deep * 0.65, 0.1, m, 0, h - deep * 0.65, -d / 2 + 0.05);
  k.cyl(0.012, 0.12, mat(INOX, 0.25, 0.7), 0, h, -d / 2 + 0.05); k.box(0.02, 0.02, 0.12, mat(INOX, 0.25, 0.7), 0, h + 0.11, -d / 2 + 0.1);
}

export function buildItem(i: Item): THREE.Group {
  const k = new Kit();
  B[i.type](k, i, i.color);
  return k.g;
}
/** Libera as geometrias criadas para um móvel (materiais são compartilhados). */
export const disposeItem = (g: THREE.Object3D) => g.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
