/** Pontos elétricos e hidráulicos lidos das páginas 2 e 3 da planta (metros). */
import type { Rect } from './apartment';

export type PointKind = 'tomada20' | 'tomada10' | 'interruptor' | 'tv' | 'interfone' | 'quadro' | 'luz' | 'chuveiro' | 'exaustor' | 'rede' | 'campainha';
export interface UtilityPoint { kind: PointKind; label: string; x: number; z: number; y: number }

/** Alturas usuais; a planta só informa baixa / média / alta. */
const H = { B: 0.3, M: 1.1, A: 2.1 } as const;
const name = { B: 'baixa', M: 'média', A: 'alta' } as const;
const t20 = (x: number, z: number, h: keyof typeof H, n = 1): UtilityPoint =>
  ({ kind: 'tomada20', label: `${n > 1 ? `${n} tomadas` : 'Tomada'} 127 V 20 A, ${name[h]}`, x, z, y: H[h] });
const t10 = (x: number, z: number, h: keyof typeof H, n = 1): UtilityPoint =>
  ({ kind: 'tomada10', label: `${n > 1 ? `${n} tomadas` : 'Tomada'} 127 V 10 A, ${name[h]}`, x, z, y: H[h] });
const sw = (x: number, z: number, n = 1): UtilityPoint =>
  ({ kind: 'interruptor', label: n > 1 ? `Interruptor (${n}x)` : 'Interruptor', x, z, y: 1.1 });

export const POINTS: UtilityPoint[] = [
  t20(0.31, 0.63, 'M', 2), t20(0, 1.56, 'A'), t20(0, 2.21, 'M', 2), t20(0, 2.39, 'B'), t20(0, 2.74, 'A'), t20(0, 3.73, 'M'), t20(1.5, 0.74, 'M'),
  t10(1.645, 1.82, 'B'), t10(4.045, 0.7, 'B', 2), t10(3.94, 0, 'B'), t10(4.045, 3.4, 'B'), t10(2.96, 4.05, 'B'),
  t10(4.64, -0.55, 'B'), t10(6.15, -0.55, 'B'), t10(6.13, 1.7, 'A'),
  t10(6.575, 1.26, 'A', 2), t10(8.62, 0, 'B'), t10(8.925, 2.2, 'B'),
  t20(4.185, 3.84, 'M'),
  sw(3.78, 0), sw(1.5, 1.82, 2), sw(2.71, 4.05, 3), sw(4.28, 1.79), sw(5.74, 1.7), sw(5.99, 1.79), sw(4.185, 3.64),
  { kind: 'tv', label: 'TV / telefonia, baixo', x: 4.045, z: 1.07, y: 0.3 },
  { kind: 'tv', label: 'TV, alto', x: 6.35, z: 1.7, y: 2.1 },
  { kind: 'tv', label: 'TV, alto', x: 6.575, z: 0.88, y: 2.1 },
  { kind: 'interfone', label: 'Interfone', x: 1.5, z: 1.09, y: 1.4 },
  { kind: 'quadro', label: 'Quadro de luz', x: 1.3, z: 4.05, y: 1.6 },
  { kind: 'campainha', label: 'Campainha', x: 2.72, z: 4.05, y: 2.2 },
  { kind: 'rede', label: 'Ponto para informática (teto)', x: 5.36, z: 2.28, y: 2.45 },
  { kind: 'exaustor', label: 'Exaustor', x: 5.22, z: 2.99, y: 2.2 },
  { kind: 'chuveiro', label: 'Chuveiro 220 V', x: 6.0, z: 3.7, y: 2.1 },
];

export interface CeilingLight { room: string; x: number; z: number; label: string }
/** Pontos de luz no teto: únicos locais aceitos para ventilador de teto. */
export const CEILING_LIGHTS: CeilingLight[] = [
  { room: 'cozinha', label: 'Área de serviço', x: 0.91, z: 1.03 },
  { room: 'cozinha', label: 'Cozinha', x: 0.91, z: 3.12 },
  { room: 'estar', label: 'Estar', x: 2.85, z: 1.03 },
  { room: 'estar', label: 'Jantar', x: 2.85, z: 3.12 },
  { room: 'terraco', label: 'Terraço', x: 2.85, z: -0.56 },
  { room: 'circulacao', label: 'Circulação', x: 4.84, z: 2.25 },
  { room: 'dorm2', label: 'Dormitório 2', x: 5.31, z: 0.57 },
  { room: 'dorm1', label: 'Dormitório 1', x: 7.75, z: 1.27 },
  { room: 'banho', label: 'Banho (forro)', x: 4.89, z: 3.41 },
];

/** Piso e laje com tubulação embutida: NÃO PERFURAR. */
export const NO_DRILL_FLOOR: Rect[] = [
  { x0: 0.21, z0: 0.5, x1: 1.5, z1: 1.5 },
  { x0: 1.645, z0: 1.0, x1: 4.045, z1: 2.7 },
  { x0: 4.045, z0: 1.79, x1: 5.64, z1: 2.7 },
];

export interface Pipe { label: string; color: number; path: [number, number][] }
/** Trajetos em projeção no piso. */
export const PIPES: Pipe[] = [
  { label: 'Água fria', color: 0x3b1fff, path: [[0.19, 0.6], [4.93, 3.05], [5.6, 3.66]] },
  { label: 'Esgoto cozinha', color: 0x0a9a0a, path: [[0.07, 0.6], [0.07, 2.72]] },
  { label: 'Esgoto banho', color: 0x0a9a0a, path: [[4.55, 3.85], [5.44, 3.18], [6.0, 3.25], [5.98, 3.7]] },
  { label: 'Gás', color: 0xff8800, path: [[0.08, 0.07], [0.36, 0.2], [0.36, 0.75], [0.1, 0.75]] },
];
