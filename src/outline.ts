// Vositalarning haqiqiy cheti: to'qnashuv shu bo'yicha hisoblanadi, ko'rinib turgan qismi nimaga tegsa, o'sha to'siq bo'ladi. O'lchovlar modellardan olingan.
import type { ToolId } from './config';

/** Chiziq: [x0, z0, x1, z1, r] — tirkama nuqtasidan metrda, bo'ylab r radiusli aylanalar teriladi */
export type Line = [number, number, number, number, number];
/** To'rtburchak: [yarim eni, orqa cheti, old cheti] */
export type Box = [number, number, number];
export interface Outline { /** yerga tushirilgan, qanoti yoyilgan */ down: (Line | Box)[]; /** ko'tarilgan, qanoti yig'ilgan. Shakllar soni bir xil */ up: (Line | Box)[] }
const same = (...q: (Line | Box)[]): Outline => ({ down: q, up: q }), wide = (down: number, up: number, back: number, fore: number, ...more: (Line | Box)[]): Outline => ({ down: [[down, back, fore], ...more], up: [[up, back, fore], ...more] });
const LEVEL: (Line | Box)[] = [[1.95, -8.4, -7.4], [1.2, -7.4, -2.4], [0, -1.2, 0, -2.4, 0.4]], TANK: Box = [1.25, -2.9, -0.5], SPRAY: Box = [1.25, -2.4, -0.6];
/** Har vositaning oddiy va katta turi */
export const OUTLINE: Record<ToolId, [Outline, Outline]> = {
  plow: [{ down: [[2.3, -1.1, -2.4, -4.9, 0.5]], up: [[0.4, -1.7, -1, -7.5, 0.6]] }, { down: [[3.3, -1.1, -3.4, -5.2, 0.5]], up: [[0.4, -1.7, -1.1, -9.1, 0.65]] }],
  harrow: [wide(3.5, 2.5, -4.5, -1.4), wide(5, 2.55, -4.5, -1.4)],
  leveler: [wide(3.2, 2.4, -6.8, -3.3, ...LEVEL), wide(4.6, 2.35, -6.8, -3.3, ...LEVEL)],
  planter: [wide(3.6, 1.9, -4.6, -1.5), wide(5.1, 2.65, -4.6, -1.5)],
  sprayer: [{ down: [SPRAY, [-5.6, -2.7, 5.6, -2.7, 0.3]], up: [SPRAY, [-1.5, -2.6, 1.5, -2.6, 0.35]] }, { down: [SPRAY, [-7.6, -2.7, 7.6, -2.7, 0.3]], up: [SPRAY, [-1.6, -2.6, 1.6, -2.6, 0.35]] }],
  mower: [wide(3.6, 2.6, 5.9, 7.8, TANK), wide(5.1, 2.6, 5.9, 7.8, TANK)],
  // Olma tergichning yumshoq cho'tkalari to'siq emas: ular daraxt tanasiga tegib ishlaydi
  picker: [same([1.4, -6, -1.5]), same([1.4, -6, -1.5])],
  baler: [wide(3.5, 2.35, -2, -0.9, [1.5, -4.3, -2]), wide(4.9, 2.35, -2, -0.9, [1.65, -5, -2])],
  digger: [wide(3.45, 2.5, -2.5, -0.8, [1.65, -4.3, -2.5], [1.05, -6.7, -4.3]), wide(4.85, 2.5, -2.5, -0.8, [1.65, -4.3, -2.5], [1.05, -6.7, -4.3])],
  cart: [same([1.5, -9, -1.7]), same([1.5, -9, -1.7])],
};
/** Kombayn: jatkasi oldinda, gavdasi orqaga uzun */
export const COMBINED: Outline = wide(5.1, 2.6, 5.9, 7.8, [1.42, -4.4, -0.2]);
export interface Spot2 { x: number; z: number; r: number }
const R = 0.42, STEP = 0.72;
/** e: 0 — tushirilgan, 1 — ko'tarilgan. Nuqtalar soni e ga bog'liq emas. full — ichi ham to'ldiriladi: vosita ustun ustida paydo bo'lib qolmaganini tekshirish uchun */
export function rim(o: Outline, e: number, full = false): Spot2[] {
  const out: Spot2[] = [], mix = (a: number, b: number) => a + (b - a) * e, put = (x: number, z: number, r: number) => out.push({ x, z, r });
  for (const z of [-0.45, -1.1]) put(0, z, R);   // tirkama: traktor bilan vosita orasiga ustun kirib qolmaydi
  o.down.forEach((d, i) => {
    const u = o.up[i];
    if (d.length === 5) { const q = u as Line, n = Math.max(1, Math.ceil(Math.max(Math.hypot(d[2] - d[0], d[3] - d[1]), Math.hypot(q[2] - q[0], q[3] - q[1])) / (Math.min(d[4], q[4]) * 1.7))); for (let k = 0; k <= n; k++) { const t = k / n; put(mix(d[0] + (d[2] - d[0]) * t, q[0] + (q[2] - q[0]) * t), mix(d[1] + (d[3] - d[1]) * t, q[1] + (q[3] - q[1]) * t), mix(d[4], q[4])); } return; }
    const q = u as Box, w = mix(d[0], q[0]) - R, b = mix(d[1], q[1]) + R, f = Math.max(b, mix(d[2], q[2]) - R), nx = Math.max(1, Math.ceil((Math.max(d[0], q[0]) - R) * 2 / STEP)), nz = Math.max(1, Math.ceil((Math.max(d[2] - d[1], q[2] - q[1]) - 2 * R) / STEP));
    for (let k = 0; k <= nz; k++) for (let j = 0; j <= nx; j++) if (full || !k || k === nz || !j || j === nx) put(-w + 2 * w * j / nx, b + (f - b) * k / nz, R);
  });
  return out;
}
