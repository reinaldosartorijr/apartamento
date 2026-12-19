/** Camadas de apoio: rótulos com medidas, elétrica, hidráulica e trena. */
import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { CEILING, ROOMS, WALLS, roomAt } from '../data/apartment';
import { CEILING_LIGHTS, NO_DRILL_FLOOR, PIPES, POINTS, type PointKind } from '../data/utilities';

export const ICONS: Record<PointKind, { glyph: string; color: string; label: string }> = {
  tomada20: { glyph: '20', color: '#e0b800', label: 'Tomada 127 V 20 A' }, tomada10: { glyph: '10', color: '#3d8fdb', label: 'Tomada 127 V 10 A' },
  interruptor: { glyph: 'S', color: '#128a3a', label: 'Interruptor' }, tv: { glyph: 'TV', color: '#c2259f', label: 'TV / telefonia' }, interfone: { glyph: 'I', color: '#5aa7e8', label: 'Interfone' },
  quadro: { glyph: 'QL', color: '#0f6b2d', label: 'Quadro de luz' }, luz: { glyph: 'L', color: '#e8a400', label: 'Ponto de luz no teto' }, chuveiro: { glyph: 'CH', color: '#d2452f', label: 'Chuveiro 220 V' },
  exaustor: { glyph: 'EX', color: '#128a3a', label: 'Exaustor' }, rede: { glyph: 'R', color: '#128a3a', label: 'Informática' }, campainha: { glyph: 'C', color: '#128a3a', label: 'Campainha' },
};
const num = (v: number) => v.toFixed(2).replace('.', ',');

export { num as meters };

function icon(glyph: string, color: string) {
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d')!;
  x.fillStyle = color; x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.arc(48, 48, 42, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#fff'; x.font = `700 ${glyph.length > 1 ? 38 : 50}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(glyph, 48, 51);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, toneMapped: false });
}

export class Overlays {
  labels = new THREE.Group(); electric = new THREE.Group(); hydraulic = new THREE.Group(); tape = new THREE.Group();
  private pts: THREE.Vector3[] = [];

  constructor() {
    for (const r of ROOMS) {
      const el = document.createElement('div'); el.className = 'room-label';
      el.innerHTML = `<b>${r.label}</b><span>${num(r.nominal.w)} × ${num(r.nominal.d)} m</span>`;
      const o = new CSS2DObject(el); o.position.set((r.rect.x0 + r.rect.x1) / 2, 0.05, (r.rect.z0 + r.rect.z1) / 2); this.labels.add(o);
    }
    const mats = Object.fromEntries(Object.entries(ICONS).map(([k, v]) => [k, icon(v.glyph, v.color)]));
    const all = [...POINTS, ...CEILING_LIGHTS.map((l) => ({ kind: 'luz' as const, label: `Ponto de luz: ${l.label}`, x: l.x, z: l.z, y: CEILING - 0.05 }))];
    for (const p of all) { const s = new THREE.Sprite(mats[p.kind]); s.scale.setScalar(0.17); 
      // Afasta o ícone da parede, para dentro do cômodo.
      const [ox, oz] = p.kind === 'luz' ? [0, 0] : [[0.07, 0], [-0.07, 0], [0, 0.07], [0, -0.07]].find(([a, b]) => roomAt(p.x + a, p.z + b) && !roomAt(p.x - a, p.z - b)) ?? [0, 0];
      s.position.set(p.x + ox, p.y, p.z + oz); s.renderOrder = 20; s.userData.tip = p.kind === 'luz' || p.kind === 'rede' ? p.label : `${p.label} (≈ ${num(p.y)} m do piso)`; this.electric.add(s); }
    const flat = (color: number, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false });
    const zone = flat(0xffe100, 0.42), shaft = flat(0x39d353, 0.35);
    for (const r of NO_DRILL_FLOOR) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0), zone); m.rotation.x = -Math.PI / 2; m.position.set((r.x0 + r.x1) / 2, 0.012, (r.z0 + r.z1) / 2); m.userData.tip = 'Tubulação no piso e na laje: não perfurar'; this.hydraulic.add(m); }
    for (const w of WALLS.filter((w) => w.kind === 'shaft')) { const m = new THREE.Mesh(new THREE.BoxGeometry(w.x1 - w.x0 + 0.01, CEILING - 0.02, w.z1 - w.z0 + 0.01), shaft); m.position.set((w.x0 + w.x1) / 2, CEILING / 2, (w.z0 + w.z1) / 2); m.userData.tip = 'Shaft: não perfurar'; this.hydraulic.add(m); }
    for (const p of PIPES) for (let i = 0; i + 1 < p.path.length; i++) {
      const [a, b] = [p.path[i], p.path[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.02, 0.03), new THREE.MeshBasicMaterial({ color: p.color, depthTest: false, transparent: true, toneMapped: false })); m.renderOrder = 15;
      m.position.set((a[0] + b[0]) / 2, 0.03, (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); m.userData.tip = `${p.label} (trajeto em projeção)`; this.hydraulic.add(m);
    }
    this.electric.visible = this.hydraulic.visible = this.labels.visible = false;
  }

  /** Na caminhada, ícones ficam atrás das paredes e os rótulos de cômodo somem. */
  setWalking(on: boolean) {
    for (const s of this.electric.children) if (s instanceof THREE.Sprite) s.material.depthTest = on;
    for (const l of this.labels.children) l.visible = !on;
  }

  /** Marca um ponto da trena; a cada dois pontos, mostra a distância. */
  measure(p: THREE.Vector3) {
    if (this.pts.length === 2) this.clearTape();
    this.pts.push(p.clone());
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 10), new THREE.MeshBasicMaterial({ color: '#e4572e', depthTest: false, transparent: true, toneMapped: false })); dot.renderOrder = 30; dot.position.copy(p); this.tape.add(dot);
    if (this.pts.length < 2) return;
    const [a, b] = this.pts, d = b.clone().sub(a);
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color: '#e4572e', depthTest: false, transparent: true, toneMapped: false })); l.renderOrder = 30; this.tape.add(l);
    const el = document.createElement('div'); el.className = 'tape-label';
    const parts = [Math.abs(d.x), Math.abs(d.z), Math.abs(d.y)].filter((v) => v > 0.015).length;
    el.textContent = `${num(d.length())} m` + (parts > 1 ? ` (larg. ${num(Math.abs(d.x))} · prof. ${num(Math.abs(d.z))} · alt. ${num(Math.abs(d.y))})` : '');
    const o = new CSS2DObject(el); o.position.copy(a).add(b).multiplyScalar(0.5); this.tape.add(o);
  }
  clearTape() { this.pts = []; for (const c of [...this.tape.children]) { this.tape.remove(c); if (c instanceof CSS2DObject) c.element.remove(); } }
}
