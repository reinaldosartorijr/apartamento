/** Lê um cenário gravado. Aceita só valores conhecidos e converte os de versões antigas. */
import { OPENING_GROUPS } from '../data/apartment';
import { DAY_KINDS, DEFAULT_SCENARIO, SHUTTER_DROP, SHUTTER_PLANS, WIND_ANGLE, WIND_SPEED, WINDOW_GAP, WINDOW_PLANS, dayKey, eachOpening, today, validTemp, type Day, type OpeningPlan, type Scenario } from '../data/climate';

/** Planos que saíram da lista, como horário próprio. Horas iguais valem o dia todo. */
const OLD_WINDOWS: Record<string, Partial<OpeningPlan>> = { manha: { plan: 'horario', from: 6, to: 12 }, 'manha-noite': { plan: 'horario', from: 17, to: 11 }, fechadas: { plan: 'horario', from: 18, to: 8 } };
const OLD_SHUTTERS: Record<string, Partial<Scenario>> = {
  meia: { shutters: 'horario', shutFrom: 0, shutTo: 0, drop: 'metade' }, sol: { shutters: 'horario', shutFrom: 5, shutTo: 12 },
  'meia-sol': { shutters: 'horario', shutFrom: 5, shutTo: 12, drop: 'metade' }, noite: { shutters: 'horario', shutFrom: 19, shutTo: 6 },
};
const has = (o: object, k: unknown) => typeof k === 'string' && Object.hasOwn(o, k);
const hour = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 24;

function readOpening(raw: unknown, base: OpeningPlan): OpeningPlan {
  const p = { ...base }, r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>;
  if (WINDOW_PLANS.includes(r.plan)) p.plan = r.plan; if (has(WINDOW_GAP, r.gap)) p.gap = r.gap; if (hour(r.from) && hour(r.to)) { p.from = r.from; p.to = r.to; }
  return p;
}

export function readScenario(raw: unknown, now: Day = today()): Scenario {
  const s = { ...DEFAULT_SCENARIO }; if (!raw || typeof raw !== 'object') return s;
  const r = raw as Record<string, any>;
  if (DAY_KINDS.includes(r.day)) s.day = r.day; if (has(WIND_SPEED, r.wind)) s.wind = r.wind; if (has(WIND_ANGLE, r.from)) s.from = r.from;
  if (SHUTTER_PLANS.includes(r.shutters)) s.shutters = r.shutters; if (has(SHUTTER_DROP, r.drop)) s.drop = r.drop; if (hour(r.shutFrom) && hour(r.shutTo)) { s.shutFrom = r.shutFrom; s.shutTo = r.shutTo; }
  if (typeof r.fans === 'boolean') s.fans = r.fans; if (typeof r.exhaust === 'boolean') s.exhaust = r.exhaust;
  if (r.temp && validTemp(r.temp.min, r.temp.max) && r.temp.on === dayKey(now)) s.temp = { min: r.temp.min, max: r.temp.max, on: r.temp.on };
  // Antes de `openings`, um plano só valia para todas as janelas e a porta do terraço.
  const old = !('drop' in r); if (old && has(OLD_SHUTTERS, r.shutters)) Object.assign(s, OLD_SHUTTERS[r.shutters]);
  const base = DEFAULT_SCENARIO.openings;
  if ('openings' in r) { const q = r.openings && typeof r.openings === 'object' ? r.openings : {}; s.openings = eachOpening((g) => readOpening(q[g], base[g])); return s; }
  const one = readOpening({ plan: r.windows, gap: r.gap, from: r.openAt, to: r.closeAt }, base[OPENING_GROUPS[0]]);
  // Sem `drop`, o registro é da primeira versão, em que a abertura também valia para "abertas o dia todo".
  if (old) { if (has(OLD_WINDOWS, r.windows)) Object.assign(one, OLD_WINDOWS[r.windows]); if (one.plan === 'abertas' && one.gap !== 'total') Object.assign(one, { plan: 'horario', from: 0, to: 0 }); }
  s.openings = eachOpening(() => ({ ...one })); return s;
}
