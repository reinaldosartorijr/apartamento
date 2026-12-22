/** Imagens de papel de parede. Ficam no IndexedDB, porque o localStorage não comporta, com cópia em memória. */
export interface WallImage { name: string; w: number; h: number; data: string }

const DB = 'apartamento-3d', TABLE = 'imagens', MAX = 1600;
const rid = () => `img-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;

/** Só aceita imagem embutida: um endereço externo faria o modelo acessar a internet. */
export function readImages(raw: unknown): Record<string, WallImage> {
  const out: Record<string, WallImage> = {}; if (!raw || typeof raw !== 'object') return out;
  const side = (v: unknown): v is number => typeof v === 'number' && v >= 1 && v <= 8192;
  for (const [id, v] of Object.entries(raw as Record<string, any>))
    if (/^img-[\w-]{1,56}$/.test(id) && v && side(v.w) && side(v.h) && typeof v.data === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v.data))
      out[id] = { name: typeof v.name === 'string' ? v.name.slice(0, 80) : 'Imagem', w: v.w, h: v.h, data: v.data };
  return out;
}

export class Images {
  /** Falso se o navegador recusar a gravação: as imagens valem só até fechar a página. */
  persistent = true;
  private map = new Map<string, WallImage>();
  private listeners = new Set<() => void>();
  private db: Promise<IDBDatabase> | null = null;

  on(f: () => void) { this.listeners.add(f); }
  private emit() { for (const f of this.listeners) f(); }
  get(id?: string) { return id ? this.map.get(id) : undefined; }
  get all() { return [...this.map]; }

  private open() {
    return (this.db ??= new Promise((ok, no) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(TABLE);
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('bloqueado'));
    }));
  }
  private async run(mode: IDBTransactionMode, f: (s: IDBObjectStore) => void) {
    try {
      const t = (await this.open()).transaction(TABLE, mode); f(t.objectStore(TABLE));
      await new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); });
    } catch { this.persistent = false; }
  }
  /** Lê as imagens gravadas; chamado uma vez, na abertura. */
  async load() {
    const got: Record<string, unknown> = {};
    await this.run('readonly', (s) => { const r = s.openCursor(); r.onsuccess = () => { const c = r.result; if (c) { got[String(c.key)] = c.value; c.continue(); } }; });
    for (const [id, v] of Object.entries(readImages(got))) if (!this.map.has(id)) this.map.set(id, v);
    this.emit();
  }
  /** Guarda imagens vindas de um arquivo de layout; as que já existem ficam como estão. */
  async put(list: Record<string, WallImage>) {
    const fresh = Object.entries(list).filter(([id]) => !this.map.has(id)); if (!fresh.length) return;
    for (const [id, v] of fresh) this.map.set(id, v);
    this.emit(); await this.run('readwrite', (s) => { for (const [id, v] of fresh) s.put(v, id); });
  }
  async remove(id: string) { this.map.delete(id); this.emit(); await this.run('readwrite', (s) => { s.delete(id); }); }
  /** Reduz a imagem enviada e guarda uma cópia; o arquivo original não é alterado. */
  async upload(file: File): Promise<string> {
    const url = URL.createObjectURL(file), img = new Image();
    try {
      img.src = url; await img.decode();
      if (!img.naturalWidth || !img.naturalHeight) throw new Error();
    } catch { throw new Error('O navegador não conseguiu abrir essa imagem. Use JPG, PNG ou WebP.'); } finally { URL.revokeObjectURL(url); }
    const k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const id = rid(); await this.put({ [id]: { name: file.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'Imagem', w: c.width, h: c.height, data: c.toDataURL('image/jpeg', 0.88) } });
    return id;
  }
}
