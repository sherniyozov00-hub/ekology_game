// Promokod: kod shu telefonning o'zida tekshiriladi, server ham internet ham kerak emas. O'yin ichida kodlar emas, ularning izi turadi (tools/promokod.mjs).
import data from './promo.json';
const USED = 'toza-ferma-promo', LOOK: Record<string, string> = { А: 'A', В: 'B', С: 'C', Е: 'E', Н: 'H', К: 'K', М: 'M', Р: 'P', Т: 'T', Х: 'X', У: 'Y' };
/** Kichik harf, bo'sh joy, chiziqcha va kirillcha o'xshash harflar xalaqit bermaydi; boshidagi FERMA yozilmasa ham bo'ladi */
export const cleanCode = (s: string) => s.toUpperCase().replace(/[А-Я]/g, c => LOOK[c] ?? '').replace(/[^A-Z0-9]/g, '').replace(/^FERMA(?=.{8}$)/, '');
let memory: string[] = [];
/** Ishlatilgan kodlar o'yindan alohida saqlanadi: "Yangidan boshlash" bosilsa ham kod qayta ishlamaydi */
const used = (): string[] => { try { memory = JSON.parse(localStorage.getItem(USED) ?? '[]') as string[]; } catch { /* xotira yopiq */ } return memory; };
let wrong = 0, until = 0;
export type Promo = { ok: true; coins: number } | { ok: false; why: string };
export async function redeem(text: string): Promise<Promo> {
  const code = cleanCode(text), no = (why: string): Promo => ({ ok: false, why }), wait = Math.ceil((until - Date.now()) / 1000);
  if (wait > 0) return no(`${wait} soniyadan keyin urinib ko'ring`); if (!code) return no('Kodni yozing'); if (code.length !== 8) return no("Kod to'liq emas"); if (!crypto.subtle) return no("Bu brauzerda kod ishlamaydi");
  const T = new TextEncoder(), key = await crypto.subtle.importKey('raw', T.encode(code), 'PBKDF2', false, ['deriveBits']), bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: T.encode(data.salt), iterations: data.steps }, key, 128);
  const hash = [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join(''), hit = (data.list as [string, number][]).find(o => o[0] === hash);
  if (!hit) { if (++wrong >= 5) { wrong = 0; until = Date.now() + 30000; } return no("Bunday kod yo'q, tekshirib ko'ring"); }
  const old = used(), id = hash.slice(0, 8); if (old.includes(id)) return no('Bu kodni ishlatgansiz'); memory = [...old, id]; try { localStorage.setItem(USED, JSON.stringify(memory)); } catch { /* xotira yopiq */ }
  wrong = 0; return { ok: true, coins: hit[1] };
}
