/** Estado dos layouts, com desfazer/refazer e gravação automática no navegador. */
import { CURRENT_ITEMS, type Item } from '../data/currentLayout';
import { imagesIn, readWalls, type FaceFinish, type Walls } from '../data/finishes';
import { facesOf, isFace } from './faces';
import { Images } from './images';
import { exportLayout, importLayout } from './layoutFile';

export const BASE = 'Atual';
const KEY = 'apartamento-3d:layouts';
const clone = (i: Item[]): Item[] => i.map((x) => ({ ...x }));

/** Um passo do histórico: móveis e acabamentos das paredes. */
interface Doc { items: Item[]; walls: Walls }

export class Store {
  items: Item[] = clone(CURRENT_ITEMS);
  /** Acabamentos por face; imutável como `items`. Face ausente mantém o original. */
  walls: Walls = {};
  images = new Images();
  active = BASE;
  selected: string | null = null;
  /** Falso se o navegador recusar a gravação. */
  persistent = true;
  private layouts: Record<string, Item[]> = { [BASE]: this.items };
  private wallsOf: Record<string, Walls> = {};
  private past: Doc[] = [];
  private future: Doc[] = [];
  private listeners = new Set<() => void>();

  constructor() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (raw?.layouts) {
        const ok: Record<string, Item[]> = {};
        for (const [name, items] of Object.entries(raw.layouts)) { try { ok[name] = importLayout(exportLayout(name, items as Item[])).items; } catch { /* ignora layout corrompido */ } }
        if (!ok[BASE]) ok[BASE] = clone(CURRENT_ITEMS);
        this.layouts = ok; this.active = ok[raw.active] ? raw.active : BASE; this.items = ok[this.active];
        for (const n of Object.keys(ok)) this.wallsOf[n] = readWalls(raw.walls?.[n], isFace);
        this.walls = this.wallsOf[this.active];
      }
    } catch { /* primeiro uso ou armazenamento bloqueado */ }
  }

  on(f: () => void) { this.listeners.add(f); }
  emit() { for (const f of this.listeners) f(); }
  get names() { return Object.keys(this.layouts); }
  get current() { return this.items.find((i) => i.id === this.selected) ?? null; }
  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }

  private save() {
    this.layouts[this.active] = this.items; this.wallsOf[this.active] = this.walls;
    try { localStorage.setItem(KEY, JSON.stringify({ active: this.active, layouts: this.layouts, walls: this.wallsOf })); this.persistent = true; } catch { this.persistent = false; }
    if (this.selected && !this.current) this.selected = null;
    this.emit();
  }
  private get doc(): Doc { return { items: this.items, walls: this.walls }; }
  private set doc(d: Doc) { this.items = d.items; this.walls = d.walls; }
  private step(d: Partial<Doc>) { this.past.push(this.doc); if (this.past.length > 100) this.past.shift(); this.future = []; this.doc = { ...this.doc, ...d }; this.save(); }
  /** Substitui a lista de itens, registrando o passo para desfazer. */
  commit(items: Item[]) { this.step({ items }); }
  patch(id: string, p: Partial<Item>) { this.commit(this.items.map((i) => (i.id === id ? { ...i, ...p } : i))); }
  add(i: Item) { this.selected = i.id; this.commit([...this.items, i]); }
  remove(id: string) { this.commit(this.items.filter((i) => i.id !== id)); }
  undo() { const p = this.past.pop(); if (p) { this.future.push(this.doc); this.doc = p; this.save(); } }
  redo() { const f = this.future.pop(); if (f) { this.past.push(this.doc); this.doc = f; this.save(); } }

  /** Muda o acabamento de uma face; sem nenhum acabamento e sem divisão, ela volta ao original. */
  setFace(id: string, f: FaceFinish) { const walls = { ...this.walls }; if (f.high || f.low || f.split) walls[id] = f; else delete walls[id]; this.step({ walls }); }
  /** Repete o acabamento de uma face em todas as do cômodo. */
  setRoom(room: string, f: FaceFinish | undefined) { const walls = { ...this.walls }; for (const x of facesOf(room)) if (f) walls[x.id] = f; else delete walls[x.id]; this.step({ walls }); }
  resetWalls() { if (Object.keys(this.walls).length) this.step({ walls: {} }); }
  /** Layouts que usam uma imagem. */
  usesOf(image: string) { return this.names.filter((n) => imagesIn(n === this.active ? this.walls : this.wallsOf[n] ?? {}).has(image)); }
  select(id: string | null) { if (this.selected !== id) { this.selected = id; this.emit(); } }

  private open(name: string) { this.active = name; this.items = this.layouts[name]; this.walls = this.wallsOf[name] ?? {}; this.past = []; this.future = []; this.selected = null; this.save(); }
  switchTo(name: string) { if (this.layouts[name]) this.open(name); }
  freeName(base: string, copy = (k: number) => `${base} ${k}`) { let n = base, k = 2; while (this.layouts[n]) n = copy(k++); return n; }
  saveAs(name: string) { const n = this.freeName(name.trim().slice(0, 60) || 'Ideia'); this.layouts[n] = clone(this.items); this.wallsOf[n] = this.walls; this.open(n); return n; }
  deleteActive() { if (this.active === BASE) return; delete this.layouts[this.active]; delete this.wallsOf[this.active]; this.open(BASE); }
  /** Volta aos móveis e às paredes originais em um passo só; pode ser desfeito. */
  restore() { this.step({ items: clone(CURRENT_ITEMS), walls: {} }); }
  /** Abre uma ideia pronta como layout novo, com as paredes atuais; o original não muda. A repetida ganha "(2)", porque há ideias cujo nome já termina em número. */
  addIdea(name: string, items: Item[]) { const n = this.freeName(name, (k) => `${name} (${k})`); this.layouts[n] = clone(items); this.wallsOf[n] = this.walls; this.open(n); return n; }
  import(text: string) { const l = importLayout(text), n = this.freeName(l.name); this.layouts[n] = l.items; this.wallsOf[n] = l.walls ?? {}; if (l.images) void this.images.put(l.images); this.open(n); return n; }
  export() { return exportLayout(this.active, this.items, this.walls, Object.fromEntries([...imagesIn(this.walls)].flatMap((id) => { const i = this.images.get(id); return i ? [[id, i]] : []; }))); }
}
export const newId = () => `m-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
