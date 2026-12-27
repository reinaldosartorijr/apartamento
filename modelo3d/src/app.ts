/** Cena, câmeras, iluminação e edição. A interface fica em ui/. */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ROOMS, WALLS, roomAt, type OpeningGroup } from './data/apartment';
import { CATALOG, typeOf, type TypeId } from './data/catalog';
import type { FaceFinish, Part as WallPart } from './data/finishes';
import type { Item } from './data/currentLayout';
import { allOpen, openingsAt, shuttersAt, type WindowPlan } from './data/climate';
import type { ScenarioPlan } from './data/ideas';
import { SITE } from './data/site';
import { eyeHeight, loadStature } from './data/walker';
import { corners, freeSpot, hitsWall, itemsOverlap, riders, snap, walkSolids, warnings, type Pt } from './editor/rules';
import { bandOf, faceAt, faceById, type WallFace } from './editor/faces';
import { Store, newId } from './editor/store';
import { Comfort } from './modes/comfort';
import { Walk } from './modes/walk';
import { Exterior } from './scene/exterior';
import { dropPaper } from './scene/finishes';
import { buildItem, disposeItem } from './scene/furniture';
import { House, setGhost } from './scene/house';
import { keepOpen, partsOf, setPart, stepParts, type Part } from './scene/parts';
import { Overlays } from './scene/overlays';
import { sunPosition, sunVector, type SunPosition } from './sun/sun';

const FREE = allOpen(1);
/** Alcance da mão ao caminhar, a partir dos olhos (m). */
const REACH = 2;
export type Mode = 'topo' | 'caminhar';
export type WallMode = 'altas' | 'auto' | 'baixas';
interface View { group: THREE.Group; item: Item; hidden: boolean; spins: THREE.Object3D[]; parts: Part[] }

export class App {
  scene = new THREE.Scene();
  renderer: THREE.WebGLRenderer;
  labels = new CSS2DRenderer();
  store = new Store();
  house = new House();
  outside = new Exterior();
  layers = new Overlays();
  comfort = new Comfort();
  mode: Mode = 'topo';
  wallMode: WallMode = 'auto';
  showItems = true; measuring = false; painting = false;
  /** Face e parte escolhidas na ferramenta Paredes. */
  face: string | null = null; facePart: WallPart = 'high';
  lights: 'auto' | 'on' | 'off' = 'auto';
  facade = SITE.facadeAzimuth;
  date = { y: 2026, m: 12, d: 21 }; hour = 8; playing = false;
  sun: SunPosition = { azimuth: 0, altitude: 0 };
  topCam = new THREE.PerspectiveCamera(34, 1, 0.1, 400);
  walkCam = new THREE.PerspectiveCamera(72, 1, 0.04, 4000);
  orbit: OrbitControls;
  walk = new Walk(this.walkCam);
  /** Altura da pessoa em pé, ou ausente para a perspectiva padrão. */
  stature: number | null = null;
  onSun = () => {}; onMode = () => {}; onTip: (t: string | null, x: number, y: number) => void = () => {}; onFrame = () => {}; onParts = () => {}; onFace = () => {}; onNotice: (t: string) => void = () => {};

  private views = new Map<string, View>();
  private sunLight = new THREE.DirectionalLight('#fff2dc', 3);
  private hemi = new THREE.HemisphereLight('#eef4ff', '#d6c8b6', 1);
  private ambient = new THREE.AmbientLight('#fff8ee', 0);
  private fill = new THREE.DirectionalLight('#ffffff', 0.5);
  private items = new THREE.Group();
  private outline = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#12a594', depthTest: false, transparent: true, toneMapped: false }));
  private faceLine = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#12a594', depthTest: false, transparent: true, toneMapped: false }));
  private hoverLine = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#e0912f', depthTest: false, transparent: true, toneMapped: false }));
  private ray = new THREE.Raycaster();
  private solids: Pt[][] = [];
  private last = performance.now();
  private drag: { item: Item; riders: Item[]; plane: THREE.Plane; dx: number; dz: number; moved: boolean; result: Item[] } | null = null;

  constructor(public host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const r = this.renderer;
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    r.toneMapping = THREE.NeutralToneMapping;
    this.labels.domElement.className = 'labels'; host.append(r.domElement, this.labels.domElement);
    r.domElement.tabIndex = 0; r.domElement.setAttribute('aria-label', 'Modelo 3D do apartamento');

    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    const s = this.sunLight; s.castShadow = true; s.shadow.mapSize.set(4096, 4096); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.012; s.shadow.radius = 2;
    Object.assign(s.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 50 });
    s.target.position.set(4.4, 1, 1.5); this.fill.position.set(3, 10, 9);
    this.outline.renderOrder = 40; this.outline.visible = false;
    for (const l of [this.faceLine, this.hoverLine]) { l.renderOrder = 40; l.visible = false; l.frustumCulled = false; }
    this.scene.add(s, s.target, this.hemi, this.ambient, this.fill, this.house.group, this.items, this.outside.group, this.layers.labels, this.layers.electric, this.layers.hydraulic, this.layers.tape, this.comfort.layer.group, this.outline, this.faceLine, this.hoverLine);

    this.topCam.position.set(7.9, 13.4, 9.6);
    this.orbit = new OrbitControls(this.topCam, r.domElement);
    Object.assign(this.orbit, { enableDamping: true, dampingFactor: 0.12, minDistance: 2.5, maxDistance: 28, maxPolarAngle: 1.35, screenSpacePanning: false });
    this.orbit.target.set(4.4, 0, 1.6);
    this.orbit.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };

    this.setStature(loadStature(localStorage));
    this.store.on(() => this.sync()); this.sync();
    this.store.images.on(() => { if (this.house.setFinishes(this.store.walls, this.store.images)) this.dirty(); }); void this.store.images.load();
    this.bindPointer(); this.setSun(); this.setMode('topo');
    new ResizeObserver(() => this.resize()).observe(host); this.resize(); this.homeView();
    r.setAnimationLoop(() => this.frame());
  }
  get cam() { return this.mode === 'topo' ? this.topCam : this.walkCam; }
  /** Aplica a altura da pessoa na câmera da caminhada. Sem valor, volta à perspectiva padrão. */
  setStature(stature: number | null) { this.stature = stature; this.walk.eye = eyeHeight(stature); }
  dirty() { this.renderer.shadowMap.needsUpdate = true; }

  // ---------- Móveis ----------
  private view(i: Item): View {
    const group = buildItem(i); group.userData.item = i.id; const spins: THREE.Object3D[] = [];
    group.traverse((o) => { if (o.userData.spin) spins.push(o); });
    const v = { group, item: i, hidden: false, spins, parts: partsOf(group) }; this.place(v, i); this.items.add(group); return v;
  }
  private place(v: View, i: Item) { v.item = i; v.group.position.set(i.x, i.y, i.z); v.group.rotation.y = (i.rot * Math.PI) / 180; }
  sync() {
    const seen = new Set<string>();
    for (const i of this.store.items) {
      seen.add(i.id); const v = this.views.get(i.id), o = v?.item;
      if (v && o && o.type === i.type && o.w === i.w && o.d === i.d && o.h === i.h && o.color === i.color && o.cushion === i.cushion) { if (o !== i) this.place(v, i); }
      else { const n = this.view(i); if (v) { this.items.remove(v.group); disposeItem(v.group); if (o?.type === i.type) keepOpen(v.parts, n.parts); } this.views.set(i.id, n); }
    }
    for (const [id, v] of this.views) if (!seen.has(id)) { this.items.remove(v.group); disposeItem(v.group); this.views.delete(id); }
    this.house.setFans(new Set(this.store.items.filter((i) => typeOf(i.type).ceilingFan).map((i) => `${i.x},${i.z}`)));
    this.house.setFinishes(this.store.walls, this.store.images); this.refreshFace();
    this.refreshSolids(); this.refreshHidden(); this.refreshOutline(); this.dirty();
  }
  refreshSolids() { this.solids = walkSolids(this.showItems ? this.store.items : [], this.house.isPassable); }
  /** Itens presos a paredes rebaixadas somem da imagem, como no The Sims. */
  private refreshHidden() {
    for (const v of this.views.values()) {
      let hide = false;
      if (this.mode === 'topo' && typeOf(v.item.type).mount === 'parede' && v.item.id !== this.store.selected) {
        const a = (v.item.rot * Math.PI) / 180, b = v.item.d / 2 + 0.04, x = v.item.x - Math.sin(a) * b, z = v.item.z - Math.cos(a) * b;
        const w = WALLS.find((w) => x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1); hide = !!w && this.house.isLowered(w.id);
      }
      if (hide !== v.hidden) { v.hidden = hide; setGhost(v.group, hide); }
    }
    this.items.visible = this.showItems;
  }
  private refreshOutline(i: Item | null = this.store.current) {
    this.outline.visible = !!i && this.mode === 'topo' && this.showItems; if (!i) return;
    const bad = warnings(i, this.drag ? this.drag.result : this.store.items).length > 0;
    (this.outline.material as THREE.LineBasicMaterial).color.set(bad ? '#e4572e' : '#12a594');
    const e = 0.012, c = corners({ ...i, w: i.w + 2 * e, d: i.d + 2 * e }), p: number[] = [], y0 = i.y + 0.006, y1 = i.y + i.h + e;
    for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4]; p.push(a[0], y0, a[1], b[0], y0, b[1], a[0], y1, a[1], b[0], y1, b[1], a[0], y0, a[1], a[0], y1, a[1]); }
    this.outline.geometry.dispose(); this.outline.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.outline.frustumCulled = false;
  }

  // ---------- Paredes ----------
  setPainting(on: boolean) {
    this.painting = on; if (on) { this.measuring = false; this.layers.clearTape(); document.exitPointerLock?.(); this.store.select(null); }
    this.hoverFace(null); this.refreshFace(); this.onFace();
  }
  /** Escolhe uma face. Com `look`, a câmera vai para a frente dela. */
  selectFace(id: string | null, part: WallPart = 'high', look = false) {
    const f = faceById(id); this.face = f?.id ?? null; this.facePart = f && this.store.walls[f.id]?.split ? part : 'high';
    if (f && look) this.lookFace(f); this.refreshFace(); this.onFace();
  }
  private lookFace(f: WallFace) {
    const m = (f.a + f.b) / 2, [x, z, nx, nz] = f.axis === 'x' ? [m, f.at, 0, f.n] : [f.at, m, f.n, 0];
    if (this.mode === 'caminhar') { this.goTo(f.room); this.walk.yaw = Math.atan2(this.walk.x - x, this.walk.z - z); this.walk.pitch = 0; }
    else { this.orbit.target.set(x, 0.9, z); this.topCam.position.set(x + nx * 5.2, 5, z + nz * 5.2); }
  }
  /** Mostra um acabamento sem gravar, enquanto a cor é escolhida. */
  previewFace(v: FaceFinish) { if (this.face) this.house.setFinishes({ ...this.store.walls, [this.face]: v }, this.store.images); }
  /** Retira uma imagem que nenhum layout usa. */
  removeImage(id: string) { void this.store.images.remove(id); dropPaper(id); }
  private drawFace(l: THREE.LineSegments, f: WallFace | undefined, part: WallPart) {
    l.visible = this.painting && !!f; if (!l.visible || !f) return;
    const [y0, y1] = bandOf(f, this.store.walls[f.id], part), o = f.at + f.n * 0.02, e = 0.01, at = (t: number, y: number) => (f.axis === 'x' ? [t, y, o] : [o, y, t]);
    const c = [at(f.a + e, y0 + e), at(f.b - e, y0 + e), at(f.b - e, y1 - e), at(f.a + e, y1 - e)];
    l.geometry.dispose(); l.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(c.flatMap((p, k) => [...p, ...c[(k + 1) % 4]]), 3));
  }
  private refreshFace() { if (this.face && !this.store.walls[this.face]?.split) this.facePart = 'high'; this.drawFace(this.faceLine, faceById(this.face), this.facePart); }
  private hoverFace(p: { face: WallFace; part: WallPart } | null) { this.drawFace(this.hoverLine, p && (p.face.id !== this.face || p.part !== this.facePart) ? p.face : undefined, p?.part ?? 'high'); }
  /** Face sob o ponteiro. Os móveis não atrapalham: a busca só olha a casa. */
  private pickFace(e: { clientX: number; clientY: number }): { face: WallFace; part: WallPart } | null {
    this.cast(e); const h = this.ray.intersectObject(this.house.group, true).find((h) => h.object instanceof THREE.Mesh && !h.object.userData.real && this.shown(h.object)); if (!h?.face) return null;
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld), face = h.object.userData.floor ? undefined : faceAt(h.point.x, h.point.z, n.x, n.z); if (!face) return null;
    const s = this.store.walls[face.id]?.split; return { face, part: s && h.point.y < s ? 'low' : 'high' };
  }

  /** Cria um item do catálogo no espaço livre mais próximo do centro da vista. */
  addType(type: TypeId): Item {
    const t = typeOf(type), all = this.store.items;
    const from = this.mode === 'topo' ? this.orbit.target : new THREE.Vector3(this.walk.x - Math.sin(this.walk.yaw) * 1.2, 0, this.walk.z - Math.cos(this.walk.yaw) * 1.2);
    const near = ROOMS.find((r) => r === roomAt(from.x, from.z)) ?? ROOMS.reduce((a, b) => (Math.hypot(a.spot.x - from.x, a.spot.z - from.z) < Math.hypot(b.spot.x - from.x, b.spot.z - from.z) ? a : b));
    const base: Item = { id: newId(), type, x: near.spot.x, z: near.spot.z, y: t.y ?? 0, rot: 0, w: t.w, d: t.d, h: t.h, color: t.color };
    const cand: Pt[] = [];
    for (const r of [near, ...ROOMS.filter((r) => r !== near)]) { const c: Pt[] = []; for (let x = r.rect.x0 + 0.05; x < r.rect.x1; x += 0.15) for (let z = r.rect.z0 + 0.05; z < r.rect.z1; z += 0.15) c.push([x, z]); c.sort((a, b) => Math.hypot(a[0] - from.x, a[1] - from.z) - Math.hypot(b[0] - from.x, b[1] - from.z)); cand.push(...c); }
    let best = snap(base, near.spot.x, near.spot.z, all), found = false;
    for (const [x, z] of cand) {
      for (const rot of t.mount === 'piso' || t.mount === 'apoio' ? [0, 90] : [0]) {
        const i = snap({ ...base, rot }, x, z, all);
        if (!hitsWall(i) && !all.some((o) => itemsOverlap(i, o))) { best = i; found = true; break; }
      }
      if (found) break;
    }
    this.store.add(best); return best;
  }
  duplicate() { const i = this.store.current; if (i) { const c = { ...i, id: newId() }; this.store.add(snap(c, i.x + 0.2, i.z + 0.2, this.store.items)); } }
  rotate(deg: number) {
    const i = this.store.current; if (!i || typeOf(i.type).mount === 'teto') return;
    const set = new Map([i, ...riders(i, this.store.items)].map((o) => [o.id, o])), a = (deg * Math.PI) / 180;
    this.store.commit(this.store.items.map((o) => {
      if (!set.has(o.id)) return o; const dx = o.x - i.x, dz = o.z - i.z, c = Math.cos(a), s = Math.sin(a);
      return { ...o, x: i.x + dx * c + dz * s, z: i.z - dx * s + dz * c, rot: ((((o.rot + deg) % 360) + 540) % 360) - 180 };
    }));
  }
  nudge(dx: number, dz: number) { const i = this.store.current; if (i && typeOf(i.type).mount !== 'teto') { const ids = new Set([i.id, ...riders(i, this.store.items).map((r) => r.id)]); this.store.commit(this.store.items.map((o) => (ids.has(o.id) ? { ...o, x: o.x + dx, z: o.z + dz } : o))); } }
  /** Muda medidas mantendo o item encostado na parede, quando preso a ela. */
  resize3(p: Partial<Pick<Item, 'w' | 'd' | 'h' | 'y'>>) {
    const i = this.store.current; if (!i) return; let n: Item = { ...i, ...p, estimated: undefined }; delete n.estimated;
    const m = typeOf(i.type).mount, a = (i.rot * Math.PI) / 180;
    if (m === 'teto') n = snap(n, n.x, n.z, []);
    else if (p.d && m !== 'apoio') { const k = (p.d - i.d) / 2; n.x += Math.sin(a) * k; n.z += Math.cos(a) * k; }
    const up = new Set(riders(i, this.store.items).map((r) => r.id));
    this.store.commit(this.store.items.map((o) => (o.id === i.id ? n : up.has(o.id) ? { ...o, y: n.y + n.h } : o)));
  }

  // ---------- Sol ----------
  setSun() {
    this.sun = sunPosition(this.date, this.hour, SITE); const v = new THREE.Vector3(...sunVector(this.sun, this.facade)), a = this.sun.altitude;
    const k = THREE.MathUtils.smoothstep(a, -1, 14), day = THREE.MathUtils.smoothstep(a, -9, 12), top = this.mode === 'topo';
    this.sunLight.position.copy(this.sunLight.target.position).addScaledVector(v, 22); this.sunLight.intensity = a > -0.8 ? 0.4 + 4.2 * k : 0;
    this.sunLight.color.set('#ff9d5c').lerp(new THREE.Color('#fff3e0'), THREE.MathUtils.smoothstep(a, 0, 24));
    const lit = this.lights === 'on' || (this.lights === 'auto' && a < 1);
    this.hemi.intensity = (top ? 0.75 : 0.22) + day * (top ? 0.6 : 0.95); this.hemi.color.set('#8ea2d0').lerp(new THREE.Color('#f1f6ff'), day);
    this.ambient.intensity = top ? 0 : 0.1 + day * 0.75;
    this.fill.intensity = top ? 0.35 + day * 0.35 : 0; this.scene.environmentIntensity = 0.08 + day * 0.3;
    this.house.setLights(lit); this.outside.setSun(v, a);
    this.dirty(); this.onSun();
  }

  // ---------- Modos ----------
  setMode(m: Mode) {
    this.mode = m; const top = m === 'topo';
    this.orbit.enabled = top; this.outside.group.visible = !top; this.house.setCeiling(!top);
    this.layers.setWalking(!top);
    this.scene.background = top ? new THREE.Color('#dfe8e4') : null; this.scene.fog = top ? null : this.outside.fog;
    if (top) document.exitPointerLock?.(); else { this.measuring = false; this.walk.keys.clear(); }
    this.applyWalls(true); this.refreshOutline(); this.hoverFace(null); this.setSun(); this.onMode();
  }
  applyWalls(force = false) {
    const d = this.topCam.position.clone().sub(this.orbit.target), overhead = d.y / d.length() > 0.96; d.y = 0; d.normalize();
    // Vista quase vertical funciona como planta: todas as paredes baixas.
    const m = this.mode === 'caminhar' ? 'altas' : this.wallMode === 'auto' && overhead ? 'baixas' : this.wallMode;
    // A parede escolhida na ferramenta Paredes fica em pé enquanto a vista está de frente para ela.
    const f = this.painting ? faceById(this.face) : undefined, keep = f && (f.axis === 'x' ? d.z : d.x) * f.n > 0 ? f.wall : undefined;
    if (this.house.setWalls(m, d, keep) || force) this.refreshHidden();
  }
  goTo(roomId: string) {
    const r = ROOMS.find((r) => r.id === roomId); if (!r) return;
    if (this.mode === 'caminhar') [this.walk.x, this.walk.z] = freeSpot(r, this.solids);
    else { const d = new THREE.Vector3(0.16, 1, 0.42).setLength(8); this.orbit.target.set((r.rect.x0 + r.rect.x1) / 2, 0, (r.rect.z0 + r.rect.z1) / 2); this.topCam.position.copy(this.orbit.target).add(d); }
  }
  /** Aproxima a vista do alto de um ponto da planta. */
  lookAt(x: number, z: number) { if (this.mode !== 'topo') this.setMode('topo'); const d = this.topCam.position.clone().sub(this.orbit.target).setLength(7); this.orbit.target.set(x, 0, z); this.topCam.position.copy(this.orbit.target).add(d); }
  topView() { this.fit(0, 17.5, 0.01); }
  /** Largura do painel lateral, informada pela interface (px). */
  setSide(px: number) { if (px === this.side) return; const first = !this.side; this.side = px; this.resize(); if (first) this.homeView(); }
  private side = 0;
  /** Faixa da tela coberta pelo painel; em telas pequenas ele fica por cima do apartamento. */
  private get covered() { return this.host.clientWidth > 900 && this.side ? this.side + 12 : 0; }
  /** Recua a câmera para o apartamento caber inteiro no espaço livre. */
  private fit(x: number, y: number, z: number) { this.orbit.target.set(4.4, 0, 1.6); this.topCam.position.set(x, y, z).multiplyScalar(Math.max(1, 1.3 / (this.topCam.aspect * (1 - this.covered / (this.host.clientWidth || 1))))).add(new THREE.Vector3(4.4, 0, 1.6)); }
  homeView() { this.fit(3.5, 13.4, 8); }
  toggleDoor(id: string) {
    const d = this.house.doors.get(id); if (!d) return;
    // Com o cenário mandando fechar, o clique não teria efeito visível.
    if (d.slide && !d.plan) { this.onNotice(`${d.label}: fechada pelo cenário neste horário. Mude em Conforto > Cenário.`); return; }
    this.house.toggleDoor(id); this.refreshSolids(); if (d.slide) this.comfort.onChange();
  }
  /** Troca o plano de um grupo de aberturas, ou volta o cenário todo ao padrão, e solta as que foram fechadas por clique. */
  setWindowPlan(g: OpeningGroup, plan: WindowPlan) { this.house.releaseWindows(g); this.refreshSolids(); this.comfort.setOpening(g, { plan }); }
  resetScenario() { this.house.releaseWindows(); this.refreshSolids(); this.comfort.resetScenario(); }
  /** Aplica o plano de uma ideia pronta sem mexer no dia, no vento nem na temperatura informada. */
  applyScenario(plan: ScenarioPlan) { this.house.releaseWindows(); this.refreshSolids(); this.comfort.setScenario(plan); }
  doorNear() {
    const f = new THREE.Vector3(-Math.sin(this.walk.yaw), 0, -Math.cos(this.walk.yaw)); const here = roomAt(this.walk.x, this.walk.z)?.id; let best: string | null = null, bd = 1.5;
    for (const d of this.house.doors.values()) { if (d.room && d.room !== here) continue; const v = d.center.clone().setY(0).sub(new THREE.Vector3(this.walk.x, 0, this.walk.z)), l = v.length(); if (l < bd && (l < 0.5 || v.dot(f) / l > 0.3)) { bd = l; best = d.id; } }
    return best;
  }

  // ---------- Portas e gavetas dos móveis ----------
  /** Situação das peças que abrem em um móvel, ou null se ele não tem nenhuma. */
  partsState(id: string) { const p = this.views.get(id)?.parts; return p?.length ? { open: p.some((x) => x.open) } : null; }
  togglePart(id: string, p: Part) { const v = this.views.get(id); if (v) { setPart(v.parts, p, !p.open); this.onParts(); } }
  /** Fecha tudo se algo estiver aberto; senão, abre tudo. */
  toggleParts(id: string) { const v = this.views.get(id); if (!v?.parts.length) return; const open = !v.parts.some((p) => p.open); for (const p of v.parts) setPart(v.parts, p, open); this.onParts(); }
  /** Porta ou gaveta de móvel no centro da tela, ao alcance da mão. */
  aim() {
    this.ray.setFromCamera(new THREE.Vector2(0, 0), this.walkCam); const h = this.hit(REACH);
    return h?.part && h.item ? { part: h.part, item: this.views.get(h.item)!.item } : null;
  }
  /** Ao caminhar: usa o móvel na mira ou, sem ele, a porta mais próxima. */
  use() { const a = this.aim(); if (a) { this.togglePart(a.item.id, a.part); return; } const d = this.doorNear(); if (d) this.toggleDoor(d); }

  // ---------- Ponteiro ----------
  private cast(e: { clientX: number; clientY: number }) {
    const b = this.renderer.domElement.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), this.cam); return this.ray;
  }
  private owner(o: THREE.Object3D | null): string | null { for (; o; o = o.parent) if (o.userData.item) return o.userData.item; return null; }
  private part(o: THREE.Object3D | null, id: string | null): Part | null { for (; o && id; o = o.parent) if (o.userData.move) return this.views.get(id)?.parts.find((p) => p.obj === o) ?? null; return null; }
  private pick(e: PointerEvent | { clientX: number; clientY: number }) { this.cast(e); return this.hit(); }
  /** Primeira coisa visível no caminho do raio atual. */
  private hit(far = Infinity) {
    this.ray.far = far; const hits = this.ray.intersectObjects([this.house.group, ...(this.showItems ? [this.items] : [])], true)
      .filter((h) => h.object instanceof THREE.Mesh && !h.object.userData.real && this.shown(h.object)); this.ray.far = Infinity;
    const h = hits[0], item = h ? this.owner(h.object) : null; return h ? { point: h.point, item, part: this.part(h.object, item), door: h.object.userData.door as string | undefined, distance: h.distance } : null;
  }
  private shown(o: THREE.Object3D | null) { for (; o; o = o.parent) if (!o.visible) return false; return true; }

  private bindPointer() {
    const el = this.renderer.domElement; let down: { x: number; y: number; id: number; item: string | null; part?: Part | null; near: boolean; door?: string } | null = null;
    el.addEventListener('pointerdown', (e) => {
      el.focus({ preventScroll: true }); if (e.button !== 0) return;
      if (this.painting) { down = { x: e.clientX, y: e.clientY, id: e.pointerId, item: null, near: false }; return; }
      const p = this.mode === 'topo' || !document.pointerLockElement ? this.pick(e) : null; down = { x: e.clientX, y: e.clientY, id: e.pointerId, item: p?.item ?? null, part: p?.part, near: !!p && p.distance < REACH, door: p?.door };
      if (this.mode === 'topo' && p?.item && !this.measuring) {
        const i = this.store.items.find((x) => x.id === p.item)!; this.orbit.enabled = false; el.setPointerCapture(e.pointerId);
        this.drag = { item: i, riders: riders(i, this.store.items), plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -p.point.y), dx: i.x - p.point.x, dz: i.z - p.point.z, moved: false, result: this.store.items };
      }
    }, true);
    el.addEventListener('pointermove', (e) => {
      if (this.mode === 'caminhar') { if (document.pointerLockElement === el) this.walk.look(e.movementX, e.movementY); else if (down) this.walk.look(-e.movementX, -e.movementY, 0.0036); else if (this.painting) this.hover(e); return; }
      const far = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4;
      if (this.drag && (far || this.drag.moved)) {
        const g = this.drag, p = new THREE.Vector3(); if (!this.cast(e).ray.intersectPlane(g.plane, p)) return;
        if (!g.moved) { g.moved = true; this.store.select(g.item.id); }
        const ids = new Set([g.item.id, ...g.riders.map((r) => r.id)]), rest = this.store.items.filter((o) => !ids.has(o.id));
        const n = snap(g.item, p.x + g.dx, p.z + g.dz, rest); const mx = n.x - g.item.x, mz = n.z - g.item.z;
        const moved = new Map<string, Item>([[n.id, n], ...g.riders.map((r): [string, Item] => [r.id, { ...r, x: r.x + mx, z: r.z + mz }])]);
        g.result = this.store.items.map((o) => moved.get(o.id) ?? o); for (const [id, i] of moved) this.place(this.views.get(id)!, i);
        this.refreshOutline(n); this.dirty(); return;
      }
      if (!down) this.hover(e);
    });
    const up = (e: PointerEvent) => {
      const g = this.drag, d = down; down = null; this.drag = null; this.orbit.enabled = this.mode === 'topo';
      if (g?.moved) { this.store.commit(g.result); return; }
      if (!d || e.type === 'pointercancel' || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) return;
      if (this.painting) { const p = this.pickFace(e); if (p) this.selectFace(p.face.id, p.part); return; }
      if (this.mode === 'caminhar') {
        if (document.pointerLockElement === el) this.use();
        else if (d.door) this.toggleDoor(d.door); else if (d.part && d.near) this.togglePart(d.item!, d.part); else void Promise.resolve(el.requestPointerLock?.()).catch(() => {});
        return;
      }
      if (this.measuring) { const p = this.pick(e); if (p) this.layers.measure(p.point); return; }
      // O primeiro clique seleciona; com o móvel já selecionado, o clique abre a porta ou gaveta.
      if (d.door) this.toggleDoor(d.door); else if (d.part && d.item === this.store.selected) this.togglePart(d.item!, d.part); else this.store.select(d.item);
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', () => this.onTip(null, 0, 0));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  private hover(e: PointerEvent) {
    if (this.painting) { const p = this.pickFace(e); this.hoverFace(p); this.renderer.domElement.style.cursor = p ? 'pointer' : ''; this.onTip(p?.face.label ?? null, e.clientX, e.clientY); return; }
    const r = this.cast(e), layers = [this.layers.electric, this.layers.hydraulic].filter((l) => l.visible);
    const h = layers.length ? r.intersectObjects(layers, true).sort((a, b) => b.object.renderOrder - a.object.renderOrder)[0] : undefined;
    if (h) { this.onTip(h.object.userData.tip, e.clientX, e.clientY); return; }
    const p = this.pick(e), part = p?.item && p.item === this.store.selected ? p.part : null; this.renderer.domElement.style.cursor = this.measuring ? 'crosshair' : part ? 'pointer' : p?.item ? 'grab' : p?.door ? 'pointer' : '';
    const i = p?.item && this.store.items.find((x) => x.id === p.item); this.onTip(i && !this.measuring ? (i.name ?? typeOf(i.type).label) + (part ? ` · clique para ${part.open ? 'fechar' : 'abrir'}` : '') : null, e.clientX, e.clientY);
  }

  private resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1; this.renderer.setSize(w, h); this.labels.setSize(w, h);
    for (const c of [this.topCam, this.walkCam]) { c.aspect = w / h; c.updateProjectionMatrix(); }
    // Centraliza a vista do alto no espaço livre ao lado do painel.
    this.topCam.setViewOffset(w, h, -this.covered / 2, h > 600 ? 34 : 0, w, h);
  }
  private updateComfort(dt: number) {
    const c = this.comfort; if (!c.on) return;
    const doors: Record<string, boolean> = {}; for (const d of this.house.doors.values()) doors[d.id] = d.open;
    c.frame(dt, { items: this.store.items, doors, date: this.date, facade: this.facade, scenario: c.scenarioFor(this.date) }, this.hour, !!this.drag?.moved);
    c.layer.setPlace(this.mode === 'caminhar', roomAt(this.walk.x, this.walk.z)?.id);
  }
  frame() {
    const now = performance.now(), dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    if (this.playing) { this.hour = (this.hour + dt * 0.9) % 24; this.setSun(); }
    const drop = shuttersAt(this.comfort.scenario, this.hour); for (const s of this.house.shutters.values()) s.target = drop;
    // Sem a análise ligada, janelas e porta do terraço obedecem só ao clique, como as outras portas.
    if (this.house.setWindows(this.comfort.on ? openingsAt(this.comfort.scenario, this.hour) : FREE)) this.refreshSolids();
    if (this.house.update(dt)) this.dirty();
    for (const v of this.views.values()) if (stepParts(v.parts, dt)) this.dirty();
    for (const v of this.views.values()) for (const s of v.spins) s.rotation[s.userData.spin as 'y' | 'z'] += dt * 7;
    if (this.mode === 'topo') { this.orbit.update(); const t = this.orbit.target; t.x = THREE.MathUtils.clamp(t.x, -1, 10); t.z = THREE.MathUtils.clamp(t.z, -2, 5); if (this.wallMode === 'auto') this.applyWalls(); }
    else this.walk.update(dt, this.solids);
    this.updateComfort(dt);
    this.renderer.render(this.scene, this.cam); this.labels.render(this.scene, this.cam); this.onFrame();
  }

  /** Miniaturas do catálogo, desenhadas com o mesmo código dos móveis. */
  thumbnails(size = 128): Map<TypeId, string> {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50), out = new Map<TypeId, string>();
    r.setSize(size, size); r.toneMapping = THREE.NeutralToneMapping; const l = new THREE.DirectionalLight('#fff', 2.4); l.position.set(2, 4, 5); s.add(l, new THREE.HemisphereLight('#fff', '#c9bba8', 2.1));
    for (const id of Object.keys(CATALOG) as TypeId[]) {
      const t = typeOf(id), g = buildItem({ id, type: id, x: 0, z: 0, y: 0, rot: 0, w: t.w, d: t.d, h: t.h, color: t.color }); s.add(g);
      const b = new THREE.Sphere(); new THREE.Box3().setFromObject(g).getBoundingSphere(b); const k = b.radius / Math.sin((13 * Math.PI) / 180);
      cam.position.copy(b.center).add(new THREE.Vector3(0.55, 0.45, 1).normalize().multiplyScalar(k * 0.95)); cam.lookAt(b.center); r.render(s, cam); out.set(id, r.domElement.toDataURL()); s.remove(g); disposeItem(g);
    }
    r.dispose(); r.forceContextLoss(); return out;
  }
}
