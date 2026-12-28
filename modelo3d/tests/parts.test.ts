import { Box3, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { CATALOG, typeOf, type TypeId } from '../src/data/catalog';
import type { Item } from '../src/data/currentLayout';
import { buildItem } from '../src/scene/furniture';
import { keepOpen, partsOf, setPart, stepParts } from '../src/scene/parts';

// Rede e palhinha desenham a textura em um canvas, que não existe fora do navegador.
const ctx: unknown = new Proxy({}, { get: () => () => ctx, set: () => true });
vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });

const build = (type: TypeId, e: Partial<Item> = {}) => { const t = typeOf(type); return buildItem({ id: 'x', type, x: 0, z: 0, y: 0, rot: 0, w: t.w, d: t.d, h: t.h, color: t.color, ...e }); };
const kinds = (type: TypeId) => partsOf(build(type)).map((p) => p.kind).sort().join(' ');
const OPENS: TypeId[] = ['aparador', 'escrivaninha', 'bancada-pia', 'balcao', 'bancada-apoio', 'balcao-nicho', 'armario-aereo', 'armario-portas', 'armario-correr', 'armario-basculante', 'criado-mudo', 'guarda-roupa', 'guarda-roupa-portas', 'comoda', 'mini-cama', 'guarda-roupa-palhinha', 'roupeiro-planejado', 'roupeiro-infantil', 'beliche-gavetas', 'armario-ponte', 'espelheira', 'cofre'];

describe('portas e gavetas dos móveis', () => {
  it('só armários e gaveteiros abrem', () => {
    expect((Object.keys(CATALOG) as TypeId[]).filter((t) => partsOf(build(t)).length).sort()).toEqual([...OPENS].sort());
  });
  it('cada móvel tem as peças certas', () => {
    expect(kinds('bancada-pia')).toBe('gaveta gaveta gaveta porta porta');
    expect(kinds('comoda')).toBe('gaveta gaveta gaveta gaveta');
    expect(kinds('guarda-roupa')).toBe('correr correr');
    expect(kinds('beliche-gavetas')).toBe('gaveta gaveta');
    expect(kinds('roupeiro-infantil')).toBe('gaveta gaveta porta porta porta porta');
    expect(kinds('armario-basculante')).toBe('basculante');
    expect(kinds('cofre')).toBe('porta');
  });
  it.each(OPENS)('%s: cada peça abre para a frente, sem passar dos lados nem do topo, e fecha no mesmo lugar', (type) => {
    const g = build(type), t = typeOf(type), size = (o = g as Parameters<Box3['setFromObject']>[0]) => { g.updateMatrixWorld(true); return new Box3().setFromObject(o); };
    for (const p of partsOf(g)) {
      const before = size(p.obj); p.set(1); const b = size(p.obj);
      if (p.kind === 'correr') { expect(b.min.x).toBeGreaterThan(-t.w / 2 - 0.02); expect(b.max.x).toBeLessThan(t.w / 2 + 0.02); }
      else {
        expect(b.max.z).toBeGreaterThan(before.max.z + 0.1);
        // Folga de 5 cm para o puxador, que fica do lado de fora da folha aberta.
        expect(b.min.x).toBeGreaterThan(-t.w / 2 - 0.05); expect(b.max.x).toBeLessThan(t.w / 2 + 0.05); expect(b.max.y).toBeLessThan(t.h + 0.05);
      }
      p.set(0); const c = size(p.obj); expect(c.min.distanceTo(before.min) + c.max.distanceTo(before.max)).toBeLessThan(1e-6);
    }
  });
  it('anima até o fim e para', () => {
    const parts = partsOf(build('comoda')); setPart(parts, parts[0], true);
    expect(stepParts(parts, 0.1)).toBe(true); for (let i = 0; i < 10; i++) stepParts(parts, 0.1);
    expect(parts[0].t).toBe(1); expect(parts[1].t).toBe(0); expect(stepParts(parts, 0.1)).toBe(false);
  });
  it('porta de correr: abrir uma folha fecha a outra', () => {
    const parts = partsOf(build('guarda-roupa')); for (const p of parts) setPart(parts, p, true);
    expect(parts.map((p) => p.open)).toEqual([false, true]);
  });
  it('trocar a cor não fecha o que estava aberto', () => {
    const a = partsOf(build('criado-mudo')), b = partsOf(build('criado-mudo', { color: '#112233' })); a[1].open = true; a[1].t = 1; keepOpen(a, b);
    expect(b.map((p) => p.open)).toEqual([false, true]); expect(b[1].obj.getWorldPosition(new Vector3()).z).toBeGreaterThan(0.1);
  });
});

describe('desenho do encosto de cama', () => {
  const draw = (e: Partial<Item> = {}) => { const g = build('encosto-cama', e); g.updateMatrixWorld(true); return g; };
  it.each([['de referência', {}], ['mínimas', { w: 0.01, d: 0.01, h: 0.01 }], ['com 4 m de largura', { w: 4 }]])('encosto fica dentro das medidas: %s', (_, e: Partial<Item>) => {
    const t = { ...typeOf('encosto-cama'), ...e }, b = new Box3().setFromObject(draw(e)), s = b.getSize(new Vector3());
    // Ocupa a medida toda e não passa dela.
    expect(s.x).toBeCloseTo(t.w, 3); expect(s.y).toBeCloseTo(t.h, 3); expect(s.z).toBeCloseTo(t.d, 3);
    expect(b.min.x).toBeCloseTo(-t.w / 2, 3); expect(b.min.y).toBeCloseTo(0, 3); expect(b.min.z).toBeCloseTo(-t.d / 2, 3);
  });
  it('encosto mais largo tem mais gomos', () => {
    const pieces = (w: number) => { let n = 0; draw({ w }).traverse((o) => { if ('isMesh' in o) n++; }); return n; };
    expect(pieces(0.1)).toBe(2); expect(pieces(1.4)).toBe(8); expect(pieces(2)).toBeGreaterThan(pieces(1.4));
  });
});
