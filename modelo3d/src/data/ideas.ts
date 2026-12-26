/**
 * Ideia pronta "Mais fresco": os móveis atuais mais equipamentos do catálogo, e um plano de janelas e persianas.
 * Escolhidos comparando dezenas de combinações na análise de conforto (21/12, dia típico, vento fraco de frente).
 * Média do dia nos cômodos, ponderada pela área e sem o terraço: 27,7 °C com tudo como está, 23,6 °C com esta ideia.
 * Do que mais esfria para o que menos: climatizadores, ventiladores de teto em todos os pontos de luz que aceitam,
 * janelas só à noite com as persianas descidas das 5h às 18h, e o blackout na porta do terraço.
 * Tudo é ESTIMADO como o resto da análise; os climatizadores pesam mais e também deixam o ar mais úmido.
 */
import { typeOf, type TypeId } from './catalog';
import { eachOpening, type Scenario } from './climate';
import { roomAt } from './apartment';
import { CURRENT_ITEMS, type Item } from './currentLayout';

type Extra = Partial<Pick<Item, 'w' | 'd' | 'h' | 'y' | 'color' | 'name'>>;
const maker = (prefix: string) => { let n = 0; return (type: TypeId, x: number, z: number, rot: number, e: Extra = {}): Item => {
  const t = typeOf(type);
  return { id: `${prefix}-${++n}`, type, x, z, rot, y: t.y ?? 0, w: t.w, d: t.d, h: t.h, color: t.color, ...e };
}; };
const put = maker('fresco');

/** Ventilador compacto em cada ponto de luz, menos o do banho: o forro rebaixado deixaria as pás baixas demais. */
const fan = (x: number, z: number, name: string) => put('ventilador-plafon', x, z, 0, { y: 2.3, name });

export const COOL_ITEMS: Item[] = [
  // As duas cortinas finas do terraço deixam metade da porta descoberta: um blackout cobre o vão inteiro.
  ...CURRENT_ITEMS.filter((i) => i.type !== 'cortina'),
  put('cortina-blackout', 2.85, 0.052, 0, { w: 1.7, name: 'Blackout da porta do terraço' }),
  fan(7.75, 1.27, 'Ventilador do dormitório 1'), fan(5.31, 0.57, 'Ventilador do dormitório 2'),
  fan(2.85, 1.03, 'Ventilador do estar'), fan(2.85, 3.12, 'Ventilador do jantar'), fan(4.84, 2.25, 'Ventilador da circulação'),
  fan(0.91, 3.12, 'Ventilador da cozinha'), fan(0.91, 1.03, 'Ventilador da área de serviço'), fan(2.85, -0.56, 'Ventilador do terraço'),
  // Climatizadores onde há gente durante o dia; cada um soprando para quem está ali.
  put('climatizador', 2.75, 3.3, 90, { name: 'Climatizador da escrivaninha' }),
  put('climatizador', 3.883, 0.192, -90, { name: 'Climatizador do estar' }),
  put('climatizador', 7.9, 2.2, 180, { name: 'Climatizador do dormitório 1' }),
  put('climatizador', 5, -0.388, 0, { name: 'Climatizador do dormitório 2' }),
  // Vento no corpo onde o dono sente mais calor: na escrivaninha e na cabeceira da cama.
  put('circulador', 2.95, 3.75, 180, { y: 0.75, name: 'Circulador da escrivaninha' }),
  put('ventilador-parede', 8.6, 0.177, 0, { name: 'Ventilador da cabeceira' }),
];

/** Parte do cenário que o dono controla. */
export type ScenarioPlan = Pick<Scenario, 'openings' | 'shutters' | 'shutFrom' | 'shutTo' | 'drop' | 'fans' | 'exhaust'>;
/** O que o dono controla no dia: janelas das 20h às 10h, persianas das 5h às 18h, ventiladores ligados, exaustor desligado. Dia, vento e temperatura ficam como estão. */
export const COOL_SCENARIO: ScenarioPlan = {
  openings: eachOpening(() => ({ plan: 'horario', gap: 'total', from: 20, to: 10 })),
  shutters: 'horario', shutFrom: 5, shutTo: 18, drop: 'total', fans: true, exhaust: false,
};

/**
 * Ideia pronta "Quarto e escritório": dormitório 1 com móveis planejados para o casal dormir e trabalhar.
 * A bancada fica sob a janela e a cama no fundo; o roupeiro e a ponte vão até perto do teto.
 * No jantar, a escrivaninha dá lugar a um canto alemão. O resto da casa fica como está.
 */
const plan = maker('escritorio');
const OLD_DESK = new Set<TypeId>(['escrivaninha', 'monitor', 'cadeira-gamer']);
export const OFFICE_ITEMS: Item[] = [
  ...CURRENT_ITEMS.filter((i) => roomAt(i.x, i.z)?.id !== 'dorm1' && !OLD_DESK.has(i.type)),
  plan('cama-bau', 8.233, 2.138, 180),
  plan('roupeiro-planejado', 7.057, 2.823, 180),
  plan('armario-ponte', 8.233, 2.923, 180),
  plan('prateleira', 8.233, 3.038, 180, { w: 1.38, d: 0.12, y: 1.2, name: 'Prateleira da cabeceira' }),
  plan('bancada-dupla', 7.75, 0.277, 0),
  // Gabinetes no nicho central; monitores nas pontas, para deixar a janela livre.
  plan('gabinete-gamer', 7.62, 0.28, 0, { y: 0.08, name: 'Gabinete gamer da esquerda' }), plan('gabinete-gamer', 7.88, 0.28, 0, { y: 0.08, name: 'Gabinete gamer da direita' }),
  plan('monitor-braco', 6.9, 0.13, 0, { y: 0.75, name: 'Monitor da esquerda' }), plan('monitor-braco', 8.6, 0.13, 0, { y: 0.75, name: 'Monitor da direita' }),
  plan('notebook', 7.42, 0.3, 0, { y: 0.75, name: 'Notebook da esquerda' }), plan('notebook', 8.08, 0.3, 0, { y: 0.75, name: 'Notebook da direita' }),
  plan('cadeira-gamer', 7.02, 0.87, 180, { name: 'Cadeira da esquerda' }), plan('cadeira-gamer', 8.48, 0.87, 180, { name: 'Cadeira da direita' }),
  plan('armario-aereo', 6.752, 0.55, 90, { w: 1.05, h: 0.71, y: 1.75, color: '#f1efea', name: 'Armário aéreo do escritório' }),
  // O compacto da circulação ajuda a trocar o ar do quarto pela porta aberta.
  plan('ventilador-plafon', 7.75, 1.27, 0, { y: 2.3, name: 'Ventilador do dormitório 1' }), plan('ventilador-plafon', 4.84, 2.25, 0, { y: 2.3, name: 'Ventilador da circulação' }),
  plan('ventilador-parede', 6.752, 1.42, 90), plan('climatizador', 6.81, 1.55, 165),
  // Canto alemão entre as paredes do banho e da entrada, no lugar da escrivaninha; a mesa avança um pouco sobre os assentos.
  plan('canto-alemao', 3.343, 3.398, 180), plan('mesa-redonda', 3.205, 3.21, 0, { color: '#b9854f', name: 'Mesa do canto alemão' }),
];

/**
 * Ideia pronta "Quarto e escritório 2": a anterior com escritório para uma pessoa, mesa que sobe e desce,
 * ar-condicionado portátil e sem ventiladores. Cama, roupeiro, ponte e canto alemão são os mesmos.
 */
const plan2 = maker('escritorio2');
const SWAPPED = new Set<TypeId>(['bancada-dupla', 'gabinete-gamer', 'monitor-braco', 'notebook', 'cadeira-gamer', 'ventilador-plafon', 'ventilador-parede', 'climatizador']);
export const OFFICE2_ITEMS: Item[] = [
  ...OFFICE_ITEMS.filter((i) => !SWAPPED.has(i.type)),
  // Mesa de 1,20 m encostada à esquerda: a cadeira fica ao lado da cama, com piso livre atrás para trabalhar em pé.
  plan2('mesa-elevatoria', 7.185, 0.37, 0), plan2('cadeira-gamer', 7.185, 1.04, 180),
  plan2('monitor-braco', 7.185, 0.13, 0, { y: 0.75 }), plan2('notebook', 7.58, 0.4, 0, { y: 0.75 }),
  // Gabinete no piso ao lado da mesa: não sobe com ela e fica longe da entrada de ar do aparelho.
  plan2('gabinete-gamer', 7.93, 0.3, 0),
  // Continua o armário aéreo até a passagem, onde ficava o ventilador de parede.
  plan2('armario-aereo', 6.752, 1.4275, 90, { w: 0.7, h: 0.71, y: 1.75, color: '#f1efea', name: 'Armário aéreo da passagem' }),
  // Ar portátil no canto direito, ao lado da janela, com 12 cm atrás para o duto e a entrada de ar.
  plan2('ar-portatil', 8.708, 0.3, 0), plan2('duto-janela-direita', 8.464, 0.1525, 0, { w: 0.668, d: 0.295 }),
];

/** Vale para as duas ideias de quarto e escritório. Tudo aberto, com as persianas dos quartos descidas só das 5h às 9h: barra o sol mais forte e deixa luz natural no expediente. */
export const OFFICE_SCENARIO: ScenarioPlan = {
  openings: eachOpening(() => ({ plan: 'abertas', gap: 'total', from: 18, to: 9 })),
  shutters: 'horario', shutFrom: 5, shutTo: 9, drop: 'total', fans: true, exhaust: false,
};
