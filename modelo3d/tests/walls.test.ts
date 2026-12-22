import { describe, expect, it } from 'vitest';
import { CEILING, ROOMS, WALLS } from '../src/data/apartment';
import { CURRENT_ITEMS } from '../src/data/currentLayout';
import type { Walls } from '../src/data/finishes';
import { WALL_FACES, faceArea, faceAt, faceById, faceRects, facesOf } from '../src/editor/faces';
import { DOORS } from '../src/editor/rules';
import { exportLayout, importLayout } from '../src/editor/layoutFile';
import { BASE, Store } from '../src/editor/store';

const DORM = 'fachada-dorm1:z+:dorm1';
const image = { 'img-a1': { name: 'Teste', w: 10, h: 20, data: 'data:image/png;base64,AAAA' } };
const walls: Walls = { [DORM]: { split: 1.1, low: { type: 'lambri', size: 0.1 }, high: { type: 'papel', image: 'img-a1', fit: 'mural' } }, 'entrada:z-:estar': { high: { type: 'pintura', color: '#3f5a49' } } };

describe('faces das paredes', () => {
  it('ids são únicos e todo cômodo interno tem os quatro lados; o terraço fica de fora', () => {
    expect(new Set(WALL_FACES.map((f) => f.id)).size).toBe(WALL_FACES.length);
    for (const r of ROOMS) expect(new Set(facesOf(r.id).map((f) => f.axis + f.n)).size, r.id).toBe(r.id === 'terraco' ? 0 : 4);
  });
  it('ids gravados em layouts continuam valendo', () => {
    for (const id of ['divisa-esquerda:x+:cozinha', 'divisa-direita:x-:dorm1', 'dorm2-circulacao:z+:circulacao-2', 'entrada-dorm1:x-:circulacao', 'jantar-banho:x+:banho']) expect(faceById(id), id).toBeDefined();
  });
  it('nenhuma face fica encostada em outra parede', () => {
    for (const f of WALL_FACES) for (let k = 1; k < 20; k++) {
      const t = f.a + ((f.b - f.a) * k) / 20, o = f.at + f.n * 0.02, [x, z] = f.axis === 'x' ? [t, o] : [o, t];
      expect(WALLS.some((w) => x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1), f.id).toBe(false);
    }
  });
  it('os trechos não cobrem portas nem janelas', () => {
    for (const { wall, o } of DOORS) for (const f of WALL_FACES.filter((f) => f.wall === wall.id && f.axis === wall.axis)) for (const r of faceRects(f))
      expect(Math.min(r.b, o.b) - Math.max(r.a, o.a) > 1e-6 && Math.min(r.y1, o.y1) - Math.max(r.y0, o.y0) > 1e-6, `${f.id} ${o.id}`).toBe(false);
  });
  it('áreas do dormitório 1 descontam a janela e juntam as duas partes da divisa', () => {
    const f = faceById(DORM)!; expect(faceArea(f)).toBeCloseTo(2.35 * CEILING - 1.205 * 1.2, 6);
    expect(faceArea(f, 0, 1.1) + faceArea(f, 1.1)).toBeCloseTo(faceArea(f), 6);
    expect(faceArea(faceById('divisa-direita:x-:dorm1')!)).toBeCloseTo(3.1 * CEILING, 6);
  });
  it('o clique encontra o lado certo da parede', () => {
    expect(faceAt(6.575, 1, 1, 0)?.room).toBe('dorm1'); expect(faceAt(6.435, 1, -1, 0)?.room).toBe('dorm2');
    expect(faceAt(6.56, 1, 0, 0)?.room).toBe('dorm1'); expect(faceAt(7.7, 1.5, 0, 0)).toBeUndefined();
  });
});

describe('gravação dos acabamentos', () => {
  it('exportar e importar preserva paredes e imagens', () => {
    expect(importLayout(exportLayout('a', CURRENT_ITEMS, walls, image))).toEqual({ name: 'a', items: CURRENT_ITEMS, walls, images: image });
  });
  it('descarta o que for inválido sem perder os móveis', () => {
    const bad = { [DORM]: { high: { type: 'marmore' } }, 'parede-x': { high: { type: 'pintura' } }, 'entrada:z-:estar': { high: { type: 'pintura', color: 'url(x)', size: 9, image: 'img-a1' } } } as unknown as Walls;
    const l = importLayout(exportLayout('a', CURRENT_ITEMS, bad, { 'img-b': { ...image['img-a1'], data: 'https://exemplo.com/a.png' } }));
    expect(l.items).toEqual(CURRENT_ITEMS); expect(l.images).toBeUndefined(); expect(l.walls).toEqual({ 'entrada:z-:estar': { high: { type: 'pintura' } } });
  });
  it('desfazer e refazer valem para paredes e móveis', () => {
    const s = new Store(), n = s.items.length; s.setFace(DORM, walls[DORM]); s.remove(s.items[0].id);
    s.undo(); expect(s.items.length).toBe(n); expect(s.walls[DORM]).toEqual(walls[DORM]);
    s.undo(); expect(s.walls).toEqual({}); s.redo(); expect(s.walls[DORM]).toEqual(walls[DORM]);
  });
  it('cada layout tem as próprias paredes, e a cópia parte das atuais', () => {
    const s = new Store(); s.setFace(DORM, walls[DORM]); s.saveAs('Outra'); expect(s.walls[DORM]).toEqual(walls[DORM]);
    s.setFace(DORM, {}); expect(s.walls).toEqual({}); expect(s.usesOf('img-a1')).toEqual([BASE]);
    s.switchTo(BASE); expect(s.walls[DORM]).toEqual(walls[DORM]);
  });
  it('restaurar os móveis originais também devolve as paredes, em um passo só', () => {
    const s = new Store(); s.remove(s.items[0].id); s.setFace(DORM, walls[DORM]); const items = s.items;
    s.restore(); expect(s.items).toEqual(CURRENT_ITEMS); expect(s.walls).toEqual({});
    s.undo(); expect(s.items).toBe(items); expect(s.walls[DORM]).toEqual(walls[DORM]);
  });
  it('aplicar ao cômodo alcança todas as faces dele e nenhuma outra', () => {
    const s = new Store(); s.setRoom('dorm1', { high: { type: 'shiplap' } });
    expect(Object.keys(s.walls).sort()).toEqual(facesOf('dorm1').map((f) => f.id).sort());
  });
});
