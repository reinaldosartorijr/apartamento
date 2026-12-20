/** Camadas da análise de conforto: mapa de calor, fluxo de ar, bolsões e marcadores. Nada aqui projeta sombra nem é clicável. */
import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { SLABS } from '../data/apartment';
import type { Analysis, Step } from '../comfort/index';
import { STILL, type Pocket } from '../comfort/diagnose';
import { G, N, NX, NZ, X0, Z0, cellAt, cx, cz } from '../comfort/grid';

/** Graus acima e abaixo do limite de conforto que a escala cobre. */
export const SPAN = 4;
/** Azul: abaixo do limite de conforto. Cinza: no limite. Vermelho: acima. */
export const RAMP = ['#1f5fa8', '#8db8e0', '#efefef', '#f0a08c', '#c62f2d'];
const STOPS = RAMP.map((c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)));
function tint(t: number, limit: number, out: Uint8Array, at: number) {
  const f = Math.min(0.9999, Math.max(0, (t - limit + SPAN) / (2 * SPAN))) * (STOPS.length - 1), k = Math.floor(f), m = f - k;
  for (let i = 0; i < 3; i++) out[at + i] = STOPS[k][i] + (STOPS[k + 1][i] - STOPS[k][i]) * m;
}
/** Células sob paredes e móveis que podem receber cor sem vazar para fora da casa. */
const COVER = Uint8Array.from({ length: N }, (_, c) => (SLABS.some((s) => cx(c) > s.x0 && cx(c) < s.x1 && cz(c) > s.z0 && cz(c) < s.z1) ? 1 : 0));
const n1 = (v: number) => v.toFixed(1).replace('.', ',');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const COUNT = 640, TRAIL = 9;
/** Abaixo de FAINT não há seta; até CLEAR (m/s) ela é clara e discreta. */
const FAINT = 0.003, CLEAR = 0.02;
const vigor = (v: number) => Math.min(1, Math.max(0, (v - FAINT) / (CLEAR * 1.5 - FAINT)));
interface Particle { x: number; z: number; y: number; age: number; life: number; path: Float32Array; drawn: number; force: number }

export class ComfortLayer {
  group = new THREE.Group();
  heat: THREE.Mesh; flow: THREE.Mesh; pockets = new THREE.Group(); marks = new THREE.Group();
  private data = new Uint8Array(NX * NZ * 4);
  private tex = new THREE.DataTexture(this.data, NX, NZ);
  private parts: Particle[] = [];
  private pos = new Float32Array(COUNT * TRAIL * 2 * 3); private col = new Float32Array(COUNT * TRAIL * 2 * 4);
  private spawn: number[] = []; private weak: number[] = []; private quota = 0;
  private step: Step | null = null; private analysis: Analysis | null = null;
  /** Vermelho acima do limite de conforto; âmbar quando a região é só mais quente que o resto da casa. */
  private fills = ['#d08a1a', '#c62f2d'].map((color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  private edges = ['#8a5a00', '#8f1d1c'].map((color) => new THREE.LineBasicMaterial({ color, toneMapped: false, transparent: true }));

  constructor() {
    this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter;
    this.heat = new THREE.Mesh(new THREE.PlaneGeometry(NX * G, NZ * G), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, opacity: 0.82, depthWrite: false, toneMapped: false }));
    this.heat.rotation.x = -Math.PI / 2; this.heat.position.set(X0 + (NX * G) / 2, 0.02, Z0 + (NZ * G) / 2); this.heat.renderOrder = 2;
    const g = new THREE.BufferGeometry(), idx: number[] = [];
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    for (let p = 0; p < COUNT; p++) for (let k = 0; k < TRAIL - 1; k++) { const a = (p * TRAIL + k) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    this.flow = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); this.flow.frustumCulled = false; this.flow.renderOrder = 6;
    for (let p = 0; p < COUNT; p++) this.parts.push({ x: 0, z: 0, y: 1, age: 1, life: 0, path: new Float32Array(TRAIL * 2), drawn: 0, force: 1 });
    this.group.add(this.heat, this.flow, this.pockets, this.marks); this.group.visible = false;
  }

  setAnalysis(a: Analysis | null) {
    this.analysis = a; this.step = null; this.clear(this.marks); this.clear(this.pockets);
    // O rastro do cálculo anterior não vale mais.
    for (const p of this.parts) p.age = p.life = 0; this.col.fill(0);
    if (!a) return;
    a.findings.forEach((f, n) => {
      if (f.kind === 'bolsao') return;
      const el = document.createElement('div'); el.className = `mark lv${f.level}`; el.textContent = String(n + 1);
      const o = new CSS2DObject(el); o.position.set(f.x, 1, f.z); this.marks.add(o);
    });
  }
  private clear(g: THREE.Group) { for (const c of [...g.children]) { g.remove(c); if (c instanceof THREE.Mesh || c instanceof THREE.LineSegments) c.geometry.dispose(); } }

  /** Mostra a hora pedida, interpolando a temperatura entre dois passos. */
  setHour(hour: number) {
    const a = this.analysis; if (!a) return;
    const n = a.steps.length, f = (((hour / 24) * n - 0.5) % n + n) % n, k = Math.floor(f), m = f - k, p = a.steps[k], q = a.steps[(k + 1) % n], g = a.grid, d = this.data;
    for (let c = 0; c < N; c++) {
      const at = ((NZ - 1 - Math.floor(c / NX)) * NX + (c % NX)) * 4, t0 = p.temp[c], t1 = q.temp[c], t = Number.isNaN(t0) ? t1 : Number.isNaN(t1) ? t0 : t0 + (t1 - t0) * m;
      if (g.air[c] && !Number.isNaN(t)) { tint(t, a.limit, d, at); d[at + 3] = 255; } else d[at + 3] = 0;
    }
    // Estende a cor sob móveis e paredes, para não sobrar contorno sem cor.
    for (let pass = 0; pass < 3; pass++) {
      const old = d.slice();
      for (let j = 1; j < NZ - 1; j++) for (let i = 0; i < NX; i++) {
        const at = (j * NX + i) * 4; if (old[at + 3] || !COVER[(NZ - 1 - j) * NX + i]) continue; let s = 0, r = 0, gr = 0, b = 0;
        for (const o of [i ? at - 4 : -1, i < NX - 1 ? at + 4 : -1, at - NX * 4, at + NX * 4]) if (o >= 0 && old[o + 3]) { s++; r += old[o]; gr += old[o + 1]; b += old[o + 2]; }
        if (s) { d[at] = r / s; d[at + 1] = gr / s; d[at + 2] = b / s; d[at + 3] = 255; }
      }
    }
    this.tex.needsUpdate = true;
    const near = m < 0.5 ? p : q;
    if (near !== this.step) { this.step = near; this.drawPockets(near.pockets); this.reseed(near); }
  }

  private drawPockets(list: Pocket[]) {
    this.clear(this.pockets);
    const limit = this.analysis!.limit;
    for (const p of list) {
      const hot = p.temp > limit ? 1 : 0, inside = new Set(p.cells), line: number[] = [], wall: number[] = [], top = 1.1;
      const side = (x0: number, z0: number, x1: number, z1: number) => { line.push(x0, 0.04, z0, x1, 0.04, z1, x0, top, z0, x1, top, z1); wall.push(x0, 0.03, z0, x1, 0.03, z1, x1, top, z1, x0, 0.03, z0, x1, top, z1, x0, top, z0); };
      const roof: number[] = [], h = G / 2;
      for (const c of p.cells) {
        const x = cx(c), z = cz(c);
        if (!inside.has(c - 1)) side(x - h, z - h, x - h, z + h); if (!inside.has(c + 1)) side(x + h, z - h, x + h, z + h);
        if (!inside.has(c - NX)) side(x - h, z - h, x + h, z - h); if (!inside.has(c + NX)) side(x - h, z + h, x + h, z + h);
        roof.push(x - h, top, z - h, x - h, top, z + h, x + h, top, z + h, x - h, top, z - h, x + h, top, z + h, x + h, top, z - h);
      }
      const geo = (v: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      const body = new THREE.Mesh(geo([...wall, ...roof]), this.fills[hot]), ring = new THREE.LineSegments(geo(line), this.edges[hot]); body.renderOrder = 4; ring.renderOrder = 5;
      const el = document.createElement('div'); el.className = `pocket-label${hot ? '' : ' mild'}`; el.textContent = `${hot ? 'Bolsão: ' : ''}${n1(p.temp)} °C, ${p.speed < STILL / 2 ? 'ar parado' : 'ar lento'}`;
      const label = new CSS2DObject(el); label.position.set(p.x, top, p.z); label.userData.room = p.room; this.pockets.add(body, ring, label);
    }
  }

  // ---------- Fluxo de ar ----------
  private reseed(s: Step) {
    this.spawn = []; this.weak = []; const g = this.analysis!.grid;
    // Nasce mais partícula onde passa mais ar; onde ele mal se move, poucas e claras; parado, nenhuma.
    for (let c = 0; c < N; c++) if (g.air[c]) { const v = Math.hypot(s.u[c], s.w[c]); if (v >= FAINT && v < CLEAR) this.weak.push(c); for (let k = Math.min(6, Math.floor(v / CLEAR)); k > 0; k--) this.spawn.push(c); }
    // Parte reservada ao ar fraco: sem ela, as áreas de vento forte tomariam quase todas as setas.
    const w = this.weak.length; this.quota = w ? Math.max(w / (w + this.spawn.length), Math.min(0.12, (w * 0.25) / COUNT)) : 0;
    if (calm.matches) this.arrows(s);
  }
  private born(p: Particle) {
    const from = Math.random() < this.quota ? this.weak : this.spawn;
    if (!from.length) { p.life = 0; p.drawn = 0; return; }
    const c = from[Math.floor(Math.random() * from.length)], top = this.analysis!.grid.top[c];
    p.x = cx(c) + (Math.random() - 0.5) * G; p.z = cz(c) + (Math.random() - 0.5) * G; p.y = Math.min(1.9, Math.max(top + 0.12, 0.5 + Math.random() * 1.1)); p.age = 0; p.drawn = 1;
    p.force = vigor(Math.hypot(this.step!.u[c], this.step!.w[c])); p.life = 1.6 + Math.random() * 2 + (1 - p.force) * 2;
    for (let k = 0; k < TRAIL; k++) { p.path[k * 2] = p.x; p.path[k * 2 + 1] = p.z; }
  }
  /** Velocidade na tela: comprime a faixa real (0,02 a 2 m/s) para tudo continuar legível. */
  private pace = (v: number) => 1.1 * Math.sqrt(v) / Math.max(v, 1e-6);

  update(dt: number) {
    const s = this.step, g = this.analysis?.grid; if (!s || !g || !this.flow.visible || calm.matches) return;
    this.parts.forEach((p, n) => {
      if (p.age >= p.life) { this.born(p); p.age = Math.random() * 0.3; }
      p.age += dt; const c = cellAt(p.x, p.z);
      if (p.life && c >= 0 && g.air[c] && p.y > g.top[c]) {
        const k = this.pace(Math.hypot(s.u[c], s.w[c])) * dt, x = p.x + s.u[c] * k, z = p.z + s.w[c] * k, to = cellAt(x, z);
        if (to >= 0 && g.air[to] && Math.abs((to % NX) - (c % NX)) <= 1 && (to === c || this.passes(c, to))) { p.x = x; p.z = z; } else p.age = Math.max(p.age, p.life - 0.25);
      } else p.age = p.life;
      const t = p.path; if (Math.hypot(p.x - t[2], p.z - t[3]) > 0.035) { t.copyWithin(2, 0, (TRAIL - 1) * 2); }
      t[0] = p.x; t[1] = p.z;
      this.ribbon(n, t, p.y, Math.min(1, p.age / 0.3, Math.max(0, (p.life - p.age) / 0.4)), p.force);
    });
    this.push();
  }
  private passes(a: number, b: number): boolean {
    const g = this.analysis!.grid, d = b - a, x = (b % NX) - (a % NX), j = Math.round((d - x) / NX), px = (c: number) => (x ? g.fx[x > 0 ? c : c - 1] > 0.1 : true), pz = (c: number) => (j ? g.fz[j > 0 ? c : c - NX] > 0.1 : true);
    return (px(a) && pz(a + x)) || (pz(a) && px(a + j * NX));
  }
  /** Fita que afina para trás, com a ponta em seta; índice 0 é a frente. */
  private ribbon(n: number, t: Float32Array, y: number, alpha: number, force: number) {
    const pale = 1 - force, size = 1 - 0.35 * pale, shade = [0.01 + 0.16 * pale, 0.07 + 0.2 * pale, 0.08 + 0.24 * pale];
    for (let k = 0; k < TRAIL; k++) {
      const a = Math.max(0, k - 1) * 2, b = Math.min(TRAIL - 1, k + 1) * 2, dx = t[a] - t[b], dz = t[a + 1] - t[b + 1], l = Math.hypot(dx, dz) || 1;
      const w = (k === 0 ? 0 : k === 1 ? 0.03 : 0.013 * (1 - k / TRAIL)) * size, o = (n * TRAIL + k) * 2, i = o * 3, j = o * 4, fade = alpha * (1 - (k / TRAIL) ** 1.5) * (0.85 - 0.25 * pale);
      this.pos[i] = t[k * 2] - (dz / l) * w; this.pos[i + 1] = y; this.pos[i + 2] = t[k * 2 + 1] + (dx / l) * w;
      this.pos[i + 3] = t[k * 2] + (dz / l) * w; this.pos[i + 4] = y; this.pos[i + 5] = t[k * 2 + 1] - (dx / l) * w;
      for (const q of [j, j + 4]) { this.col[q] = shade[0]; this.col[q + 1] = shade[1]; this.col[q + 2] = shade[2]; this.col[q + 3] = fade; }
    }
  }
  private push() { const a = this.flow.geometry.attributes; a.position.needsUpdate = true; a.color.needsUpdate = true; }
  /** Versão parada, para quem prefere menos movimento. */
  private arrows(s: Step) {
    const g = this.analysis!.grid, t = new Float32Array(TRAIL * 2); let n = 0; this.col.fill(0);
    for (let j = 1; j < NZ && n < COUNT; j += 3) for (let i = 1; i < NX && n < COUNT; i += 3) {
      const c = j * NX + i, v = Math.hypot(s.u[c], s.w[c]); if (!g.air[c] || v < FAINT) continue;
      const len = Math.min(0.28, 0.1 + 0.25 * Math.sqrt(v));
      for (let k = 0; k < TRAIL; k++) { const q = (0.5 - k / (TRAIL - 1)) * len; t[k * 2] = cx(c) + (s.u[c] / v) * q; t[k * 2 + 1] = cz(c) + (s.w[c] / v) * q; }
      this.ribbon(n++, t, Math.max(1, g.top[c] + 0.1), 1, vigor(v));
    }
    this.push();
  }

  /** Caminhando, só aparece o rótulo do cômodo em que a pessoa está. */
  setPlace(walking: boolean, room: string | undefined) {
    for (const o of this.marks.children) o.visible = !walking;
    for (const o of this.pockets.children) if (o instanceof CSS2DObject) o.visible = !walking || o.userData.room === room;
  }
}
