/** Posição solar (algoritmo da NOAA). Hora local em horas decimais. */
const rad = Math.PI / 180;

export interface SunPosition { azimuth: number; altitude: number }
export interface Place { lat: number; lng: number; utcOffset: number }

export function sunPosition(date: { y: number; m: number; d: number }, hour: number, p: Place): SunPosition {
  const jd = Date.UTC(date.y, date.m - 1, date.d) / 86400000 + 2440587.5 + (hour - p.utcOffset) / 24;
  const t = (jd - 2451545) / 36525;
  const l0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
  const m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const c = Math.sin(m * rad) * (1.914602 - t * (0.004817 + 0.000014 * t))
    + Math.sin(2 * m * rad) * (0.019993 - 0.000101 * t) + Math.sin(3 * m * rad) * 0.000289;
  const omega = 125.04 - 1934.136 * t;
  const lambda = l0 + c - 0.00569 - 0.00478 * Math.sin(omega * rad);
  const eps = 23 + (26 + (21.448 - t * 46.815) / 60) / 60 + 0.00256 * Math.cos(omega * rad);
  const decl = Math.asin(Math.sin(eps * rad) * Math.sin(lambda * rad));
  const y = Math.tan((eps / 2) * rad) ** 2;
  const eqTime = (4 / rad) * (y * Math.sin(2 * l0 * rad) - 2 * e * Math.sin(m * rad)
    + 4 * e * y * Math.sin(m * rad) * Math.cos(2 * l0 * rad)
    - 0.5 * y * y * Math.sin(4 * l0 * rad) - 1.25 * e * e * Math.sin(2 * m * rad));
  const trueSolar = hour * 60 + eqTime + 4 * p.lng - 60 * p.utcOffset;
  const ha = (trueSolar / 4 - 180) * rad;
  const lat = p.lat * rad;
  const altitude = Math.asin(Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha));
  const azimuth = Math.atan2(-Math.sin(ha), Math.tan(decl) * Math.cos(lat) - Math.sin(lat) * Math.cos(ha));
  return { azimuth: ((azimuth / rad) + 360) % 360, altitude: altitude / rad };
}

/** Vetor unitário apontando para o sol nas coordenadas do modelo (-z = fachada). */
export function sunVector(s: SunPosition, facadeAzimuth: number): [number, number, number] {
  const th = (s.azimuth - facadeAzimuth) * rad;
  const h = s.altitude * rad;
  return [Math.sin(th) * Math.cos(h), Math.sin(h), -Math.cos(th) * Math.cos(h)];
}

export interface SunDay { rise: number; set: number; facade: [number, number][] }

/** Nascer, pôr do sol (com refração padrão de -0,833°) e períodos em que o sol bate na fachada. */
export function sunDay(date: { y: number; m: number; d: number }, p: Place, facadeAzimuth: number): SunDay {
  const step = 1 / 60;
  let rise = NaN, set = NaN, open: number | null = null;
  const facade: [number, number][] = [];
  for (let h = 0; h <= 24 + 1e-9; h += step) {
    const s = sunPosition(date, h, p);
    if (s.altitude > -0.833) { if (Number.isNaN(rise)) rise = h; set = h; }
    const hits = s.altitude > 0 && -sunVector(s, facadeAzimuth)[2] > 0.02;
    if (hits && open === null) open = h;
    if (!hits && open !== null) { if (h - open > 0.1) facade.push([open, h]); open = null; }
  }
  return { rise, set, facade };
}

export const fmtHour = (h: number) => {
  const m = Math.round(h * 60);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
