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
import { CURRENT_ITEMS, type Item } from './currentLayout';

let n = 0;
const put = (type: TypeId, x: number, z: number, rot: number, e: Partial<Pick<Item, 'w' | 'y' | 'name'>> = {}): Item => {
  const t = typeOf(type);
  return { id: `fresco-${++n}`, type, x, z, rot, y: t.y ?? 0, w: t.w, d: t.d, h: t.h, color: t.color, ...e };
};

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

/** O que o dono controla no dia: janelas das 20h às 10h, persianas das 5h às 18h, ventiladores ligados, exaustor desligado. Dia, vento e temperatura ficam como estão. */
export const COOL_SCENARIO: Pick<Scenario, 'openings' | 'shutters' | 'shutFrom' | 'shutTo' | 'drop' | 'fans' | 'exhaust'> = {
  openings: eachOpening(() => ({ plan: 'horario', gap: 'total', from: 20, to: 10 })),
  shutters: 'horario', shutFrom: 5, shutTo: 18, drop: 'total', fans: true, exhaust: false,
};
