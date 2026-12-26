/** Lê os campos calculados e aponta bolsões de calor, gargalos e o que vale testar. */
import { OPENING_GROUPS, ROOMS, WALLS, roomAt, slidingPassage, type OpeningGroup } from '../data/apartment';
import { typeOf } from '../data/catalog';
import { AIR_BLOCK, COOLERS, HEAT, JETS, WINDOW_GAP, duty, eachOpening } from '../data/climate';
import type { Item } from '../data/currentLayout';
import { DOORS } from '../editor/rules';
import { fmtHour } from '../sun/sun';
import { clearAhead, intake, jetSpeed, pathResistance, windFlow } from './airflow';
import { G, N, NX, buildGrid, openIn, covered, cx, cz, shadesOn, type Grid } from './grid';
import { GLAZED, around } from './heat';
import type { Analysis, Step } from './index';

export interface Pocket { cells: number[]; x: number; z: number; temp: number; excess: number; speed: number; room: string; area: number }
export type FindingKind = 'bolsao' | 'gargalo' | 'ventilador' | 'sol' | 'abertura' | 'casa';
export interface Finding {
  id: string; kind: FindingKind;
  /** 3 = mais grave. */
  level: 1 | 2 | 3;
  title: string; where: string; when?: string; cause: string; tip: string;
  x: number; z: number; hour?: number; item?: string;
}

const OUTSIDE = ROOMS.findIndex((r) => r.id === 'terraco');
const nameOf = (i: Item) => i.name ?? typeOf(i.type).label;
const n1 = (v: number) => v.toFixed(1).replace('.', ',');
const labelOf = (id: string) => ROOMS.find((r) => r.id === id)!.label;
const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} e ${a.at(-1)}`);
/** Abaixo disto o ar parece parado (m/s). */
export const STILL = 0.12;

/** Regiões contíguas mais quentes que a média da casa e com ar parado. */
export function findPockets(g: Grid, temp: Float32Array, speed: Float32Array): Pocket[] {
  let s = 0, s2 = 0, n = 0;
  for (let c = 0; c < N; c++) if (g.air[c] && g.room[c] !== OUTSIDE) { s += temp[c]; s2 += temp[c] * temp[c]; n++; }
  const mean = s / n, cut = mean + Math.max(0.4, 0.7 * Math.sqrt(Math.max(0, s2 / n - mean * mean)));
  const hot = (c: number) => g.air[c] && g.room[c] >= 0 && g.room[c] !== OUTSIDE && temp[c] > cut && speed[c] < STILL, seen = new Uint8Array(N), out: Pocket[] = [];
  for (let c0 = 0; c0 < N; c0++) {
    if (seen[c0] || !hot(c0)) continue;
    const cells = [c0]; seen[c0] = 1;
    for (let k = 0; k < cells.length; k++) {
      const c = cells[k], near = [g.fx[c] > 0.15 ? c + 1 : -1, c % NX && g.fx[c - 1] > 0.15 ? c - 1 : -1, g.fz[c] > 0.15 ? c + NX : -1, c >= NX && g.fz[c - NX] > 0.15 ? c - NX : -1];
      for (const b of near) if (b >= 0 && !seen[b] && g.room[b] === g.room[c0] && hot(b)) { seen[b] = 1; cells.push(b); }
    }
    if (cells.length * G * G < 0.25) continue;
    const avg = (f: (c: number) => number) => cells.reduce((a, c) => a + f(c), 0) / cells.length, mx = avg(cx), mz = avg(cz);
    // O rótulo fica sobre uma célula do bolsão, mesmo quando ele é curvo.
    const at = cells.reduce((a, b) => (Math.hypot(cx(a) - mx, cz(a) - mz) <= Math.hypot(cx(b) - mx, cz(b) - mz) ? a : b)), t = avg((c) => temp[c]);
    out.push({ cells, x: cx(at), z: cz(at), temp: t, excess: t - mean, speed: avg((c) => speed[c]), room: ROOMS[g.room[c0]].id, area: cells.length * G * G });
  }
  return out.sort((a, b) => b.excess * Math.sqrt(b.area) - a.excess * Math.sqrt(a.area)).slice(0, 5);
}

type Base = Omit<Analysis, 'findings'>;
/** O que ainda dá para pedir da persiana, conforme a altura em que ela está. */
const lowerTip = (shutters: number) => (shutters >= 1 ? null : shutters > 0 ? 'Baixe a persiana por inteiro' : 'Baixe a persiana de enrolar');
/** Hora em que o sol mais bate no vidro, antes de descontar a proteção. */
const sunniest = (a: Base, id: string): Step => { const sun = (s: Step) => { const g = s.src.gains.find((q) => q.id === id); return g ? g.watts + g.blocked : 0; }; return a.steps.reduce((p, q) => (sun(q) > sun(p) ? q : p)); };

function pocketFindings(a: Base): Finding[] {
  const out: Finding[] = [], { items, scenario } = a.input;
  for (const r of ROOMS) {
    const hits = a.steps.flatMap((s, k) => { const p = s.pockets.find((p) => p.room === r.id); return p ? [{ s, k, p }] : []; });
    if (!hits.length) continue;
    const top = hits.reduce((x, y) => (y.p.temp > x.p.temp ? y : x)), { p, s } = top, hot = p.temp > a.limit;
    if (p.temp < a.limit - 3) continue;
    const zone = new Set(p.cells), recent = Array.from({ length: 8 }, (_, d) => a.steps[(top.k - d + a.steps.length) % a.steps.length]);
    const total = (f: (s: Step) => Float32Array) => recent.reduce((t, q) => t + p.cells.reduce((w, c) => w + f(q)[c], 0), 0) / recent.length;
    const sun = total((q) => q.src.sunMass) + total((q) => q.src.sunAir), gear = total((q) => q.src.gear);
    const devices = [...new Set(items.flatMap((i) => (HEAT[i.type] ?? []).filter((h) => h.watts > 0 && recent.some((q) => duty(h, q.hour, 0.25) > 0)).filter(() => around(a.grid, i).some((c) => zone.has(c))).map((h) => h.what)))];
    const fan = items.find((i) => ((JETS[i.type] && !COOLERS[i.type]) || typeOf(i.type).ceilingFan) && roomAt(i.x, i.z) === r), chilled = items.some((i) => COOLERS[i.type] && roomAt(i.x, i.z) === r), glass = GLAZED.find((q) => q.room === r.id), lower = glass?.o.shutter ? lowerTip(sunniest(a, glass.o.id).shutters) : null;
    let cause: string, tip: string;
    const air = fan && !scenario.fans ? 'Ligue o ventilador deste cômodo.' : fan ? `O ar do ${nameOf(fan).toLowerCase()} não chega aqui: teste outro ângulo ou lugar.` : r.id === 'banho' ? (scenario.exhaust ? 'Deixe a porta aberta para o exaustor puxar ar da casa.' : 'Deixe a porta aberta e ligue o exaustor durante e depois do banho.') : chilled ? 'O ar frio não chega aqui: teste outro ângulo para o aparelho.' : 'Teste um circulador ou ventilador de teto neste cômodo.';
    if (sun > gear && sun > 15) {
      cause = 'Sol que entra pelo vidro e aquece piso e móveis, com pouco ar para levar o calor embora.';
      tip = lower ? `${lower} nas horas de sol.` : `Proteja o vidro por dentro nas horas de sol. ${air}`;
    } else if (gear > 8 && devices.length) { cause = `Calor de ${list(devices)}, com ar parado em volta.`; tip = air; }
    else { cause = 'O ar novo não chega a este canto e o calor guardado no piso e nas paredes fica preso.'; tip = air; }
    const hours = hits.length / 2;
    out.push({ id: `bolsao-${r.id}`, kind: 'bolsao', level: hot ? 3 : p.temp > a.limit - 1.5 ? 2 : 1, title: `${hot ? 'Bolsão de calor' : 'Canto quente, dentro do limite'}: ${n1(p.temp)} °C`, where: r.label, when: `pior às ${fmtHour(s.hour - 0.25)}, presente ${n1(hours)} h por dia`,
      cause: `${cause} Está ${n1(p.excess)} °C acima da média da casa.`, tip, x: p.x, z: p.z, hour: s.hour });
  }
  return out;
}

/** Ganho mínimo na passagem do ar para culpar um móvel. */
const BLAME = 0.05;
function* bottleneckFindings(a: Base): Generator<number, Finding[]> {
  const inp = { items: a.input.items, isOpen: openIn(a.input.doors), shutters: a.air.shutters, windows: a.air.windows }, g = a.air.grid, out: Finding[] = [];
  const base = new Map<string, number>();
  const tall = inp.items.filter((i) => { const r = roomAt(i.x, i.z), h = i.h * (AIR_BLOCK[i.type] ?? 1); return r && r.id !== 'terraco' && !typeOf(i.type).soft && i.y < 1 && i.y + h > 0.7; });
  for (const i of tall) {
    const room = roomAt(i.x, i.z)!.id;
    if (!base.has(room)) base.set(room, pathResistance(g, room));
    const before = base.get(room)!, after = pathResistance(buildGrid({ ...inp, items: inp.items.filter((o) => o !== i) }), room, g), gain = 1 - after / before; yield 0.9;
    if (!(gain >= BLAME)) continue;
    const pass = DOORS.filter(({ o }) => o.id !== 'porta-entrada').map(({ wall: w, o }) => { const p = o.kind === 'porta-vidro' ? slidingPassage(o) : o, m = (p.a + p.b) / 2, [x, z] = w.axis === 'x' ? [m, (w.z0 + w.z1) / 2] : [(w.x0 + w.x1) / 2, m]; return { o, x, z, d: Math.hypot(x - i.x, z - i.z) }; }).sort((p, q) => p.d - q.d)[0];
    const close = pass.d < 1.3;
    out.push({ id: `gargalo-${i.id}`, kind: 'gargalo', level: gain > 0.2 ? 3 : gain > 0.1 ? 2 : 1, title: `Gargalo: ${nameOf(i)}`, where: labelOf(room), item: i.id,
      cause: `${close ? `Aperta a passagem do ar junto à ${pass.o.label.charAt(0).toLowerCase()}${pass.o.label.slice(1)}` : 'Aperta o caminho do ar dentro do cômodo'}. Sem ele, o ar chega ao cômodo com ${Math.round(gain * 100)}% menos resistência.`,
      tip: 'Teste outra posição, ou um móvel mais baixo, e veja se este aviso some.', x: close ? (i.x + pass.x) / 2 : i.x, z: close ? (i.z + pass.z) / 2 : i.z });
  }
  // Limite da própria esquadria, que nenhum móvel resolve.
  const t = GLAZED.find(({ o }) => o.kind === 'porta-vidro')!, p = slidingPassage(t.o), cm = (v: number) => Math.round(v * 100);
  if (a.input.doors[t.o.id] && mostOpen(a, 'terraco')) out.push({ id: 'porta-metade', kind: 'gargalo', level: 1, title: 'Porta do terraço abre só metade', where: labelOf(t.room), cause: `Passam ${cm(p.b - p.a)} cm dos ${cm(t.o.b - t.o.a)} cm do vão. É a passagem mais importante da sala e da escrivaninha.`,
    tip: 'Mantenha esse lado sem móveis e com a cortina recolhida.', x: (p.a + p.b) / 2, z: t.wall.z1 + 0.15 });
  return out;
}

const PLACES = new Set(['cama-casal', 'cama-bau', 'cama-solteiro', 'beliche', 'beliche-gavetas', 'cama-box', 'mini-cama', 'berco', 'sofa', 'sofa-chaise', 'poltrona', 'cadeira-gamer']);
function fanFindings(a: Base): Finding[] {
  const out: Finding[] = [], g = a.air.grid;
  if (!a.input.scenario.fans) return out;
  for (const i of a.input.items) {
    if (!JETS[i.type]) continue;
    const room = roomAt(i.x, i.z); if (!room) continue;
    const free = clearAhead(g, i), base = { kind: 'ventilador' as const, where: room.label, x: i.x, z: i.z, item: i.id };
    const spots = a.input.items.filter((o) => PLACES.has(o.type) && roomAt(o.x, o.z) === room), reach = (rot: number) => Math.max(0, ...spots.map((o) => { const c = around(g, o, 0); return c.length ? c.reduce((s, k) => s + jetSpeed(i, cx(k), cz(k), rot), 0) / c.length : jetSpeed(i, o.x, o.z, rot); }));
    const turns = Array.from({ length: 24 }, (_, k) => i.rot + k * 15).filter((r) => i.type !== 'ventilador-parede' || Math.abs((((r - i.rot) % 360) + 540) % 360 - 180) <= 60);
    const now = reach(i.rot), best = turns.reduce((p, q) => (reach(q) > reach(p) + 1e-6 ? q : p), i.rot), gain = reach(best), turn = (((best - i.rot) % 360) + 540) % 360 - 180;
    const target = spots.length ? spots.reduce((p, q) => (jetSpeed(i, q.x, q.z, best) > jetSpeed(i, p.x, p.z, best) ? q : p)) : null;
    const aim = target && turn ? `Aponte para ${nameOf(target).toLowerCase()}: giro de ${Math.abs(turn)}° no sentido ${turn > 0 ? 'anti-horário' : 'horário'}, visto de cima.` : 'Afaste o ventilador do obstáculo ou vire para o centro do cômodo.';
    if (free < 1.2) out.push({ ...base, id: `jato-${i.id}`, level: 2, title: `${nameOf(i)} sopra contra obstáculo`, cause: `Há só ${n1(free)} m livres à frente, e o jato se desfaz antes de alcançar o cômodo.`, tip: aim });
    // O ar portátil esfria o cômodo mesmo sem soprar em alguém.
    else if (!COOLERS[i.type] && target && turn && now < 0.25 && gain > now + 0.15) out.push({ ...base, id: `alvo-${i.id}`, level: 2, title: `${nameOf(i)} não sopra em ninguém`, cause: `O jato passa longe de ${nameOf(target).toLowerCase()}. Ventilador não esfria o ar: só alivia quem está no caminho do vento.`, tip: aim });
  }
  return out;
}

function sunFindings(a: Base): Finding[] {
  return GLAZED.flatMap(({ wall, o, room }): Finding[] => {
    const w = a.steps.map((s) => s.src.gains.find((q) => q.id === o.id)?.watts ?? 0), kwh = w.reduce((s, x) => s + x, 0) / 2000, peak = Math.max(...w), lit = a.steps.filter((_, k) => w[k] > peak * 0.3);
    if (kwh < 0.8 || !lit.length) return [];
    const m = (o.a + o.b) / 2, tip = o.shutter ? `${lowerTip(a.steps[w.indexOf(peak)].shutters) ?? 'Mantenha a persiana baixa'} nesse horário. Ela também segura o vento, então abra de novo depois.` : o.kind === 'porta-vidro' ? 'Feche a cortina nesse horário ou teste uma blackout com forro claro.' : 'Teste um rolô interno claro nessa janela.';
    return [{ id: `sol-${o.id}`, kind: 'sol', level: kwh > 2.5 ? 3 : kwh > 1.5 ? 2 : 1, title: `Sol pelo vidro: ${n1(kwh)} kWh por dia`, where: labelOf(room), when: `das ${fmtHour(lit[0].hour - 0.25)} às ${fmtHour(lit.at(-1)!.hour + 0.25)}`,
      cause: `${o.label} deixa entrar até ${Math.round(peak / 10) * 10} W de sol, como um aquecedor ligado.`, tip, x: m, z: wall.z1 + 0.35, hour: a.steps[w.indexOf(peak)].hour }];
  });
}

export const GROUP_LABEL: Record<OpeningGroup, string> = { quartos: 'Janelas dos quartos', cozinha: 'Janela da cozinha', terraco: 'Porta do terraço' };
/** Maior abertura do grupo ao longo do dia. */
const mostOpen = (a: Base, g: OpeningGroup) => Math.max(...a.steps.map((s) => s.windows[g]));
function openingFindings(a: Base): Finding[] {
  const out: Finding[] = [], { items, doors, scenario } = a.input, t = GLAZED.find(({ o }) => o.kind === 'porta-vidro')!, spot = { x: (t.o.a + t.o.b) / 2, z: t.wall.z1 + 0.3 };
  const most = eachOpening((g) => mostOpen(a, g)), shut = OPENING_GROUPS.filter((g) => !most[g]), crack = OPENING_GROUPS.filter((g) => most[g] === WINDOW_GAP.fresta);
  if (shut.length === OPENING_GROUPS.length) out.push({ id: 'janelas-fechadas', kind: 'abertura', level: 3, title: 'Janelas fechadas o dia todo', where: 'Casa toda', cause: 'Sem ar de fora, o calor do sol, dos aparelhos e das pessoas se acumula de um dia para o outro.', tip: 'Abra ao menos à noite e de manhã cedo, quando lá fora está mais fresco.', ...spot });
  else if (crack.length === OPENING_GROUPS.length) out.push({ id: 'janelas-fresta', kind: 'abertura', level: 2, title: 'Janelas só com fresta', where: 'Casa toda', cause: 'Pouco ar novo entra, mesmo nas horas em que estão abertas.', tip: 'Abra por inteiro nas horas em que lá fora está mais fresco que dentro.', ...spot });
  else for (const g of [...shut, ...crack]) {
    const all = GLAZED.filter(({ o }) => o.group === g), q = all.at(-1)!, p = q.o.kind === 'porta-vidro' ? slidingPassage(q.o) : q.o, off = !most[g], n = all.length > 1;
    out.push({ id: `grupo-${g}`, kind: 'abertura', level: off ? (g === 'terraco' ? 3 : 2) : 1, title: `${GROUP_LABEL[g]} ${off ? (n ? 'fechadas o dia todo' : 'fechada o dia todo') : 'só com fresta'}`, where: all.map((v) => labelOf(v.room)).join(' e '),
      cause: off ? (g === 'terraco' ? 'É a maior entrada de ar da casa, e o cenário não a abre em nenhuma hora.' : 'O cenário não abre em nenhuma hora, e o cômodo só recebe ar pela porta ou passagem.') : 'Pouco ar novo entra por aqui, mesmo nas horas em que está aberta.', tip: 'Em Cenário, abra nas horas em que lá fora está mais fresco que dentro.', x: (p.a + p.b) / 2, z: q.wall.z1 + 0.3 });
  }
  for (const { wall: w, o, room } of GLAZED) {
    const p = o.kind === 'porta-vidro' ? slidingPassage(o) : o, sh = shadesOn(w, { ...o, ...p }, items), k = covered(sh, p.b - p.a), x = (p.a + p.b) / 2, z = w.z1 + 0.3;
    if (o.kind === 'janela' && doors[o.id] === false && most[o.group!]) out.push({ id: `fechada-${o.id}`, kind: 'abertura', level: 2, title: `${o.label} fechada`, where: labelOf(room), cause: 'Com ela fechada, o cômodo só recebe ar pela porta.', tip: 'Clique na janela no modelo para abrir.', x, z });
    if (o.shutter && a.steps.every((s) => s.shutters === 1)) out.push({ id: `persiana-${o.id}`, kind: 'abertura', level: 1, title: 'Persiana fechada', where: labelOf(room), cause: 'Barra o sol, mas quase não deixa o ar passar.', tip: 'Use fechada só nas horas de sol.', x, z });
    else if (k > 0.35) out.push({ id: `coberta-${o.id}`, kind: 'abertura', level: k > 0.7 ? 2 : 1, title: `${o.label} coberta`, where: labelOf(room), cause: `${Math.round(k * 100)}% do vão tem ${list([...new Set(sh.map((q) => nameOf(q.item).toLowerCase()))])} na frente, o que reduz a entrada de ar.`, tip: 'Recolha para o lado quando não houver sol direto.', x, z });
    if (o.kind === 'porta-vidro' && !doors[o.id] && most.terraco) out.push({ id: `fechada-${o.id}`, kind: 'abertura', level: 3, title: 'Porta do terraço fechada', where: labelOf(room), cause: 'É a maior entrada de ar da casa.', tip: 'Abra a porta do terraço.', x, z });
  }
  for (const { wall: w, o } of DOORS) if (o.kind === 'porta' && o.id !== 'porta-entrada' && !doors[o.id]) {
    const m = (o.a + o.b) / 2, [x, z] = w.axis === 'x' ? [m, w.z0] : [w.x0, m];
    out.push({ id: `fechada-${o.id}`, kind: 'abertura', level: 2, title: `${o.label} fechada`, where: labelOf(o.id.replace('porta-', '')), cause: 'O ar não atravessa o cômodo e o calor fica preso.', tip: 'Deixe aberta quando puder, com calço para o vento não bater.', x, z });
  }
  return out;
}

function houseFinding(a: Base): Finding[] {
  const w = WALLS.find((w) => w.id === 'entrada')!, o = w.openings![0], s = a.air, m3h = (q: number) => Math.round((q * 3600) / 10) * 10;
  if (a.input.doors[o.id] || !Object.values(s.windows).some(Boolean)) return [];
  const g = buildGrid({ items: a.input.items, isOpen: (id) => id === o.id || openIn(a.input.doors)(id), shutters: s.shutters, windows: s.windows });
  const now = m3h(intake(s.wind)), then = m3h(intake(windFlow(g, a.input.scenario)));
  if (then <= now) return [];
  return [{ id: 'fachada-unica', kind: 'casa', level: 2, title: 'Ar entra e sai pelo mesmo lado', where: 'Casa toda', cause: `Todas as janelas ficam na mesma fachada, então o vento não atravessa a casa. A passagem pelo vento é de cerca de ${now} m³/h; com a porta de entrada aberta iria a ${then} m³/h.`,
    tip: 'Nos horários frescos, abra a porta de entrada por alguns minutos, se for seguro. Clique nela no modelo para ver o efeito.', x: (o.a + o.b) / 2, z: w.z0 - 0.35 }];
}

export function* diagnose(a: Base): Generator<number, Finding[]> {
  const pockets = pocketFindings(a), narrow = yield* bottleneckFindings(a); yield 0.98;
  return [...pockets, ...narrow, ...fanFindings(a), ...sunFindings(a), ...openingFindings(a), ...houseFinding(a)].sort((p, q) => q.level - p.level);
}
