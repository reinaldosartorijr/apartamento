/** Aba Conforto: cenário, temperaturas por cômodo e diagnóstico. */
import { TEMP_RANGE, WIND_SPEED, dayKey, outdoor, tempFor, today, validTemp, type DayKind, type OpenShare, type Scenario, type WindFrom, type ShutterDrop, type ShutterPlan, type WindKind, type WindowGap, type WindowPlan } from '../data/climate';
import { OPENING_GROUPS } from '../data/apartment';
import { GROUP_LABEL } from '../comfort/diagnose';
import type { RoomDay } from '../comfort/index';
import type { App } from '../app';
import { COOL_SCENARIO } from '../data/ideas';
import type { LayerId } from '../modes/comfort';
import { RAMP, SPAN } from '../scene/comfort';
import { fmtHour } from '../sun/sun';
import { btn, h } from './dom';

const n1 = (v: number) => v.toFixed(1).replace('.', ',');
const LEVEL = { 3: 'Grave', 2: 'Atenção', 1: 'Leve' } as const;
const NS = 'http://www.w3.org/2000/svg';
function svg(tag: string, a: Record<string, string | number>) { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); return e; }

/** Escala de cores: o cinza do meio é o limite de conforto do dia. */
export function comfortLegend(app: App): HTMLElement {
  const l = app.comfort.result?.limit;
  return h('div', { class: 'heat-scale' }, h('b', {}, 'Temperatura sentida (°C)'), h('i', { style: `background:linear-gradient(90deg, ${RAMP.join(', ')})` }),
    h('div', {}, ...(l ? [n1(l - SPAN), `${n1(l)} (limite)`, n1(l + SPAN)] : ['fresco', 'limite', 'quente']).map((t) => h('span', {}, t))), h('span', { class: 'hint' }, 'Azul: confortável. Vermelho: quente demais. Setas escuras: ar em movimento. Setas claras: ar quase parado.'));
}

/** Resume as aberturas em uma frase; só separa os grupos quando eles diferem. */
function windowsText(w: OpenShare): string {
  const state = (v: number, end: string) => (v === 1 ? `abert${end}` : !v ? `fechad${end}` : v === 0.5 ? `meio abert${end}` : 'com fresta');
  if (OPENING_GROUPS.every((g) => w[g] === w.quartos)) return `janelas e porta do terraço ${state(w.quartos, 'as')}`;
  return OPENING_GROUPS.map((g) => `${GROUP_LABEL[g].toLowerCase()} ${state(w[g], g === 'quartos' ? 'as' : 'a')}`).join(', ');
}

export function comfortPanel(app: App): HTMLElement {
  const C = app.comfort, W = 92, H = 30;
  const status = h('p', { class: 'hint', role: 'status' }), bar = h('progress', { max: 1, 'aria-label': 'Cálculo' }), now = h('p', { class: 'now' });
  const layers = h('div', { class: 'btns' }), sync: (() => void)[] = [];
  for (const [id, label] of [['heat', 'Mapa de calor'], ['flow', 'Vento'], ['pockets', 'Bolsões'], ['marks', 'Marcadores']] as [LayerId, string][]) {
    const b = btn(label, () => C.show(id, !C.shows(id))); sync.push(() => b.setAttribute('aria-pressed', String(C.shows(id)))); layers.append(b);
  }
  const pick = <T extends string>(label: string, get: (s: Scenario) => T, set: (v: T) => Partial<Scenario>, opts: [T, string][]) => {
    const s = h('select', { onchange: () => C.setScenario(set(s.value as T)) }, ...opts.map(([v, t]) => h('option', { value: v }, t))); sync.push(() => { s.value = get(C.scenario); });
    return h('label', { class: 'pick' }, label, s);
  };
  const speed = (k: WindKind, t: string): [WindKind, string] => [k, `${t} (${n1(WIND_SPEED[k])} m/s)`];
  // ---------- Temperatura informada, só para hoje ----------
  const isToday = () => dayKey(app.date) === dayKey(today());
  const setTemp = (min: number, max: number) => C.setScenario({ temp: { min, max, on: dayKey(today()) } });
  const half = (v: number) => Math.round(v * 2) / 2;
  const tempMode = h('select', { onchange: () => {
    if (tempMode.value !== 'manual' || !isToday()) { C.setScenario({ temp: null }); return; }
    const est = (hour: number) => half(outdoor(C.scenario.day, app.date, hour)); setTemp(est(6), est(15));
  } }, h('option', { value: 'auto' }, 'Estimada'), h('option', { value: 'manual' }, 'Informada por mim'));
  const tempErr = h('p', { class: 'hint error', role: 'alert', hidden: true }, `Use valores de ${TEMP_RANGE[0]} a ${TEMP_RANGE[1]} °C, com a mínima até a máxima. A simulação segue com os anteriores.`);
  const typed = () => { const a = tMin.value === '' ? NaN : Number(tMin.value), b = tMax.value === '' ? NaN : Number(tMax.value), ok = isToday() && validTemp(a, b); tempErr.hidden = ok; if (ok) setTemp(a, b); };
  const field = () => h('input', { type: 'number', min: TEMP_RANGE[0], max: TEMP_RANGE[1], step: 0.1, inputmode: 'decimal', onchange: typed });
  const tMin = field(), tMax = field();
  const tempFields = h('div', {}, h('label', { class: 'pick' }, 'Mínima (°C)', tMin), h('label', { class: 'pick' }, 'Máxima (°C)', tMax), tempErr,
    h('p', { class: 'hint' }, 'Mínima às 6h, máxima às 15h. O campo Dia passa a definir só o sol: típico tem nuvens, muito quente tem céu aberto.'));
  const tempOff = h('div', {}, h('p', { class: 'hint' }, 'Informar a temperatura só é possível com a data de hoje.'), btn('Usar a data de hoje', () => { app.date = today(); app.setSun(); }));
  let shownTemp: Scenario['temp'];
  sync.push(() => {
    const t = tempFor(C.scenario, app.date), ok = isToday();
    tempMode.disabled = !ok; tempMode.value = t ? 'manual' : 'auto'; tempOff.hidden = ok; tempFields.hidden = !t;
    if (t && t !== shownTemp) { tMin.value = String(t.min); tMax.value = String(t.max); tempErr.hidden = true; } shownTemp = t;
  });
  // ---------- Horários próprios das janelas e das persianas ----------
  const hourPick = (label: string, get: (s: Scenario) => number, set: (v: number) => void) => {
    const s = h('select', { onchange: () => set(Number(s.value)) }, ...Array.from({ length: 24 }, (_, k) => h('option', { value: k }, fmtHour(k))));
    sync.push(() => { s.value = String(get(C.scenario)); }); return h('label', { class: 'pick' }, label, s);
  };
  const own = (when: (s: Scenario) => boolean, ...fields: HTMLElement[]) => { const d = h('div', { class: 'own' }, ...fields, h('p', { class: 'hint' }, 'Horários iguais valem o dia todo.')); sync.push(() => { d.hidden = !when(C.scenario); }); return d; };
  /** Uma linha do cenário por grupo de aberturas, com os campos do Personalizado logo abaixo. */
  const openings = OPENING_GROUPS.flatMap((g) => {
    const a = g === 'quartos' ? 'as' : 'a', opts: [WindowPlan, string][] = [['abertas', `Abert${a} o dia todo`], ['sempre-fechadas', `Fechad${a} o dia todo`], ['horario', 'Personalizado']];
    const plan = h('select', { onchange: () => app.setWindowPlan(g, plan.value as WindowPlan) }, ...opts.map(([v, t]) => h('option', { value: v }, t))); sync.push(() => { plan.value = C.scenario.openings[g].plan; });
    const gap = h('select', { onchange: () => C.setOpening(g, { gap: gap.value as WindowGap }) }, ...([['total', 'Total'], ['metade', 'Metade'], ['fresta', 'Só uma fresta']] as [WindowGap, string][]).map(([v, t]) => h('option', { value: v }, t))); sync.push(() => { gap.value = C.scenario.openings[g].gap; });
    return [h('label', { class: 'pick' }, GROUP_LABEL[g], plan), own((s) => s.openings[g].plan === 'horario', hourPick('Abre às', (s) => s.openings[g].from, (from) => C.setOpening(g, { from })), hourPick('Fecha às', (s) => s.openings[g].to, (to) => C.setOpening(g, { to })), h('label', { class: 'pick' }, 'Abertura', gap))];
  });
  const ownShutters = own((s) => s.shutters === 'horario', hourPick('Desce às', (s) => s.shutFrom, (shutFrom) => C.setScenario({ shutFrom })), hourPick('Sobe às', (s) => s.shutTo, (shutTo) => C.setScenario({ shutTo })),
    pick<ShutterDrop>('Altura', (s) => s.drop, (drop) => ({ drop }), [['total', 'Inteira'], ['metade', 'Até a metade']]));
  const reset = btn('Restaurar cenário padrão', () => app.resetScenario(), { title: 'Volta dia, temperatura, janelas, porta do terraço, persianas, vento, ventiladores e exaustor. Não mexe nos móveis, nas outras portas nem na data.' }); sync.push(() => { reset.disabled = C.isDefault && !app.house.shutWindows; });
  const cool = btn('Usar o plano mais fresco', () => app.applyScenario(COOL_SCENARIO), { title: 'Janelas das 20h às 10h, persianas das 5h às 18h, ventiladores ligados e exaustor desligado. Não mexe nos móveis, no dia nem no vento.' });
  sync.push(() => { const s = C.scenario; cool.disabled = (Object.keys(COOL_SCENARIO) as (keyof typeof COOL_SCENARIO)[]).every((k) => JSON.stringify(s[k]) === JSON.stringify(COOL_SCENARIO[k])) && !app.house.shutWindows; });
  const scenario = h('details', {}, h('summary', {}, 'Cenário'),
    pick<DayKind>('Dia', (s) => s.day, (day) => ({ day }), [['tipico', 'Típico da estação'], ['quente', 'Muito quente']]),
    h('label', { class: 'pick' }, 'Temperatura', tempMode), tempFields, tempOff,
    ...openings,
    pick<ShutterPlan>('Persianas', (s) => s.shutters, (shutters) => ({ shutters }), [['abertas', 'Abertas o dia todo'], ['fechadas', 'Fechadas o dia todo'], ['horario', 'Personalizado']]), ownShutters,
    pick<WindKind>('Vento', (s) => s.wind, (wind) => ({ wind }), [speed('fraco', 'Fraco'), speed('medio', 'Médio'), speed('forte', 'Forte')]),
    pick<WindFrom>('Vem', (s) => s.from, (from) => ({ from }), [['frente', 'De frente para a fachada'], ['frente-esquerda', 'Da frente, à esquerda'], ['esquerda', 'Da esquerda da planta'], ['frente-direita', 'Da frente, à direita'], ['direita', 'Da direita da planta'], ['fundos', 'Dos fundos']]),
    pick<'on' | 'off'>('Ventiladores', (s) => (s.fans ? 'on' : 'off'), (v) => ({ fans: v === 'on' }), [['on', 'Ligados'], ['off', 'Desligados']]),
    pick<'on' | 'off'>('Exaustor do banho', (s) => (s.exhaust ? 'on' : 'off'), (v) => ({ exhaust: v === 'on' }), [['off', 'Desligado'], ['on', 'Ligado o dia todo']]), cool, reset);
  const rooms = h('div', { class: 'rooms-heat' }), findings = h('ol', { class: 'findings' }), cursors: { line: SVGElement; val: HTMLElement; r: RoomDay }[] = [];

  const body = h('div', { hidden: true }, now, h('h3', {}, 'Cômodos ao longo do dia'), rooms, h('h3', {}, 'Diagnóstico'), findings);
  const panel = h('div', { class: 'scroll comfort', hidden: true }, status, bar, layers, scenario, body,
    h('p', { class: 'hint' }, 'Estimativa para comparar ideias, não é medição. Mova um móvel, abra uma porta ou mude a hora e veja o efeito.'));

  const at = (r: RoomDay, hour: number) => { const n = r.temps.length, f = (((hour / 24) * n - 0.5) % n + n) % n, k = Math.floor(f); return r.temps[k] + (r.temps[(k + 1) % n] - r.temps[k]) * (f - k); };
  const drawRooms = () => {
    const a = C.result!; cursors.length = 0; const all = a.rooms.flatMap((r) => r.temps), lo = Math.min(...all, a.limit) - 0.5, hi = Math.max(...all, a.limit) + 0.5, n = a.steps.length;
    const X = (k: number) => ((k + 0.5) / n) * W, Y = (t: number) => H - ((t - lo) / (hi - lo)) * H;
    rooms.replaceChildren(...[...a.rooms].sort((p, q) => q.peak - p.peak).map((r) => {
      const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }), line = svg('line', { y1: 0, y2: H, class: 'cursor' });
      s.append(svg('line', { x1: 0, x2: W, y1: Y(a.limit), y2: Y(a.limit), class: 'limit' }), svg('polyline', { points: r.temps.map((t, k) => `${X(k).toFixed(1)},${Y(t).toFixed(1)}`).join(' '), class: 'temp' }), line);
      const val = h('b', {}), label = r.label.split(' /')[0];
      s.addEventListener('pointermove', (e) => { const b = s.getBoundingClientRect(), hour = Math.min(23.99, Math.max(0, ((e.clientX - b.left) / b.width) * 24)); app.onTip(`${label}, ${fmtHour(Math.floor(hour * 2) / 2)}: ${n1(at(r, hour))} °C`, e.clientX, e.clientY); });
      s.addEventListener('pointerleave', () => app.onTip(null, 0, 0));
      cursors.push({ line, val, r });
      return h('button', { type: 'button', class: 'room-heat', title: `Ir para ${label}`, onclick: () => app.goTo(r.id) }, h('span', {}, label), val, s,
        h('small', { class: r.over ? 'over' : '' }, `Pico ${n1(r.peak)} °C às ${fmtHour(r.peakHour - 0.25)} · ${r.over ? `${n1(r.over).replace(',0', '')} h quente` : 'confortável'}`));
    }));
  };
  const drawFindings = () => {
    const a = C.result!;
    findings.replaceChildren(...a.findings.map((f, k) => h('li', {}, h('button', { type: 'button', class: 'finding', onclick: () => {
      if (f.hour !== undefined) { app.hour = f.hour - 0.25; app.setSun(); } app.lookAt(f.x, f.z);
    } }, h('span', { class: `num-badge lv${f.level}`, title: LEVEL[f.level] }, String(k + 1)), h('span', {}, h('b', {}, f.title), h('small', {}, [LEVEL[f.level], f.where, f.when].filter(Boolean).join(' · ')), h('span', {}, f.cause), h('em', {}, f.tip))))));
    if (!a.findings.some((f) => f.kind === 'gargalo' && f.item)) findings.append(h('li', { class: 'ok' }, 'Nenhum móvel aperta de forma relevante a passagem do ar neste layout.'));
  };
  const drawNow = () => {
    const a = C.result; if (!a) return; const shut = app.house.shutWindows, n = a.steps.length, s = a.steps[Math.floor((app.hour / 24) * n) % n];
    now.textContent = `${fmtHour(app.hour)}: ${n1(s.out)} °C lá fora${a.input.scenario.temp ? ' (informada)' : ''}, ${windowsText(s.windows)}${shut && OPENING_GROUPS.some((g) => s.windows[g]) ? ` (${shut} fechada${shut > 1 ? 's' : ''} por clique)` : ''}${s.shutters ? `, persianas ${s.shutters === 1 ? 'fechadas' : 'a meia altura'}` : ''}. Conforto até ${n1(a.limit)} °C, mais com vento no corpo.`;
    for (const c of cursors) { const x = (app.hour / 24) * W; c.line.setAttribute('x1', String(x)); c.line.setAttribute('x2', String(x)); c.val.textContent = `${n1(at(c.r, app.hour))}°`; }
  };
  const progress = () => { const p = C.progress; bar.hidden = status.hidden = p === null; if (p !== null) { bar.value = p; const t = C.result ? 'Recalculando com a mudança…' : 'Calculando o dia inteiro…'; if (status.textContent !== t) status.textContent = t; } };
  let shown = C.result;
  C.onChange = () => {
    sync.forEach((f) => f()); progress(); body.hidden = !C.result;
    if (C.result && C.result !== shown) { shown = C.result; drawRooms(); drawFindings(); }
    body.classList.toggle('stale', C.progress !== null); drawNow();
  };
  C.onProgress = progress; C.onHour = drawNow; C.onChange();
  return panel;
}
