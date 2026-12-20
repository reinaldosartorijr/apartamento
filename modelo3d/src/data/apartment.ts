/**
 * Geometria do apartamento, em metros, extraída da planta vetorial
 * (Torre 2, final 10). Origem: canto interno da área de serviço.
 * x cresce para a direita da planta, z cresce para baixo, y para cima.
 * A fachada (terraço e janelas) aponta para -z.
 */

/** Pé-direito. ESTIMADO: a planta não traz a cota. Corrija aqui ao medir. */
export const CEILING = 2.5;
/** Altura do forro rebaixado do banho e da passagem para o dormitório 1 (corte da pág. 6). */
export const BATH_CEILING = CEILING - 0.26;
/** Altura da face inferior das sancas (corte da pág. 5). */
export const SOFFIT = CEILING - 0.17;

export type WallKind = 'estrutural' | 'gesso' | 'acustica' | 'shaft';
export interface Rect { x0: number; z0: number; x1: number; z1: number }
export interface Box extends Rect { y0: number; y1: number }

/** Aberturas da fachada que o cenário de conforto controla em conjunto. */
export type OpeningGroup = 'quartos' | 'cozinha' | 'terraco';
export const OPENING_GROUPS: OpeningGroup[] = ['quartos', 'cozinha', 'terraco'];

export interface Opening {
  id: string;
  label: string;
  kind: 'porta' | 'janela' | 'porta-vidro';
  /** Início e fim ao longo do eixo da parede. */
  a: number; b: number;
  y0: number; y1: number;
  /** Portas: lado da dobradiça e para que lado da parede (+1/-1 no eixo normal) a folha abre. */
  hinge?: 'a' | 'b';
  swing?: 1 | -1;
  startsOpen?: boolean;
  /** Persiana de enrolar integrada à esquadria (vista no vídeo). */
  shutter?: boolean;
  /** Veneziana fixa de ventilação no topo. */
  grille?: boolean;
  /** Grupo no cenário; só janelas e porta do terraço têm. */
  group?: OpeningGroup;
}

export interface Wall extends Rect {
  id: string;
  kind: WallKind;
  /** Direção do comprimento. */
  axis: 'x' | 'z';
  openings?: Opening[];
}

export const WALLS: Wall[] = [
  { id: 'divisa-esquerda', kind: 'estrutural', axis: 'z', x0: -0.14, z0: -0.14, x1: 0, z1: 4.19 },
  { id: 'fachada-as', kind: 'estrutural', axis: 'x', x0: 0, z0: -0.14, x1: 1.5, z1: 0,
    openings: [{ id: 'janela-as', label: 'Janela da área de serviço', kind: 'janela', a: 0.4, b: 1.3, y0: 1.1, y1: 2.2, grille: true, group: 'cozinha' }] },
  { id: 'fachada-estar', kind: 'estrutural', axis: 'x', x0: 1.645, z0: -0.14, x1: 4.045, z1: 0,
    openings: [{ id: 'porta-terraco', label: 'Porta do terraço', kind: 'porta-vidro', a: 2.045, b: 3.645, y0: 0.08, y1: 2.15, startsOpen: true, group: 'terraco' }] },
  { id: 'terraco-esquerda', kind: 'estrutural', axis: 'z', x0: 1.5, z0: -1.09, x1: 1.645, z1: 0 },
  { id: 'divisoria-cozinha', kind: 'estrutural', axis: 'z', x0: 1.5, z0: 0, x1: 1.645, z1: 1.99 },
  { id: 'terraco-direita', kind: 'estrutural', axis: 'z', x0: 4.045, z0: -1.09, x1: 4.185, z1: -0.55 },
  { id: 'estar-dorm2', kind: 'estrutural', axis: 'z', x0: 4.045, z0: -0.55, x1: 4.185, z1: 1.79 },
  { id: 'fachada-dorm2', kind: 'estrutural', axis: 'x', x0: 4.185, z0: -0.69, x1: 6.435, z1: -0.55,
    openings: [{ id: 'janela-dorm2', label: 'Janela do dormitório 2', kind: 'janela', a: 4.88, b: 6.09, y0: 1.0, y1: 2.2, shutter: true, group: 'quartos' }] },
  { id: 'dorm2-dorm1', kind: 'estrutural', axis: 'z', x0: 6.435, z0: -0.69, x1: 6.575, z1: 1.79 },
  { id: 'fachada-dorm1', kind: 'estrutural', axis: 'x', x0: 6.575, z0: -0.14, x1: 8.925, z1: 0,
    openings: [{ id: 'janela-dorm1', label: 'Janela do dormitório 1', kind: 'janela', a: 7.125, b: 8.33, y0: 1.0, y1: 2.2, shutter: true, group: 'quartos' }] },
  { id: 'divisa-direita', kind: 'acustica', axis: 'z', x0: 8.925, z0: -0.14, x1: 9.065, z1: 2.84 },
  { id: 'divisa-direita-fim', kind: 'estrutural', axis: 'z', x0: 8.925, z0: 2.84, x1: 9.065, z1: 3.24 },
  { id: 'dorm1-fundo', kind: 'estrutural', axis: 'x', x0: 6.575, z0: 3.1, x1: 8.925, z1: 3.24 },
  { id: 'banho-direita', kind: 'estrutural', axis: 'z', x0: 6.435, z0: 2.7, x1: 6.575, z1: 4.19 },
  { id: 'entrada', kind: 'estrutural', axis: 'x', x0: 0, z0: 4.05, x1: 6.435, z1: 4.19,
    openings: [{ id: 'porta-entrada', label: 'Porta de entrada', kind: 'porta', a: 1.695, b: 2.6, y0: 0, y1: 2.1, hinge: 'a', swing: -1, startsOpen: false }] },
  { id: 'jantar-banho', kind: 'estrutural', axis: 'z', x0: 4.045, z0: 2.7, x1: 4.185, z1: 4.05 },
  { id: 'dorm2-circulacao', kind: 'gesso', axis: 'x', x0: 4.185, z0: 1.7, x1: 6.435, z1: 1.79,
    openings: [{ id: 'porta-dorm2', label: 'Porta do dormitório 2', kind: 'porta', a: 4.785, b: 5.595, y0: 0, y1: 2.1, hinge: 'a', swing: -1, startsOpen: true }] },
  { id: 'banho-circulacao', kind: 'gesso', axis: 'x', x0: 4.185, z0: 2.7, x1: 6.435, z1: 2.79,
    openings: [{ id: 'porta-banho', label: 'Porta do banho', kind: 'porta', a: 4.235, b: 4.945, y0: 0, y1: 2.1, hinge: 'a', swing: 1, startsOpen: true }] },
  { id: 'entrada-dorm1', kind: 'gesso', axis: 'z', x0: 5.64, z0: 1.79, x1: 5.73, z1: 2.7,
    openings: [{ id: 'porta-dorm1', label: 'Porta do dormitório 1', kind: 'porta', a: 1.845, b: 2.65, y0: 0, y1: 2.1, hinge: 'b', swing: 1, startsOpen: true }] },
  { id: 'shaft-as', kind: 'shaft', axis: 'z', x0: 0, z0: 0, x1: 0.3, z1: 0.75 },
  { id: 'shaft-banho', kind: 'shaft', axis: 'x', x0: 5.59, z0: 3.7, x1: 6.435, z1: 4.05 },
  { id: 'shaft-terraco', kind: 'shaft', axis: 'x', x0: 3.7, z0: -0.39, x1: 4.045, z1: -0.14 },
];

/** Mureta do terraço: base de alvenaria com guarda-corpo metálico. */
export const PARAPET = { x0: 1.645, z0: -1.09, x1: 4.045, z1: -0.91, curb: 0.16, rail: 1.1 };

export type Finish = 'madeira' | 'clara';
export interface Room {
  id: string;
  label: string;
  /** Área livre (face a face). */
  rect: Rect;
  /** Cotas impressas na planta: largura (x) e profundidade (z). */
  nominal: { w: number; d: number };
  /** Todo o piso do apartamento é cerâmico; `finish` é só a aparência. */
  floor: { material: 'ceramica'; finish: Finish };
  /** Ponto livre usado como referência (rótulo e teste de circulação). */
  spot: { x: number; z: number };
  ceiling?: number;
}

const wood = { material: 'ceramica', finish: 'madeira' } as const;
const light = { material: 'ceramica', finish: 'clara' } as const;

export const ROOMS: Room[] = [
  { id: 'cozinha', label: 'Cozinha / A.S.', rect: { x0: 0, z0: 0, x1: 1.5, z1: 4.05 }, nominal: { w: 1.5, d: 4.05 }, floor: light, spot: { x: 0.95, z: 2.7 } },
  { id: 'estar', label: 'Estar / Jantar', rect: { x0: 1.645, z0: 0, x1: 4.045, z1: 4.05 }, nominal: { w: 2.4, d: 4.05 }, floor: wood, spot: { x: 3.05, z: 1.6 } },
  { id: 'terraco', label: 'Terraço', rect: { x0: 1.645, z0: -0.91, x1: 4.045, z1: -0.14 }, nominal: { w: 2.37, d: 0.77 }, floor: light, spot: { x: 2.9, z: -0.5 } },
  { id: 'circulacao', label: 'Circulação', rect: { x0: 4.045, z0: 1.79, x1: 6.575, z1: 2.7 }, nominal: { w: 2.53, d: 0.91 }, floor: wood, spot: { x: 4.8, z: 2.25 } },
  { id: 'dorm2', label: 'Dormitório 2', rect: { x0: 4.185, z0: -0.55, x1: 6.435, z1: 1.7 }, nominal: { w: 2.25, d: 2.25 }, floor: wood, spot: { x: 5.15, z: 0.5 } },
  { id: 'dorm1', label: 'Dormitório 1', rect: { x0: 6.575, z0: 0, x1: 8.925, z1: 3.1 }, nominal: { w: 2.35, d: 3.1 }, floor: wood, spot: { x: 7.4, z: 2.2 } },
  { id: 'banho', label: 'Banho', rect: { x0: 4.185, z0: 2.79, x1: 6.435, z1: 4.05 }, nominal: { w: 2.23, d: 1.23 }, floor: light, spot: { x: 5.1, z: 3.15 }, ceiling: BATH_CEILING },
];

/** Forros e sancas rebaixados (não perfurar). */
export const SOFFITS: (Box & { id: string })[] = [
  { id: 'sanca-cozinha', x0: 0, z0: 0.75, x1: 0.21, z1: 2.69, y0: SOFFIT, y1: CEILING },
  { id: 'sanca-dorm2', x0: 6.235, z0: -0.55, x1: 6.435, z1: 1.7, y0: SOFFIT, y1: CEILING },
  { id: 'forro-banho', x0: 4.185, z0: 2.79, x1: 6.435, z1: 4.05, y0: BATH_CEILING, y1: CEILING },
  { id: 'forro-passagem', x0: 5.73, z0: 1.79, x1: 6.575, z1: 2.7, y0: BATH_CEILING, y1: CEILING },
];

/** Laje superior, dividida em retângulos (inclui a do terraço). */
export const SLABS: Rect[] = [
  { x0: -0.14, z0: -0.14, x1: 4.185, z1: 4.19 },
  { x0: 1.5, z0: -1.09, x1: 4.185, z1: -0.14 },
  { x0: 4.185, z0: -0.69, x1: 6.575, z1: 4.19 },
  { x0: 6.575, z0: -0.14, x1: 9.065, z1: 3.24 },
];

export interface Cladding { wall: string; texture: 'azulejo' | 'papel' | 'tinta-terraco'; axis: 'x' | 'z'; at: number; normal: 1 | -1; a: number; b: number; y0: number; y1: number }
const bathTop = BATH_CEILING;
/** Revestimentos aplicados sobre as paredes. `axis` é a direção do comprimento; `at` é a posição da face. */
export const CLADDINGS: Cladding[] = [
  { wall: 'terraco-esquerda', texture: 'tinta-terraco', axis: 'z', at: 1.645, normal: 1, a: -1.09, b: -0.14, y0: 0, y1: CEILING },
  { wall: 'terraco-direita', texture: 'tinta-terraco', axis: 'z', at: 4.045, normal: -1, a: -1.09, b: -0.55, y0: 0, y1: CEILING },
  { wall: 'divisa-esquerda', texture: 'azulejo', axis: 'z', at: 0, normal: 1, a: 0.75, b: 3.3, y0: 0, y1: 1.5 },
  { wall: 'shaft-as', texture: 'azulejo', axis: 'z', at: 0.3, normal: 1, a: 0, b: 0.75, y0: 0, y1: 1.5 },
  { wall: 'shaft-as', texture: 'azulejo', axis: 'x', at: 0.75, normal: 1, a: 0, b: 0.3, y0: 0, y1: 1.5 },
  { wall: 'divisoria-cozinha', texture: 'papel', axis: 'z', at: 1.5, normal: -1, a: 0, b: 1.99, y0: 1.1, y1: CEILING },
  { wall: 'jantar-banho', texture: 'azulejo', axis: 'z', at: 4.185, normal: 1, a: 2.79, b: 4.05, y0: 0, y1: bathTop },
  { wall: 'entrada', texture: 'azulejo', axis: 'x', at: 4.05, normal: -1, a: 4.185, b: 5.59, y0: 0, y1: bathTop },
  { wall: 'shaft-banho', texture: 'azulejo', axis: 'z', at: 5.59, normal: -1, a: 3.7, b: 4.05, y0: 0, y1: bathTop },
  { wall: 'shaft-banho', texture: 'azulejo', axis: 'x', at: 3.7, normal: -1, a: 5.59, b: 6.435, y0: 0, y1: bathTop },
  { wall: 'banho-direita', texture: 'azulejo', axis: 'z', at: 6.435, normal: -1, a: 2.79, b: 3.7, y0: 0, y1: bathTop },
  { wall: 'banho-circulacao', texture: 'azulejo', axis: 'x', at: 2.79, normal: 1, a: 4.99, b: 6.435, y0: 0, y1: bathTop },
];

/** Divide a parede em blocos maciços, descontando os vãos. */
export function wallBoxes(w: Wall, height = CEILING): Box[] {
  const alongX = w.axis === 'x';
  const start = alongX ? w.x0 : w.z0;
  const end = alongX ? w.x1 : w.z1;
  const make = (a: number, b: number, y0: number, y1: number): Box =>
    alongX ? { x0: a, x1: b, z0: w.z0, z1: w.z1, y0, y1 } : { x0: w.x0, x1: w.x1, z0: a, z1: b, y0, y1 };
  const out: Box[] = [];
  let cursor = start;
  for (const o of [...(w.openings ?? [])].sort((p, q) => p.a - q.a)) {
    if (o.a > cursor) out.push(make(cursor, o.a, 0, height));
    if (o.y0 > 0) out.push(make(o.a, o.b, 0, Math.min(o.y0, height)));
    if (o.y1 < height) out.push(make(o.a, o.b, o.y1, height));
    cursor = o.b;
  }
  if (cursor < end) out.push(make(cursor, end, 0, height));
  return out;
}

export const roomAt = (x: number, z: number): Room | undefined =>
  ROOMS.find((r) => x >= r.rect.x0 && x <= r.rect.x1 && z >= r.rect.z0 && z <= r.rect.z1);

/** Porção da porta de vidro que abre (a folha corre para a esquerda, como no vídeo). */
export const slidingPassage = (o: Opening) => ({ a: (o.a + o.b) / 2, b: o.b });
