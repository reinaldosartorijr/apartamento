/** Controla a análise de conforto: quando recalcular, o que mostrar e em que hora. */
import { analyzeSteps, type Analysis, type ComfortInput } from '../comfort/index';
import { readScenario } from '../comfort/scenario';
import type { OpeningGroup } from '../data/apartment';
import { DEFAULT_SCENARIO, tempFor, type Day, type OpeningPlan, type Scenario } from '../data/climate';
import ComfortWorker from '../comfort/worker?worker&inline';
import { ComfortLayer } from '../scene/comfort';

const KEY = 'apartamento-3d:conforto';
/** Espera depois da última mudança (s) e, se o navegador recusar o worker, tempo de cálculo por quadro (ms). */
const SETTLE = 0.3, BUDGET = 11;
export type LayerId = 'heat' | 'flow' | 'pockets' | 'marks';

function loadScenario(): Scenario { try { return readScenario(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return { ...DEFAULT_SCENARIO }; } }

export class Comfort {
  layer = new ComfortLayer();
  on = false; scenario = loadScenario();
  result: Analysis | null = null;
  /** 0 a 1 durante o cálculo; null quando está em dia. */
  progress: number | null = null;
  onChange = () => {}; onProgress = () => {}; onResult = () => {}; onHour = () => {};
  private worker: Worker | null = null; private job: Generator<number, Analysis> | null = null; private input: ComfortInput | null = null; private wait = 0; private hour = -1;

  toggle(on: boolean) { this.on = on; this.layer.group.visible = on; this.hour = -1; if (!on) { this.cancel(); this.input = this.result?.input ?? null; this.progress = null; } this.onChange(); }
  setScenario(p: Partial<Scenario>) { this.scenario = { ...this.scenario, ...p }; try { localStorage.setItem(KEY, JSON.stringify(this.scenario)); } catch { /* segue sem gravar */ } this.onChange(); }
  setOpening(g: OpeningGroup, p: Partial<OpeningPlan>) { const o = this.scenario.openings; this.setScenario({ openings: { ...o, [g]: { ...o[g], ...p } } }); }
  /** Volta o cenário inteiro ao padrão, inclusive persianas e temperatura. Móveis, portas e data ficam como estão. */
  resetScenario() { this.scenario = { ...DEFAULT_SCENARIO }; try { localStorage.removeItem(KEY); } catch { /* segue sem gravar */ } this.onChange(); }
  get isDefault() { return !this.scenario.temp && (Object.keys(DEFAULT_SCENARIO) as (keyof Scenario)[]).every((k) => JSON.stringify(this.scenario[k]) === JSON.stringify(DEFAULT_SCENARIO[k])); }
  private plain: { from: Scenario; s: Scenario } | null = null;
  /** Cenário que vale para a data: fora de hoje, sem a temperatura informada. Devolve sempre o mesmo objeto, para não recalcular à toa. */
  scenarioFor(date: Day): Scenario {
    if (!this.scenario.temp || tempFor(this.scenario, date)) return this.scenario;
    if (this.plain?.from !== this.scenario) this.plain = { from: this.scenario, s: { ...this.scenario, temp: null } };
    return this.plain!.s;
  }
  shows(id: LayerId) { return this.layer[id].visible; }
  show(id: LayerId, v: boolean) { this.layer[id].visible = v; this.onChange(); }

  private cancel() { this.worker?.terminate(); this.worker = null; this.job = null; this.wait = 0; }
  private start(input: ComfortInput) {
    const fallback = () => { this.cancel(); this.job = analyzeSteps(input); };
    try {
      const w = new ComfortWorker(); this.worker = w;
      w.onmessage = (e: MessageEvent<{ progress?: number; result?: Analysis }>) => { if (w !== this.worker) return; if (e.data.result) this.finish(e.data.result); else { this.progress = e.data.progress ?? 0; this.onProgress(); } };
      w.onerror = () => { if (w === this.worker) fallback(); };
      w.postMessage({ ...input, items: input.items.map((i) => ({ ...i })) });
    } catch { fallback(); }
  }
  private finish(a: Analysis) { this.cancel(); this.result = a; this.progress = null; this.hour = -1; this.layer.setAnalysis(a); this.onResult(); this.onChange(); }

  /** Chamado a cada quadro. `busy` é verdadeiro enquanto um móvel é arrastado. */
  frame(dt: number, now: ComfortInput, hour: number, busy: boolean) {
    if (!this.on) return;
    if (!busy && !same(this.input, now)) { this.cancel(); this.input = now; this.wait = SETTLE; this.progress = 0; this.onChange(); }
    else if (this.wait > 0) { if (!busy) this.wait -= dt; if (this.wait <= 0) this.start(this.input!); }
    else if (this.job && !busy) {
      const end = performance.now() + BUDGET;
      do {
        const r = this.job.next();
        if (r.done) { this.finish(r.value); break; }
        this.progress = r.value;
      } while (performance.now() < end);
      if (this.job) this.onProgress();
    }
    if (this.result && Math.abs(hour - this.hour) > 0.04) { this.hour = hour; this.layer.setHour(hour); this.onHour(); }
    this.layer.update(dt);
  }
}
function same(a: ComfortInput | null, b: ComfortInput) {
  return !!a && a.items === b.items && a.facade === b.facade && a.scenario === b.scenario
    && a.date.y === b.date.y && a.date.m === b.date.m && a.date.d === b.date.d && Object.keys(b.doors).every((k) => a.doors[k] === b.doors[k]);
}
