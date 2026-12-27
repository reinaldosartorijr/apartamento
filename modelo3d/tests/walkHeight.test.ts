import { PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import { WALKER, eyeHeight, loadStature, readStature, saveStature } from '../src/data/walker';
import { Walk } from '../src/modes/walk';

const memory = () => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { data.set(k, v); },
    removeItem: (k: string) => { data.delete(k); },
  };
};

describe('altura na caminhada', () => {
  it('altura informada coloca os olhos 12 cm abaixo', () => {
    expect(readStature('1,70')).toEqual({ ok: true, stature: 1.7 });
    expect(readStature('1.70')).toEqual({ ok: true, stature: 1.7 });
    expect(eyeHeight(1.7)).toBeCloseTo(1.58);
    expect(eyeHeight(1.2)).toBeCloseTo(1.08);
    expect(eyeHeight(1.9)).toBeCloseTo(1.78);
  });

  it('altura em centímetros vira metros', () => {
    expect(readStature('170')).toEqual({ ok: true, stature: 1.7 });
    expect(readStature('90')).toEqual({ ok: true, stature: 0.9 });
    expect(readStature('210')).toEqual({ ok: true, stature: 2.1 });
  });

  it('limites do intervalo são aceitos e o resto é recusado', () => {
    expect(readStature('0,90')).toEqual({ ok: true, stature: 0.9 });
    expect(readStature('2,10')).toEqual({ ok: true, stature: 2.1 });
    for (const bad of ['0,80', '2,20', '3', 'abc', '0', '89', '211', '']) {
      if (bad === '') expect(readStature(bad)).toEqual({ ok: true, stature: null });
      else expect(readStature(bad)).toEqual({ ok: false });
    }
    expect(readStature('   ')).toEqual({ ok: true, stature: null });
  });

  it('sem altura a câmera fica a 1,65 m; com altura segue os olhos', () => {
    expect(WALKER.defaultEye).toBe(1.65);
    expect(eyeHeight(null)).toBe(1.65);
    const cam = new PerspectiveCamera(), walk = new Walk(cam);
    walk.eye = eyeHeight(null); walk.update(0, []);
    expect(cam.position.y).toBeCloseTo(1.65);
    walk.eye = eyeHeight(1.7); walk.update(0, []);
    expect(cam.position.y).toBeCloseTo(1.58);
    walk.eye = eyeHeight(null); walk.update(0, []);
    expect(cam.position.y).toBeCloseTo(1.65);
  });

  it('altura gravada volta na próxima visita e some quando apagada', () => {
    const store = memory();
    expect(loadStature(store)).toBeNull();
    saveStature(store, 1.7);
    expect(loadStature(store)).toBe(1.7);
    expect(eyeHeight(loadStature(store))).toBeCloseTo(1.58);
    saveStature(store, null);
    expect(loadStature(store)).toBeNull();
    expect(eyeHeight(loadStature(store))).toBe(1.65);
  });
});
