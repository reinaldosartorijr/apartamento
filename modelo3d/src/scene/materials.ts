import * as THREE from 'three';

const cache = new Map<string, THREE.MeshStandardMaterial>();
/** Material simples, compartilhado por cor e acabamento. */
export function mat(color: string, rough = 0.75, metal = 0, emissive?: string): THREE.MeshStandardMaterial {
  const k = `${color}|${rough}|${metal}|${emissive ?? ''}`;
  let m = cache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    if (emissive) { m.emissive.set(emissive); m.emissiveIntensity = 0.6; }
    cache.set(k, m);
  }
  return m;
}
export const shade = (color: string, f: number) => {
  const c = new THREE.Color(color), hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl); c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l * f)));
  return `#${c.getHexString()}`;
};

export const glass = new THREE.MeshStandardMaterial({ color: '#bcd9df', transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false });
export const darkGlass = new THREE.MeshStandardMaterial({ color: '#8f9ea1', transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
/** Não aparece na imagem, mas continua projetando sombra (paredes e teto ocultos na vista do alto). */
export const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.DoubleSide });

let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  draw(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

/** Cerâmica com aparência de madeira: placas de 30 x 90 cm, juntas aparentes. Textura cobre 1,8 x 1,8 m. */
function ceramicWood() {
  const S = 1536, cols = 6, pw = S / cols, pl = S / 2;
  return canvas(S, S, (c) => {
    for (let k = 0; k < cols; k++) for (let j = 0; j < 2; j++) {
      const off = ((k * 0.37) % 1) * pl, tone = rnd();
      const base = `hsl(${31 + tone * 2} ${32 + tone * 4}% ${60 + tone * 4}%)`;
      const grain = Array.from({ length: 46 }, () => [rnd(), rnd(), rnd(), rnd()]);
      for (const wrap of [-S, 0, S]) {
        const y = j * pl + off + wrap;
        c.save(); c.beginPath(); c.rect(k * pw, y, pw, pl); c.clip();
        c.fillStyle = base; c.fillRect(k * pw, y, pw, pl);
        for (const [a, b, d, e] of grain) {
          c.strokeStyle = e > 0.5 ? `rgba(92,56,24,${0.05 + d * 0.13})` : `rgba(255,232,196,${0.04 + d * 0.1})`;
          c.lineWidth = 1 + b * 7; c.beginPath();
          const x = k * pw + a * pw;
          c.moveTo(x, y); c.bezierCurveTo(x + (b - 0.5) * 34, y + pl * 0.33, x + (d - 0.5) * 34, y + pl * 0.66, x + (e - 0.5) * 22, y + pl); c.stroke();
        }
        c.strokeStyle = '#7d6145'; c.lineWidth = 5; c.strokeRect(k * pw, y, pw, pl);
        c.restore();
      }
    }
  });
}
function tiles(nx: number, ny: number, color: [number, number, number], grout: string, w = 512, h = 512, line = 4) {
  return canvas(w, h, (c) => {
    const tw = w / nx, th = h / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      c.fillStyle = `hsl(${color[0]} ${color[1]}% ${color[2] + (rnd() - 0.5) * 2.5}%)`;
      c.fillRect(i * tw, j * th, tw, th);
      c.strokeStyle = grout; c.lineWidth = line; c.strokeRect(i * tw, j * th, tw, th);
    }
  });
}
function wallpaper() {
  return canvas(512, 512, (c) => {
    c.fillStyle = '#d8d3ca'; c.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 90; k++) {
      const x = rnd() * 512, y = rnd() * 512, r = 5 + rnd() * 7, a = rnd() * Math.PI;
      for (const [dx, dy] of [[0, 0], [512, 0], [0, 512], [-512, 0], [0, -512]]) {
        c.fillStyle = k % 3 ? 'rgba(160,152,141,.5)' : 'rgba(238,234,226,.75)';
        c.beginPath(); c.ellipse(x + dx, y + dy, r, r * 0.38, a, 0, 7); c.fill();
      }
    }
  });
}
const net = () => canvas(64, 64, (c) => {
  c.clearRect(0, 0, 64, 64); c.strokeStyle = 'rgba(60,62,66,.5)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, 32); c.lineTo(32, 0); c.lineTo(64, 32); c.lineTo(32, 64); c.closePath(); c.stroke();
});
const slats = () => canvas(8, 64, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, '#bdbcb8'); g.addColorStop(0.15, '#f6f5f1'); g.addColorStop(0.85, '#e6e5e0'); g.addColorStop(1, '#a9a8a4');
  c.fillStyle = g; c.fillRect(0, 0, 8, 64);
});

/** Palhinha: tela trançada na vertical, na horizontal e nas diagonais. */
const cane = () => canvas(64, 64, (c) => {
  c.fillStyle = '#b98f55'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#ecd2a0';
  const line = (w: number, ...p: number[]) => { c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.stroke(); };
  for (const v of [16, 48]) { line(9, v, 0, v, 64); line(9, 0, v, 64, v); }
  for (const o of [-64, 0, 64]) { line(6, o, 0, o + 64, 64); line(6, o + 64, 0, o, 64); }
});

/** Textura com o tamanho real (m) de uma repetição. */
interface Tex { map: THREE.Texture; size: [number, number]; rough: number }
let lib: Record<string, Tex> | null = null;
export const textures = () => (lib ??= {
  madeira: { map: ceramicWood(), size: [1.8, 1.8], rough: 0.38 },
  clara: { map: tiles(2, 2, [38, 10, 86], '#a9a49a'), size: [0.9, 0.9], rough: 0.4 },
  azulejo: { map: tiles(2, 4, [200, 4, 95], '#c6c7c5', 1024, 1024, 4), size: [1.2, 1.2], rough: 0.25 },
  papel: { map: wallpaper(), size: [0.8, 0.8], rough: 0.95 },
  rede: { map: net(), size: [0.06, 0.06], rough: 1 },
  persiana: { map: slats(), size: [1, 0.05], rough: 0.6 },
  palhinha: { map: cane(), size: [0.03, 0.03], rough: 0.85 },
} satisfies Record<string, Tex>);
export type TexName = 'madeira' | 'clara' | 'azulejo' | 'papel' | 'rede' | 'persiana' | 'palhinha';

const texMats = new Map<string, THREE.MeshStandardMaterial>();
export function texMat(name: TexName): THREE.MeshStandardMaterial {
  let m = texMats.get(name);
  if (!m) {
    const t = textures()[name];
    m = new THREE.MeshStandardMaterial({ map: t.map, roughness: t.rough });
    if (name === 'rede') { m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; }
    texMats.set(name, m);
  }
  return m;
}
/** Plano com UV em metros, para que a textura mantenha a escala real. */
export function texPlane(w: number, h: number, name: TexName, ox = 0, oy = 0): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, [sx, sy] = textures()[name].size;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (ox + uv.getX(i) * w) / sx, (oy + uv.getY(i) * h) / sy);
  return g;
}
