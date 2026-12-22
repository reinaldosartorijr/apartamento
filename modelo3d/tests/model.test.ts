import { Box3, Vector3, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { CEILING, CLADDINGS, ROOMS, SLABS, WALLS, roomAt } from '../src/data/apartment';
import { CURRENT_ITEMS, type Item } from '../src/data/currentLayout';
import { CATALOG, typeOf } from '../src/data/catalog';
import { COOL_ITEMS, OFFICE_ITEMS } from '../src/data/ideas';
import { CEILING_LIGHTS, POINTS } from '../src/data/utilities';
import { SITE } from '../src/data/site';
import { DOORS, SOLIDS, WALKER_RADIUS, blocksDoor, cornerBenchParts, doorGeometry, freeSpot, hitsWall, isFree, itemsOverlap, resolve, snap, walkSolids, warnings } from '../src/editor/rules';
import { exportLayout, importLayout } from '../src/editor/layoutFile';
import { buildItem } from '../src/scene/furniture';
import { sunDay, sunPosition, sunVector } from '../src/sun/sun';

const make = (type: keyof typeof CATALOG, x = 3, z = 2, e: Partial<Item> = {}): Item => {
  const t = typeOf(type);
  return { id: 'novo', type, x, z, y: t.y ?? 0, rot: 0, w: t.w, d: t.d, h: t.h, color: t.color, ...e };
};

/** Pontos aonde se chega a pé a partir da entrada, com as portas abertas. */
function walkable(items: Item[], g = 0.04): [number, number][] {
  const solids = walkSolids(items, () => true), key = (a: number, b: number) => `${a},${b}`;
  const start: [number, number] = [Math.round(2.1 / g), Math.round(3.3 / g)];
  const seen = new Set([key(...start)]), queue = [start], out: [number, number][] = [];
  expect(isFree(start[0] * g, start[1] * g, solids)).toBe(true);
  for (let n = 0; n < queue.length; n++) {
    const [a, b] = queue[n]; out.push([a * g, b * g]);
    for (const [p, q] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]] as [number, number][]) {
      if (seen.has(key(p, q)) || p * g < -1 || p * g > 10 || q * g < -2 || q * g > 5) continue;
      seen.add(key(p, q));
      if (isFree(p * g, q * g, solids)) queue.push([p, q]);
    }
  }
  return out;
}

describe('planta', () => {
  it.each(ROOMS.map((r) => [r.label, r] as const))('%s bate com a cota impressa (3 cm)', (_, r) => {
    expect(Math.abs(r.rect.x1 - r.rect.x0 - r.nominal.w)).toBeLessThanOrEqual(0.0301);
    expect(Math.abs(r.rect.z1 - r.rect.z0 - r.nominal.d)).toBeLessThanOrEqual(0.0301);
  });
  it('vãos ficam dentro das paredes', () => {
    for (const { wall: w, o } of DOORS) {
      const [a, b] = w.axis === 'x' ? [w.x0, w.x1] : [w.z0, w.z1];
      expect(o.a).toBeGreaterThanOrEqual(a); expect(o.b).toBeLessThanOrEqual(b); expect(o.y1).toBeLessThan(CEILING);
    }
  });
  it('nenhuma parede invade cômodo, exceto shafts e a parede da porta do dormitório 1', () => {
    for (const w of WALLS) {
      if (w.kind === 'shaft' || w.id === 'entrada-dorm1') continue;
      for (const r of ROOMS) {
        const ix = Math.min(w.x1, r.rect.x1) - Math.max(w.x0, r.rect.x0), iz = Math.min(w.z1, r.rect.z1) - Math.max(w.z0, r.rect.z0);
        expect(ix > 0.001 && iz > 0.001, `${w.id} x ${r.id}`).toBe(false);
      }
    }
  });
  it('laje cobre todos os cômodos', () => {
    for (const r of ROOMS) expect(SLABS.some((s) => r.spot.x > s.x0 && r.spot.x < s.x1 && r.spot.z > s.z0 && r.spot.z < s.z1), r.id).toBe(true);
  });
  it('área privativa com paredes fica perto de 42 m²', () => {
    const area = SLABS.reduce((s, r) => s + (r.x1 - r.x0) * (r.z1 - r.z0), 0);
    expect(area).toBeGreaterThan(39); expect(area).toBeLessThan(45);
  });
  it('revestimentos citam paredes existentes', () => {
    for (const c of CLADDINGS) expect(WALLS.some((w) => w.id === c.wall)).toBe(true);
  });
  it('tomadas e interruptores estão encostados em parede', () => {
    for (const p of POINTS.filter((p) => ['tomada10', 'tomada20', 'interruptor', 'interfone', 'quadro'].includes(p.kind))) {
      const near = SOLIDS.some((b) => p.x > b.x0 - 0.03 && p.x < b.x1 + 0.03 && p.z > b.z0 - 0.03 && p.z < b.z1 + 0.03);
      expect(near, `${p.label} ${p.x},${p.z}`).toBe(true);
    }
    for (const l of CEILING_LIGHTS) expect(roomAt(l.x, l.z)?.id).toBe(l.room);
  });
});

describe('móveis atuais', () => {
  it.each(CURRENT_ITEMS.map((i) => [i.name ?? typeOf(i.type).label, i] as const))('%s sem conflito', (_, i) => {
    expect(hitsWall(i)).toBe(false);
    expect(warnings(i, CURRENT_ITEMS)).toEqual([]);
  });
  it('cozinha: armário sobre a geladeira vai da parede da entrada ao armário do micro-ondas', () => {
    const room = ROOMS.find((r) => r.id === 'cozinha')!.rect, by = (n: string) => CURRENT_ITEMS.find((i) => i.name === n)!;
    const over = by('Armário sobre a geladeira'), next = by('Armário sobre o micro-ondas'), fridge = CURRENT_ITEMS.find((i) => i.type === 'geladeira')!;
    const z0 = (i: Item) => i.z - i.w / 2, z1 = (i: Item) => i.z + i.w / 2;
    expect(z0(over)).toBeLessThanOrEqual(z0(fridge)); expect(z1(over)).toBeGreaterThanOrEqual(z1(fridge));
    expect(over.y).toBeGreaterThan(fridge.y + fridge.h);
    expect(z0(over)).toBeCloseTo(z1(next)); expect(room.z1 - z1(over)).toBeLessThan(0.02);
    expect([over.type, over.y, over.h, over.d]).toEqual([next.type, next.y, next.h, next.d]);
  });
  it('cozinha: fruteira encostada na parede, entre a máquina e o armário, que vai até o fim da divisória', () => {
    const by = (t: string) => CURRENT_ITEMS.find((i) => i.type === t)!, wall = WALLS.find((w) => w.id === 'divisoria-cozinha')!;
    const cart = by('fruteira'), washer = by('lava-seca'), cabinet = by('bancada-apoio');
    const before = cart.z - cart.w / 2 - (washer.z + washer.d / 2), after = cabinet.z - cabinet.w / 2 - (cart.z + cart.w / 2);
    for (const gap of [before, after]) { expect(gap).toBeGreaterThanOrEqual(0); expect(gap).toBeLessThan(0.02); }
    expect(wall.x0 - (cart.x + cart.d / 2)).toBeLessThan(0.02); expect(cart.h).toBeLessThan(cabinet.h);
    expect(cabinet.z + cabinet.w / 2).toBeCloseTo(wall.z1);
  });
  it('pia: três gavetas do lado da geladeira e duas portas do lado do cooktop', () => {
    const by = (t: string) => CURRENT_ITEMS.find((i) => i.type === t)!, sink = by('bancada-pia');
    const g = buildItem(sink); g.position.set(sink.x, sink.y, sink.z); g.rotation.y = (sink.rot * Math.PI) / 180; g.updateMatrixWorld(true);
    // Frentes: chapas de 1,8 cm de espessura na face da bancada.
    const fronts = g.children.map((o) => new Box3().setFromObject(o as Mesh)).filter((b) => Math.abs(b.max.x - b.min.x - 0.018) < 1e-6)
      .map((b) => ({ z: b.getCenter(new Vector3()).z, h: b.max.y - b.min.y }));
    const drawers = fronts.filter((f) => f.h < 0.3), doors = fronts.filter((f) => f.h > 0.6);
    expect([drawers.length, doors.length]).toEqual([3, 2]);
    expect(by('geladeira').z).toBeGreaterThan(sink.z); expect(by('bancada-cooktop').z).toBeLessThan(sink.z);
    for (const a of drawers) for (const b of doors) expect(a.z).toBeGreaterThan(b.z);
  });
  it('lavanderia: bancada contínua do cooktop à janela, com a máquina à direita', () => {
    const by = (t: string) => CURRENT_ITEMS.find((i) => i.type === t)!;
    const [cook, mid, tank, washer] = ['bancada-cooktop', 'balcao-nicho', 'bancada-tanque', 'lava-seca'].map(by);
    const z0 = (i: Item) => i.z - i.w / 2, z1 = (i: Item) => i.z + i.w / 2, front = (i: Item) => i.x + i.d / 2;
    expect(z1(mid)).toBeCloseTo(z0(cook)); expect(z1(tank)).toBeCloseTo(z0(mid)); expect(z0(tank)).toBeLessThan(0.05);
    for (const i of [mid, tank]) expect(i.h).toBe(cook.h);
    expect(front(mid)).toBeCloseTo(front(tank)); expect(front(mid)).toBeGreaterThan(front(cook) + 0.1);
    expect(washer.x - washer.w / 2).toBeGreaterThan(front(tank)); expect(washer.z - washer.d / 2).toBeLessThan(0.05);
  });
  it('dá para caminhar da entrada a todos os cômodos', () => {
    const reached = new Set(walkable(CURRENT_ITEMS).map(([x, z]) => roomAt(x, z)?.id).filter(Boolean));
    expect([...reached].sort()).toEqual(ROOMS.map((r) => r.id).sort());
    expect(reached.size).toBe(7);
  });
  it.each(COOL_ITEMS.map((i) => [i.name ?? typeOf(i.type).label, i] as const))('ideia mais fresca: %s sem conflito', (_, i) => {
    expect(warnings(i, COOL_ITEMS)).toEqual([]);
  });
  it('ideia mais fresca: ids únicos, todos os cômodos a pé e arquivo que volta igual', () => {
    expect(new Set(COOL_ITEMS.map((i) => i.id)).size).toBe(COOL_ITEMS.length);
    const reached = new Set(walkable(COOL_ITEMS).map(([x, z]) => roomAt(x, z)?.id).filter(Boolean));
    expect([...reached].sort()).toEqual(ROOMS.map((r) => r.id).sort());
    expect(importLayout(exportLayout('Mais fresco', COOL_ITEMS))).toEqual({ name: 'Mais fresco', items: COOL_ITEMS });
  });
  it.each(OFFICE_ITEMS.map((i) => [i.name ?? typeOf(i.type).label, i] as const))('quarto e escritório: %s sem conflito', (_, i) => {
    expect(warnings(i, OFFICE_ITEMS)).toEqual([]);
  });
  it('quarto e escritório: ids únicos, todos os cômodos a pé e arquivo que volta igual', () => {
    expect(new Set(OFFICE_ITEMS.map((i) => i.id)).size).toBe(OFFICE_ITEMS.length);
    const reached = new Set(walkable(OFFICE_ITEMS).map(([x, z]) => roomAt(x, z)?.id).filter(Boolean));
    expect([...reached].sort()).toEqual(ROOMS.map((r) => r.id).sort());
    expect(importLayout(exportLayout('Quarto e escritório', OFFICE_ITEMS))).toEqual({ name: 'Quarto e escritório', items: OFFICE_ITEMS });
  });
  it('quarto e escritório: sai o que o dono pediu, e há dois postos de trabalho', () => {
    const count = (t: keyof typeof CATALOG) => OFFICE_ITEMS.filter((i) => i.type === t).length;
    for (const t of ['guarda-roupa', 'criado-mudo', 'tv-parede', 'ventilador-coluna', 'escrivaninha', 'monitor'] as const) expect(count(t), t).toBe(0);
    expect(count('cadeira')).toBe(0);
    for (const t of ['gabinete-gamer', 'monitor-braco', 'notebook', 'cadeira-gamer'] as const) expect(count(t), t).toBe(2);
  });
  it('quarto e escritório: janela livre de armários e ao menos 60 cm entre a bancada e a cama', () => {
    const { o } = DOORS.find((d) => d.o.id === 'janela-dorm1')!, by = (t: string) => OFFICE_ITEMS.find((i) => i.type === t)!, desk = by('bancada-dupla'), bed = by('cama-bau');
    expect(desk.y + desk.h).toBeLessThan(o.y0);
    const high = OFFICE_ITEMS.filter((i) => roomAt(i.x, i.z)?.id === 'dorm1' && i.h > 0.5 && i.y + i.h > o.y0 && i.z < 0.6 && typeOf(i.type).mount === 'parede');
    for (const i of high) expect(i.x + i.d / 2).toBeLessThan(o.a);
    expect(bed.z - bed.d / 2 - (desk.z + desk.d / 2)).toBeGreaterThanOrEqual(0.6);
  });
  it('quarto e escritório: canto alemão encosta nas duas paredes e a mesa alcança os dois assentos', () => {
    const room = ROOMS.find((r) => r.id === 'estar')!.rect, by = (t: string) => OFFICE_ITEMS.find((i) => i.type === t)!, bench = by('canto-alemao'), table = by('mesa-redonda'), { seat } = cornerBenchParts(bench.w, bench.d);
    const right = bench.x + bench.w / 2, back = bench.z + bench.d / 2;
    for (const gap of [room.x1 - right, room.z1 - back]) { expect(gap).toBeGreaterThanOrEqual(0); expect(gap).toBeLessThan(0.02); }
    for (const over of [table.x + table.w / 2 - (right - seat), table.z + table.d / 2 - (back - seat)]) { expect(over).toBeGreaterThan(0); expect(over).toBeLessThan(0.1); }
  });
  it('dormitório 2: guarda-roupa no canto da janela, seguido do armário e da estante sobre o berço', () => {
    const room = ROOMS.find((r) => r.id === 'dorm2')!.rect, by = (n: string) => CURRENT_ITEMS.find((i) => i.name === n)!;
    const tall = by('Guarda-roupa do canto'), over = by('Armário sobre o berço'), shelf = by('Estante sobre o berço'), crib = CURRENT_ITEMS.find((i) => i.type === 'berco')!;
    const z0 = (i: Item) => i.z - i.w / 2, z1 = (i: Item) => i.z + i.w / 2;
    expect(z0(tall) - room.z0).toBeLessThan(0.05);
    for (const i of [tall, over, shelf]) expect(room.x1 - (i.x + i.d / 2)).toBeLessThan(0.02);
    expect(Math.abs(z0(over) - z1(tall))).toBeLessThan(0.02); expect(Math.abs(z0(shelf) - z1(over))).toBeLessThan(0.02);
    for (const i of [over, shelf]) expect(i.y + i.h).toBeCloseTo(tall.h);
    expect(z0(crib)).toBeGreaterThan(z1(tall)); expect(crib.h).toBeLessThan(over.y);
  });
  it('portas fechadas e paredes seguram quem caminha', () => {
    const solids = walkSolids([], () => false);
    let [x, z] = [5.2, 0.5];
    for (let k = 0; k < 400; k++) [x, z] = resolve(x, z + 0.03, solids);
    expect(z).toBeLessThanOrEqual(1.7 - WALKER_RADIUS + 0.01);
  });
  it('bancada entre cozinha e sala continua a parede divisória, com prateleiras para a cozinha', () => {
    const b = CURRENT_ITEMS.find((i) => i.name === 'Bancada entre cozinha e sala')!, wall = WALLS.find((w) => w.id === 'divisoria-cozinha')!;
    const [x0, x1] = [b.x - b.d / 2, b.x + b.d / 2], z0 = b.z - b.w / 2;
    expect(b.rot).toBe(-90);
    expect(x0).toBeLessThan(wall.x1); expect(x1).toBeGreaterThan(wall.x1);
    expect(z0).toBeGreaterThanOrEqual(wall.z1); expect(z0 - wall.z1).toBeLessThan(0.1);
  });
});

describe('móveis do quarto infantil', () => {
  it('catálogo traz as medidas informadas pelo dono', () => {
    const size = (t: keyof typeof CATALOG) => [typeOf(t).w, typeOf(t).d, typeOf(t).h];
    expect(size('cama-box')).toEqual([1.88, 0.88, 0.6]); expect(size('mini-cama')).toEqual([1.94, 0.95, 0.6]);
    expect(size('guarda-roupa-palhinha')).toEqual([1.785, 0.45, 2]); expect(size('estante-aco')).toEqual([0.77, 0.25, 0.77]);
  });
  it('box cabe na parede direita do dormitório 2, mas na esquerda trava a porta', () => {
    const right = make('cama-box', 5.995, 0.39, { rot: -90 }), left = make('cama-box', 4.625, 0.39, { rot: 90 });
    expect(warnings(right, [])).toEqual([]); expect(warnings(left, []).join()).toContain('Porta do dormitório 2');
  });
});

describe('editor', () => {
  it('ir para o cômodo a pé não cai dentro de um móvel', () => {
    const room = ROOMS.find((r) => r.id === 'dorm2')!, solids = walkSolids([make('mesa-infantil', room.spot.x, room.spot.z)], () => true);
    expect(isFree(room.spot.x, room.spot.z, solids)).toBe(false);
    const [x, z] = freeSpot(room, solids); expect(isFree(x, z, solids)).toBe(true); expect(roomAt(x, z)?.id).toBe('dorm2');
  });
  it('folha da porta segue a planta e a ponta dela conta como obstáculo', () => {
    const { wall, o } = DOORS.find((d) => d.o.id === 'porta-dorm2')!, g = doorGeometry(wall, o);
    expect(g.len).toBeCloseTo(0.72); expect(g.hinge[0] - 4.185).toBeCloseTo(0.645);
    const at = (r: number) => make('sob-medida', g.hinge[0] + r * Math.SQRT1_2 + 0.1, g.hinge[1] - r * Math.SQRT1_2 - 0.1, { w: 0.2, d: 0.2 });
    expect(blocksDoor(at(g.len - 0.01), wall, o)).toBe(true); expect(blocksDoor(at(g.len + 0.01), wall, o)).toBe(false);
  });
  it('detecta sobreposição, parede e porta bloqueada', () => {
    expect(itemsOverlap(make('rack', 3, 2), { ...make('sofa', 3.2, 2), id: 'b' })).toBe(true);
    expect(itemsOverlap(make('cadeira', 3, 2), { ...make('mesa-jantar', 3, 2.3), id: 'b' })).toBe(false);
    expect(hitsWall(make('rack', 4.1, 1))).toBe(true);
    expect(warnings(make('rack', 5.2, 1.4), []).join()).toContain('Porta do dormitório 2');
  });
  it('canto vazio do sofá em L não conta como ocupado', () => {
    const sofa = { ...make('sofa-chaise', 0, 0, { w: 2, d: 1.4 }), id: 's' };
    expect(itemsOverlap(sofa, make('criado-mudo', -0.75, 0.5))).toBe(false);
    expect(itemsOverlap(sofa, make('criado-mudo', 0.75, 0.5))).toBe(true);
    expect(itemsOverlap({ ...sofa, rot: 90 }, make('criado-mudo', 0.5, 0.75))).toBe(false);
    expect(itemsOverlap({ ...sofa, rot: 90 }, make('criado-mudo', 0.5, -0.75))).toBe(true);
  });
  it('vão interno do canto alemão não conta como ocupado', () => {
    const bench = { ...make('canto-alemao', 0, 0), id: 'c' };
    expect(itemsOverlap(bench, make('cesto', 0.35, 0.35))).toBe(false); expect(itemsOverlap(bench, make('cesto', -0.45, 0.35))).toBe(true);
    expect(itemsOverlap({ ...bench, rot: 180 }, make('cesto', -0.35, -0.35))).toBe(false); expect(itemsOverlap({ ...bench, rot: 180 }, make('cesto', 0.45, -0.35))).toBe(true);
  });
  it('item de parede gira e encosta na parede mais próxima', () => {
    const tv = snap(make('tv-parede'), 4.0, 1.0, []);
    expect(tv.rot).toBe(-90); expect(tv.x).toBeCloseTo(4.045 - 0.037, 3); expect(hitsWall(tv)).toBe(false);
    const c = snap(make('cortina-blackout'), 7.7, 0.1, []);
    expect(c.rot).toBe(0); expect(c.z).toBeCloseTo(0.052, 3);
  });
  it('ventilador de teto vai para um ponto de luz e avisa altura das pás', () => {
    const f = snap(make('ventilador-teto'), 7.5, 1.5, []);
    expect([f.x, f.z]).toEqual([7.75, 1.27]); expect(f.y + f.h).toBeCloseTo(CEILING);
    expect(warnings(f, []).join()).toContain('Pás a 2,20 m');
  });
  it('ventilador compacto fica com as pás a 2,30 m, sem aviso, e avisa se for mais alto', () => {
    for (const [x, z] of [[7.75, 1.27], [5.31, 0.57], [2.85, 3.12], [2.85, 1.03]]) {
      const f = snap(make('ventilador-plafon'), x, z, []);
      expect([f.x, f.z]).toEqual([x, z]); expect(f.y).toBeCloseTo(2.3); expect(warnings(f, CURRENT_ITEMS)).toEqual([]);
    }
    expect(warnings(snap(make('ventilador-plafon', 7.75, 1.27, { h: 0.23 }), 7.75, 1.27, []), []).join()).toContain('Pás a 2,27 m');
  });
  it('TV apoia no rack', () => {
    const rack = { ...make('rack', 3, 1), id: 'r' };
    expect(snap(make('tv'), 3, 1, [rack]).y).toBeCloseTo(0.5);
  });
  it('não há ar-condicionado, película nem persiana externa', () => {
    const labels = Object.values(CATALOG).map((t) => t.label.toLowerCase()).join('|');
    expect(labels).not.toMatch(/condicionado|split|película|externa/);
  });
  it('exportar e importar devolve o mesmo layout', () => {
    expect(importLayout(exportLayout('Atual', CURRENT_ITEMS))).toEqual({ name: 'Atual', items: CURRENT_ITEMS });
  });
  it('cor da almofada pinta o canto alemão, volta do arquivo e não vale para outros móveis', () => {
    const colors = (i: Item) => { const out = new Set<string>(); buildItem(i).traverse((o) => { const m = (o as Mesh).material as { color?: { getHexString(): string } } | undefined; if (m?.color) out.add(`#${m.color.getHexString()}`); }); return out; };
    const bench = make('canto-alemao'), red = { ...bench, cushion: '#b3282d' };
    expect(colors(bench)).toContain('#6f8f86'); expect(colors(red)).toContain('#b3282d'); expect(colors(red)).not.toContain('#6f8f86'); expect(colors(red)).toContain(bench.color);
    expect(importLayout(exportLayout('a', [red])).items).toEqual([red]);
    expect(importLayout(exportLayout('a', [{ ...red, cushion: 'azul' }])).items).toEqual([bench]);
    expect(importLayout(exportLayout('a', [{ ...make('rack'), cushion: '#b3282d' }])).items).toEqual([make('rack')]);
  });
  it('recusa arquivo inválido', () => {
    expect(() => importLayout('x')).toThrow(); expect(() => importLayout('{"items":[]}')).toThrow();
    expect(() => importLayout(exportLayout('a', [{ ...CURRENT_ITEMS[0], w: -1 }]))).toThrow();
  });
});

describe('sol', () => {
  const hour = (h: number, m: number) => h + m / 60;
  it('nascer e pôr em 19/12/2026 batem com o Shadowmap (5:17 e 18:52)', () => {
    const d = sunDay({ y: 2026, m: 12, d: 19 }, SITE, SITE.facadeAzimuth);
    expect(Math.abs(d.rise - hour(5, 17))).toBeLessThan(3 / 60);
    expect(Math.abs(d.set - hour(18, 52))).toBeLessThan(3 / 60);
  });
  it('altura máxima nos solstícios segue latitude e declinação', () => {
    const max = (m: number) => Math.max(...Array.from({ length: 24 * 30 }, (_, k) => sunPosition({ y: 2026, m, d: 21 }, k / 30, SITE).altitude));
    expect(max(12)).toBeCloseTo(90 - (23.66 - 23.44), 0);
    expect(max(6)).toBeCloseTo(90 - (23.66 + 23.44), 0);
  });
  it('nasce a leste e se põe a oeste', () => {
    expect(sunPosition({ y: 2026, m: 3, d: 20 }, 6.3, SITE).azimuth).toBeCloseTo(90, -1);
    expect(sunPosition({ y: 2026, m: 3, d: 20 }, 18, SITE).azimuth).toBeCloseTo(270, -1);
  });
  it('fachada sudeste recebe sol de manhã, não à tarde', () => {
    for (const m of [6, 12]) {
      const { facade } = sunDay({ y: 2026, m, d: 21 }, SITE, 140);
      expect(facade.length).toBeGreaterThan(0);
      expect(facade[0][0]).toBeLessThan(8);
    }
    const v = sunVector(sunPosition({ y: 2026, m: 12, d: 21 }, 15, SITE), 140);
    expect(v[2]).toBeGreaterThan(0);
  });
});
