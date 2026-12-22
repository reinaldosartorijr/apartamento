/**
 * Móveis atuais, posicionados a partir do vídeo. Todas as medidas são
 * ESTIMADAS até serem conferidas com trena.
 */
import { typeOf, type TypeId } from './catalog';

export interface Item {
  id: string;
  type: TypeId;
  name?: string;
  /** Centro no piso. */
  x: number; z: number;
  /** Altura da base. */
  y: number;
  /** Graus; 0 = frente para +z (fundo da planta). */
  rot: number;
  w: number; d: number; h: number;
  color: string;
  /** Cor da almofada, quando trocada; sem ela vale a do catálogo. */
  cushion?: string;
  estimated?: boolean;
}

type Extra = Partial<Pick<Item, 'w' | 'd' | 'h' | 'y' | 'color' | 'name'>>;
let n = 0;
const put = (type: TypeId, x: number, z: number, rot: number, e: Extra = {}): Item => {
  const t = typeOf(type);
  return { id: `atual-${++n}`, type, x, z, rot, y: t.y ?? 0, w: t.w, d: t.d, h: t.h, color: t.color, estimated: true, ...e };
};

export const CURRENT_ITEMS: Item[] = [
  // Cozinha e área de serviço
  put('geladeira', 0.37, 3.68, 90),
  put('bancada-pia', 0.275, 2.7, 90),
  put('bancada-cooktop', 0.275, 1.7, 90, { w: 0.8 }),
  // A bancada contorna o shaft, por isso a continuação tem duas peças.
  put('balcao-nicho', 0.37, 1.025, 90, { w: 0.55, d: 0.74, name: 'Continuação da bancada' }),
  put('bancada-tanque', 0.52, 0.38, 90, { w: 0.74, d: 0.44 }),
  put('nicho-microondas', 0.19, 2.9, 90),
  put('armario-basculante', 0.175, 3.66, 90, { name: 'Armário sobre a geladeira' }),
  put('armario-basculante', 0.175, 2.9, 90, { w: 0.75, name: 'Armário sobre o micro-ondas' }),
  put('armario-aereo', 0.175, 1.9, 90, { w: 1.24 }),
  put('lava-seca', 1.13, 0.32, 0),
  put('fruteira', 1.322, 0.855, -90),
  put('bancada-apoio', 1.325, 1.54, -90),
  // Estar e jantar
  put('sofa-chaise', 2.345, 1.11, 90, { w: 1.86 }),
  put('bancada-vazada', 1.74, 2.53, -90, { name: 'Bancada entre cozinha e sala' }),
  put('rack', 3.84, 1.05, -90, { w: 1.35 }),
  put('tv', 3.88, 1.05, -90, { y: 0.5 }),
  put('cortina', 2.2, 0.05, 0, { w: 1.05, name: 'Cortina esquerda' }),
  put('cortina', 3.84, 0.05, 0, { w: 0.35, name: 'Cortina direita' }),
  put('escrivaninha', 3.42, 3.77, 180, { d: 0.55 }),
  put('monitor', 3.42, 3.9, 180, { y: 0.75 }),
  put('cadeira-gamer', 3.42, 3.14, 0),
  // Terraço
  put('mesa-dobravel', 2.0, -0.6, 0),
  put('planta', 3.5, -0.68, 0, { h: 0.45, name: 'Vaso grande' }),
  // Banho
  put('lavatorio', 4.47, 3.84, 180),
  put('espelheira', 4.47, 3.985, 180),
  put('vaso-sanitario', 5.24, 3.74, 180),
  put('box', 5.61, 3.245, 90),
  put('chuveiro', 6.0, 3.5, 180),
  // Dormitório 2
  put('guarda-roupa-portas', 6.255, -0.21, -90, { w: 0.64, d: 0.35, h: 1.8, name: 'Guarda-roupa do canto' }),
  put('armario-aereo', 6.255, 0.445, -90, { w: 0.67, h: 0.38, y: 1.42, name: 'Armário sobre o berço' }),
  put('estante-parede', 6.255, 1.23, -90, { d: 0.35, h: 0.38, y: 1.42, name: 'Estante sobre o berço' }),
  put('berco', 6.09, 0.85, -90),
  put('comoda', 4.405, 1.36, 90, { w: 0.65, d: 0.42, h: 0.8 }),
  put('estante-baixa', 4.345, 0.62, 90, { name: 'Estante vermelha' }),
  put('estante-baixa', 4.325, -0.16, 90, { w: 0.7, d: 0.28, h: 0.8, color: '#dcdcd8', name: 'Estante cinza' }),
  // Dormitório 1
  put('cama-casal', 7.935, 1.13, -90),
  put('criado-mudo', 8.735, 0.22, -90),
  put('criado-mudo', 8.735, 2.04, -90),
  put('guarda-roupa', 7.79, 2.85, 180, { w: 2.25, d: 0.5 }),
  put('tv-parede', 6.61, 1.0, 90, { w: 0.97, h: 0.56, y: 1.25 }),
  put('ventilador-coluna', 6.8, 0.225, 0),
];
