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
 * Ideia pronta "Quarto e escritório", a oficial. Dormitório 1 para o casal dormir e uma pessoa trabalhar; dormitório 2 para
 * uma criança pequena; no jantar, um canto alemão no lugar da escrivaninha. Um ar-condicionado portátil em cada quarto e nenhum ventilador.
 * O resto da casa fica como está. As versões anteriores foram retiradas a pedido do dono.
 */
const plan = maker('escritorio');
const OLD_DESK = new Set<TypeId>(['escrivaninha', 'monitor', 'cadeira-gamer']), REDONE = new Set(['dorm1', 'dorm2']);
export const OFFICE_ITEMS: Item[] = [
  ...CURRENT_ITEMS.filter((i) => !REDONE.has(roomAt(i.x, i.z)?.id ?? '') && !OLD_DESK.has(i.type)),
  // Dormitório 1: cama no fundo; o roupeiro e a ponte vão até perto do teto.
  plan('cama-bau', 8.233, 2.138, 180),
  plan('roupeiro-planejado', 7.057, 2.823, 180),
  plan('armario-ponte', 8.233, 2.923, 180),
  plan('prateleira', 8.233, 3.038, 180, { w: 1.38, d: 0.12, y: 1.2, name: 'Prateleira da cabeceira' }),
  plan('armario-aereo', 6.752, 0.55, 90, { w: 1.05, h: 0.71, y: 1.75, color: '#f1efea', name: 'Armário aéreo do escritório' }),
  // Canto alemão entre as paredes do banho e da entrada, no lugar da escrivaninha; a mesa avança um pouco sobre os assentos.
  plan('canto-alemao', 3.343, 3.398, 180), plan('mesa-redonda', 3.205, 3.21, 0, { color: '#b9854f', name: 'Mesa do canto alemão' }),
  // Mesa a 15 cm do ar portátil, a pedido do dono. A cadeira fica diante da cama, sem recuo: sai-se pela esquerda.
  plan('mesa-elevatoria', 7.745, 0.37, 0), plan('cadeira-gamer', 7.745, 0.84, 180),
  plan('monitor-braco', 7.745, 0.13, 0, { y: 0.75 }), plan('notebook', 8.14, 0.42, 0, { y: 0.75 }),
  // Gabinete no piso, embaixo da mesa e junto do pé esquerdo: não sobe com ela, fica longe do aparelho e perto da descida das tomadas altas.
  plan('gabinete-gamer', 7.41, 0.28, 0),
  // Continua o armário aéreo até a passagem.
  plan('armario-aereo', 6.752, 1.4275, 90, { w: 0.7, h: 0.71, y: 1.75, color: '#f1efea', name: 'Armário aéreo da passagem' }),
  // Parede da TV, embaixo dos aéreos: portas do piso ao alto na passagem; junto da janela, armário baixo de correr
  // (a mesa fica a 22 cm) e, sobre ele, um com portas que abrem acima do tampo.
  // As tomadas altas (z 1,26) ficam atrás do trecho da passagem: o cabo desce por dentro dele, passa pelo armário baixo e sai no rodapé, junto da mesa.
  plan('armario-portas', 6.752, 1.2525, 90, { name: 'Armário da parede da TV' }),
  plan('armario-aereo', 6.752, 0.375, 90, { w: 0.7, h: 0.895, y: 0.85, color: '#f1efea', name: 'Armário sobre o de correr' }),
  plan('armario-correr', 6.752, 0.375, 90, { name: 'Armário baixo ao lado da mesa' }),
  // Ar portátil no canto direito, ao lado da janela, com 12 cm atrás para o duto e a entrada de ar.
  plan('ar-portatil', 8.708, 0.3, 0), plan('duto-janela-direita', 8.464, 0.1525, 0, { w: 0.668, d: 0.295 }),
  // Dormitório 2: armários e mesa em linha na parede esquerda, cama na direita e ar portátil sob a janela.
  // Acima da cama não há nada pendurado, para um beliche caber depois.
  // Cabeceira na parede da janela, a pedido do dono; com 90 cm, fica abaixo do peitoril.
  plan('cama-solteiro', 5.973, 0.435, 0, { w: 0.92, d: 1.96 }),
  // Mais raso junto da janela: portas e gavetas abrem sem bater no ar portátil.
  plan('roupeiro-infantil', 4.412, -0.327, 90, { w: 0.44, d: 0.45, name: 'Roupeiro da janela' }),
  plan('roupeiro-infantil', 4.462, 1.397, 90, { w: 0.6, name: 'Roupeiro da porta' }),
  // Tampo a 53 cm, em trilhos: sobe até 75 cm conforme a criança cresce.
  plan('escrivaninha', 4.437, 0.495, 90, { d: 0.5, h: 0.53, name: 'Mesa de estudo' }),
  plan('cadeira-infantil', 4.8, 0.495, -90, { w: 0.32, d: 0.34, h: 0.62 }),
  plan('prateleira', 4.297, 0.495, 90, { w: 1.2, y: 1.1, name: 'Prateleira da criança' }),
  plan('armario-aereo', 4.362, 0.495, 90, { h: 0.71, y: 1.75, color: '#f1efea', name: 'Armário aéreo da mesa' }),
  // Do roupeiro até a sanca, acima do vão da porta: para o que se usa pouco.
  plan('armario-aereo', 5.485, 1.523, 180, { w: 1.49, h: 0.3, y: 2.16, color: '#f1efea', name: 'Armário sobre a porta' }),
  plan('ar-portatil', 5.3, -0.25, 0, { name: 'Ar portátil do dormitório 2' }), plan('duto-janela-direita', 5.135, -0.3975, 0, { w: 0.51, d: 0.295 }),
];

/** Tudo aberto, com as persianas dos quartos descidas só das 5h às 9h: barra o sol mais forte e deixa luz natural no expediente. */
export const OFFICE_SCENARIO: ScenarioPlan = {
  openings: eachOpening(() => ({ plan: 'abertas', gap: 'total', from: 18, to: 9 })),
  shutters: 'horario', shutFrom: 5, shutTo: 9, drop: 'total', fans: true, exhaust: false,
};

/**
 * Duas ideias prontas a partir de "Quarto e escritório", para comparar onde pôr um ar portátil de 12.000 BTU/h na sala e cozinha.
 * O aparelho é mostrado na posição de uso; tem rodízios e sai do caminho quando desligado.
 */
const service = maker('servico'), terrace = maker('terraco');
/** Área de serviço: esfria a cozinha e o jantar. Fica no corredor, entre os balcões, porque no lugar da fruteira o jato bateria na bancada de apoio; esse lugar serve para guardá-lo. */
export const SERVICE_AC_ITEMS: Item[] = [
  ...OFFICE_ITEMS.filter((i) => i.type !== 'fruteira'),
  service('ar-portatil-12', 0.97, 0.92, 0, { name: 'Ar portátil da cozinha' }), service('duto-area-servico', 1.09, 0.4625, 0),
];
/** Porta do terraço: esfria mais o sofá. Fica no canto direito, virado para o comprimento da sala; o rack e a TV andam 10 cm e a cortina direita sai, porque o duto passa ali. */
export const TERRACE_AC_ITEMS: Item[] = [
  ...OFFICE_ITEMS.filter((i) => i.name !== 'Cortina direita').map((i) => (i.type === 'rack' || i.type === 'tv' ? { ...i, z: i.z + 0.1 } : i)),
  terrace('ar-portatil-12', 3.74, 0.25, -12, { name: 'Ar portátil da sala' }), terrace('duto-porta-terraco', 3.646, 0.1285, 0),
];
/** Igual ao de "Quarto e escritório", mas com a janela da cozinha e a porta do terraço fechadas das 11h às 23h, enquanto o aparelho funciona. */
export const SOCIAL_AC_SCENARIO: ScenarioPlan = {
  ...OFFICE_SCENARIO, openings: { ...OFFICE_SCENARIO.openings, ...Object.fromEntries((['cozinha', 'terraco'] as const).map((g) => [g, { plan: 'horario', gap: 'total', from: 23, to: 11 }])) },
};
