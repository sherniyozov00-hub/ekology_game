// Ferma mantiqi (3D ga bog'liq emas): dala kataklari, press va yashiklar, pul, tabiat.
import { SEEDS, KITS, START as HOME, isYard, BIGGER, COMBINE, HARVESTER, PENS, BEASTS, PRODUCE, STOCK, UPS, BIG_CART, CROPS, FIELDS, RULES, TOOLS, TRACTORS, type Beast, type Stock, type Produce, type CropId, type FieldCrop, type ToolId, type TractorDef, type UpId } from './config';
import type { Roller } from './physics';
import { GOALS, newDaily, type Daily } from './daily';
import { TANGA } from './som';
import { newOrders, rate, type Orders } from './orders';
import { haulGoal, hired, newHauls, type Hauls } from './haul';
import { ekoNeed, newEko, valley, type Eko } from './eko';
import { PARTS, boost, randomPlate, type PartId, type Plate, type Tune } from './tunes';

/** s: 0 — bo'sh yer, 1 — tekislangan (ekishga tayyor), 2 — ekin bor, 3 — shudgor, 4 — boronalangan yer, 5 — o'rilgan, uyumi yerda yotibdi (g = 1 bo'lsa, uyum shu katakda). bug — zararkunanda: 0 yo'q … 9 bosib ketgan, -1 dori sepilgan; hit — ekin shu o'sishga yetganda zararkunanda tushadi (9 — bu safar tushmaydi). look — tuproq ko'rinishi (soil.ts LOOKS), dir — vosita yurgan yo'nalish */
/** prev — shu yerda undan oldin o'sgan ekin: almashlab ekish uchun */
/** fert — tuproq kuchi 0…1, sum/time — ekin o'sgan sharoitning o'rtachasi (hosildorlik), soft — boronalab yumshatilgan kataklar, drip — tomchilatish yana necha soniya ishlaydi */
export interface Field { fert: number; sum: number; time: number; soft: number; drip: number; /** Oqib turgan suvning qolgani: 1 → 0. Oddiy sug'orishda yer birdaniga emas, suv yetib borgan sari namlanadi */ flow: number; prev?: CropId; own: boolean; bug: number[]; hit: number; look: number[]; dir: number[]; s: number[]; g: number[]; c: CropId[]; cols: number; rows: number }
export interface Bale extends Roller { c: CropId }
export interface Tree { x: number; z: number; g: number; kind: number }
export interface Litter { x: number; z: number; rot: number }
/** Kun davomida qilingan ishlar: kun oxirida shunga qarab mukofot beriladi */
export interface Log { plow: number; level: number; sow: number; classic: number; drip: number; bales: number; litter: number; trees: number; saved: number; q: number; qn: number; mow: number; spray: number; /** Hayvonlarga berilgan ozuqa va sotilgan hosil tangasi: kunlik topshiriqlar uchun */ feed: number; sold: number }
export const newLog = (): Log => ({ plow: 0, level: 0, sow: 0, classic: 0, drip: 0, bales: 0, litter: 0, trees: 0, saved: 0, q: 0, qn: 0, mow: 0, spray: 0, feed: 0, sold: 0 });
/** Havo: harorat (°C), shamol (m/s), havo namligi 0…1 */
export interface Air { temp: number; wind: number; hum: number }
export const CALM: Air = { temp: 24, wind: 3, hum: 0.45 };
/** Dori turi: tabiiy (sarimsoq va sovun eritmasi) yoki kimyoviy */
export type Dori = 'bio' | 'chem';
export interface Farm {
  coins: number; fields: Field[]; bales: Bale[]; cart: CropId[]; store: CropId[]; trees: Tree[]; litter: Litter[];
  part: Partial<Record<CropId, number>>; saplings: number; seed: FieldCrop; tool: ToolId; x: number; z: number; a: number; cleaned: number; water: number; wet: number[]; feed: Record<Beast, number>; wool: number; /** nechta sigir va tovuq bor, navbatdagi idish qancha to'lgan */ herd: Record<Stock, number>; made: Record<Stock, number>; up: UpId[]; sun: number; seeds: Partial<Record<CropId, number>>; dung: number; log: Log; day: number; wear: number; tractor: number; garage: number[]; paints: number[]; big: ToolId[]; use: ToolId[]; done: Record<string, number>; don: number; dori: Record<Dori, number>; kind: Dori; chem: number;
  /** Har bir traktorning tuningi va nomeri; mods — sotib olingan qismlar, hamma traktorga o'rnatsa bo'ladi */
  tune: Tune[]; plates: Plate[]; mods: string[]; kits: number[]; rate: number; nick: string;
  /** name — xo'jalik nomi; seen — dunyo oxirgi marta qachongacha hisoblangani (ms); past — oldingi kunlarda qilingan ishlar yig'indisi; daily — kunlik sovg'a va topshiriqlar */
  name: string; seen: number; past: Log; daily: Daily;
  /** v — saqlash turi (2 — pul so'mda); tanks — har mashina bakidagi yoqilg'i 0…1; trip — oxirgi to'ldirishdan beri sarf va yo'l; donSum — idishdagi donning puli; promo — ishlatilgan kodlar; helped — qo'shni bergan bepul salarka */
  v: number; tanks: number[]; trip: { l: number; km: number }; donSum: number; promo: string[]; helped: number; /** qishloqdan tushgan buyurtmalar */ orders: Orders; /** yuk tashish ishlari */ eko: Eko; hauls: Hauls;
}
export const cw = (k: number) => FIELDS[k].cw ?? 2;
export const ch = (k: number) => FIELDS[k].ch ?? 2;
const START: Partial<Record<CropId, number>> = { nihol: 0.75, piyoz: 0.5, kartoshka: 0.35, pomidor: 0.6, tarvuz: 0.2, qovun: 0.25, karam: 0.45, gul: 0.7 };   // boshida sabzi va olma pishgan, qolgani birin-ketin yetiladi
export function newField(k: number): Field {
  const d = FIELDS[k], cols = Math.round(d.w / cw(k)), rows = Math.round(d.h / ch(k)), n = cols * rows, live = !!d.crop, crop = d.crop ?? 'beda';
  return { fert: RULES.fert, sum: 0, time: 0, soft: 0, drip: 0, flow: 0, own: !d.wild, bug: Array(n).fill(0), hit: 9, look: Array(n).fill(crop === 'olma' ? 4 : d.crop ? 2 : live ? 6 : 0), dir: Array(n).fill(31), cols, rows, s: Array(n).fill(live ? 2 : 0), g: Array(n).fill(live ? START[crop] ?? 1 : 0), c: Array(n).fill(crop) };
}
const FREE = TRACTORS.flatMap((t, i) => (t.price ? [] : [i]));
export const newFarm = (): Farm => ({ coins: RULES.coins, fields: FIELDS.map((_, k) => newField(k)), bales: [], cart: [], store: [], trees: [], litter: [], part: {}, saplings: 0, seed: 'bugdoy', tool: 'plow', ...HOME, cleaned: 0, water: RULES.water, wet: FIELDS.map(d => (d.crop ? 0.55 : 0.3)), wear: 0, tractor: 0, garage: FREE.slice(), feed: { sheep: 0.35, horse: 0.35, cow: 0.5, hen: 0.5 }, wool: 0.4, herd: { cow: STOCK.cow.from, hen: STOCK.hen.from }, made: { cow: 0.4, hen: 0.6 }, up: [], sun: 0, seeds: { ...RULES.seeds }, dung: 2, log: newLog(), day: 1, paints: TRACTORS.map(t => t.paint), big: [], use: [], done: {}, don: 0, dori: { bio: RULES.sprayPack, chem: 0 }, kind: 'bio', chem: 0, tune: TRACTORS.map(() => ({ plate: 1 })), plates: TRACTORS.map(() => ({ text: randomPlate(), at: 3 })), mods: [], kits: [], rate: 0, nick: '', name: '', seen: 0, past: newLog(), daily: newDaily(), v: 2, tanks: Array(TRACTORS.length + 1).fill(1), trip: { l: 0, km: 0 }, donSum: 0, promo: [], helped: 0, orders: newOrders(), hauls: newHauls(), eko: newEko() });
/** Birinchi daqiqalar: yo'lda tayyor o'ramlar yotadi, arava ulangan. O'yinchi darrov yuklab, sotib, tangasini ko'radi */
export function starter(fm: Farm): Farm { fm.tool = 'cart'; [[-50, -40.5], [-46.5, -40.8], [-43, -40.4], [-46.6, -37.6], [-43.2, -37.4]].forEach(([x, z], i) => fm.bales.push({ x, z, rot: i * 1.3, c: 'beda', y: 0.6, vx: 0, vz: 0, box: false })); return fm; }
/** Saqlash uchun ixcham ko'rinish: faqat olingan yerlar, har katak bitta belgi. Telefonda har safar minglab sonni yozmaslik uchun */
/** Ekinlarning saqlashdagi tartib raqami. O'RNI O'ZGARMASIN: yangisi faqat oxiriga qo'shiladi, aks holda eski o'yinlardagi ekin boshqasiga aylanib qoladi */
export const CODE: CropId[] = ['beda', 'bugdoy', 'paxta', 'makka', 'kungaboqar', 'sabzi', 'kartoshka', 'piyoz', 'gul', 'olma', 'pomidor', 'tarvuz', 'qovun', 'karam', 'jun', 'nihol', 'sut', 'tuxum', 'chiqindi'];
const pct = (v: number) => String.fromCharCode(48 + Math.round(Math.min(1, v) * 70));
type Packed = { cols: number; rows: number; prev?: CropId; e?: number[]; z: [string, string, string, string, string, string?] };
export const pack = (fm: Farm) => ({ ...fm, x: 0, z: 0, wet: fm.wet.map((v, k) => +(fm.fields[k].flow > 0 ? Math.max(v, RULES.full) : v).toFixed(2)), bales: fm.bales.map(b => ({ ...b, x: +b.x.toFixed(2), z: +b.z.toFixed(2), rot: +b.rot.toFixed(2), y: undefined })), fields: fm.fields.map((f): Packed | 0 => (f.own ? { cols: f.cols, rows: f.rows, prev: f.prev, e: [f.fert, f.sum, f.time, f.soft, f.drip, f.hit].map(v => +v.toFixed(3)), z: [f.s.join(''), f.look.join(''), f.g.map(pct).join(''), f.c.map(c => String.fromCharCode(97 + CODE.indexOf(c))).join(''), f.dir.map(d => String.fromCharCode(200 + ((Math.round(d) % 126) + 126) % 126)).join(''), f.bug.map(b => String.fromCharCode(49 + Math.round(b))).join('')] } : 0)) });
const unpack = (o: Field | Packed | 0 | undefined): Field | undefined => { if (!o || !('z' in o)) return o as Field | undefined; const [s, l, g, c, d, b] = o.z, num = (t: string) => Array.from(t, Number); const [fert = RULES.fert, sum = 0, time = 0, soft = 0, drip = 0, hit = 9] = o.e ?? []; return { fert, sum, time, soft, drip, flow: 0, hit, bug: b?.length === s.length ? Array.from(b, q => q.charCodeAt(0) - 49) : Array(s.length).fill(0), own: true, cols: o.cols, rows: o.rows, prev: o.prev, s: num(s), look: num(l), g: Array.from(g, q => (q.charCodeAt(0) - 48) / 70), c: Array.from(c, q => CODE[q.charCodeAt(0) - 97] ?? 'beda'), dir: Array.from(d, q => q.charCodeAt(0) - 200) }; };
/** Yer o'lchami o'zgargan bo'lsa, eski ekinlar yangi kataklarga joy-joyiga ko'chiriladi */
const refit = (o: Field | undefined, f: Field): Field | undefined => { if (!o || !o.cols || !o.rows || o.s?.length !== o.cols * o.rows || (o.cols === f.cols && o.rows === f.rows)) return o; const at = f.s.map((_, i) => Math.min(o.rows - 1, Math.floor((Math.floor(i / f.cols) + 0.5) * o.rows / f.rows)) * o.cols + Math.min(o.cols - 1, Math.floor((i % f.cols + 0.5) * o.cols / f.cols))), take = <T>(l: T[] | undefined) => (l ? at.map(i => l[i]) : undefined) as T[]; return { ...o, cols: f.cols, rows: f.rows, s: take(o.s), g: take(o.g), c: take(o.c), look: take(o.look), dir: take(o.dir), bug: take(o.bug) }; };
/** Eski saqlangan o'yinni yangi yerlar bilan to'ldiradi */
/** Tangadagi eski hisob so'mga o'tadi */
function toSom(o: Partial<Farm>): Partial<Farm> {
  if (o.v === 2) return o; const log = (l?: Log) => (l ? { ...l, sold: (l.sold ?? 0) * TANGA } : l), d = o.daily;
  return { ...o, v: 2, coins: Math.round((o.coins ?? RULES.coins / TANGA) * TANGA), sun: (o.sun ?? 0) * TANGA, donSum: (o.don ?? 0) * 3200, log: log(o.log), past: log(o.past), daily: d ? { ...d, list: (d.list ?? []).map(g => (g.id === 'sold' ? { ...g, from: g.from * TANGA, need: GOALS.sold.need } : g)) } : d };
}
export function upgrade(was: Partial<Farm> & { paint?: number }): Farm {
  const old = toSom(was) as Partial<Farm> & { paint?: number };
  const base = newFarm(), fields = base.fields.map((f, k) => { const o = refit(unpack(old.fields?.[k]), f); return o && o.cols === f.cols && o.rows === f.rows && o.s?.length === f.s.length ? { ...f, ...o, flow: 0, c: o.c.map(c => FIELDS[k].crop ?? (SEEDS.includes(c as FieldCrop) ? c : 'bugdoy')), look: o.look ?? o.s.map((s, i) => (FIELDS[k].crop === 'olma' ? 4 : s === 2 ? (FIELDS[k].crop ? 2 : o.c[i] === 'beda' ? 6 : 7) : s === 1 ? 1 : FIELDS[k].crop ? 5 : 0)), dir: o.dir ?? f.dir, bug: o.bug ?? f.bug, hit: o.hit ?? 9 } : f; });
  return { ...base, ...old, ...HOME, feed: { ...base.feed, ...old.feed }, herd: { ...base.herd, ...old.herd }, made: { ...base.made, ...old.made }, dori: { ...base.dori, ...old.dori }, fields, part: old.part ?? {}, wet: FIELDS.map((_, k) => (old.seeds ? old.wet?.[k] : undefined) ?? base.wet[k]), seeds: { ...base.seeds, ...old.seeds }, log: { ...base.log, ...old.log }, past: { ...base.past, ...old.past }, daily: { ...base.daily, ...old.daily }, name: old.name ?? '', seen: old.seen ?? 0, v: 2, tanks: base.tanks.map((v, i) => old.tanks?.[i] ?? (i === old.tractor ? (old as { fuel?: number }).fuel ?? v : v)), trip: old.trip ?? { l: 0, km: 0 }, donSum: old.donSum ?? (old.don ?? 0) * 3200, promo: old.promo ?? [], helped: old.helped ?? 0, orders: old.orders ? { ...old.orders, list: old.orders.list.filter(o => CROPS[o.crop]) } : newOrders(), hauls: { ...base.hauls, ...old.hauls }, eko: { ...base.eko, ...old.eko, dump: base.eko.dump.map((v, i) => old.eko?.dump?.[i] ?? v) }, trees: old.trees ?? [], paints: TRACTORS.map((t, i) => old.paints?.[i] ?? (i ? t.paint : old.paint ?? t.paint)), garage: [...new Set([...FREE, ...(old.garage ?? [])])], tune: TRACTORS.map((_, i) => old.tune?.[i] ?? base.tune[i]), plates: TRACTORS.map((_, i) => old.plates?.[i] ?? base.plates[i]), mods: old.mods ?? [], kits: old.kits ?? [], rate: old.rate ?? 0, nick: old.nick ?? '', tool: TRACTORS[old.tractor ?? 0]?.moto ? 'cart' : old.tool && Object.keys(TOOLS).includes(old.tool) ? old.tool : 'plow' };
}
export const cellPos = (k: number, i: number): [number, number] => { const d = FIELDS[k], c = Math.round(d.w / cw(k)); return [d.x + (i % c + 0.5) * cw(k), d.z + (Math.floor(i / c) + 0.5) * ch(k)]; };
export const cellAt = (k: number, x: number, z: number) => { const d = FIELDS[k], c = Math.round(d.w / cw(k)), r = Math.round(d.h / ch(k)), q = (v: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor(v))); return q((z - d.z) / ch(k), r) * c + q((x - d.x) / cw(k), c); };
export const fieldAt = (x: number, z: number, m = 0) => FIELDS.findIndex(d => x > d.x - m && x < d.x + d.w + m && z > d.z - m && z < d.z + d.h + m);

/* ---------- Do'kon: big — sotib olingan, use — hozir ishlatilayotgan katta vositalar ---------- */
/** Kombayn olingan bo'lsa, o'rgich o'rniga shu ishlaydi: jatkasi doim katta */
export const isComb = (fm: Farm) => fm.tool === 'mower' && fm.up.includes('comb');
/** Hozir minib turilgan mashina */
export const rides = (fm: Farm) => (isComb(fm) ? COMBINE : fm.tractor);
export const isBig = (fm: Farm, t: ToolId) => fm.use.includes(t) || (t === 'mower' && fm.up.includes('comb'));
export const halfOf = (fm: Farm, t: ToolId) => (t !== 'cart' && isBig(fm, t) ? BIGGER[t].half : TOOLS[t].half);
export const loadMax = (fm: Farm) => TRACTORS[fm.tractor].moto ?? (isBig(fm, 'cart') ? BIG_CART : RULES.cartLoad);
/** Boshqa mashinaga o'tish. Muraveyga vosita ulanmaydi: u faqat yuk tashiydi */
export function ride(fm: Farm, i: number) { fm.tractor = i; if (TRACTORS[i].moto) fm.tool = 'cart'; }
export function buyTractor(fm: Farm, i: number): boolean { const p = TRACTORS[i].price; if (fm.garage.includes(i) || fm.coins < p) return false; fm.coins -= p; fm.garage.push(i); ride(fm, i); fm.wear = 0; return true; }
export const hasPart = (fm: Farm, p: PartId, o: number) => !PARTS[p].opts[o].price || fm.mods.includes(p + o);
export function fitPart(fm: Farm, p: PartId, o: number): boolean { if (!hasPart(fm, p, o)) return false; fm.tune[fm.tractor] = { ...fm.tune[fm.tractor], [p]: o }; return true; }
export function buyPart(fm: Farm, p: PartId, o: number): boolean { const c = PARTS[p].opts[o].price; if (hasPart(fm, p, o) || fm.coins < c) return false; fm.coins -= c; fm.mods.push(p + o); return fitPart(fm, p, o); }
export function buyUp(fm: Farm, u: UpId): boolean { const p = UPS[u].price; if (fm.up.includes(u) || fm.coins < p) return false; fm.coins -= p; fm.up.push(u); return true; }
export function buyKit(fm: Farm, i: number): boolean { const p = KITS[i].price; if (fm.kits.includes(i) || fm.coins < p) return false; fm.coins -= p; fm.kits.push(i); return true; }
/** Eng yaxshi nabor: −1 — hali yo'q */
export const bestKit = (fm: Farm) => Math.max(-1, ...fm.kits);
export const fixCost = (fm: Farm) => KITS[bestKit(fm)]?.fix ?? RULES.fixCost;
export const wearRate = (fm: Farm) => KITS[bestKit(fm)]?.wear ?? 1;
/** Avto sug'orish: qurib qolgan, o'sayotgan birinchi tomorqani topadi */
export const thirsty = (fm: Farm): number => (fm.up.includes('auto') ? fm.fields.findIndex((_, k) => isYard(k) && needsWater(fm, k) && fm.water >= waterCost(fm, k, 'drip')) : -1);
export function buyTool(fm: Farm, t: ToolId): boolean { const p = BIGGER[t].price; if (fm.big.includes(t) || fm.coins < p) return false; fm.coins -= p; fm.big.push(t); useTool(fm, t, true); return true; }
/** big — katta turini ishlatish; sotib olinmagan bo'lsa ulanmaydi */
export function useTool(fm: Farm, t: ToolId, big: boolean): boolean { if (big && !fm.big.includes(t)) return false; fm.use = fm.use.filter(k => k !== t); if (big) fm.use.push(t); return true; }

/** Shu vosita shu katakda ish qila oladimi */
export function canWork(f: Field, i: number, t: ToolId): boolean {
  if (t === 'plow') return f.s[i] !== 3 && !(f.s[i] === 2 && f.c[i] === 'olma');   // plug hamma yerni ag'daradi, ustida ekin bo'lsa ham. Faqat olma bog'i saqlanadi
  if (t === 'harrow') return f.s[i] === 3 || f.s[i] === 0;   // diskli borona poyani ham maydalab, yerni ekishga tayyorlaydi
  if (t === 'leveler') return f.s[i] === 3 || f.s[i] === 4;
  if (t === 'planter') return f.s[i] === 1 || f.s[i] === 4;
  if (t === 'sprayer') return f.s[i] === 2 && f.g[i] < 1 && f.bug[i] >= 0;
  if (t === 'baler') return f.s[i] === 5;
  return f.s[i] === 2 && f.g[i] >= 1 && CROPS[f.c[i]].by === (t === 'mower' ? 'baler' : t);
}
/** Vositadan keyin tuproq qanday ko'rinishda qoladi */
export const lookOf = (k: number, t: ToolId, c: CropId): number => (FIELDS[k].crop === 'olma' ? 4 : t === 'plow' ? 3 : t === 'harrow' ? 1 : t === 'leveler' ? 8 : t === 'planter' ? (FIELDS[k].crop ? 2 : 7) : t === 'digger' ? (FIELDS[k].crop && CROPS[FIELDS[k].crop!].again ? 2 : 5) : c === 'beda' ? 6 : 0);
/** Vosita ostidagi, iz qoldirsa bo'ladigan kataklar */
export function under(fm: Farm, k: number, x: number, z: number, reach: number, t: ToolId | 'tyre'): number[] {
  const f = fm.fields[k], out: number[] = [], want = t === 'tyre' ? -1 : lookOf(k, t, 'bugdoy'), w = reach + Math.max(cw(k), ch(k)); if (!f.own) return out;
  for (let i = 0; i < f.s.length; i++) { const [cx, cz] = cellPos(k, i); if (Math.abs(cx - x) > w || Math.abs(cz - z) > w) continue; if (t === 'tyre' ? f.look[i] !== 4 && f.look[i] !== 6 && (f.s[i] !== 2 || f.g[i] < 0.12) : (want >= 0 && f.look[i] === want) || (t === 'mower' && f.look[i] === 6) || canWork(f, i, t)) out.push(i); }
  return out;
}
/** Ekin ustida ishlaydigan, tuproqqa tegmaydigan vositalar */
export const light = (t: ToolId) => t === 'baler' || t === 'sprayer' || t === 'picker';
/** Zararkunanda tushgan katakning ulushi 0…1 */
export const pest = (f: Field) => { let n = 0, live = 0; for (let i = 0; i < f.s.length; i++) if (f.s[i] === 2) { live++; if (f.bug[i] > 0) n++; } return live ? n / live : 0; };
/** Yangi ekin mavsumi: zararkunanda qachon tushishi oldindan belgilanadi */
export function season(f: Field, k: number, rnd = Math.random) { f.bug.fill(0); f.hit = isYard(k) && rnd() > RULES.bugYard ? 9 : RULES.bugAt[0] + rnd() * (RULES.bugAt[1] - RULES.bugAt[0]); }
/** Shu dalada shu vositaga ish bormi: bo'lsa, dalaga kirganda o'zi yerga tushadi. Plug o'sayotgan ekinni buzmasligi uchun faqat bo'sh yerda */
export const useful = (fm: Farm, k: number, t: ToolId): boolean => { const f = fm.fields[k]; if (!f || t === 'cart') return false; if (!f.own) return t === 'plow'; if (t === 'plow' && f.s.some((v, i) => v === 5 || (v === 2 && f.g[i] > 0.02))) return false; if (t === 'sprayer') return pest(f) > 0; return f.s.some((v, i) => (t === 'plow' ? v === 0 : canWork(f, i, t))); };
/** Plug ostidagi joy: 1 — bo'sh yer, haydasa bo'ladi; -1 — ustida ekin yoki uyum bor; 0 — ish yo'q. Dalaning bir chekkasida ekin qolgan bo'lsa ham, bo'sh joyi haydalaveradi */
export function plowHere(fm: Farm, k: number, x: number, z: number, a: number, half: number): -1 | 0 | 1 {
  const f = fm.fields[k], S = Math.sin(a), C = Math.cos(a); if (!f?.own) return 0; let free = 0, crop = 0, n = 0;
  for (let i = 0; i < f.s.length; i++) { const [cx, cz] = cellPos(k, i), dx = cx - x, dz = cz - z, u = dx * S + dz * C; if (u < -0.6 || u > 3.4 || Math.abs(dx * C - dz * S) > half) continue; n++; if (f.s[i] === 0) free++; else if (f.s[i] === 5 || (f.s[i] === 2 && f.g[i] > 0.02)) crop++; }
  return !n ? 0 : crop > n * 0.34 ? -1 : free ? 1 : 0;
}
/** Bo'sh yer: plug tushirib kirilsa, shu ondan o'zingizniki bo'ladi */
export function claimLand(fm: Farm, k: number): boolean { const f = fm.fields[k]; if (!f || f.own || fm.tool !== 'plow') return false; f.own = true; return true; }
/** Vosita ishlamayotgan bo'lsa, avval qaysi vosita kerakligi */
export function before(fm: Farm, k: number, t: ToolId): ToolId | 'wait' | null {
  const f = fm.fields[k]; if (!f || t === 'cart' || useful(fm, k, t)) return null; if (!f.own) return 'plow'; const N = f.s.length, many = (fn: (v: number, i: number) => boolean) => f.s.filter(fn).length > N * 0.12;
  if (many(v => v === 5)) return 'baler'; if (many((v, i) => v === 2 && f.g[i] >= 1)) { const by = CROPS[f.c[f.s.indexOf(2)]].by; return by === 'baler' ? 'mower' : by; } if (many(v => v === 2)) return t === 'sprayer' ? null : 'wait';
  return many(v => v === 0) ? 'plow' : many(v => v === 3) ? 'leveler' : 'planter';
}
/** Tartibi noto'g'ri bo'lsa ham vosita yerni tirnab ketadi: ekini yo'q kataklar */
export function bare(fm: Farm, k: number, x: number, z: number, reach: number): number[] { const f = fm.fields[k], out: number[] = [], w = reach + Math.max(cw(k), ch(k)); if (f.own && FIELDS[k].crop !== 'olma') for (let i = 0; i < f.s.length; i++) { if (f.s[i] === 2) continue; const [a, b] = cellPos(k, i); if (Math.abs(a - x) < w && Math.abs(b - z) < w) out.push(i); } return out; }
/** nose — urug' tugagan ekin */
export interface Done { list: number[]; cells: number; field: number; bale?: Bale; sapling?: boolean; none?: CropId; dry?: boolean }
/** (x, z) dagi vosita eni bo'yicha kataklarni ishlaydi. Yangi press yoki yashik chiqsa, uni qaytaradi. */
export function work(fm: Farm, x: number, z: number, a: number, half: number): Done {
  const k = fieldAt(x, z, half), out: Done = { list: [], cells: 0, field: k };
  if (k < 0 || !fm.fields[k].own || fm.tool === 'cart') return out;
  const f = fm.fields[k], fx = Math.sin(a), fz = Math.cos(a), N = f.s.length, log = fm.log, area = cw(k) * ch(k) / 100;   // sotix
  if (fm.tool === 'planter' && !f.s.includes(2) && f.s.some(v => v === 1 || v === 4)) { f.sum = f.time = f.drip = 0; season(f, k); }
  const gain = (d: { don?: number; kg?: number }, r: number) => { const n = (d.don ?? 0) * r; fm.don += n; fm.donSum += n * (d.kg ?? 0); };
  const comb = isComb(fm), rich = (0.6 + 0.5 * Math.min(1, yieldOf(f) + 0.1 * f.soft / N)) * (fm.up.includes('bees') ? 1.1 : 1);
  for (let i = 0; i < f.s.length; i++) {
    const [cx, cz] = cellPos(k, i), dx = cx - x, dz = cz - z;
    if (Math.abs(dx * fx + dz * fz) > 1.1 || Math.abs(dx * fz - dz * fx) > half || !canWork(f, i, fm.tool)) continue;
    const sown = FIELDS[k].crop ?? fm.seed; if (fm.tool === 'planter') { if ((fm.seeds[sown] ?? 0) < 1) { out.none = sown; continue; } fm.seeds[sown]!--; }
    if (fm.tool === 'sprayer') { if (fm.dori[fm.kind] < 1) { out.dry = true; continue; } fm.dori[fm.kind]--; f.bug[i] = -1; out.cells++; out.list.push(i); log.spray += area; if (fm.kind === 'chem') { fm.chem = Math.min(0.4, fm.chem + RULES.chemNature / N); f.fert = Math.max(0.1, f.fert - RULES.chemFert / N); } continue; }
    const old = f.c[i], was = f.s[i];
    out.cells++; out.list.push(i); if (!light(fm.tool)) { f.look[i] = lookOf(k, fm.tool, f.c[i]); f.dir[i] = Math.round(a * 20); }
    if (fm.tool === 'mower' || fm.tool === 'digger' || (fm.tool === 'plow' && was === 2 && CROPS[old].again)) f.prev = old;
    if (fm.tool === 'plow') { if (was === 2 && old === 'beda') f.fert = Math.min(1, f.fert + 0.1 / N); if (was === 1 || was === 4) f.soft = Math.max(0, f.soft - 1); f.s[i] = 3; f.g[i] = 0; log.plow += area; }
    else if (fm.tool === 'harrow') { f.s[i] = 4; f.soft = Math.min(N, f.soft + 1); }
    else if (fm.tool === 'leveler') { f.s[i] = 1; f.g[i] = 0; log.level += area; }
    else if (fm.tool === 'planter') { f.s[i] = 2; f.g[i] = 0; f.c[i] = sown; log.sow += area; if (f.prev === sown && !CROPS[sown].again) f.fert = Math.max(0.1, f.fert - RULES.sameCrop / N); }
    else if (fm.tool === 'mower' && !comb) { // o'rilgan poya o'rtaga uyum bo'lib tushadi, doni idishga yig'iladi
      const def = CROPS[old], side = dx * fz - dz * fx, w = cw(k) / 2; f.s[i] = 5; f.g[i] = side > -w && side <= w ? 1 : 0; f.fert = Math.max(0.1, Math.min(1, f.fert - def.hunger / N)); gain(def, rich); log.mow += area; }
    else {
      const crop = old, def = CROPS[crop]; if (comb) { gain(def, rich); log.mow += area; f.fert = Math.max(0.1, Math.min(1, f.fert - def.hunger / N)); }
      f.s[i] = def.again ? 2 : 0; f.g[i] = 0; if (def.by !== 'baler') f.fert = Math.max(0.1, Math.min(1, f.fert - def.hunger / N));
      const n = (fm.part[crop] ?? 0) + rich; fm.part[crop] = n >= def.per ? n - def.per : n;
      if (n < def.per) continue;
      log.bales++; log.q += yieldOf(f); log.qn++;
      if (crop === 'nihol') { fm.saplings++; out.sapling = true; continue; }
      const box = def.by !== 'baler', back = comb ? 11.6 : box ? 1.9 : 1.5;
      out.bale = { x: x - fx * back, z: z - fz * back, rot: a, c: crop, y: box ? 0.35 : 0.55, vx: box ? 0 : -fx * 1.6, vz: box ? 0 : -fz * 1.6, box }; fm.bales.push(out.bale);
    }
  }
  // Hamma hosil yig'ib olindi: keyingi ekin hisobi noldan boshlanadi
  if (out.cells && (comb || fm.tool === 'baler' || fm.tool === 'digger' || fm.tool === 'picker') && !f.s.some((v, i) => v === 5 || (v === 2 && f.g[i] >= 1))) { f.sum = f.time = f.soft = 0; if (f.s.includes(2)) season(f, k); else f.bug.fill(0); }
  return out;
}
/** Daraxtlar hosilni tezlatadi */
export const growBoost = (fm: Farm) => 1 + Math.min(0.2, fm.trees.filter(t => t.g >= 1).length * 0.01);

/* ---------- Urug', suv, go'ng ---------- */
export type Mode = 'classic' | 'drip';
export function buySeed(fm: Farm, c: CropId): boolean { const p = CROPS[c].seed; if (fm.coins < p) return false; fm.coins -= p; fm.seeds[c] = (fm.seeds[c] ?? 0) + RULES.seedPack; return true; }
export function buyWater(fm: Farm): boolean { if (fm.coins < RULES.waterPrice || fm.water >= waterMax(fm) - 1) return false; fm.coins -= RULES.waterPrice; fm.water = Math.min(waterMax(fm), fm.water + RULES.waterPack); return true; }
export function buyDori(fm: Farm, d: Dori): boolean { const p = d === 'bio' ? RULES.bioPrice : RULES.chemPrice; if (fm.coins < p || fm.dori[d] > RULES.sprayPack * 3) return false; fm.coins -= p; fm.dori[d] += RULES.sprayPack; return true; }
/** Tuproq qanchalik qattiq tortadi. Qurib qotgan yer og'ir, juda ho'l yer yopishqoq, oldin haydalgani yengil: eng yaxshisi — nami yetarli yer */
export function heavy(fm: Farm, x: number, z: number): number {
  const k = fieldAt(x, z), f = k >= 0 ? fm.fields[k] : null; if (!f?.own) return 1.12; const s = f.s[cellAt(k, x, z)], w = fm.wet[k], damp = w < 0.45 ? 1 + (0.45 - w) * 0.55 : 1 + (w - 0.45) * 0.75;
  return damp * (fm.tool === 'plow' ? (s === 3 ? 0.62 : s === 4 || s === 1 ? 0.78 : 1) : 1);
}
/** O'rgich idishidagi don sotiladi, pulini qaytaradi */
export function sellDon(fm: Farm): number { const n = Math.floor(fm.donSum * (fm.up.includes('silo') ? 2 : 1) / 1000) * 1000; if (n < 1) return 0; fm.don = fm.donSum = 0; fm.coins += n; fm.log.sold += n; return n; }
/** Go'ng (otxonadan, bepul) yoki sotib olingan o'g'it tuproq kuchini qaytaradi */
export function enrich(fm: Farm, k: number): boolean { const f = fm.fields[k]; if (f.fert > 0.9) return false; if (fm.dung >= 1) fm.dung--; else if (fm.coins >= RULES.manurePrice) fm.coins -= RULES.manurePrice; else return false; f.fert = Math.min(1, f.fert + RULES.manure); return true; }

/* ---------- Yoqilg'i ---------- */
/** Hozir minib turilgan mashina: traktor, muravey yoki kombayn */
export const engine = (fm: Farm): TractorDef => TRACTORS[rides(fm)] ?? HARVESTER;
/** Bakdagi yoqilg'i 0…1: har mashinaning o'z baki bor */
export const tank = (fm: Farm): number => fm.tanks[rides(fm)] ?? 1;
const setTank = (fm: Farm, v: number) => { fm.tanks[rides(fm)] = Math.max(0, Math.min(1, v)); };
/** Tuning ta'siri. Kombaynga tuning o'rnatilmaydi */
export const mods = (fm: Farm) => boost(isComb(fm) ? {} : fm.tune[fm.tractor] ?? {});
export const tankOf = (fm: Farm) => Math.round(engine(fm).tank * mods(fm).tank);
export const litres = (fm: Farm) => tank(fm) * tankOf(fm);
/** Muravey benzinda, qolgani salarkada yuradi */
export const petrol = (fm: Farm) => !!engine(fm).moto;
export const fuelPrice = (fm: Farm) => (petrol(fm) ? RULES.petrol : RULES.fuel);
/** Sarf, litr/soat. load — dvigatel yuki 0…1, rpm — aylanishi 0…1, wear — eskirgani. To'liq yukda 1 kVt·soatga 0,235 litr, yengil yukda ko'proq, joyida turganda quvvatining 2 foizicha */
export function thirst(t: TractorDef, load: number, rpm = 0.6, wear = 0): number { const kw = t.hp * 0.7457, k = t.moto ? 1.45 : 1; load = Math.max(0, Math.min(1, load)); return kw * k * (0.019 + load * (0.235 + 0.075 * (1 - load)) * (1 + 0.2 * Math.max(0, rpm - 0.65))) * (1 + wear * 0.14); }
/** Do'konda va oynada ko'rsatiladigan o'rtacha sarf: og'ir dala ishida litr/soat, yo'lda litr/100 km */
export const spec = (t: TractorDef) => ({ field: thirst(t, 0.85, 0.8), road: thirst(t, t.moto ? 0.5 : Math.min(0.5, 24 / (t.hp * 0.7457) + 0.05), 0.7) / (t.moto ? 34 : 32) * 100 });
/** lph — hozirgi sarf, m — shu orada yurilgan metr. true — bak hozirgina bo'shadi */
export function burn(fm: Farm, dt: number, lph: number, m = 0): boolean {
  if (tank(fm) <= 0) return false; const l = lph / 3600 * dt; fm.trip.l += l; fm.trip.km += m / 1000; setTank(fm, tank(fm) - l * RULES.pace / tankOf(fm)); return tank(fm) <= 0;
}
/** Oxirgi to'ldirishdan beri o'rtacha sarf, litr/100 km. Hali kam yurilgan bo'lsa — null */
export const per100 = (fm: Farm): number | null => (fm.trip.km > 0.25 ? fm.trip.l / fm.trip.km * 100 : null);
/** Bakdagi yoqilg'i shunday sarfda yana necha daqiqaga yetadi (haqiqiy vaqt) */
export const lasts = (fm: Farm, lph: number) => litres(fm) / Math.max(0.05, lph * RULES.pace) * 60;
/** To'la bakkacha yana necha litr sig'adi va narxi */
export const room = (fm: Farm) => Math.max(0, Math.ceil((1 - tank(fm)) * tankOf(fm) - 0.05));
export const fuelCost = (fm: Farm, n: number) => Math.round(n * fuelPrice(fm));
export function buyFuel(fm: Farm, n: number): number { n = Math.min(n, (1 - tank(fm)) * tankOf(fm), fm.coins / fuelPrice(fm)); if (n <= 1e-6) return 0; if (tank(fm) > 0.02 && n > tankOf(fm) * 0.5) fm.trip = { l: 0, km: 0 }; fm.coins = Math.max(0, fm.coins - fuelCost(fm, n)); setTank(fm, tank(fm) + n / tankOf(fm)); return n; }
/** Pul ham, salarka ham yo'q bo'lsa, qo'shni fermer ozroq beradi: o'yin to'xtab qolmaydi */
export function neighbour(fm: Farm): boolean { if (fm.coins >= fuelPrice(fm) * 3 || litres(fm) > 2) return false; setTank(fm, tank(fm) + Math.min(RULES.gift, tankOf(fm) * 0.4) / tankOf(fm)); fm.helped++; return true; }
/** Jarima: puli yetmasa, bori olinadi */
export function fine(fm: Farm): number { const n = Math.min(fm.coins, RULES.fine); fm.coins -= n; return n; }

/* ---------- Datchiklar o'lchaydigan narsalar va ularning ekinga ta'siri ---------- */
/** Namlikning o'sishga ta'siri: quruqda to'xtaydi, me'yorida to'liq, ortiqcha suvda sekinlashadi */
export const moist = (m: number) => (m < 0.12 ? 0 : m < 0.3 ? 0.45 : m <= 0.88 ? 1 : 0.8);
/** Shu damdagi sharoit bahosi 0…1: namlik, tuproq kuchi, ob-havo */
export function score(f: Field, m: number, air: Air): number {
  const M = m < 0.35 ? Math.max(0, (m - 0.08) / 0.27) : m <= 0.88 ? 1 : 1 - (m - 0.88) * 3.5, A = Math.max(0, 1 - Math.max(0, air.temp - 31) * 0.08 - Math.max(0, 13 - air.temp) * 0.06 - Math.max(0, air.wind - 8) * 0.07);
  return 0.5 * M + 0.35 * Math.min(1, f.fert / 0.8) + 0.15 * A;
}
/** Kutilayotgan hosildorlik 0…1: ekin o'sgan butun vaqtning o'rtachasi */
export const yieldOf = (f: Field) => (f.time > 0.5 ? f.sum / f.time : 0.8);
/** Issiq va shamol yerni tez quritadi */
export const evaporation = (air: Air) => Math.max(0.35, Math.min(1.9, 0.5 + (air.temp - 18) / 20 + air.wind / 12 - air.hum * 0.5));
/** Ekin shu yerda qanday tezlikda o'sadi (1 — oddiy) */
export const growRate = (fm: Farm, k: number) => growBoost(fm) * moist(fm.wet[k]) * (0.8 + 0.3 * fm.fields[k].fert) * (fm.fields[k].drip > 0 && !fm.up.includes('drip') ? RULES.dripSlow : 1);
/** O'sayotgan ekini bor, lekin namligi tugagan yer */
export const needsWater = (fm: Farm, k: number) => { const f = fm.fields[k]; return f.own && f.drip <= 0 && f.flow <= 0 && fm.wet[k] < 0.3 && f.s.some((v, i) => v === 2 && f.g[i] < 1); };
/** Aravadagi beda va somon oxurga tushadi. Nechta o'ram tushganini qaytaradi */
export function giveFeed(fm: Farm, k: Beast): number { if (hired(fm)) return 0; let n = 0; for (let i = fm.cart.length - 1; i >= 0 && fm.feed[k] <= 1 - RULES.feedBale * 0.6; i--) if (CROPS[fm.cart[i]].feed) { fm.cart.splice(i, 1); fm.feed[k] = Math.min(1, fm.feed[k] + RULES.feedBale); n++; } fm.log.feed += n; return n; }
/** Tayyor idishlar qo'ra yonida shu joylarda turadi */
const SHELF: Record<Stock, (n: number) => [number, number]> = { cow: n => [PENS.cow.x1 + 2.2, PENS.cow.z1 - 1.5 - n * 1.9], hen: n => [PENS.hen.x0 - 1.8, PENS.hen.z1 - 1.2 - n * 1.75] };
export const ready = (fm: Farm, c: Produce) => fm.bales.filter(b => b.c === c).length;
/** To'q sigir sut, to'q tovuq tuxum beradi. Hayvon qancha ko'p bo'lsa, idish shuncha tez to'ladi */
function milk(fm: Farm, k: Stock, dt: number) {
  const s = STOCK[k]; if (fm.feed[k] <= 0 || !fm.herd[k]) return; fm.made[k] += dt * fm.herd[k] / s.pack / s.made;
  while (fm.made[k] >= 1) { const n = ready(fm, s.gives); if (n >= s.max) { fm.made[k] = 1; return; } fm.made[k]--; const free = [...Array(s.max).keys()].find(i => { const [x, z] = SHELF[k](i); return !fm.bales.some(b => Math.hypot(b.x - x, b.z - z) < 1); }) ?? n, [x, z] = SHELF[k](free); fm.bales.push({ x, z, rot: k === 'cow' ? 0 : Math.PI / 2, c: s.gives, y: 0.12, vx: 0, vz: 0, box: true }); }
}
/** Yana hayvon sotib olish */
export function buyBeast(fm: Farm, k: Stock): boolean { const s = STOCK[k]; if (fm.herd[k] >= s.to || fm.coins < s.price) return false; fm.coins -= s.price; fm.herd[k] = Math.min(s.to, fm.herd[k] + s.pack); return true; }
/** Navbatdagi idish to'lishiga necha soniya qoldi */
export const fills = (fm: Farm, k: Stock) => (fm.feed[k] <= 0 ? -1 : (1 - fm.made[k]) * STOCK[k].made * STOCK[k].pack / Math.max(1, fm.herd[k]));
/** Yomg'ir: hamma yer nam bo'ladi, suv zaxirasi to'ladi */
export function rainOn(fm: Farm, dt: number, level: number) { if (level < 0.3) return; fm.water = Math.min(waterMax(fm), fm.water + dt * 0.6 * level); fm.fields.forEach((f, k) => { if (f.own && fm.wet[k] < 0.7) fm.wet[k] = Math.min(0.7, fm.wet[k] + dt * 0.05 * level); }); }
/** Zararkunanda tushishi va qo'shni kataklarga o'tishi */
/** off — o'yinchi yo'q: yangi zararkunanda tushmaydi, bori tarqalaveradi */
export function plague(f: Field, dt: number, rnd = Math.random, off = false): boolean {
  let live = 0, sum = 0; const N = f.s.length; for (let i = 0; i < N; i++) if (f.s[i] === 2) { live++; sum += f.g[i]; } else if (f.bug[i]) f.bug[i] = 0; if (!live || sum / live > 0.97) return false;
  if (!off && sum / live > f.hit) { f.hit = 9; for (let q = 0, done = 0; q < 60 && done < 3; q++) { const i = Math.floor(rnd() * N); if (f.s[i] === 2 && f.g[i] < 1 && f.bug[i] === 0) { f.bug[i] = 4; done++; } } return true; }
  const add: number[] = []; for (let i = 0; i < N; i++) if (f.bug[i] > 0) { f.bug[i] = Math.min(9, f.bug[i] + dt * RULES.bugGrow); if (rnd() < dt * RULES.bugSpread) { const x = i % f.cols + Math.floor(rnd() * 3) - 1, z = Math.floor(i / f.cols) + Math.floor(rnd() * 3) - 1, j = z * f.cols + x; if (x >= 0 && x < f.cols && z >= 0 && z < f.rows && f.s[j] === 2 && f.g[j] < 1 && f.bug[j] === 0) add.push(j); } } for (const j of add) f.bug[j] = 1; return false;
}
export function grow(fm: Farm, dt: number, air: Air = CALM, off = false): { grown: number; pest: number } {
  const dry = evaporation(air) * dt / RULES.dryIn;
  for (const k of BEASTS) fm.feed[k] = Math.max(0, fm.feed[k] - dt / RULES.feedTime);
  for (const k of ['cow', 'hen'] as Stock[]) milk(fm, k, dt);
  if (fm.feed.sheep > 0 && (fm.wool += dt / RULES.woolTime) >= 1) { const n = fm.bales.filter(b => b.c === 'jun').length; if (n < RULES.woolMax) { fm.wool = 0; fm.bales.push({ x: PENS.sheep.x1 + 2.6, z: PENS.sheep.z1 - 3 - n * 2.2, rot: 0, c: 'jun', y: 0.4, vx: 0, vz: 0, box: true }); } else fm.wool = 1; }
  if (fm.up.includes('pump')) fm.water = Math.min(waterMax(fm), fm.water + dt / RULES.pumpEvery);
  if (fm.feed.horse > 0) fm.dung = Math.min(RULES.dungMax, fm.dung + dt / RULES.dungTime);
  if (!off) earn(fm, dt);
  fm.chem = Math.max(0, fm.chem - dt * RULES.chemGone); let pestAt = -1;
  fm.fields.forEach((f, k) => {
    if (!f.own) return; if (fm.up.includes('biogas') && f.fert < 0.85) f.fert = Math.min(0.85, f.fert + dt * 0.08 / 3600); if (plague(f, dt, Math.random, off)) pestAt = k; const rate = growRate(fm, k) * dt; let live = false;
    for (let i = 0; i < f.s.length; i++) if (f.s[i] === 2 && f.g[i] < 1) { live = true; if (rate) f.g[i] = Math.min(1, f.g[i] + rate / CROPS[f.c[i]].grow * (0.96 + (i * 7 % 5) * 0.02) * (1 - RULES.bugHarm * Math.max(0, f.bug[i]) / 9)); }
    if (live) { f.sum += score(f, fm.wet[k], air) * (1 - 0.55 * pest(f)) * dt; f.time += dt; } else f.fert = Math.min(1, f.fert + dt * RULES.rest);
    if (f.flow > 0) { const q = Math.min(f.flow, dt / flowTime(k)); fm.wet[k] += Math.max(0, RULES.full - fm.wet[k]) * q / f.flow; f.flow -= q; if (f.flow < 1e-6) f.flow = 0; f.drip = Math.max(0, f.drip - dt); }
    else if (f.drip > 0) { f.drip = Math.max(0, f.drip - dt); fm.wet[k] += (0.6 - fm.wet[k]) * Math.min(1, dt * 0.16); } else fm.wet[k] = Math.max(0.02, fm.wet[k] - dry);
  });
  let grown = 0;
  for (const t of fm.trees) if (t.g < 1 && (t.g += dt / RULES.treeGrow) >= 1) { t.g = 1; grown++; }
  return { grown, pest: pestAt };
}
/** O'zi pul keltiradigan qurilmalar, soatiga so'm */
export const income = (fm: Farm) => (Object.keys(UPS) as UpId[]).reduce((s, u) => s + (fm.up.includes(u) ? UPS[u].earn ?? 0 : 0), 0);
export function earn(fm: Farm, sec: number): number { fm.sun += income(fm) * sec / 3600; const n = Math.floor(fm.sun + 1e-6); fm.sun -= n; fm.coins += n; return n; }
/* ---------- O'yin yopiq turgan vaqt ---------- */
/** Shuncha vaqtgacha hisoblanadi: uzoq kirmagan o'yinchining fermasi muzlab turadi */
export const AWAY_MAX = 72 * 3600;
export interface Away { sec: number; ripe: number[]; coins: number; wool: number; /** yo'qlikda tayyor bo'lgan jun, sut, tuxum */ goods: Partial<Record<Produce, number>> }
/** O'yinchi yo'qligida o'tgan vaqt: ekin o'sadi, yer quriydi, qo'ylar jun beradi. Pul keltiradigan qurilmalar ko'pi bilan bir kunlik yig'adi */
export function away(fm: Farm, sec: number): Away {
  sec = Math.max(0, Math.min(AWAY_MAX, sec)); const growing = fm.fields.flatMap((f, k) => (f.own && info(fm, k).state === 'grow' ? [k] : [])), had = PRODUCE.map(c => ready(fm, c)), step = Math.max(60, sec / 150);
  for (let left = sec; left > 0; left -= step) { const dt = Math.min(step, left), k = thirsty(fm); if (k >= 0) pour(fm, k, 'drip'); grow(fm, dt, CALM, true); }
  return { sec, ripe: growing.filter(k => info(fm, k).state === 'ripe'), coins: earn(fm, Math.min(sec, 24 * 3600)), wool: ready(fm, 'jun') - had[0], goods: Object.fromEntries(PRODUCE.map((c, i) => [c, ready(fm, c) - had[i]])) };
}
/** Bundan keyin nima bo'ladi: qaysi yer necha soniyadan keyin pishadi yoki suv so'raydi. Telefondagi eslatmalar shunga qarab qo'yiladi */
export interface Soon { k: number; crop: CropId; sec: number; kind: 'ripe' | 'water' }
export function soon(fm: Farm): Soon[] {
  const out: Soon[] = []; fm.fields.forEach((f, k) => {
    if (!f.own) return; const o = info(fm, k); if (o.state !== 'grow') return; if (needsWater(fm, k)) { out.push({ k, crop: o.crop, sec: 0, kind: 'water' }); return; } if (o.left < 0) return;
    const wet = f.flow > 0 ? RULES.full : fm.wet[k], dry = f.drip + Math.max(0, (f.drip > 0 ? 0.6 : wet) - 0.3) * RULES.dryIn / evaporation(CALM); out.push(dry < o.left && !(fm.up.includes('auto') && isYard(k)) ? { k, crop: o.crop, sec: Math.round(dry), kind: 'water' } : { k, crop: o.crop, sec: o.left, kind: 'ripe' });
  }); return out.sort((a, b) => a.sec - b.sec);
}
export const waterMax = (fm: Farm) => (fm.up.includes('pump') ? RULES.pumpWater : RULES.water);
export const waterCost = (_fm: Farm, k: number, mode: Mode = 'classic') => Math.round((mode === 'drip' ? RULES.dripShare : 1) * (isYard(k) ? RULES.waterYard : RULES.waterField * Math.sqrt(FIELDS[k].w * FIELDS[k].h / 1200)));
/** Suv yerning narigi chetiga yetib borguncha necha soniya ketadi: tomorqada egatdan, dalada suv to'pi yoki yurar mashinadan */
export const flowTime = (k: number) => (isYard(k) ? 9 : FIELDS[k].rig ? 13 : 12);
/** Sug'orish: classic — ko'p suv, drip — shlang bilan tomchilatib, uzoqroq va tejab */
export function pour(fm: Farm, k: number, mode: Mode = 'classic'): boolean {
  const f = fm.fields[k], cost = waterCost(fm, k, mode); if (!f.own || fm.water < cost || f.drip > 5 || f.flow > 0 || (mode === 'classic' && fm.wet[k] > 0.8)) return false; fm.water -= cost;
  if (mode === 'drip') { f.drip = RULES.dripTime; fm.log.drip++; fm.log.saved += waterCost(fm, k) - cost; } else { f.flow = 1; fm.log.classic++; }
  return true;
}
/** Panel uchun holat: ekin, o'sish ulushi, qolgan soniya (-1 — suv yo'q, o'smayapti), bosqich (0 — urug' … 4 — hosil) */
/** Pishishiga qolgan vaqt: "3 soat 20 daqiqa" emas, qisqa "3:20 soat" yoki "12 daqiqa" */
export const clock = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')} soat` : s >= 60 ? `${Math.ceil(s / 60)} daqiqa` : `${Math.ceil(s)} soniya`);
export interface Info { crop: CropId; state: 'grow' | 'ripe' | 'cut' | 'empty' | 'plowed' | 'tilled'; grown: number; left: number; stage: number }
export function info(fm: Farm, k: number): Info {
  const f = fm.fields[k], n = f.s.length, live = f.s.filter(v => v === 2).length, cut = f.s.filter(v => v === 5).length, tilled = f.s.filter(v => v === 1 || v === 4).length, plowed = f.s.filter(v => v === 3).length, i0 = cut > live ? f.s.indexOf(5) : f.s.indexOf(2), crop = FIELDS[k].crop ?? (i0 >= 0 ? f.c[i0] : fm.seed);
  if (cut > n * 0.06 && (cut > live || f.s.every((v, i) => v !== 2 || f.g[i] < 0.02))) return { crop, state: 'cut', grown: 1, left: 0, stage: -2 };
  if (live < n * 0.15) return { crop, state: tilled > n * 0.4 && tilled >= plowed ? 'tilled' : plowed > n * 0.4 ? 'plowed' : 'empty', grown: 0, left: 0, stage: -1 };
  let sum = 0; f.s.forEach((v, i) => { if (v === 2) sum += f.g[i]; }); const grown = sum / live, rate = growRate(fm, k);
  return { crop, state: grown > 0.985 ? 'ripe' : 'grow', grown, left: rate > 0 ? Math.ceil((1 - grown) * CROPS[crop].grow / rate) : -1, stage: grown > 0.985 ? 4 : grown > 0.65 ? 3 : grown > 0.32 ? 2 : grown > 0.08 ? 1 : 0 };
}
/** Hosil narxi. Qayta ishlash sexi sabzavot va mevani qimmatroq qiladi */
export const worth = (list: CropId[], fm?: Farm) => Math.round(list.reduce((s, c) => s + CROPS[c].price * (fm ? rate(c, fm.daily.day) : 1) * (fm?.up.includes('sexh') && CROPS[c].by !== 'baler' ? 1.5 : 1), 0));
/** Tabiat holati 0…1: suv, yer, havo va hayotning o'rtachasi (src/eko.ts) */
export const nature = (fm: Farm) => valley(fm);

/** O'yinchiga keyingi ish: qaysi vosita va qayerga borish kerak */
/** k — sug'orish yoki urug' kerak bo'lgan yer */
export interface Task { tool?: ToolId; x: number; z: number; k?: number; kind: 'work' | 'bale' | 'store' | 'litter' | 'feed' | 'water' | 'haul' | 'fire' | 'dump' | 'waste' | 'grove' }
export function nextTask(fm: Farm, store: { x: number; z: number }): Task | null {
  { const p = haulGoal(fm); if (p) return { tool: 'cart', x: p.x, z: p.z, kind: 'haul' }; }   // olingan ish birinchi navbatda
  { const n = ekoNeed(fm, loadMax(fm), false); if (n) return n; }   // yong'in va aravadagi chiqindi kutib turmaydi
  const far = (x: number, z: number) => Math.hypot(x - fm.x, z - fm.z);
  const bale = fm.bales.length ? fm.bales.reduce((m, b) => (far(b.x, b.z) < far(m.x, m.z) ? b : m)) : null;
  const hungry = BEASTS.filter(k => fm.feed[k] < 0.3).sort((a, b) => fm.feed[a] - fm.feed[b])[0];
  if (hungry && fm.cart.some(c => CROPS[c].feed) && (fm.cart.length >= loadMax(fm) || !bale || fm.cart.length >= 4)) return { tool: 'cart', ...PENS[hungry].drop, kind: 'feed' };
  if (fm.cart.length >= loadMax(fm) || (fm.cart.length && !bale)) return { tool: 'cart', ...store, kind: 'store' };
  // Ekib bo'lingan yer darrov sug'orilishi kerak: suvsiz urug' unmaydi
  { let w = -1, wd = Infinity; fm.fields.forEach((f, k) => { if (!needsWater(fm, k) || (fm.tool === 'planter' && f.s.filter(v => v === 1).length > f.s.length * 0.12 && (fm.seeds[FIELDS[k].crop ?? fm.seed] ?? 0) > 0)) return; const d = FIELDS[k], q = Math.hypot(Math.max(d.x - fm.x, 0, fm.x - d.x - d.w), Math.max(d.z - fm.z, 0, fm.z - d.z - d.h)); if (q < wd) { wd = q; w = k; } }); if (w >= 0 && wd < 45) { const d = FIELDS[w]; return { kind: 'water', k: w, x: Math.max(d.x + 2, Math.min(d.x + d.w - 2, fm.x)), z: Math.max(d.z + 2, Math.min(d.z + d.h - 2, fm.z)) }; } }
  if (fm.tool === 'cart' && bale) return { tool: 'cart', x: bale.x, z: bale.z, kind: 'bale' };
  // Zararkunanda kutib turmaydi: yaqin dalada bo'lsa, birinchi ish shu
  { let b: Task | null = null, bd = 160; fm.fields.forEach((f, k) => { if (!f.own || !pest(f)) return; f.bug.forEach((v, i) => { if (v <= 0) return; const [x, z] = cellPos(k, i), q = far(x, z); if (q < bd) { bd = q; b = { tool: 'sprayer', x, z, k, kind: 'work' }; } }); }); if (b) return b; }
  const jobs = (['baler', 'mower', 'digger', 'picker', 'planter', 'leveler', 'plow'] as ToolId[]).map(tool => {
    let n = 0, best = Infinity, x = 0, z = 0;
    fm.fields.forEach((f, k) => { if (f.own) for (let i = 0; i < f.s.length; i++) {
      if (!canWork(f, i, tool) || (tool === 'plow' && f.s[i] !== 0) || (tool === 'leveler' && f.s[i] !== 3) || (tool === 'baler' && !f.g[i])) continue;
      n += cw(k) * ch(k) / 4 * (tool === 'baler' ? 3 : isYard(k) ? 1.6 : 1); const [cx, cz] = cellPos(k, i), d = far(cx, cz); if (d < best) { best = d; x = cx; z = cz; }
    } else if (tool === 'plow' && fm.tool === 'plow' && FIELDS[k].wild) { const d = FIELDS[k], cx = Math.max(d.x + 1, Math.min(d.x + d.w - 1, fm.x)), cz = Math.max(d.z + 1, Math.min(d.z + d.h - 1, fm.z)), q = far(cx, cz); if (q < 14 && q < best) { best = q; x = cx; z = cz; n += 99; } } });   // ro'parasida turgan bo'sh yer ham haydaladi
    return { tool, n, x, z, best };
  });
  // Haydab bo'lgach tekislash, tekislagach ekish, o'rgach press: shu yerdagi ish oxirigacha yetkaziladi, yerda yotgan o'ram kutib turadi
  const now = jobs.find(j => j.tool === fm.tool && j.n > 20), next = ['plow', 'harrow', 'leveler', 'mower'].includes(fm.tool) ? jobs.find(j => j.n > 20 && j.best < 60) : undefined, job = now ?? next ?? (bale ? undefined : jobs.find(j => j.n > 20));
  if (job) return { tool: job.tool, x: job.x, z: job.z, kind: 'work' };
  if (bale) return { tool: 'cart', x: bale.x, z: bale.z, kind: 'bale' };
  { const n = fm.log.sold + fm.past.sold > 0 ? ekoNeed(fm, loadMax(fm), true) : null, l = fm.litter.reduce((m, b) => Math.min(m, far(b.x, b.z)), 1e9); if (n && far(n.x, n.z) < l * 2.5) return n; }
  if (fm.litter.length) { const l = fm.litter.reduce((m, b) => (far(b.x, b.z) < far(m.x, m.z) ? b : m)); return { x: l.x, z: l.z, kind: 'litter' }; }
  { let b: Task | null = null, bd = Infinity; FIELDS.forEach((d, k) => { if (fm.fields[k].own || !d.wild) return; const x = Math.max(d.x + 1, Math.min(d.x + d.w - 1, fm.x)), z = Math.max(d.z + 1, Math.min(d.z + d.h - 1, fm.z)), q = far(x, z); if (q < bd) { bd = q; b = { tool: 'plow', x, z, k, kind: 'work' }; } }); if (b) return b; }
  return null;
}

/* ---------- Kun yakuni ---------- */
/** points — reyting uchun ish hajmi, coins — so'mdagi mukofot */
export interface Prize { rows: { name: string; value: string; coins: number }[]; stars: number; bonus: number; total: number; points: number }
const PAY = 120000;
/** Qilingan ishga qarab mukofot: ishlab topilgan puldan tashqari beriladi */
export function prize(fm: Farm): Prize {
  const l = fm.log, q = l.qn ? l.q / l.qn : 0, rows: Prize['rows'] = [], add = (name: string, value: string, coins: number) => { if (coins >= 0.5) rows.push({ name, value, coins: Math.round(coins) }); }, so = (v: number) => `${Math.round(v)} sotix`;
  add('Yer haydaldi', so(l.plow), l.plow * 0.6); add('Yer tekislandi', so(l.level), l.level * 0.6); add("Urug' ekildi", so(l.sow), l.sow * 0.8); add("Sug'orildi", `${l.classic + l.drip} marta`, l.classic * 2 + l.drip * 4);
  add('Dori sepildi', so(l.spray), l.spray * 0.8); add("Ekin o'rildi", so(l.mow), l.mow * 0.7);
  add('Suv tejaldi', `${Math.round(l.saved)} birlik`, l.saved * 0.3); add("Hosil yig'ildi", `${l.bales} ta`, l.bales * 2); add('Axlat terildi', `${l.litter} ta`, l.litter); add('Daraxt ekildi', `${l.trees} ta`, l.trees * 4);
  const pts = rows.reduce((s, o) => s + o.coins, 0); for (const o of rows) o.coins *= PAY;
  const sum = pts * PAY, kinds = [l.plow, l.level, l.sow, l.classic + l.drip, l.bales, l.spray].filter(v => v > 0).length, stars = !sum ? 0 : (q >= 0.85 && kinds >= 4 ? 3 : q >= 0.65 || kinds >= 4 ? 2 : 1), extra = Math.round(pts * [0, 0, 0.25, 0.5][stars]), bonus = extra * PAY;
  return { rows, stars, bonus, total: sum + bonus, points: pts + extra };
}
export function claim(fm: Farm): number { const p = prize(fm); fm.coins += p.total; fm.rate += p.points; for (const k of Object.keys(fm.log) as (keyof Log)[]) fm.past[k] += fm.log[k]; fm.log = newLog(); fm.day++; return p.total; }
