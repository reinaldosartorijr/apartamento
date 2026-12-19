/** Céu e cidade genérica vistos do 17º andar. Não reproduz os prédios reais do entorno. */
import * as THREE from 'three';
import { SITE } from '../data/site';

export class Exterior {
  group = new THREE.Group();
  private sky: THREE.ShaderMaterial;
  private disc: THREE.Mesh;
  fog = new THREE.Fog('#c9d8e2', 150, 1500);

  constructor() {
    this.sky = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) } },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 top, low, glow, sun;
        void main(){ vec3 n = normalize(d); float h = clamp(n.y, 0., 1.); vec3 c = mix(low, top, pow(h, .55));
        float s = max(dot(n, sun), 0.); c += glow * (pow(s, 6.) * .35 + pow(s, 90.) * .5); gl_FragColor = vec4(c, 1.); 
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 20), this.sky); dome.renderOrder = -2;
    this.disc = new THREE.Mesh(new THREE.SphereGeometry(22, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff4cf', fog: false }));
    this.group.add(dome, this.disc, this.city());
  }

  private city() {
    const g = new THREE.Group(), y = -SITE.height; let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const ground = new THREE.Mesh(new THREE.CircleGeometry(1790, 48), new THREE.MeshStandardMaterial({ color: '#8c8f88', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = y; g.add(ground);
    const own = new THREE.Mesh(new THREE.BoxGeometry(9.2, SITE.height - 0.2, 4.2), new THREE.MeshStandardMaterial({ color: '#d9d2c6' })); own.position.set(4.46, y / 2 - 0.1, 2.05); g.add(own);
    const unit = new THREE.BoxGeometry(1, 1, 1), M = new THREE.Matrix4(), C = new THREE.Color(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(13, 1500), new THREE.MeshStandardMaterial({ color: '#55585c', roughness: 1 })); road.rotation.set(-Math.PI / 2, 0, 0.1); road.position.set(-40, y + 0.15, -760); g.add(road);
    const onRoad = (x: number, z: number) => Math.abs(x + 40 + (z + 760) * 0.1) < 13;
    const N = 6500, houses = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({ roughness: 0.95 }), N);
    const roofs = ['#a9654a', '#b5765a', '#8f9498', '#c9c3b8', '#9d5a44', '#b9bcbd', '#d8d3c9', '#7f858a'];
    for (let i = 0; i < N; i++) {
      let x = 0, z = 0; do { const r = 38 + Math.pow(rnd(), 0.72) * 850, a = rnd() * Math.PI * 2; x = Math.cos(a) * r; z = Math.sin(a) * r; } while (onRoad(x, z));
      const tall = rnd() > 0.965 && Math.hypot(x, z) > 260, h = tall ? 30 + rnd() * 45 : 3 + rnd() * 6, w = tall ? 14 + rnd() * 8 : 6 + rnd() * 10;
      q.setFromAxisAngle(up, 0.1 + Math.round(rnd() * 3) * (Math.PI / 2)); M.compose(new THREE.Vector3(x, y + h / 2, z), q, new THREE.Vector3(w, h, w * (0.7 + rnd() * 0.7)));
      houses.setMatrixAt(i, M); houses.setColorAt(i, C.set(tall ? ['#e2ddd2', '#c9b9a5', '#b5654f', '#d4d8da'][i % 4] : roofs[Math.floor(rnd() * roofs.length)]));
    }
    const T = 1500, trees = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), T);
    for (let i = 0; i < T; i++) {
      const park = i < 700, r = 40 + Math.sqrt(rnd()) * 600, a = rnd() * Math.PI * 2; let x = park ? -130 + (rnd() - 0.5) * 110 : Math.cos(a) * r; const z = park ? -190 + (rnd() - 0.5) * 130 : Math.sin(a) * r;
      if (onRoad(x, z)) x += 30;
      const s = 3 + rnd() * 4; M.makeScale(s, s * 0.9, s).setPosition(x, y + s * 0.8 + (park ? 4 : 0), z); trees.setMatrixAt(i, M); trees.setColorAt(i, C.setHSL(0.27 + rnd() * 0.06, 0.32, 0.22 + rnd() * 0.12));
    }
    houses.frustumCulled = trees.frustumCulled = false;
    g.add(houses, trees);
    return g;
  }

  /** Cores do céu conforme a altura do sol, em graus. */
  setSun(dir: THREE.Vector3, altitude: number) {
    const u = this.sky.uniforms, k = (a: number, b: number) => THREE.MathUtils.smoothstep(altitude, a, b);
    const day = k(-2, 22), dusk = k(-12, 0) * (1 - k(6, 26));
    u.top.value.set('#0b1226').lerp(new THREE.Color('#3f86c9'), day).lerp(new THREE.Color('#5f6aa6'), dusk * 0.55);
    u.low.value.set('#1b2338').lerp(new THREE.Color('#c4dbe8'), day).lerp(new THREE.Color('#e6a987'), dusk * 0.7);
    u.glow.value.set('#ffb46b').multiplyScalar(altitude > -6 ? 0.35 + dusk * 0.5 : 0); u.sun.value.copy(dir);
    this.fog.color.copy(u.low.value);
    this.disc.position.copy(dir).multiplyScalar(1600); this.disc.visible = altitude > -1.5;
  }
}
