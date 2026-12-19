/** Caminhada em primeira pessoa com colisão. */
import * as THREE from 'three';
import { resolve, type Pt } from '../editor/rules';

export class Walk {
  yaw = 0; pitch = -0.06; eye = 1.65;
  x = 2.3; z = 3.1;
  keys = new Set<string>();
  private bob = 0;
  constructor(private cam: THREE.PerspectiveCamera) {}

  look(dx: number, dy: number, k = 0.0024) { this.yaw -= dx * k; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - dy * k)); }

  update(dt: number, solids: Pt[][]): boolean {
    const k = this.keys, has = (...c: string[]) => c.some((x) => k.has(x));
    let f = (has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0);
    let s = (has('KeyD') ? 1 : 0) - (has('KeyA') ? 1 : 0);
    const turn = (has('ArrowLeft') ? 1 : 0) - (has('ArrowRight') ? 1 : 0);
    this.yaw += turn * dt * 1.9;
    const l = Math.hypot(f, s), px = this.x, pz = this.z;
    if (l) {
      f /= l; s /= l;
      const v = (has('ShiftLeft', 'ShiftRight') ? 2.6 : 1.35) * dt, sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
      // Passos curtos evitam atravessar paredes finas em quadros lentos.
      const n = Math.max(1, Math.ceil(v / 0.05));
      for (let i = 0; i < n; i++) [this.x, this.z] = resolve(this.x + ((-sin * f + cos * s) * v) / n, this.z + ((-cos * f - sin * s) * v) / n, solids);
      this.bob += v * 7;
    } else [this.x, this.z] = resolve(this.x, this.z, solids);
    this.cam.position.set(this.x, this.eye + (l ? Math.sin(this.bob) * 0.008 : 0), this.z);
    this.cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    return l > 0 || turn !== 0 || this.x !== px || this.z !== pz;
  }
}
