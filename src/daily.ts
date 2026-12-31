// Har kuni qaytish uchun sabab: 7 kunlik sovg'a, uchta oson topshiriq va hafta maqsadi. Server kerak emas, sana telefonning o'zidan olinadi.
import type { Farm, Log } from './farm';
import { DUMPS } from './eko';
import { som } from './som';
export type GoalId = 'sow' | 'water' | 'drip' | 'bales' | 'litter' | 'trees' | 'feed' | 'sold' | 'waste';
export interface Goal { id: GoalId; need: number; from: number; got: boolean }
/** day — oxirgi kirilgan kun (1970 dan beri, mahalliy vaqt); run — ketma-ket olingan sovg'alar; got — bugungisi olindimi; week, wfrom, wgot — hafta maqsadi */
export interface Daily { day: number; run: number; got: boolean; list: Goal[]; week: number; wfrom: number; wgot: boolean }
export const newDaily = (): Daily => ({ day: 0, run: 0, got: false, list: [], week: 0, wfrom: 0, wgot: false });
/** Kun sovg'alari: so'm va nihol. Yettinchi kun eng kattasi */
export const GIFTS: { coins: number; trees?: number }[] = [{ coins: 5e6 }, { coins: 8e6 }, { coins: 12e6, trees: 1 }, { coins: 18e6 }, { coins: 25e6, trees: 2 }, { coins: 35e6 }, { coins: 70e6, trees: 5 }];
export const WEEK = { need: 60, coins: 120e6 };
/** Topshiriq: qancha qilish kerak, mukofoti va qisqa nomi */
export const GOALS: Record<GoalId, { need: number; coins: number; text: (n: number) => string }> = {
  sow: { need: 10, coins: 7e6, text: n => `${n} sotix yerga ek` }, bales: { need: 8, coins: 7e6, text: n => `${n} ta hosil yig'` }, sold: { need: 40e6, coins: 7e6, text: n => `${som(n)} so'mlik hosil sot` },
  water: { need: 3, coins: 5e6, text: n => `${n} marta sug'or` }, feed: { need: 3, coins: 5e6, text: n => `Hayvonlarga ${n} ta pichan ber` },
  waste: { need: 8, coins: 9e6, text: n => `${n} to'p chiqindi topshir` }, litter: { need: 5, coins: 5e6, text: n => `${n} ta axlat ter` }, trees: { need: 2, coins: 7e6, text: n => `${n} ta daraxt ek` }, drip: { need: 2, coins: 7e6, text: n => `${n} marta tomchilatib sug'or` },
};
/** Har kuni: bittasi dala, bittasi tabiat, bittasi xo'jalik ishi */
const FARM: GoalId[] = ['sow', 'bales', 'water'], ECO: GoalId[] = ['waste', 'trees', 'litter', 'drip'], YARD: GoalId[] = ['sold', 'feed', 'bales'];
/** Mahalliy kun raqami va hafta raqami (hafta dushanbadan) */
export const today = (ms = Date.now()) => Math.floor((ms - new Date(ms).getTimezoneOffset() * 60000) / 864e5), weekOf = (day: number) => Math.floor((day + 3) / 7);
export const total = (fm: Farm, id: GoalId): number => { const s = (k: keyof Log) => fm.past[k] + fm.log[k]; return id === 'water' ? s('classic') + s('drip') : id === 'waste' ? fm.eko.sorted : s(id); };
export const have = (fm: Farm, g: Goal) => Math.max(0, Math.min(g.need, Math.floor(total(fm, g.id) - g.from + 1e-6)));
export const weekHave = (fm: Farm) => Math.max(0, Math.min(WEEK.need, Math.floor(total(fm, 'bales') - fm.daily.wfrom)));
/** Yangi kun boshlandimi: sovg'a ochiladi, topshiriqlar almashadi. Bir kun kirilmasa ham zanjir uzilmaydi */
export function roll(fm: Farm, day = today()): boolean {
  const d = fm.daily; if (d.week !== weekOf(day) && (day > d.day || !d.day)) { d.week = weekOf(day); d.wfrom = total(fm, 'bales'); d.wgot = false; }
  if (day <= d.day) return false; if (d.day && day - d.day > 2) d.run = 0; d.day = day; d.got = false;
  const a = FARM[day % 3], eco = ECO[Math.floor(day / 2) % ECO.length], b = eco === 'waste' && DUMPS.reduce((n, _, i) => n + DUMPS[i].n - fm.eko.dump[i], 0) < GOALS.waste.need ? 'litter' : eco, c = YARD.filter(q => q !== a)[day % 2]; d.list = [a, b, c].map(id => ({ id, need: GOALS[id].need, from: total(fm, id), got: false })); return true;
}
export const giftOf = (fm: Farm) => GIFTS[fm.daily.run % 7];
export function takeGift(fm: Farm): number { const d = fm.daily; if (d.got || !d.day) return 0; const g = giftOf(fm); fm.coins += g.coins; fm.saplings += g.trees ?? 0; d.run++; d.got = true; return g.coins; }
export function takeGoal(fm: Farm, i: number): number { const g = fm.daily.list[i]; if (!g || g.got || have(fm, g) < g.need) return 0; g.got = true; const n = GOALS[g.id].coins; fm.coins += n; return n; }
export function takeWeek(fm: Farm): number { const d = fm.daily; if (d.wgot || weekHave(fm) < WEEK.need) return 0; d.wgot = true; fm.coins += WEEK.coins; return WEEK.coins; }
/** Olinmagan mukofotlar soni: tugmadagi qizil nuqta */
export const waiting = (fm: Farm) => { const d = fm.daily; return (d.day && !d.got ? 1 : 0) + d.list.filter(g => !g.got && have(fm, g) >= g.need).length + (!d.wgot && weekHave(fm) >= WEEK.need ? 1 : 0); };
