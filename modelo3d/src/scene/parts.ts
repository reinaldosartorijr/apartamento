/** Portas e gavetas dos móveis: o que se move, para onde e a animação. Não entra no layout salvo. */
import * as THREE from 'three';

export type PartKind = 'porta' | 'gaveta' | 'basculante' | 'correr';
/** Deslocamento da peça toda aberta: radianos em portas de giro e basculantes, metros nas demais. */
export interface Move { kind: PartKind; to: number }
export interface Part { obj: THREE.Object3D; kind: PartKind; open: boolean; t: number; set(t: number): void }

export const partName = (k: PartKind) => (k === 'gaveta' ? 'gaveta' : 'porta');

/** Peças móveis de um móvel recém-montado, todas fechadas. */
export function partsOf(g: THREE.Object3D): Part[] {
  const out: Part[] = [];
  g.traverse((obj) => {
    const m = obj.userData.move as Move | undefined; if (!m) return;
    const x = obj.position.x, z = obj.position.z;
    out.push({ obj, kind: m.kind, open: false, t: 0, set: (t) => {
      const v = m.to * t;
      if (m.kind === 'porta') obj.rotation.y = v; else if (m.kind === 'basculante') obj.rotation.x = v;
      else if (m.kind === 'gaveta') obj.position.z = z + v; else obj.position.x = x + v;
    } });
  });
  return out;
}
/** Abre ou fecha uma peça. Folhas de correr dividem o trilho: só uma fica aberta por vez. */
export function setPart(parts: Part[], p: Part, open: boolean) {
  if (open && p.kind === 'correr') for (const o of parts) if (o.kind === 'correr') o.open = false;
  p.open = open;
}
/** Mantém o que estava aberto quando o móvel é refeito por troca de cor ou medida. */
export function keepOpen(from: Part[], to: Part[]) {
  to.forEach((p, i) => { const o = from[i]; if (o?.kind === p.kind) { p.open = o.open; p.t = o.t; p.set(ease(p.t)); } });
}
const ease = (t: number) => t * t * (3 - 2 * t);
/** Anima as peças. Retorna true enquanto houver movimento. */
export function stepParts(parts: Part[], dt: number): boolean {
  let moving = false;
  for (const p of parts) {
    const goal = p.open ? 1 : 0; if (p.t === goal) continue;
    p.t = goal > p.t ? Math.min(1, p.t + dt * 2.4) : Math.max(0, p.t - dt * 2.4); p.set(ease(p.t)); moving = true;
  }
  return moving;
}
