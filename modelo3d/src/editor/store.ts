/** Estado dos layouts, com desfazer/refazer e gravação automática no navegador. */
import { CURRENT_ITEMS, type Item } from '../data/currentLayout';
import { exportLayout, importLayout } from './layoutFile';

export const BASE = 'Atual';
const KEY = 'apartamento-3d:layouts';
const clone = (i: Item[]): Item[] => i.map((x) => ({ ...x }));

export class Store {
  items: Item[] = clone(CURRENT_ITEMS);
  active = BASE;
  selected: string | null = null;
  /** Falso se o navegador recusar a gravação. */
  persistent = true;
  private layouts: Record<string, Item[]> = { [BASE]: this.items };
  private past: Item[][] = [];
  private future: Item[][] = [];
  private listeners = new Set<() => void>();

  constructor() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (raw?.layouts) {
        const ok: Record<string, Item[]> = {};
        for (const [name, items] of Object.entries(raw.layouts)) { try { ok[name] = importLayout(exportLayout(name, items as Item[])).items; } catch { /* ignora layout corrompido */ } }
        if (!ok[BASE]) ok[BASE] = clone(CURRENT_ITEMS);
        this.layouts = ok; this.active = ok[raw.active] ? raw.active : BASE; this.items = ok[this.active];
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
    this.layouts[this.active] = this.items;
    try { localStorage.setItem(KEY, JSON.stringify({ active: this.active, layouts: this.layouts })); this.persistent = true; } catch { this.persistent = false; }
    if (this.selected && !this.current) this.selected = null;
    this.emit();
  }
  /** Substitui a lista de itens, registrando o passo para desfazer. */
  commit(items: Item[]) { this.past.push(this.items); if (this.past.length > 100) this.past.shift(); this.future = []; this.items = items; this.save(); }
  patch(id: string, p: Partial<Item>) { this.commit(this.items.map((i) => (i.id === id ? { ...i, ...p } : i))); }
  add(i: Item) { this.selected = i.id; this.commit([...this.items, i]); }
  remove(id: string) { this.commit(this.items.filter((i) => i.id !== id)); }
  undo() { const p = this.past.pop(); if (p) { this.future.push(this.items); this.items = p; this.save(); } }
  redo() { const f = this.future.pop(); if (f) { this.past.push(this.items); this.items = f; this.save(); } }
  select(id: string | null) { if (this.selected !== id) { this.selected = id; this.emit(); } }

  private open(name: string) { this.active = name; this.items = this.layouts[name]; this.past = []; this.future = []; this.selected = null; this.save(); }
  switchTo(name: string) { if (this.layouts[name]) this.open(name); }
  freeName(base: string) { let n = base, k = 2; while (this.layouts[n]) n = `${base} ${k++}`; return n; }
  saveAs(name: string) { const n = this.freeName(name.trim().slice(0, 60) || 'Ideia'); this.layouts[n] = clone(this.items); this.open(n); return n; }
  deleteActive() { if (this.active === BASE) return; delete this.layouts[this.active]; this.open(BASE); }
  /** Volta aos móveis originais; pode ser desfeito. */
  restore() { this.commit(clone(CURRENT_ITEMS)); }
  /** Abre uma ideia pronta como layout novo; o original não muda. */
  addIdea(name: string, items: Item[]) { const n = this.freeName(name); this.layouts[n] = clone(items); this.open(n); return n; }
  import(text: string) { const l = importLayout(text), n = this.freeName(l.name); this.layouts[n] = l.items; this.open(n); return n; }
  export() { return exportLayout(this.active, this.items); }
}
export const newId = () => `m-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
