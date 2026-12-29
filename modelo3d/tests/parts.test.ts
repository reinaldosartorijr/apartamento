import { Box3, CylinderGeometry, Vector3, type Mesh, type MeshStandardMaterial } from 'three';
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

describe('desenho do aspirador robô', () => {
  const draw = (e: Partial<Item> = {}) => { const g = build('aspirador-robo', e); g.updateMatrixWorld(true); return g; };
  it.each([['de referência', {}], ['mínimas', { w: 0.01, d: 0.01, h: 0.01 }], ['com 2 m de largura', { w: 2 }]])('aspirador ocupa as medidas sem passar delas: %s', (_, e: Partial<Item>) => {
    const t = { ...typeOf('aspirador-robo'), ...e }, b = new Box3().setFromObject(draw(e)), s = b.getSize(new Vector3());
    expect(s.x).toBeCloseTo(t.w, 3); expect(s.y).toBeCloseTo(t.h, 3); expect(s.z).toBeCloseTo(t.d, 3);
    expect(b.min.x).toBeCloseTo(-t.w / 2, 3); expect(b.min.y).toBeCloseTo(0, 3); expect(b.min.z).toBeCloseTo(-t.d / 2, 3);
  });
  /** Peças do desenho, com a caixa e a cor de cada uma. O robô é o maior cilindro; a torre, a maior peça que chega ao topo. */
  const pieces = (e: Partial<Item> = {}) => {
    const all: { round: boolean; box: Box3; size: Vector3; color: string }[] = [];
    draw(e).traverse((o) => { const m = o as Mesh; if (!m.isMesh) return; const box = new Box3().setFromObject(m); all.push({ round: m.geometry instanceof CylinderGeometry, box, size: box.getSize(new Vector3()), color: `#${(m.material as MeshStandardMaterial).color.getHexString()}` }); });
    const h = e.h ?? typeOf('aspirador-robo').h, big = (l: typeof all) => l.reduce((a, b) => (b.size.x * b.size.y * b.size.z > a.size.x * a.size.y * a.size.z ? b : a));
    expect(all.some((p) => p.round)).toBe(true);
    return { all, robot: big(all.filter((p) => p.round)), tower: big(all.filter((p) => !p.round && Math.abs(p.box.max.y - h) < 1e-3)) };
  };
  it.each([['de referência', {}], ['largo e raso', { w: 0.43, d: 0.34, h: 0.59 }], ['estreito e fundo', { w: 0.2, d: 0.6 }], ['com 2 m de largura', { w: 2 }], ['baixo', { h: 0.2 }]])('robô é redondo, fica à frente e cabe no vão: %s', (_, e: Partial<Item>) => {
    const { all, robot, tower } = pieces(e), c = robot.box.getCenter(new Vector3()), r = robot.size.x / 2, h = e.h ?? typeOf('aspirador-robo').h;
    expect(robot.size.x).toBeCloseTo(robot.size.z, 3); expect(c.x).toBeCloseTo(0, 3); expect(c.z).toBeGreaterThan(0);
    // Apoiado na rampa, sem flutuar, e com tudo o que é redondo abaixo da torre.
    expect(robot.box.min.y).toBeCloseTo(h * 0.03, 3);
    for (const p of all) if (p.round) expect(p.box.max.y).toBeLessThan(tower.box.min.y);
    // Nenhuma lateral nem o fundo do vão entra no robô.
    for (const { round, box } of all) if (!round && box.min.y < robot.box.max.y - 1e-4 && box.max.y > robot.box.min.y + 1e-4) expect(Math.hypot(Math.max(box.min.x - c.x, 0, c.x - box.max.x), Math.max(box.min.z - c.z, 0, c.z - box.max.z))).toBeGreaterThan(r);
  });
  it('cor muda a torre e o robô, e não os detalhes escuros', () => {
    const a = pieces(), b = pieces({ color: '#2f6f8f' }), dark = (p: typeof a) => p.all.filter((o) => o.color === '#1f2125').length;
    for (const p of [a.robot, a.tower]) expect(p.color).toBe('#f4f4f2');
    for (const p of [b.robot, b.tower]) expect(p.color).toBe('#2f6f8f');
    expect(dark(a)).toBeGreaterThan(0); expect(dark(b)).toBe(dark(a));
  });
});
