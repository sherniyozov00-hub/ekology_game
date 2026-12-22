// Rasmlar uchun tez shovqin: butun sonli aralashtirish, chetlari ulanadi
export const hash = (x: number, y: number, s: number): number => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1073741827); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mod = (n: number, f: number) => { const r = n % f; return r < 0 ? r + f : r; };
/** x, y — katak hisobidagi nuqta, f — necha katakdan keyin takrorlanadi */
export function tiled(x: number, y: number, f: number, s: number): number {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), i0 = mod(i, f), i1 = mod(i + 1, f), j0 = mod(j, f), j1 = mod(j + 1, f), h00 = hash(i0, j0, s), h10 = hash(i1, j0, s), h01 = hash(i0, j1, s), h11 = hash(i1, j1, s), t = h00 + (h10 - h00) * p; return t + (h01 + (h11 - h01) * p - t) * q;
}
