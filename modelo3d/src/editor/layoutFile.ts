import { CATALOG, typeOf } from '../data/catalog';
import type { Item } from '../data/currentLayout';
import { readWalls, type Walls } from '../data/finishes';
import { isFace } from './faces';
import { readImages, type WallImage } from './images';

export const exportLayout = (name: string, items: Item[], walls: Walls = {}, images: Record<string, WallImage> = {}) =>
  JSON.stringify({ app: 'apartamento-3d', version: 1, name, items, ...(Object.keys(walls).length ? { walls } : {}), ...(Object.keys(images).length ? { images } : {}) }, null, 2);

const num = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/** Lê um arquivo de layout, recusando dados inválidos. */
export function importLayout(text: string): { name: string; items: Item[]; walls?: Walls; images?: Record<string, WallImage> } {
  let raw: any;
  try { raw = JSON.parse(text); } catch { throw new Error('O arquivo não é um JSON válido.'); }
  if (raw?.app !== 'apartamento-3d' || !Array.isArray(raw.items)) throw new Error('O arquivo não é um layout deste apartamento.');
  const ids = new Set<string>();
  const items = raw.items.map((i: any, k: number): Item => {
    if (!i || typeof i.type !== 'string' || !Object.hasOwn(CATALOG, i.type)) throw new Error(`Item ${k + 1}: tipo desconhecido.`);
    if (![i.x, i.z].every((v) => num(v, -50, 50)) || !num(i.y, 0, 5) || !num(i.rot, -3600, 3600) || ![i.w, i.d, i.h].every((v) => num(v, 0.005, 10)))
      throw new Error(`Item ${k + 1}: medidas inválidas.`);
    let id = typeof i.id === 'string' ? i.id : `importado-${k}`;
    while (ids.has(id)) id += '-2';
    ids.add(id);
    return {
      id, type: i.type, x: i.x, z: i.z, y: i.y, rot: i.rot, w: i.w, d: i.d, h: i.h,
      color: /^#[0-9a-f]{6}$/i.test(i.color) ? i.color : typeOf(i.type).color,
      ...(typeOf(i.type).cushion && /^#[0-9a-f]{6}$/i.test(i.cushion) ? { cushion: i.cushion } : {}),
      ...(typeof i.name === 'string' ? { name: i.name.slice(0, 80) } : {}),
      ...(i.estimated ? { estimated: true } : {}),
    };
  });
  const walls = readWalls(raw.walls, isFace), images = readImages(raw.images);
  return { ...(Object.keys(walls).length ? { walls } : {}), ...(Object.keys(images).length ? { images } : {}), name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 60) : 'Importado', items };
}
