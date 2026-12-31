// Yashil vodiy: tashlab ketilgan chiqindi, sho'rlangan yer va yong'in. O'yinchi vodiyni traktori bilan davolaydi: chiqindini qayta ishlashga eltadi, taqir yerga daraxt ekadi, yong'inni purkagich bilan o'chiradi.
// Tabiat holati to'rt qismdan iborat: suv, yer, havo va hayot. U suvning tiniqligi, osmon, o't va qushlarda ko'rinadi.
import type { Farm } from './farm';

/** Chiqindi topshiriladigan joy */
export const RECYCLE = { x: -28, z: 150, r: 10 };
/** Qayta ishlash joyining beton maydoni */
export const onSlab = (x: number, z: number, m = 0) => Math.abs(x - RECYCLE.x) < 14 + m && Math.abs(z - RECYCLE.z) < 12 + m;
export interface Dump { name: string; x: number; z: number; /** nechta to'p */ n: number; /** daryoni ham iflos qiladi */ river?: boolean; fact: string }
export const DUMPS: Dump[] = [
  { name: "Daryo bo'yi", x: 133, z: 126, n: 12, river: true, fact: "Plastik idish tabiatda 450 yilgacha chirimay yotadi" },
  { name: 'Daryoning yuqorisi', x: 114, z: -92, n: 12, river: true, fact: "Suvdagi plastik maydalanib, baliq orqali dasturxonga qaytadi" },
  { name: "G'arbiy yo'l", x: -275, z: 66, n: 10, fact: "Eski shina yoqilsa, zaharli tutun chiqadi. Uni qayta ishlasa bo'ladi" },
  { name: 'Quyosh stansiyasi yoni', x: 206, z: -140, n: 10, fact: "Bir tonna qog'oz qayta ishlansa, 17 ga yaqin daraxt kesilmaydi" },
];
export interface Barren { name: string; x: number; z: number; /** tuz bosgan */ salt?: boolean; fact: string }
export const BARRENS: Barren[] = [
  { name: "Sho'r yer", x: 206, z: 207, salt: true, fact: "Daraxt ildizi tuproqni ushlaydi: tuzli chang ko'tarilmaydi" },
  { name: 'Taqir', x: -285, z: 142, fact: 'Ihota daraxtlari shamolni sekinlatadi va dala namini saqlaydi' },
  { name: "Kesilgan o'rmon", x: -192, z: -190, fact: "Bitta katta daraxt yiliga 20 kg atrofida karbonat angidrid yutadi" },
];
/** Taqir yer radiusi, unda 3 × 3 qator nihol joyi bor, oralig'i 9 metr: traktor bemalol o'tadi */
export const BARE_R = 17, GAP = 9, DUMP_R = 8;
/** Quruq o't yonadigan joylar */
export const FIRES: { x: number; z: number }[] = [{ x: 60, z: -258 }, { x: -72, z: 258 }, { x: 292, z: -44 }, { x: -300, z: -30 }];
export const FIRE_R = 6, FLAMES = 14;
export const EKO = { /** bitta to'p uchun haq */ unit: 300000, dump: 8e6, grove: 10e6, fire: 5e6, all: 60e6, /** yong'inlar oralig'i, soniya */ every: [600, 960] as [number, number], /** suv sarfi, birlik/soniya */ hose: 1.6 };
export interface Eko { /** har axlatxonadan olingan to'plar */ dump: number[]; /** olov: qayerda va har alanganing kuchi 0…1 */ fire: { k: number; hp: number[] } | null; next: number; out: number; sorted: number; /** mukofoti olingan joylar: d0…, b0…, all */ paid: string[]; seen: boolean; /** kuygan yer izi: joyi va qancha qolgani 0…1 */ scar: { k: number; v: number } | null }
export const newEko = (): Eko => ({ dump: DUMPS.map(() => 0), fire: null, next: 420, out: 0, sorted: 0, paid: [], seen: false, scar: null });
/** Takrorlanadigan tasodif: joylar har safar bir xil chiqadi */
export const luck = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** Axlatxonadagi i-to'pning joyi: [x, z, burilish, turi 0…2, kattaligi] */
export function itemAt(k: number, i: number): [number, number, number, number, number] { const d = DUMPS[k], a = i * 2.4 + k, q = Math.sqrt((i + 0.4) / d.n) * (DUMP_R - 2); return [d.x + Math.cos(a) * q, d.z + Math.sin(a) * q, luck(i * 7 + k) * 6.28, (i * 5 + k) % 3, 0.9 + luck(i + k * 31) * 0.35]; }
export const flameAt = (k: number, i: number): [number, number] => { const a = i * 2.4 + k, q = Math.sqrt((i + 0.3) / FLAMES) * FIRE_R; return [FIRES[k].x + Math.cos(a) * q, FIRES[k].z + Math.sin(a) * q]; };
/** Taqir yerdagi nihol joylari */
export const holes = (k: number): [number, number][] => Array.from({ length: 9 }, (_, i) => [BARRENS[k].x + (i % 3 - 1) * GAP, BARRENS[k].z + (Math.floor(i / 3) - 1) * GAP]);
const treeAt = (fm: Farm, x: number, z: number) => fm.trees.find(t => Math.abs(t.x - x) < 0.6 && Math.abs(t.z - z) < 0.6);
export const planted = (fm: Farm, k: number) => holes(k).filter(([x, z]) => treeAt(fm, x, z)).length;
/** Taqir yer qanchalik ko'kargan: yarmi ekilgani, yarmi o'sgani uchun */
export const green = (fm: Farm, k: number) => holes(k).reduce((s, [x, z]) => { const t = treeAt(fm, x, z); return s + (t ? 0.4 + t.g * 0.6 : 0); }, 0) / 9;
export const clean = (fm: Farm, k: number) => Math.min(1, fm.eko.dump[k] / DUMPS[k].n);
/** Bemor joylar: o't o'smaydi. 0 — sog', 1 — butunlay bemor */
export function sick(fm: Farm, x: number, z: number): number {
  for (let k = 0; k < DUMPS.length; k++) { const d = DUMPS[k], q = Math.hypot(x - d.x, z - d.z); if (q < DUMP_R) return 1 - clean(fm, k); }
  for (let k = 0; k < BARRENS.length; k++) { const d = BARRENS[k], q = Math.hypot(x - d.x, z - d.z); if (q < BARE_R) return 1 - green(fm, k); }
  const s = fm.eko.fire ? { k: fm.eko.fire.k, v: 1 } : fm.eko.scar; if (s && Math.hypot(x - FIRES[s.k].x, z - FIRES[s.k].z) < FIRE_R + 1) return s.v; return 0;
}
/** Joylarga yo'ldan kiriladigan ochiq yo'lak: bu yerda daraxt o'smaydi */
const PATHS: [number, number, number, number][] = [[133, 126, 133, 113], [114, -92, 62, -78], [-275, 66, -252, 66], [206, -140, 258, -140], [206, 207, 206, 232], [-285, 142, -252, 142], [-192, -190, -192, -228], [60, -258, 60, -232], [-72, 258, -72, 235], [292, -44, 262, -44], [-300, -30, -300, -6]];
const onPath = (x: number, z: number, m: number) => PATHS.some(([a, b, c, d]) => { const X = c - a, Z = d - b, t = Math.max(0, Math.min(1, ((x - a) * X + (z - b) * Z) / (X * X + Z * Z))); return Math.hypot(x - a - X * t, z - b - Z * t) < m; });
/** Shu nuqta davolanadigan joylardan biriga m metrdan yaqinmi: daraxt va tosh bu yerga tushmaydi */
export const ekoSite = (x: number, z: number, m = 0) => DUMPS.some(d => Math.hypot(x - d.x, z - d.z) < DUMP_R + m) || BARRENS.some(d => Math.hypot(x - d.x, z - d.z) < BARE_R + m) || FIRES.some(d => Math.hypot(x - d.x, z - d.z) < FIRE_R + 4 + m) || onPath(x, z, 5.5 + m * 0.4) || (Math.abs(x - RECYCLE.x) < 15 + m && Math.abs(z - RECYCLE.z) < 12 + m);

export interface Health { water: number; soil: number; air: number; life: number }
const lim = (v: number) => Math.max(0, Math.min(1, v));
export function health(fm: Farm): Health {
  const rivers = DUMPS.map((d, k) => (d.river ? clean(fm, k) : -1)).filter(v => v >= 0), lands = DUMPS.map((d, k) => (d.river ? -1 : clean(fm, k))).filter(v => v >= 0), mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, bare = mean(BARRENS.map((_, k) => green(fm, k)));
  const trees = Math.min(0.4, fm.trees.reduce((s, t) => s + 0.006 + t.g * 0.016, 0)), up = (u: 'solar' | 'drip') => fm.up.includes(u);
  const water = lim(0.24 + mean(rivers) * 0.62 + (up('drip') ? 0.14 : 0) - fm.chem * 1.5), soil = lim(0.26 + bare * 0.46 + mean(lands) * 0.24 + (up('drip') ? 0.04 : 0) - fm.chem * 1.3);
  const air = lim(0.36 + trees + bare * 0.14 + (up('solar') ? 0.1 : 0) + (fm.tune[fm.tractor]?.pipe === 3 ? 0.08 : 0) + Math.min(0.1, fm.cleaned * 0.004) - fm.litter.length * 0.012 - (fm.eko.fire ? 0.3 : 0));
  const life = lim(0.06 + (water + soil + air) / 3 * 0.8 + trees * 0.35 + Math.min(0.08, fm.eko.out * 0.02) - fm.litter.length * 0.01); return { water, soil, air, life };
}
/** Umumiy holat 0…1 */
export const valley = (fm: Farm) => { const h = health(fm); return (h.water + h.soil + h.air + h.life) / 4; };

/* ---------- Chiqindi ---------- */
export const wasteOn = (fm: Farm) => fm.cart.filter(c => c === 'chiqindi').length;
/** Aravaga bitta to'p olinadi: [axlatxona, nechanchi to'p]. Boshqa yuk bo'lsa, aralashtirilmaydi */
export function loadWaste(fm: Farm, x: number, z: number, max: number): [number, number] | null {
  if (fm.tool !== 'cart' || fm.hauls.on?.got || fm.cart.length >= max || fm.cart.some(c => c !== 'chiqindi')) return null;
  const k = DUMPS.findIndex((d, i) => clean(fm, i) < 1 && Math.hypot(d.x - x, d.z - z) < DUMP_R + 6); if (k < 0) return null; const i = DUMPS[k].n - 1 - fm.eko.dump[k]; fm.eko.dump[k]++; fm.cart.push('chiqindi'); return [k, i];
}
/** Aravadan bitta to'p tushiriladi, haqi qaytadi */
export function dropWaste(fm: Farm, x: number, z: number): number { const i = fm.cart.lastIndexOf('chiqindi'); if (i < 0 || Math.hypot(RECYCLE.x - x, RECYCLE.z - z) > RECYCLE.r) return 0; fm.cart.splice(i, 1); fm.eko.sorted++; fm.coins += EKO.unit; return EKO.unit; }

/* ---------- Mukofot ---------- */
export const siteDone = (fm: Farm, id: string) => (id[0] === 'd' ? clean(fm, +id[1]) >= 1 && !wasteOn(fm) : planted(fm, +id[1]) === 9);
export const SITES = [...DUMPS.map((_, k) => `d${k}`), ...BARRENS.map((_, k) => `b${k}`)];
/** Endi tugagan joy: mukofoti beriladi. Hammasi tugasa, katta mukofot ham qo'shiladi */
export function settleSites(fm: Farm): { id: string; coins: number; all: boolean } | null {
  const id = SITES.find(q => !fm.eko.paid.includes(q) && siteDone(fm, q)); if (!id) return null; fm.eko.paid.push(id); const all = SITES.every(q => fm.eko.paid.includes(q)), coins = (id[0] === 'd' ? EKO.dump : EKO.grove) + (all ? EKO.all : 0); fm.coins += coins; if (all) fm.saplings += 5; return { id, coins, all };
}

/* ---------- Yong'in ---------- */
/** rain — yomg'ir kuchi. Birinchi sotuvgacha yong'in chiqmaydi. true — hozir yonib ketdi */
export function burnStep(fm: Farm, dt: number, rain: number, rnd = Math.random): boolean {
  const e = fm.eko; if (e.scar && !e.fire) { e.scar.v -= dt / 500; if (e.scar.v <= 0) e.scar = null; }
  if (e.fire) { const f = e.fire; for (let i = 0; i < FLAMES; i++) { const near = i < 3 || f.hp[i - 1] > 0.5 || f.hp[i - 2] > 0.5; if (f.hp[i] < 0) continue; if (rain > 0.4) f.hp[i] = Math.max(0, f.hp[i] - dt * 0.12); else if (f.hp[i] > 0 || near) f.hp[i] = Math.min(1, f.hp[i] + dt * 0.12); } if (rain > 0.4 && f.hp.every(v => v <= 0.02)) { e.scar = { k: f.k, v: 0.8 }; e.fire = null; } return false; }
  if (fm.log.sold + fm.past.sold <= 0 || rain > 0.1) return false; e.next -= dt; if (e.next > 0) return false;
  e.next = EKO.every[0] + rnd() * (EKO.every[1] - EKO.every[0]); e.fire = { k: Math.floor(rnd() * FIRES.length), hp: Array(FLAMES).fill(0) }; return true;
}
/** Purkagich qanoti ostidagi alanga so'nadi: hp −1 — o'chirilgan, qayta yonmaydi. Hammasi o'chsa — true */
export function douse(fm: Farm, x: number, z: number, a: number, half: number, dt: number): { hit: number; done: boolean } {
  const f = fm.eko.fire; if (!f || fm.water < 1) return { hit: 0, done: false }; const S = Math.sin(a), C = Math.cos(a); let hit = 0;
  for (let i = 0; i < FLAMES; i++) { if (f.hp[i] < 0) continue; const [fx, fz] = flameAt(f.k, i), dx = fx - x, dz = fz - z; if (Math.abs(dx * S + dz * C) > 2.6 || Math.abs(dx * C - dz * S) > half + 0.8) continue; hit++; f.hp[i] = f.hp[i] - dt * 1.5 <= 0 ? -1 : f.hp[i] - dt * 1.5; }
  if (hit) fm.water = Math.max(0, fm.water - EKO.hose * dt); if (f.hp.some(v => v >= 0)) return { hit, done: false }; fm.eko.fire = null; fm.eko.scar = { k: f.k, v: 1 }; fm.eko.out++; fm.coins += EKO.fire; return { hit, done: true };
}
/** Eng yaqin tuzatilmagan joy: xaritada va maslahatda ko'rsatiladi */
export type Need = { kind: 'fire' | 'dump' | 'waste' | 'grove'; x: number; z: number; tool?: 'sprayer' | 'cart' };
export function ekoNeed(fm: Farm, max: number, idle: boolean): Need | null {
  const f = fm.eko.fire, far = (q: { x: number; z: number }) => Math.hypot(q.x - fm.x, q.z - fm.z), on = wasteOn(fm), open = DUMPS.filter((_, k) => clean(fm, k) < 1).sort((a, b) => far(a) - far(b))[0]; if (f) return { kind: 'fire', x: FIRES[f.k].x, z: FIRES[f.k].z, tool: 'sprayer' };
  if (on) return on < max && open && far(open) < 40 ? { kind: 'dump', x: open.x, z: open.z, tool: 'cart' } : { kind: 'waste', x: RECYCLE.x, z: RECYCLE.z, tool: 'cart' };
  if (!idle) return null; const bare = BARRENS.filter((_, k) => planted(fm, k) < 9).sort((a, b) => far(a) - far(b))[0]; if (open && (!bare || far(open) <= far(bare) * 1.5)) return { kind: 'dump', x: open.x, z: open.z, tool: 'cart' }; return bare ? { kind: 'grove', x: bare.x, z: bare.z } : null;
}
