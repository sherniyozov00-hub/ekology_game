// Promokod: kod shu telefonning o'zida tekshiriladi, server ham internet ham kerak emas. O'yin ichida kodlar emas, ularning izi turadi (tools/promokod.mjs).
import data from './promo.json';
const LOOK: Record<string, string> = { А: 'A', В: 'B', С: 'C', Е: 'E', Н: 'H', К: 'K', М: 'M', Р: 'P', Т: 'T', Х: 'X', У: 'Y' };
/** Kichik harf, bo'sh joy, chiziqcha va kirillcha o'xshash harflar xalaqit bermaydi; boshidagi FERMA yozilmasa ham bo'ladi */
export const cleanCode = (s: string) => s.toUpperCase().replace(/[А-Я]/g, c => LOOK[c] ?? '').replace(/[^A-Z0-9]/g, '').replace(/^FERMA(?=.{8}$)/, '');
/** Ba'zi ko'ruvchilar (Telegram ichki oynasi, xavfsiz bo'lmagan manzil) kriptografiya bermaydi: shunda hisob oddiy kod bilan qilinadi */
async function derive(code: string): Promise<Uint8Array> {
  const T = new TextEncoder(); if (globalThis.crypto?.subtle) try { const key = await crypto.subtle.importKey('raw', T.encode(code), 'PBKDF2', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: T.encode(data.salt), iterations: data.steps }, key, 128)); } catch { /* pastdagisi ishlaydi */ }
  return slow(T.encode(code), T.encode(data.salt), data.steps);
}
const K = (() => { const p: number[] = [], k: number[] = []; for (let n = 2; p.length < 64; n++) if (p.every(q => n % q)) { p.push(n); k.push((Math.cbrt(n) % 1) * 2 ** 32 | 0); } return { k: Int32Array.from(k), h: Int32Array.from(p.slice(0, 8), n => (Math.sqrt(n) % 1) * 2 ** 32 | 0) }; })();
const W = new Int32Array(64);
function block(h: Int32Array, m: Int32Array) {
  for (let i = 0; i < 16; i++) W[i] = m[i]; for (let i = 16; i < 64; i++) { const a = W[i - 15], b = W[i - 2]; W[i] = (W[i - 16] + W[i - 7] + ((a >>> 7 | a << 25) ^ (a >>> 18 | a << 14) ^ a >>> 3) + ((b >>> 17 | b << 15) ^ (b >>> 19 | b << 13) ^ b >>> 10)) | 0; }
  let [a, b, c, d, e, f, g, q] = h; for (let i = 0; i < 64; i++) { const t = (q + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + K.k[i] + W[i]) | 0, u = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c)) | 0; q = g; g = f; f = e; e = (d + t) | 0; d = c; c = b; b = a; a = (t + u) | 0; }
  h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += q;
}
/** PBKDF2-HMAC-SHA256, 16 bayt. Uzoq hisob ekranni qotirib qo'ymasligi uchun bo'lib-bo'lib yuradi */
async function slow(pass: Uint8Array, salt: Uint8Array, steps: number): Promise<Uint8Array> {
  const words = (b: Uint8Array, bits: number) => { const m = new Int32Array(16); b.forEach((v, i) => { m[i >> 2] |= v << (24 - i % 4 * 8); }); m[b.length >> 2] |= 0x80 << (24 - b.length % 4 * 8); m[15] = bits; return m; }, pad = (x: number) => { const m = new Int32Array(16), b = new Uint8Array(64); b.set(pass); for (let i = 0; i < 64; i++) m[i >> 2] |= (b[i] ^ x) << (24 - i % 4 * 8); const h = K.h.slice(); block(h, m); return h; }, I = pad(0x36), O = pad(0x5c), tail = (h: Int32Array) => { const m = new Int32Array(16); m.set(h); m[8] = 0x80000000 | 0; m[15] = 768; return m; };
  const s = new Uint8Array(salt.length + 4); s.set(salt); s[s.length - 1] = 1; let u = I.slice(); block(u, words(s, (64 + s.length) * 8)); let o = O.slice(); block(o, tail(u)); u = o; const T = u.slice();
  for (let i = 1; i < steps; i++) { const a = I.slice(); block(a, tail(u)); o = O.slice(); block(o, tail(a)); u = o; for (let k = 0; k < 8; k++) T[k] ^= u[k]; if (i % 20000 === 0) await new Promise(r => setTimeout(r)); }
  return Uint8Array.from({ length: 16 }, (_, i) => T[i >> 2] >>> (24 - i % 4 * 8) & 255);
}
let wrong = 0, until = 0;
export type Promo = { ok: true; coins: number; id: string } | { ok: false; why: string };
/** used — shu o'yinda ishlatilgan kodlar. O'yin yangidan boshlansa, kodlar yana ishlaydi */
export async function redeem(text: string, used: string[]): Promise<Promo> {
  const code = cleanCode(text), no = (why: string): Promo => ({ ok: false, why }), wait = Math.ceil((until - Date.now()) / 1000);
  if (wait > 0) return no(`${wait} soniyadan keyin urinib ko'ring`); if (!code) return no('Kodni yozing'); if (code.length !== 8) return no("Kod to'liq emas");
  const bits = await derive(code);
  const hash = [...bits].map(b => b.toString(16).padStart(2, '0')).join(''), hit = (data.list as [string, number][]).find(o => o[0] === hash);
  if (!hit) { if (++wrong >= 5) { wrong = 0; until = Date.now() + 30000; } return no("Bunday kod yo'q, tekshirib ko'ring"); }
  const id = hash.slice(0, 8); if (used.includes(id)) return no('Bu kod shu o\'yinda ishlatilgan');
  wrong = 0; return { ok: true, coins: hit[1], id };
}
