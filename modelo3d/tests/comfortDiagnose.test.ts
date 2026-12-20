import { describe, expect, it } from 'vitest';
import { CURRENT_ITEMS } from '../src/data/currentLayout';
import { analyze } from '../src/comfort/index';
import { doors, input, make } from './comfortInput';

describe('conforto: diagnóstico', { timeout: 60000 }, () => {
  const base = analyze(input());
  it('canto da escrivaninha aparece como bolsão da sala', () => {
    const f = base.findings.find((q) => q.id === 'bolsao-estar')!; expect(f.cause).toContain('computador'); expect(f.z).toBeGreaterThan(2.5);
  });
  it('avisa que a ventilação é por uma fachada só, e o aviso some com a entrada aberta', () => {
    expect(base.findings.some((f) => f.id === 'fachada-unica')).toBe(true);
    expect(analyze(input({ items: [], doors: { ...doors, 'porta-entrada': true } })).findings.some((f) => f.id === 'fachada-unica')).toBe(false);
  });
  it('guarda-roupa diante da porta do terraço vira gargalo, e tirá-lo remove o aviso', () => {
    const block = make('guarda-roupa', 3.0, 0.5, { id: 'bloqueio', name: 'Bloqueio' });
    const a = analyze(input({ items: [block] })).findings.find((f) => f.item === 'bloqueio');
    expect(a?.kind).toBe('gargalo'); expect(a?.cause).toContain('porta do terraço');
    expect(base.findings.some((f) => f.kind === 'gargalo' && f.item)).toBe(false);
  });
  it('ventilador que não alcança a cama recebe sugestão de giro que resolve', () => {
    const fan = CURRENT_ITEMS.find((i) => i.type === 'ventilador-coluna')!, tip = base.findings.find((f) => f.item === fan.id)!;
    const m = /giro de (\d+)° no sentido (anti-horário|horário)/.exec(tip.tip)!, rot = fan.rot + (m[2] === 'horário' ? -1 : 1) * Number(m[1]);
    expect(analyze(input({ items: CURRENT_ITEMS.map((i) => (i === fan ? { ...i, rot } : i)) })).findings.some((f) => f.item === fan.id)).toBe(false);
  });
});
