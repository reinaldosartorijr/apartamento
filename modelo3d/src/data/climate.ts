/**
 * Clima, vento e calor dos aparelhos para a análise de conforto.
 * Tudo aqui é ESTIMADO: não há medição no apartamento nem dado confirmado do vento na região.
 * Corrija neste arquivo quando houver medida; o cálculo em comfort/ só lê estes valores.
 */
import { OPENING_GROUPS, type OpeningGroup } from './apartment';
import type { TypeId } from './catalog';

export type DayKind = 'tipico' | 'quente';
export type WindKind = 'fraco' | 'medio' | 'forte';
export type WindFrom = 'frente' | 'frente-esquerda' | 'esquerda' | 'frente-direita' | 'direita' | 'fundos';
/** Planos das janelas e da porta do terraço. 'fechadas' já teve outro sentido (8h às 18h): não reaproveite esse id. */
export type WindowPlan = 'abertas' | 'horario' | 'sempre-fechadas';
/** Quanto as janelas e a porta do terraço abrem no plano 'horario'. */
export type WindowGap = 'total' | 'metade' | 'fresta';
export type ShutterPlan = 'abertas' | 'horario' | 'fechadas';
/** Quanto a persiana desce no plano 'horario'. */
export type ShutterDrop = 'total' | 'metade';
export const DAY_KINDS: DayKind[] = ['tipico', 'quente'], WINDOW_PLANS: WindowPlan[] = ['abertas', 'horario', 'sempre-fechadas'], SHUTTER_PLANS: ShutterPlan[] = ['abertas', 'horario', 'fechadas'];
export const WINDOW_GAP: Record<WindowGap, number> = { total: 1, metade: 0.5, fresta: 0.15 }, SHUTTER_DROP: Record<ShutterDrop, number> = { total: 1, metade: 0.5 };
/** Quando e quanto um grupo de aberturas fica aberto. `gap`, `from` e `to` só valem no plano 'horario'. */
export interface OpeningPlan { plan: WindowPlan; gap: WindowGap; from: number; to: number }
/** Parcela aberta de cada grupo (0 = fechado, 1 = todo aberto). */
export type OpenShare = Record<OpeningGroup, number>;
export const eachOpening = <T>(f: (g: OpeningGroup) => T) => Object.fromEntries(OPENING_GROUPS.map((g) => [g, f(g)])) as Record<OpeningGroup, T>;
export const allOpen = (v: number): OpenShare => eachOpening(() => v);
export interface Scenario { day: DayKind; wind: WindKind; from: WindFrom; openings: Record<OpeningGroup, OpeningPlan>; shutters: ShutterPlan; shutFrom: number; shutTo: number; drop: ShutterDrop; fans: boolean; exhaust: boolean; temp?: DayTemp | null }
/** Mínima e máxima (°C) informadas pelo usuário; valem só no dia `on` (AAAA-MM-DD). */
export interface DayTemp { min: number; max: number; on: string }

/** Estado inicial informado pelo dono: quase não venta e tudo fica aberto. */
export const DEFAULT_SCENARIO: Scenario = { day: 'tipico', wind: 'fraco', from: 'frente', openings: eachOpening(() => ({ plan: 'abertas', gap: 'total', from: 18, to: 9 })), shutters: 'abertas', shutFrom: 5, shutTo: 12, drop: 'total', fans: true, exhaust: false };

/** Mínima e máxima do dia (°C) no auge do verão e do inverno, e quanto do sol passa pelas nuvens. */
const DAYS: Record<DayKind, { summer: [number, number]; winter: [number, number]; clear: number }> = {
  tipico: { summer: [19, 28.5], winter: [12.5, 22.5], clear: 0.65 },
  quente: { summer: [22, 34], winter: [15, 28], clear: 0.95 },
};
export const clearness = (k: DayKind) => DAYS[k].clear;

/** Temperatura externa: mínima às 6 h, máxima às 15 h. */
export function outdoor(k: DayKind, date: { m: number; d: number }, hour: number, temp?: DayTemp | null): number {
  const s = (1 + Math.cos(((date.m - 1 + date.d / 30 - 0.6) / 12) * 2 * Math.PI)) / 2, d = DAYS[k]; // 1 em janeiro, 0 em julho
  const lo = temp?.min ?? d.winter[0] + (d.summer[0] - d.winter[0]) * s, hi = temp?.max ?? d.winter[1] + (d.summer[1] - d.winter[1]) * s;
  const h = ((hour % 24) + 24) % 24, up = h >= 6 && h < 15;
  const f = up ? (1 - Math.cos(((h - 6) / 9) * Math.PI)) / 2 : (1 + Math.cos((((h < 6 ? h + 24 : h) - 15) / 15) * Math.PI)) / 2;
  return lo + (hi - lo) * f;
}

export interface Day { y: number; m: number; d: number }
export const dayKey = (d: Day) => `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
export const today = (now = new Date()): Day => ({ y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() });
/** Faixa aceita para a temperatura informada (°C). */
export const TEMP_RANGE = [-5, 45] as const;
export const validTemp = (min: number, max: number) => Number.isFinite(min) && Number.isFinite(max) && min >= TEMP_RANGE[0] && max <= TEMP_RANGE[1] && min <= max;
/** A temperatura informada só entra na conta se a data do modelo for hoje e ela tiver sido digitada hoje. */
export const tempFor = (s: Scenario, date: Day, now: Day = today()): DayTemp | null => (s.temp && dayKey(date) === dayKey(now) && s.temp.on === dayKey(now) ? s.temp : null);

/** Velocidade do vento junto à fachada (m/s). */
export const WIND_SPEED: Record<WindKind, number> = { fraco: 0.8, medio: 2.5, forte: 5 };
/** De onde vem, em graus a partir da perpendicular da fachada; positivo = lado do dormitório 1. */
export const WIND_ANGLE: Record<WindFrom, number> = { frente: 0, 'frente-esquerda': -45, esquerda: -85, 'frente-direita': 45, direita: 85, fundos: 180 };
/** À noite e de manhã cedo venta menos que à tarde. */
export const windAt = (h: number) => 0.6 + 0.4 * Math.max(0, Math.sin(((h - 9) / 12) * Math.PI));

/** Hora dentro de [from, to), atravessando a meia-noite se preciso. Horas iguais valem o dia todo. */
const within = (h: number, from: number, to: number) => (from < to ? h >= from && h < to : h >= from || h < to);
/** Parcela aberta de um grupo de aberturas na hora h (0 = fechado). */
export function windowsAt(p: OpeningPlan, h: number): number {
  if (p.plan !== 'horario') return p.plan === 'abertas' ? 1 : 0;
  return within(h, p.from, p.to) ? WINDOW_GAP[p.gap] : 0;
}
export const openingsAt = (s: Scenario, h: number): OpenShare => eachOpening((g) => windowsAt(s.openings[g], h));
/** Parcela da janela que a persiana de enrolar cobre na hora h, de cima para baixo. */
export function shuttersAt(s: Pick<Scenario, 'shutters' | 'shutFrom' | 'shutTo' | 'drop'>, h: number): number {
  if (s.shutters !== 'horario') return s.shutters === 'fechadas' ? 1 : 0;
  return within(h, s.shutFrom, s.shutTo) ? SHUTTER_DROP[s.drop] : 0;
}

export interface Heat { watts: number; from: number; to: number; what: string }
/** Calor sensível por tipo de móvel ou aparelho e horário de uso; `to` menor que `from` atravessa a meia-noite. */
export const HEAT: Partial<Record<TypeId, Heat[]>> = {
  geladeira: [{ watts: 60, from: 0, to: 24, what: 'geladeira' }],
  'bancada-cooktop': [{ watts: 900, from: 12, to: 13, what: 'cooktop' }, { watts: 900, from: 19, to: 20, what: 'cooktop' }],
  fogao: [{ watts: 1200, from: 12, to: 13, what: 'fogão' }, { watts: 1200, from: 19, to: 20, what: 'fogão' }],
  'nicho-microondas': [{ watts: 150, from: 12, to: 13, what: 'micro-ondas' }, { watts: 150, from: 19, to: 20, what: 'micro-ondas' }],
  'lava-seca': [{ watts: 400, from: 9, to: 11, what: 'lava e seca' }],
  tv: [{ watts: 90, from: 19, to: 23, what: 'TV' }],
  'tv-parede': [{ watts: 80, from: 21, to: 23, what: 'TV' }],
  monitor: [{ watts: 150, from: 9, to: 18, what: 'computador' }],
  'cadeira-gamer': [{ watts: 90, from: 9, to: 18, what: 'pessoa na escrivaninha' }],
  // Gamer: uso pesado de dia e servidor no resto do tempo, como o dono informou; as potências são ESTIMADAS.
  'gabinete-gamer': [{ watts: 400, from: 9, to: 18, what: 'computador gamer' }, { watts: 100, from: 18, to: 9, what: 'computador como servidor' }],
  'monitor-braco': [{ watts: 35, from: 9, to: 18, what: 'monitor' }],
  notebook: [{ watts: 45, from: 9, to: 18, what: 'notebook' }],
  luminaria: [{ watts: 12, from: 18, to: 23, what: 'luminária' }],
  chuveiro: [{ watts: 400, from: 7, to: 7.5, what: 'banho quente' }, { watts: 400, from: 20, to: 21, what: 'banho quente' }],
  sofa: [{ watts: 130, from: 19, to: 22, what: 'pessoas no sofá' }],
  'sofa-chaise': [{ watts: 130, from: 19, to: 22, what: 'pessoas no sofá' }],
  'cama-casal': [{ watts: 140, from: 22, to: 7, what: 'duas pessoas dormindo' }],
  'cama-bau': [{ watts: 140, from: 22, to: 7, what: 'duas pessoas dormindo' }],
  'cama-solteiro': [{ watts: 70, from: 22, to: 7, what: 'pessoa dormindo' }],
  beliche: [{ watts: 100, from: 20, to: 7, what: 'duas crianças dormindo' }],
  'beliche-gavetas': [{ watts: 100, from: 20, to: 7, what: 'duas crianças dormindo' }],
  'cama-box': [{ watts: 50, from: 20, to: 7, what: 'criança dormindo' }],
  'mini-cama': [{ watts: 50, from: 20, to: 7, what: 'criança dormindo' }],
  berco: [{ watts: 40, from: 20, to: 7, what: 'bebê dormindo' }],
  desumidificador: [{ watts: 250, from: 0, to: 24, what: 'desumidificador' }],
  climatizador: [{ watts: -250, from: 10, to: 22, what: 'climatizador' }],
};
export interface Cooler {
  /** Calor que tira do ar no máximo (W), já descontados a umidade e o calor que o duto devolve ao cômodo. */
  watts: number;
  /** Temperatura do termostato (°C). */
  set: number;
  /** Ar do cômodo jogado para fora pelo duto (m³/h); a mesma vazão entra pelas aberturas e frestas da casa. */
  exhaust: number;
  from: number; to: number;
}
/** Ar-condicionado portátil de um duto, 9.000 BTU/h (2.640 W nominais). Tudo ESTIMADO até haver um modelo escolhido. Fica ligado o dia todo porque desligado à noite as paredes devolvem o calor. */
export const COOLERS: Partial<Record<TypeId, Cooler>> = {
  'ar-portatil': { watts: 1800, set: 24, exhaust: 300, from: 0, to: 24 },
  // 12.000 BTU/h (3.520 W nominais), na mesma proporção de perdas. Para a sala e a cozinha: ligado só nas horas de uso.
  'ar-portatil-12': { watts: 2400, set: 24, exhaust: 380, from: 11, to: 23 },
};
/** Fração do intervalo [h, h+dt] em que a fonte está ligada. */
export function duty(s: Pick<Heat, 'from' | 'to'>, h: number, dt: number): number {
  const part = (a: number, b: number) => Math.max(0, Math.min(h + dt, b) - Math.max(h, a));
  return (s.to > s.from ? part(s.from, s.to) : part(s.from, 24) + part(0, s.to)) / dt;
}

/** Ventiladores de jato: velocidade na saída (m/s), alcance útil (m) e meia-largura inicial do jato (m). */
export const JETS: Partial<Record<TypeId, { v: number; reach: number; r: number }>> = {
  'ventilador-parede': { v: 2.4, reach: 3.5, r: 0.2 },
  'ventilador-coluna': { v: 2.4, reach: 3.5, r: 0.2 },
  'ventilador-torre': { v: 1.8, reach: 2.8, r: 0.22 },
  circulador: { v: 2.6, reach: 4.2, r: 0.14 },
  climatizador: { v: 1.4, reach: 2.2, r: 0.16 },
  'ar-portatil': { v: 1.8, reach: 2.8, r: 0.16 },
  'ar-portatil-12': { v: 1.8, reach: 2.8, r: 0.16 },
};

/** Exaustor do banho: vazão (m³/h) de um modelo residencial comum. ESTIMADA até conferir a etiqueta do aparelho. */
export const EXHAUST = 80;
/** Ar do ventilador de teto que atravessa uma porta aberta: parcela da velocidade no vão e distância (m) em que ela cai a 37%. */
export const SPILL = { share: 0.6, reach: 1 };

/** Parte da altura do móvel que de fato barra o ar. Sem entrada aqui, conta a altura toda. */
export const AIR_BLOCK: Partial<Record<TypeId, number>> = {
  'cama-casal': 0.5, 'cama-bau': 0.5, 'cama-solteiro': 0.6, beliche: 0.6, 'beliche-gavetas': 0.7, 'cama-box': 0.8, 'mini-cama': 0.6, berco: 0.5, sofa: 0.65, 'sofa-chaise': 0.65, poltrona: 0.6, 'canto-alemao': 0.6,
  'mesa-jantar': 0.1, 'mesa-redonda': 0.1, 'mesa-pe-central': 0.1, 'mesa-dobravel': 0.1, 'mesa-centro': 0.2, 'mesa-infantil': 0.1, 'mesa-elevatoria': 0.1, escrivaninha: 0.15, 'bancada-dupla': 0.15,
  cadeira: 0.3, banqueta: 0.2, 'cadeira-gamer': 0.4, 'cadeira-infantil': 0.3, planta: 0.6, luminaria: 0.05, fruteira: 0.4, 'bancada-vazada': 0.6,
  'ventilador-coluna': 0.1, 'ventilador-torre': 0.3, 'ventilador-parede': 0.2, circulador: 0.3, 'ventilador-teto': 0, 'ventilador-plafon': 0, lavatorio: 0.7, monitor: 0.5, 'monitor-braco': 0.5, notebook: 0.3,
};

/** Proteções internas: sol que atravessa, sol que vira calor junto à janela e quanto do ar passa. */
export const SHADES: Partial<Record<TypeId, { through: number; absorbed: number; air: number }>> = {
  cortina: { through: 0.4, absorbed: 0.3, air: 0.5 },
  'cortina-blackout': { through: 0.02, absorbed: 0.45, air: 0.25 },
  'persiana-interna': { through: 0.15, absorbed: 0.4, air: 0.5 },
  'rolo-interno': { through: 0.1, absorbed: 0.4, air: 0.3 },
};
/** Persiana de enrolar dos quartos: fica por fora do vidro, por isso retém pouco calor dentro. */
export const SHUTTER = { through: 0, absorbed: 0.1, air: 0.1 };
/** Sol que passa pelo vão, já descontados vidro, caixilho e rede; e o que passa pela veneziana fixa. */
export const GLASS = 0.75, GRILLE = 0.3;
