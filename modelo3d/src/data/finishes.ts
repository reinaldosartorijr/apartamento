/** Acabamentos de parede: pintura, papel, painéis e revestimentos. Só aparência: não entram na análise de conforto. */

export type FinishGroup = 'Pintura e papel' | 'Shiplap' | 'Ripado e lambri' | 'Boiserie' | 'Tijolo, pedra e cimento';
export interface FinishType {
  label: string;
  group: FinishGroup;
  color: string;
  /** Medida ajustável, em metros. No papel é a largura de uma repetição da imagem. */
  size?: { label: string; value: number; min: number; max: number };
  /** Painel com espessura: ganha um arremate quando cobre só a parte de baixo. */
  panel?: boolean;
  image?: boolean;
}

const board = (label: string, value: number, min: number, max: number) => ({ label, value, min, max });
/** Os ids são gravados nos layouts: não renomear nem remover. */
export const FINISHES = {
  pintura: { label: 'Pintura', group: 'Pintura e papel', color: '#a9b8a2' },
  papel: { label: 'Papel de parede', group: 'Pintura e papel', color: '#ffffff', size: board('Largura da repetição', 0.53, 0.05, 4), image: true },
  shiplap: { label: 'Shiplap horizontal', group: 'Shiplap', color: '#f1efe9', size: board('Largura da tábua', 0.14, 0.06, 0.3), panel: true },
  'shiplap-vertical': { label: 'Shiplap vertical', group: 'Shiplap', color: '#f1efe9', size: board('Largura da tábua', 0.14, 0.06, 0.3), panel: true },
  'shiplap-v': { label: 'Shiplap com friso em V', group: 'Shiplap', color: '#f1efe9', size: board('Largura da tábua', 0.14, 0.06, 0.3), panel: true },
  ripado: { label: 'Ripado', group: 'Ripado e lambri', color: '#b98a5a', size: board('Ripa e vão', 0.045, 0.02, 0.12), panel: true },
  lambri: { label: 'Lambri', group: 'Ripado e lambri', color: '#f1efe9', size: board('Largura da régua', 0.08, 0.04, 0.2), panel: true },
  'ripa-sarrafo': { label: 'Ripa e sarrafo', group: 'Ripado e lambri', color: '#e9e6dd', size: board('Distância entre ripas', 0.4, 0.2, 1), panel: true },
  boiserie: { label: 'Boiserie', group: 'Boiserie', color: '#e6e3da', size: board('Largura da moldura', 0.65, 0.3, 1.5), panel: true },
  tijolo: { label: 'Tijolo aparente', group: 'Tijolo, pedra e cimento', color: '#a4583c' },
  tijolinho: { label: 'Tijolinho branco', group: 'Tijolo, pedra e cimento', color: '#f0eeea' },
  pedra: { label: 'Pedra em filetes', group: 'Tijolo, pedra e cimento', color: '#a79c8c' },
  cimento: { label: 'Cimento queimado', group: 'Tijolo, pedra e cimento', color: '#a5a4a0' },
} satisfies Record<string, FinishType>;
export type FinishId = keyof typeof FINISHES;
export const finishOf = (id: FinishId): FinishType => FINISHES[id];

/** Cores prontas para pintura e painéis. */
export const PAINTS: [name: string, color: string][] = [
  ['Branco', '#f7f5f0'], ['Off-white', '#ece5d8'], ['Areia', '#d9c8ae'], ['Cinza claro', '#c9cac7'], ['Grafite', '#4a4d50'], ['Verde sálvia', '#a9b8a2'],
  ['Verde floresta', '#3f5a49'], ['Azul névoa', '#aebfca'], ['Azul petróleo', '#24505c'], ['Terracota', '#bf6f4e'], ['Rosa seco', '#d3aaa0'], ['Mostarda', '#c99a3d'],
];

export interface Finish {
  type: FinishId;
  color?: string;
  size?: number;
  /** Imagem enviada (id em `Images`); sem ela, o papel usa a estampa de folhas do modelo. */
  image?: string;
  /** `mural`: uma imagem cobre toda a área. Sem o campo, a imagem se repete. */
  fit?: 'mural';
}
/** Sem `split`, `high` vale para a face toda. Parte ausente mantém o acabamento original. */
export interface FaceFinish { split?: number; low?: Finish; high?: Finish }
export type Walls = Record<string, FaceFinish>;
export type Part = 'low' | 'high';

export const SPLIT = { value: 1.1, min: 0.2, max: 2.2 };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const within = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

function readFinish(v: unknown): Finish | undefined {
  if (!isObj(v) || typeof v.type !== 'string' || !Object.hasOwn(FINISHES, v.type)) return;
  const type = v.type as FinishId, t = finishOf(type);
  return {
    type,
    ...(typeof v.color === 'string' && /^#[0-9a-f]{6}$/i.test(v.color) ? { color: v.color } : {}),
    ...(t.size && within(v.size, t.size.min, t.size.max) ? { size: v.size } : {}),
    ...(t.image && typeof v.image === 'string' && /^[\w-]{1,60}$/.test(v.image) ? { image: v.image } : {}),
    ...(t.image && v.fit === 'mural' ? { fit: 'mural' as const } : {}),
  };
}
/** Copia só campos conhecidos. O que for inválido é descartado, sem recusar o resto do layout. */
export function readWalls(raw: unknown, known: (id: string) => boolean): Walls {
  const out: Walls = {}; if (!isObj(raw)) return out;
  for (const [id, v] of Object.entries(raw)) {
    if (!known(id) || !isObj(v)) continue;
    const split = within(v.split, SPLIT.min, SPLIT.max) ? v.split : undefined, high = readFinish(v.high), low = split ? readFinish(v.low) : undefined;
    if (high || low) out[id] = { ...(split ? { split } : {}), ...(low ? { low } : {}), ...(high ? { high } : {}) };
  }
  return out;
}
export const imagesIn = (w: Walls) => new Set(Object.values(w).flatMap((f) => [f.low?.image, f.high?.image]).filter((x): x is string => !!x));
