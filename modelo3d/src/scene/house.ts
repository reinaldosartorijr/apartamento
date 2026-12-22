/** Monta a casca do apartamento a partir dos dados: paredes, vãos, pisos, forros e esquadrias. */
import * as THREE from 'three';
import { BATH_CEILING, CEILING, CLADDINGS, PARAPET, ROOMS, SLABS, SOFFITS, WALLS, roomAt, slidingPassage, wallBoxes, type Box, type Opening, type OpeningGroup, type Wall, type WallKind } from '../data/apartment';
import { CEILING_LIGHTS } from '../data/utilities';
import { JAMB, doorGeometry } from '../editor/rules';
import type { Walls } from '../data/finishes';
import { faceById } from '../editor/faces';
import type { Images } from '../editor/images';
import { buildFinish, disposeFinish } from './finishes';
import { ghost, glass, mat, texMat, texPlane, type TexName } from './materials';

export const LOW = 0.16;
const WALL_COLORS: Record<WallKind, [normal: string, highlight: string]> = {
  estrutural: ['#f5f2ec', '#7dbcff'], gesso: ['#f5f2ec', '#f46bf0'], acustica: ['#f5f2ec', '#f4f07a'], shaft: ['#f5f2ec', '#9ddf8f'],
};
const CAP = '#8f8a82';
const FRAME = mat('#f7f7f5', 0.45), RAIL = mat('#3a3d43', 0.5, 0.3), STONE = mat('#2d2f33', 0.35);

interface WallView { wall: Wall; full: THREE.Group; low: THREE.Group; lowered: boolean; back: boolean; front: boolean }
/** Porta ou janela. `open` é falso quando alguém a fechou; `plan` é o quanto o cenário a deixa abrir (só nas de correr, `slide`). */
interface DoorView { id: string; label: string; open: boolean; plan: number; slide: boolean; group?: OpeningGroup; room?: string; set(t: number): void; t: number; center: THREE.Vector3 }

function boxMesh(b: Box, m: THREE.Material | THREE.Material[]) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0), m);
  o.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
  o.castShadow = o.receiveShadow = true;
  return o;
}

/** Tira um objeto da imagem sem tirar a sombra que ele projeta. */
export function setGhost(g: THREE.Object3D, hidden: boolean) {
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (hidden && !o.userData.real) { o.userData.real = o.material; o.material = ghost; }
    else if (!hidden && o.userData.real) { o.material = o.userData.real; delete o.userData.real; }
  });
}

export class House {
  group = new THREE.Group();
  ceiling = new THREE.Group();
  walls: WallView[] = [];
  doors = new Map<string, DoorView>();
  shutters = new Map<string, { closed: number; target: number; set(v: number): void }>();
  lamps: THREE.PointLight[] = [];
  private finishes = new Map<string, { key: string; full: THREE.Group; low: THREE.Group }>();
  private highlight = false;
  private bulbs: THREE.MeshStandardMaterial;
  private kinds = {} as Record<WallKind, THREE.MeshStandardMaterial>;
  private caps = {} as Record<WallKind, THREE.MeshStandardMaterial>;

  constructor() {
    for (const k of Object.keys(WALL_COLORS) as WallKind[]) {
      this.kinds[k] = new THREE.MeshStandardMaterial({ color: WALL_COLORS[k][0], roughness: 0.92 });
      this.caps[k] = new THREE.MeshStandardMaterial({ color: CAP, roughness: 0.9 });
    }
    this.bulbs = new THREE.MeshStandardMaterial({ color: '#fffaf0', emissive: '#ffe3b0', emissiveIntensity: 0, roughness: 0.6 });
    this.floors();
    for (const w of WALLS) this.wall(w);
    for (const c of CLADDINGS) this.cladding(c);
    this.terrace();
    this.top();
    this.group.add(this.ceiling);
  }

  private floors() {
    const base = mat('#b9b3a8', 0.95);
    for (const s of SLABS) { const m = boxMesh({ ...s, y0: -0.14, y1: -0.004 }, base); m.castShadow = false; this.group.add(m); }
    const plane = (x0: number, z0: number, x1: number, z1: number, tex: TexName, y = 0) => {
      const m = new THREE.Mesh(texPlane(x1 - x0, z1 - z0, tex, x0, -z1), texMat(tex));
      m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; m.userData.floor = true; this.group.add(m);
    };
    for (const r of ROOMS) plane(r.rect.x0, r.rect.z0, r.rect.x1, r.rect.z1, r.floor.finish);
    plane(1.5, 1.99, 1.645, 4.05, 'madeira');       // passagem cozinha-jantar
    plane(4.785, 1.7, 5.595, 1.79, 'madeira');      // vão do dormitório 2
    const sill = (b: Box) => { const m = boxMesh(b, STONE); m.castShadow = false; this.group.add(m); };
    sill({ x0: 4.235, x1: 4.945, z0: 2.7, z1: 2.79, y0: -0.01, y1: 0.006 });
    sill({ x0: 1.695, x1: 2.6, z0: 4.05, z1: 4.19, y0: -0.01, y1: 0.006 });
    sill({ x0: 2.04, x1: 3.65, z0: -0.145, z1: 0.005, y0: -0.01, y1: 0.082 });
  }

  private wall(w: Wall) {
    const m = this.kinds[w.kind], mats = [m, m, this.caps[w.kind], m, m, m];
    const v: WallView = { wall: w, full: new THREE.Group(), low: new THREE.Group(), lowered: false, back: false, front: false };
    // Sobe um pouco para dentro da laje, evitando fresta de luz no encontro.
    for (const b of wallBoxes(w, CEILING + 0.06)) v.full.add(boxMesh(b, mats));
    for (const b of wallBoxes(w, LOW)) { const o = boxMesh(b, mats); o.castShadow = o.receiveShadow = false; v.low.add(o); }
    const hasRoom = (side: 1 | -1) => ROOMS.some((r) => {
      const R = r.rect, [a0, a1, at, r0, r1, q0, q1] = w.axis === 'x'
        ? [w.x0, w.x1, side === 1 ? w.z1 : w.z0, R.x0, R.x1, R.z0, R.z1] : [w.z0, w.z1, side === 1 ? w.x1 : w.x0, R.z0, R.z1, R.x0, R.x1];
      const p = at + side * 0.05;
      return Math.min(a1, r1) - Math.max(a0, r0) > 0.05 && p > q0 && p < q1;
    });
    v.back = hasRoom(-1); v.front = hasRoom(1);
    for (const o of w.openings ?? []) {
      const g = o.kind === 'porta' ? this.door(w, o) : o.kind === 'janela' ? this.window(w, o) : this.sliding(w, o);
      v.full.add(g);
    }
    v.low.visible = false;
    this.walls.push(v); this.group.add(v.full, v.low);
  }

  private door(w: Wall, o: Opening) {
    const g = new THREE.Group(), geo = doorGeometry(w, o), H = o.y1 - 0.02, T = 0.036;
    const along = (a: number, b: number, y0: number, y1: number, over = 0.012): Box => w.axis === 'x'
      ? { x0: a, x1: b, z0: w.z0 - over, z1: w.z1 + over, y0, y1 } : { x0: w.x0 - over, x1: w.x1 + over, z0: a, z1: b, y0, y1 };
    for (const b of [along(o.a - 0.05, o.a + JAMB, 0, o.y1 + 0.05), along(o.b - JAMB, o.b + 0.05, 0, o.y1 + 0.05), along(o.a, o.b, o.y1 - 0.02, o.y1 + 0.05)]) g.add(boxMesh(b, FRAME));
    const pivot = new THREE.Group(); pivot.position.set(geo.hinge[0], 0, geo.hinge[1]);
    const L = geo.len, leaf = new THREE.Mesh(new THREE.BoxGeometry(L, H - 0.01, T), mat(o.id === 'porta-entrada' ? '#ece7dd' : '#faf9f6', 0.6));
    const closedYaw = Math.atan2(-geo.closed[1], geo.closed[0]); let openYaw = Math.atan2(-geo.open[1], geo.open[0]);
    while (openYaw - closedYaw > Math.PI) openYaw -= 2 * Math.PI;
    while (openYaw - closedYaw < -Math.PI) openYaw += 2 * Math.PI;
    // A espessura da folha fica para dentro do vão quando fechada.
    const inward = Math.sign(openYaw - closedYaw);
    leaf.position.set(L / 2, H / 2 + 0.008, (inward * T) / 2); leaf.castShadow = leaf.receiveShadow = true; leaf.userData.door = o.id;
    pivot.add(leaf);
    for (const s of [-1, 1]) {
      const k = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.018), mat('#a9adaf', 0.3, 0.7)); k.position.set(L - 0.09, 1.03, leaf.position.z + s * (T / 2 + 0.035)); k.userData.door = o.id;
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.035), k.material); r.position.set(L - 0.04, 1.03, leaf.position.z + s * (T / 2 + 0.017)); pivot.add(k, r);
    }
    g.add(pivot);
    this.register(o, w, (t) => { pivot.rotation.y = closedYaw + (openYaw - closedYaw) * t; });
    return g;
  }

  private register(o: Opening, w: Wall, set: (t: number) => void, slide = false) {
    const c = (o.a + o.b) / 2, n = w.axis === 'x' ? (w.z0 + w.z1) / 2 : (w.x0 + w.x1) / 2;
    const open = !!o.startsOpen || o.kind === 'janela';
    const d: DoorView = { id: o.id, label: o.label, open, plan: 1, slide, group: o.group, room: o.kind === 'janela' ? roomAt(c, w.z1 + 0.1)?.id : undefined, t: open ? 1 : 0, set, center: w.axis === 'x' ? new THREE.Vector3(c, 1, n) : new THREE.Vector3(n, 1, c) };
    set(d.t); this.doors.set(o.id, d);
  }

  /** Peça em coordenadas locais do vão: x ao longo, y absoluto, z = normal (−z para fora). */
  private bar(g: THREE.Group, x0: number, x1: number, y0: number, y1: number, z: number, d: number, m: THREE.Material = FRAME, shadow = true) {
    const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, d), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); o.castShadow = shadow; o.receiveShadow = shadow; g.add(o); return o;
  }
  private sash(g: THREE.Group, x0: number, x1: number, y0: number, y1: number, z: number, t = 0.04) {
    for (const [a, b, c, d] of [[x0, x0 + t, y0, y1], [x1 - t, x1, y0, y1], [x0 + t, x1 - t, y0, y0 + t], [x0 + t, x1 - t, y1 - t, y1]]) this.bar(g, a, b, c, d, z, 0.028);
    this.bar(g, x0 + t, x1 - t, y0 + t, y1 - t, z, 0.006, glass, false);
  }
  private surround(g: THREE.Group, W: number, o: Opening, inner: number) {
    const t = 0.06;
    for (const [a, b, c, d] of [[-t, 0, o.y0 - (o.y0 > 0.5 ? t : 0.08), o.y1 + t], [W, W + t, o.y0 - (o.y0 > 0.5 ? t : 0.08), o.y1 + t], [0, W, o.y1, o.y1 + t]]) this.bar(g, a, b, c, d, inner + 0.006, 0.014);
    if (o.y0 > 0.5) this.bar(g, 0, W, o.y0 - t, o.y0, inner + 0.006, 0.014);
    for (const [a, b, c, d] of [[0, 0.03, o.y0, o.y1], [W - 0.03, W, o.y0, o.y1], [0.03, W - 0.03, o.y0, o.y0 + 0.03], [0.03, W - 0.03, o.y1 - 0.03, o.y1]]) this.bar(g, a, b, c, d, 0, 0.1);
  }
  private net(g: THREE.Group, x0: number, x1: number, y0: number, y1: number, z: number) {
    const m = new THREE.Mesh(texPlane(x1 - x0, y1 - y0, 'rede'), texMat('rede')); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); g.add(m);
  }

  private window(w: Wall, o: Opening) {
    const g = new THREE.Group(), W = o.b - o.a; g.position.set(o.a, 0, (w.z0 + w.z1) / 2);
    this.surround(g, W, o, 0.07);
    let top = o.y1 - 0.03;
    if (o.grille) {
      this.bar(g, 0.03, W - 0.03, top - 0.34, top - 0.3, 0, 0.06);
      for (let y = top - 0.28; y < top - 0.01; y += 0.045) { const s = this.bar(g, 0.03, W - 0.03, y, y + 0.006, 0, 0.05); s.rotation.x = 0.6; }
      top -= 0.34;
    }
    if (o.shutter) { this.bar(g, 0.03, W - 0.03, top - 0.16, top, 0.0, 0.11); top -= 0.16; }
    const b = o.y0 + 0.03, mid = W / 2;
    // Janela de correr: a folha de dentro corre por cima da outra. A planta não diz qual das duas é a móvel.
    const leaf = new THREE.Group(); this.sash(leaf, 0.03, mid + 0.02, b, top, 0.018); g.add(leaf); this.sash(g, mid - 0.02, W - 0.03, b, top, -0.014);
    this.net(g, 0.02, W - 0.02, b, o.y1, -0.075);
    if (o.shutter) {
      const full = top - b, m = texMat('persiana').clone(); m.map = m.map!.clone(); m.map.needsUpdate = true;
      const s = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 1, 0.012), m); s.castShadow = s.receiveShadow = true; g.add(s);
      const set = (v: number) => { const h = Math.max(0.001, full * v); s.scale.y = h; s.position.set(W / 2, top - h / 2, -0.045); s.visible = v > 0.01; m.map!.repeat.set(1, h / 0.05); };
      set(0); this.shutters.set(o.id, { closed: 0, target: 0, set });
    }
    // O conjunto todo recebe o clique: visto de fora, a rede fica na frente do vidro.
    g.traverse((c) => { c.userData.door = o.id; });
    this.register(o, w, (t) => { leaf.position.x = t * (mid - 0.05); }, true);
    return g;
  }

  private sliding(w: Wall, o: Opening) {
    const g = new THREE.Group(), W = o.b - o.a; g.position.set(o.a, 0, (w.z0 + w.z1) / 2);
    this.surround(g, W, o, 0.07);
    const p = slidingPassage(o), mid = p.a - o.a, b = o.y0 + 0.03, top = o.y1 - 0.03, rail = 1.02;
    this.sash(g, 0.03, mid + 0.03, b, top, -0.02, 0.05); this.bar(g, 0.08, mid - 0.02, rail, rail + 0.05, -0.02, 0.028);
    const leaf = new THREE.Group(); this.sash(leaf, 0, W - mid - 0.01, b, top, 0.018, 0.05); this.bar(leaf, 0.05, W - mid - 0.06, rail, rail + 0.05, 0.018, 0.028);
    leaf.traverse((c) => { c.userData.door = o.id; }); g.add(leaf);
    this.register(o, w, (t) => { leaf.position.x = mid - 0.02 - t * (mid - 0.06); }, true);
    return g;
  }

  private cladding(c: (typeof CLADDINGS)[number]) {
    const len = c.b - c.a, h = c.y1 - c.y0, paint = c.texture === 'tinta-terraco';
    const m = new THREE.Mesh(paint ? new THREE.PlaneGeometry(len, h) : texPlane(len, h, c.texture as TexName, c.a, c.y0), paint ? mat('#8d8078', 0.95) : texMat(c.texture as TexName));
    const at = c.at + c.normal * 0.004, mid = (c.a + c.b) / 2, y = (c.y0 + c.y1) / 2;
    if (c.axis === 'x') { m.position.set(mid, y, at); m.rotation.y = c.normal === 1 ? 0 : Math.PI; } else { m.position.set(at, y, mid); m.rotation.y = (c.normal * Math.PI) / 2; }
    m.receiveShadow = true;
    this.walls.find((v) => v.wall.id === c.wall)!.full.add(m);
  }

  private terrace() {
    const P = PARAPET, g = this.group, z = (P.z0 + P.z1) / 2, W = P.x1 - P.x0, cx = (P.x0 + P.x1) / 2;
    g.add(boxMesh({ ...P, y0: 0, y1: P.curb }, mat('#8d8078', 0.95)));
    const tube = (y: number, r: number) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, W, 14), RAIL); t.rotation.z = Math.PI / 2; t.position.set(cx, y, z); t.castShadow = true; g.add(t); };
    tube(P.rail - 0.03, 0.03); tube(P.rail - 0.15, 0.014); tube(P.curb + 0.07, 0.014);
    for (let x = P.x0 + 0.06; x < P.x1; x += 0.115) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.016, P.rail - 0.15 - P.curb, 0.016), RAIL); b.position.set(x, (P.rail - 0.15 + P.curb) / 2, z); b.castShadow = true; g.add(b); }
    const n = new THREE.Group(); this.net(n, P.x0, P.x1, P.curb, CEILING, P.z0 + 0.02);
    // A rede acompanha as paredes do terraço: some quando elas são rebaixadas.
    this.walls.find((v) => v.wall.id === 'terraco-direita')!.full.add(n);
  }

  private top() {
    const white = mat('#faf8f3', 0.95);
    // A sombra vem da face de cima da laje: evita um filete de sol junto ao teto.
    const slab = new THREE.MeshStandardMaterial({ color: '#faf8f3', roughness: 0.95, shadowSide: THREE.FrontSide });
    for (const s of SLABS) this.ceiling.add(boxMesh({ ...s, y0: CEILING, y1: CEILING + 0.14 }, slab));
    for (const s of SOFFITS) this.ceiling.add(boxMesh(s, white));
    for (const l of CEILING_LIGHTS) {
      const y = l.room === 'banho' ? BATH_CEILING : CEILING;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.05, 28), this.bulbs); b.position.set(l.x, y - 0.025, l.z); b.userData.lamp = `${l.x},${l.z}`; this.ceiling.add(b);
      if (l.room === 'terraco') continue;
      const p = new THREE.PointLight('#ffe2b8', 0, 5.5, 1.7); p.position.set(l.x, y - 0.25, l.z); this.lamps.push(p); this.group.add(p);
    }
  }

  setLights(on: boolean) { for (const l of this.lamps) l.intensity = on ? 3.2 : 0; this.bulbs.emissiveIntensity = on ? 1.4 : 0; }
  /** Aplica os acabamentos, refazendo só as faces que mudaram. */
  setFinishes(walls: Walls, images: Images) {
    let changed = false;
    for (const id of new Set([...this.finishes.keys(), ...Object.keys(walls)])) {
      const f = faceById(id), v = walls[id], old = this.finishes.get(id);
      // A imagem pode terminar de carregar depois do layout: entra na chave para a face ser refeita.
      const key = v ? JSON.stringify([v, !!images.get(v.low?.image), !!images.get(v.high?.image)]) : '';
      if (!f || (old?.key ?? '') === key) continue;
      changed = true;
      if (old) { for (const g of [old.full, old.low]) { g.removeFromParent(); disposeFinish(g); } this.finishes.delete(id); }
      if (!v) continue;
      const view = this.walls.find((w) => w.wall.id === f.wall)!, n = { key, ...buildFinish(f, v, images, LOW) };
      n.full.visible = n.low.visible = !this.highlight; view.full.add(n.full); view.low.add(n.low);
      if (view.lowered) setGhost(n.full, true);
      this.finishes.set(id, n);
    }
    return changed;
  }
  /** Mostra o tipo de cada parede; os acabamentos somem enquanto isso, para não cobrir as cores. */
  setHighlight(on: boolean) { this.highlight = on; for (const f of this.finishes.values()) f.full.visible = f.low.visible = !on; for (const k of Object.keys(this.kinds) as WallKind[]) { this.kinds[k].color.set(WALL_COLORS[k][on ? 1 : 0]); this.caps[k].color.set(on ? WALL_COLORS[k][1] : CAP); } }

  /** Oculta o teto da imagem, mantendo a sombra dele. */
  setCeiling(visible: boolean) { setGhost(this.ceiling, !visible); }
  /** Esconde plafons onde há ventilador de teto. */
  setFans(at: Set<string>) { for (const b of this.ceiling.children) if (b.userData.lamp) b.visible = !at.has(b.userData.lamp); }

  private lower(v: WallView, on: boolean) { if (v.lowered !== on) { v.lowered = on; v.low.visible = on; setGhost(v.full, on); } }

  setWalls(mode: 'altas' | 'auto' | 'baixas', dir?: { x: number; z: number }, keep?: string) {
    let changed = false;
    for (const v of this.walls) {
      let low = mode === 'baixas';
      if (mode === 'auto' && dir) {
        const c = v.wall.axis === 'x' ? dir.z : dir.x;
        // Rebaixa shafts e a parede que esconde um cômodo atrás dela.
        low = v.wall.id !== keep && (v.wall.kind === 'shaft' || (Math.abs(c) > 0.2 && (c > 0 ? v.back : v.front)));
      }
      if (v.lowered !== low) { this.lower(v, low); changed = true; }
    }
    return changed;
  }
  isLowered = (wallId: string) => !!this.walls.find((v) => v.wall.id === wallId)?.lowered;

  toggleDoor(id: string) { const d = this.doors.get(id); if (d) d.open = !d.open; return d; }
  /** Aberta o bastante para uma pessoa passar. */
  isPassable = (id: string) => { const d = this.doors.get(id); return !!d?.open && d.plan === 1; };
  /** Aplica o cenário às janelas e à porta do terraço. Retorna true se a passagem mudou. */
  setWindows(share: Record<OpeningGroup, number>) { let pass = false; for (const d of this.doors.values()) { const plan = d.group ? share[d.group] : 1; if (d.plan === plan) continue; pass ||= (d.plan === 1) !== (plan === 1); d.plan = plan; } return pass; }
  /** Desfaz os fechamentos por clique de um grupo, ou de todas as janelas e da porta do terraço. */
  releaseWindows(g?: OpeningGroup) { for (const d of this.doors.values()) if (d.slide && (!g || d.group === g)) d.open = true; }
  /** Janelas e porta do terraço fechadas por clique. */
  get shutWindows() { return [...this.doors.values()].filter((d) => d.slide && !d.open).length; }

  /** Anima portas, janelas e persianas. Retorna true enquanto houver movimento. */
  update(dt: number): boolean {
    let moving = false;
    for (const d of this.doors.values()) {
      const goal = d.open ? d.plan : 0;
      if (d.t !== goal) { d.t = goal > d.t ? Math.min(goal, d.t + dt * 2.4) : Math.max(goal, d.t - dt * 2.4); d.set(d.slide ? d.t : d.t * d.t * (3 - 2 * d.t)); moving = true; }
    }
    for (const s of this.shutters.values()) if (s.closed !== s.target) { s.closed = s.target > s.closed ? Math.min(s.target, s.closed + dt) : Math.max(s.target, s.closed - dt); s.set(s.closed); moving = true; }
    return moving;
  }
}
