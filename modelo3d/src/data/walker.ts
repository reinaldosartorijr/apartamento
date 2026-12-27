/** Altura da pessoa em pé e perspectiva da caminhada. Medidas em metros. */
export const WALKER = {
  min: 0.9,
  max: 2.1,
  eyesBelow: 0.12,
  defaultEye: 1.65,
} as const;

export const HEIGHT_KEY = 'apartamento-3d:altura';

export type StatureRead = { ok: true; stature: number | null } | { ok: false };

const meters = (n: number) => Math.round(n * 1000) / 1000;
const inRange = (n: number) => n >= WALKER.min - 1e-9 && n <= WALKER.max + 1e-9;

/** Lê o texto do campo. Vazio deixa a altura ausente. Acima de 3, o número é lido em centímetros. */
export function readStature(text: string): StatureRead {
  const t = text.trim().replace(',', '.');
  if (!t) return { ok: true, stature: null };
  if (!/^\d+(\.\d+)?$/.test(t)) return { ok: false };
  const n = Number(t);
  // Acima de 3 a pessoa digitou centímetros: 170 vira 1,70 m.
  const stature = n > 3 ? n / 100 : n;
  if (!inRange(stature)) return { ok: false };
  return { ok: true, stature: meters(stature) };
}

/** Altura dos olhos: padrão sem valor; senão a altura informada menos 12 cm. */
export function eyeHeight(stature: number | null): number {
  return stature == null ? WALKER.defaultEye : meters(stature - WALKER.eyesBelow);
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function loadStature(store: Pick<Storage, 'getItem'>): number | null {
  try {
    const raw = store.getItem(HEIGHT_KEY);
    if (raw == null) return null;
    const read = readStature(raw);
    return read.ok ? read.stature : null;
  } catch { return null; }
}

export function saveStature(store: Store, stature: number | null) {
  try {
    if (stature == null) store.removeItem(HEIGHT_KEY);
    else store.setItem(HEIGHT_KEY, String(stature));
  } catch { /* segue sem gravar */ }
}
