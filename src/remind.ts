// Telefonga eslatma. Android ilovada ishlaydi: ilova window.Eslatma ko'prigini beradi, vaqti kelganda xabarni telefonning o'zi chiqaradi, internet kerak emas.
// Brauzerda (iPhone sahifasi, kompyuter) bunday ko'prik yo'q, u yerda hech narsa so'ralmaydi.
import { CROPS } from './config';
import { GIFTS } from './daily';
import { soms } from './som';
import { soon, type Farm } from './farm';
interface Phone { plan(json: string): void; allowed(): boolean; ask(): void }
export interface Note { at: number; title: string; text: string }
const phone = () => (window as unknown as { Eslatma?: Phone }).Eslatma, KEY = 'toza-ferma-xabar';
const DAY = 864e5, hour = (ms: number, h: number, days = 0) => { const d = new Date(ms); d.setHours(h, 0, 0, 0); d.setDate(d.getDate() + days); return d.getTime(); };
/** Kechasi bezovta qilinmaydi: 22:00 dan 8:00 gacha bo'lgan xabar ertalabga suriladi */
export const polite = (ms: number) => { const h = new Date(ms).getHours(); return h >= 22 ? hour(ms, 8, 1) : h < 8 ? hour(ms, 8) : ms; };
/** Qanday xabarlar kelishi: hosil pishganda, suv kerak bo'lganda, ertangi sovg'a va uch kun kirilmasa bitta eslatma. Beshtadan oshmaydi */
export function notes(fm: Farm, now = Date.now()): Note[] {
  const title = fm.name || 'Toza ferma', out: Note[] = [], put = (at: number, text: string) => { at = polite(at); if (at > now + 60000) out.push({ at, title, text }); }, all = soon(fm), ripe = all.filter(o => o.kind === 'ripe'), dry = all.find(o => o.kind === 'water' && o.sec > 0);
  if (ripe.length) { const first = ripe.filter(o => o.sec <= ripe[0].sec + 1800), rest = ripe.length - first.length; put(now + first[first.length - 1].sec * 1000, first.length > 1 ? `${first.length} ta yeringizda hosil pishdi. Yig'ib olish vaqti!` : `${CROPS[first[0].crop].name} pishdi. Yig'ib olish vaqti!`); if (rest) put(now + ripe[ripe.length - 1].sec * 1000, "Hamma ekinlaringiz pishdi, hosilni yig'ing"); }
  if (dry) put(now + dry.sec * 1000, `${CROPS[dry.crop].name} suv so'rayapti`);
  if (fm.daily.day) put(hour(now, 10, 1), `Bugungi sovg'angiz tayyor: +${soms(GIFTS[(fm.daily.run + (fm.daily.got ? 0 : 1)) % 7].coins)}`); put(hour(now, 18, 3), 'Fermangiz sizni kutyapti: ekinlar qaroqsiz qolmasin');
  // Bir vaqtga tushgan xabarlar ustma-ust kelmaydi: 20 daqiqa ichidagilardan birinchisi qoladi
  return out.sort((a, b) => a.at - b.at).filter((n, i, l) => !i || n.at - l[i - 1].at > 12e5).slice(0, 5).filter(n => n.at < now + 5 * DAY);
}
export const hasPhone = () => !!phone();
export const wish = (): '' | 'ha' | 'yoq' => { try { return (localStorage.getItem(KEY) ?? '') as '' | 'ha' | 'yoq'; } catch { return ''; } };
export const isOn = () => wish() === 'ha' && !!phone()?.allowed();
export function setWish(on: boolean, fm: Farm) { try { localStorage.setItem(KEY, on ? 'ha' : 'yoq'); } catch { /* xotira yopiq */ } const p = phone(); if (on && p && !p.allowed()) p.ask(); plan(fm); }
let last = '';
export function plan(fm: Farm) { const p = phone(); if (!p) return; try { const t = JSON.stringify(wish() === 'ha' ? notes(fm) : []); if (t !== last) { last = t; p.plan(t); } } catch { /* ko'prik javob bermadi */ } }
