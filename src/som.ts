// Pul: hamma narx so'mda. Katta sonlar qisqa yoziladi: 1 250 000 000 → 1,25 mlrd.
const cut = (v: number, d: number) => String(+v.toFixed(d)).replace('.', ',');
/** 15000 → 15 ming, 7500000 → 7,5 mln, 1493600000 → 1,49 mlrd */
export function som(n: number): string { const a = Math.abs(n), s = n < 0 ? '−' : ''; return s + (a >= 999.5e6 ? `${cut(a / 1e9, a < 99.5e9 ? 2 : 0)} mlrd` : a >= 999500 ? `${cut(a / 1e6, a < 99.5e6 ? 1 : 0)} mln` : a >= 1000 ? `${cut(a / 1000, a < 9950 ? 1 : 0)} ming` : `${Math.round(a)}`); }
/** Matn ichida: "7,5 mln so'm" */
export const soms = (n: number) => `${som(n)} so'm`;
/** 1.9 gacha pul tanga edi. Eski o'yinlar shu kurs bilan so'mga o'tadi */
export const TANGA = 200000;
