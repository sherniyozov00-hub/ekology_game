// Yuk tashish: qishloqdagi do'kon, maktab va bozor o'z yukini bir joydan ikkinchisiga eltib berishni so'raydi. Yuk mijozniki: uni sotib, omborga tushirib yoki hayvonga berib bo'lmaydi.
// Hosil pishishini kutmasdan pul ishlash yo'li. Kuniga to'rttadan ortiq chiqmaydi, shuning uchun dehqonchilikning o'rnini bosmaydi.
import { MARKET, type CropId } from './config';
import { loadMax, type Farm } from './farm';
import { CLIENTS } from './orders';

export const SPOTS: { name: string; x: number; z: number }[] = [...CLIENTS, { name: 'Bozor', x: MARKET.x, z: MARKET.z }];
export interface Haul { from: number; to: number; crop: CropId; n: number; pay: number; /** yuk aravada */ got: boolean }
/** day — ro'yxat qaysi kun uchun tuzilgan; on — olingan ish */
export interface Hauls { day: number; list: Haul[]; on: Haul | null; done: number }
export const newHauls = (): Hauls => ({ day: -1, list: [], on: null, done: 0 });
export const PER_DAY = 4, REACH = 11;
const GOODS: CropId[] = ['sabzi', 'kartoshka', 'piyoz', 'olma', 'pomidor', 'karam', 'qovun', 'tarvuz', 'sut', 'tuxum'];
const mix = (n: number) => { let t = (n + 0x51ed270b) | 0; t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const meters = (h: Haul) => Math.hypot(SPOTS[h.from].x - SPOTS[h.to].x, SPOTS[h.from].z - SPOTS[h.to].z);
/** Haq: chiqish puli va har metr yo'l uchun. Yuk ko'p bo'lsa, haq ham ko'proq */
const wage = (h: Haul) => Math.round((1.1e6 + meters(h) * 6500) * (h.n / 4) ** 0.8 / 1e5) * 1e5;
/** Har kuni yangi ro'yxat. Boshlab qo'yilgan ish ertasiga ham qoladi */
export function fillHauls(fm: Farm): void {
  const h = fm.hauls, day = fm.daily.day; if (h.day === day) return; h.day = day; h.list = [];
  for (let i = 0; i < PER_DAY; i++) {
    const s = day * 31 + i * 7, from = i % 2 ? Math.floor(mix(s + 1) * CLIENTS.length) : SPOTS.length - 1; let to = Math.floor(mix(s + 2) * CLIENTS.length); while (to === from || Math.hypot(SPOTS[from].x - SPOTS[to].x, SPOTS[from].z - SPOTS[to].z) < 90) to = (to + 1) % CLIENTS.length;
    const o: Haul = { from, to, crop: GOODS[Math.floor(mix(s + 3) * GOODS.length)], n: [4, 4, 6, 8][i], pay: 0, got: false }; o.pay = wage(o); h.list.push(o);
  }
}
/** Mijozning yuki yoki chiqindi aravada: shu paytda arava boshqa ishga yaramaydi */
export const hired = (fm: Farm): boolean => !!fm.hauls.on?.got || fm.cart.includes('chiqindi');
/** Hozir boriladigan joy */
export const haulGoal = (fm: Farm) => { const o = fm.hauls.on; return o ? SPOTS[o.got ? o.to : o.from] : null; };
export function acceptHaul(fm: Farm, i: number): boolean { const h = fm.hauls, o = h.list[i]; if (!o || h.on) return false; h.list.splice(i, 1); h.on = { ...o, got: false }; return true; }
/** Bekor qilinsa, yuk egasiga qaytadi va ish ro'yxatda qoladi */
export function dropHaul(fm: Farm): void { const h = fm.hauls, o = h.on; if (!o) return; if (o.got) fm.cart = []; h.on = null; h.list.unshift({ ...o, got: false }); }
export type Stop = 'far' | 'full' | 'small' | 'loaded' | 'paid';
/** Mashina mijoz oldida to'xtadi: yuk ortiladi yoki topshiriladi */
export function haulStop(fm: Farm, x: number, z: number): Stop {
  const h = fm.hauls, o = h.on, p = haulGoal(fm); if (!o || !p || fm.tool !== 'cart' || Math.hypot(p.x - x, p.z - z) > REACH) return 'far';
  if (o.got) { fm.cart = []; fm.coins += o.pay; fm.log.sold += o.pay; h.on = null; h.done++; return 'paid'; }
  if (loadMax(fm) < o.n) return 'small'; if (fm.cart.length) return 'full';
  fm.cart = Array<CropId>(o.n).fill(o.crop); o.got = true; return 'loaded';
}
