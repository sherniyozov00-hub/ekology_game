// Bozor: narxlar har kuni o'zgaradi, qishloqdagi maktab, do'kon va oshxonalar esa hosilga buyurtma beradi. Buyurtma bozordan qimmatroq turadi, lekin manziliga eltib berish kerak.
import { CROPS, type CropId } from './config';
import type { Farm } from './farm';
import { EAST, WEST } from './map';

/** Buyurtmachilar: yuk tushiriladigan joy yo'l chetida */
export const CLIENTS: { name: string; x: number; z: number }[] = [
  { name: "Bog'iston maktabi", x: WEST - 8.5, z: -82 }, { name: "Bog'iston do'koni", x: WEST - 8.5, z: -20 }, { name: "Daryobod do'koni", x: EAST + 8.5, z: 24 }, { name: 'Zapravka oshxonasi', x: 119, z: -13 }, { name: "Toza qishloq bog'chasi", x: 8.5, z: 72 }, { name: "Toza qishloq do'koni", x: -8.5, z: -86 },
];
export interface Order { who: number; crop: CropId; need: number; have: number; /** bozor narxidan necha barobar qimmat */ k: number }
/** seq — nechanchi buyurtmagacha yaratilgan: shu sondan navbatdagisi chiqadi */
export interface Orders { list: Order[]; seq: number; done: number }
export const newOrders = (): Orders => ({ list: [], seq: 0, done: 0 });
/** Yuk nima bilan sanaladi */
export const UNIT = (c: CropId) => (c === 'sut' ? 'taglik' : c === 'tuxum' ? 'taglik' : 'yashik');
const FOOD: CropId[] = ['sabzi', 'kartoshka', 'piyoz', 'olma', 'pomidor', 'karam', 'qovun', 'tarvuz', 'gul', 'sut', 'tuxum'], START: CropId[] = ['sabzi', 'olma', 'kartoshka'];
const mix = (n: number) => { let t = (n + 0x6d2b79f5) | 0; t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Bugungi narx bozordagi o'rtachadan qancha farq qiladi: 0,8…1,3. Kunlar silliq o'zgaradi, hamma telefonda bir xil */
export function rate(c: CropId, day: number): number {
  if (!day || c === 'nihol') return 1; const s = [...c].reduce((a, q) => a * 31 + q.charCodeAt(0), 7) % 997, v = Math.sin(day * 0.83 + s) * 0.55 + Math.sin(day * 0.31 + s * 1.7) * 0.45; return Math.round((1.05 + v * 0.25) * 20) / 20;
}
export const priceOf = (c: CropId, day: number) => Math.round(CROPS[c].price * rate(c, day));
/** Navbatdagi buyurtma. Birinchi uchtasi tomorqada doim bor ekinlardan */
function make(o: Orders): Order {
  const n = o.seq++, busy = (q: (l: Order) => number | string, v: number | string) => o.list.some(l => q(l) === v); let who = Math.floor(mix(n * 7 + 1) * CLIENTS.length), i = Math.floor(mix(n * 7 + 2) * FOOD.length); while (busy(l => l.who, who)) who = (who + 1) % CLIENTS.length; while (busy(l => l.crop, FOOD[i])) i = (i + 1) % FOOD.length;
  const crop = n < 3 ? START[n] : FOOD[i], small = mix(n * 7 + 3) < 0.55; return { who, crop, have: 0, need: n < 3 ? 4 : small ? 4 : 6 + Math.floor(mix(n * 7 + 4) * 3) * 2, k: Math.round((1.35 + mix(n * 7 + 5) * 0.35 + (small ? 0.1 : 0)) * 20) / 20 };
}
/** Ro'yxatda doim uchta buyurtma turadi */
export function fillOrders(o: Orders) { while (o.list.length < 3) o.list.push(make(o)); }
/** Shu joyda kutilayotgan buyurtma: aravada mos hosil bo'lsa */
export const orderAt = (fm: Farm, x: number, z: number, r = 11): number => (fm.hauls.on?.got ? -1 : fm.orders.list.findIndex(o => o.have < o.need && Math.hypot(CLIENTS[o.who].x - x, CLIENTS[o.who].z - z) < r && fm.cart.includes(o.crop)));
export const orderPay = (o: Order, day: number, n = o.need) => Math.round(priceOf(o.crop, day) * o.k * n);
/** Aravadagi mos hosil topshiriladi: nechta va qancha pul. Buyurtma to'lsa, o'rniga yangisi keladi */
export function deliver(fm: Farm, i: number): { n: number; coins: number; full: boolean } {
  const o = fm.orders.list[i]; let n = 0; while (o.have < o.need) { const q = fm.cart.indexOf(o.crop); if (q < 0) break; fm.cart.splice(q, 1); o.have++; n++; } const coins = orderPay(o, fm.daily.day, n), full = o.have >= o.need; fm.coins += coins; fm.log.sold += coins; if (full) { fm.orders.list.splice(i, 1); fm.orders.done++; fillOrders(fm.orders); } return { n, coins, full };
}
/** Omborda turgan hosildan buyurtmaga keraklisini aravaga oladi */
export function loadFor(fm: Farm, i: number, max: number): number { if (fm.hauls.on?.got || fm.cart.includes('chiqindi')) return 0; const o = fm.orders.list[i]; let n = 0; while (fm.cart.length < max && n < o.need - o.have) { const q = fm.store.indexOf(o.crop); if (q < 0) break; fm.store.splice(q, 1); fm.cart.push(o.crop); n++; } return n; }
