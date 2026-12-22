// Ferma mantiqi (3D ga bog'liq emas): dala kataklari, press va yashiklar, pul, tabiat.
import { START as HOME, isYard, BIGGER, PENS, UPS, BIG_CART, CROPS, FIELDS, RULES, TOOLS, TRACTORS, type Beast, type CropId, type FieldCrop, type ToolId, type UpId } from './config';
import type { Roller } from './physics';

/** s: 0 — o'rilgan yer, 1 — boronalangan, 2 — ekin bor, 3 — shudgor. look — tuproq ko'rinishi (soil.ts LOOKS), dir — vosita yurgan yo'nalish */
/** prev — shu yerda undan oldin o'sgan ekin: almashlab ekish uchun */
export interface Field { prev?: CropId; own: boolean; look: number[]; dir: number[]; s: number[]; g: number[]; c: CropId[]; cols: number; rows: number }
export interface Bale extends Roller { c: CropId }
export interface Tree { x: number; z: number; g: number; kind: number }
export interface Litter { x: number; z: number; rot: number }
export interface Farm {
  coins: number; fields: Field[]; bales: Bale[]; cart: CropId[]; store: CropId[]; trees: Tree[]; litter: Litter[];
  part: Partial<Record<CropId, number>>; saplings: number; seed: FieldCrop; tool: ToolId; x: number; z: number; a: number; cleaned: number; water: number; wet: number[]; feed: Record<Beast, number>; wool: number; up: UpId[]; sun: number; wear: number; tractor: number; garage: number[]; paints: number[]; big: ToolId[]; use: ToolId[]; done: Record<string, number>;
}
export const cw = (k: number) => FIELDS[k].cw ?? 2;
export const ch = (k: number) => FIELDS[k].ch ?? 2;
const START: Partial<Record<CropId, number>> = { nihol: 0.75, piyoz: 0.7, kartoshka: 0.85 };
export function newField(k: number): Field {
  const d = FIELDS[k], cols = Math.round(d.w / cw(k)), rows = Math.round(d.h / ch(k)), n = cols * rows, live = k === 0 || !!d.crop, crop = d.crop ?? 'beda';
  return { own: d.price === 0, look: Array(n).fill(crop === 'olma' ? 4 : d.crop ? 2 : live ? 6 : 0), dir: Array(n).fill(31), cols, rows, s: Array(n).fill(live ? 2 : 0), g: Array(n).fill(live ? START[crop] ?? 1 : 0), c: Array(n).fill(crop) };
}
const FREE = TRACTORS.flatMap((t, i) => (t.price ? [] : [i]));
export const newFarm = (): Farm => ({ coins: RULES.coins, fields: FIELDS.map((_, k) => newField(k)), bales: [], cart: [], store: [], trees: [], litter: [], part: {}, saplings: 0, seed: 'bugdoy', tool: 'baler', ...HOME, cleaned: 0, water: RULES.water, wet: FIELDS.map(() => 0), wear: 0, tractor: 0, garage: FREE.slice(), feed: { sheep: 0.35, horse: 0.35 }, wool: 0.4, up: [], sun: 0, paints: TRACTORS.map(t => t.paint), big: [], use: [], done: {} });
/** Saqlash uchun ixcham ko'rinish: faqat olingan yerlar, har katak bitta belgi. Telefonda har safar minglab sonni yozmaslik uchun */
const CODE = Object.keys(CROPS) as CropId[], pct = (v: number) => String.fromCharCode(48 + Math.round(Math.min(1, v) * 70));
type Packed = { cols: number; rows: number; prev?: CropId; z: [string, string, string, string, string] };
export const pack = (fm: Farm) => ({ ...fm, x: 0, z: 0, wet: fm.wet.map(v => +v.toFixed(2)), bales: fm.bales.map(b => ({ ...b, x: +b.x.toFixed(2), z: +b.z.toFixed(2), rot: +b.rot.toFixed(2), y: undefined })), fields: fm.fields.map((f): Packed | 0 => (f.own ? { cols: f.cols, rows: f.rows, prev: f.prev, z: [f.s.join(''), f.look.join(''), f.g.map(pct).join(''), f.c.map(c => String.fromCharCode(97 + CODE.indexOf(c))).join(''), f.dir.map(d => String.fromCharCode(200 + ((Math.round(d) % 126) + 126) % 126)).join('')] } : 0)) });
const unpack = (o: Field | Packed | 0 | undefined): Field | undefined => { if (!o || !('z' in o)) return o as Field | undefined; const [s, l, g, c, d] = o.z, num = (t: string) => Array.from(t, Number); return { own: true, cols: o.cols, rows: o.rows, prev: o.prev, s: num(s), look: num(l), g: Array.from(g, q => (q.charCodeAt(0) - 48) / 70), c: Array.from(c, q => CODE[q.charCodeAt(0) - 97] ?? 'beda'), dir: Array.from(d, q => q.charCodeAt(0) - 200) }; };
/** Eski saqlangan o'yinni yangi yerlar bilan to'ldiradi */
export function upgrade(old: Partial<Farm> & { paint?: number }): Farm {
  const base = newFarm(), fields = base.fields.map((f, k) => { const o = unpack(old.fields?.[k]); return o && o.cols === f.cols && o.rows === f.rows && o.s?.length === f.s.length ? { ...o, look: o.look ?? o.s.map((s, i) => (FIELDS[k].crop === 'olma' ? 4 : s === 2 ? (FIELDS[k].crop ? 2 : o.c[i] === 'beda' ? 6 : 7) : s === 1 ? 1 : FIELDS[k].crop ? 5 : 0)), dir: o.dir ?? f.dir } : f; });
  return { ...base, ...old, ...HOME, feed: { ...base.feed, ...old.feed }, fields, part: old.part ?? {}, wet: FIELDS.map((_, k) => old.wet?.[k] ?? 0), trees: old.trees ?? [], paints: TRACTORS.map((t, i) => old.paints?.[i] ?? (i ? t.paint : old.paint ?? t.paint)), garage: [...new Set([...FREE, ...(old.garage ?? [])])], tool: old.tool && ['plow', 'harrow', 'planter', 'baler', 'digger', 'cart'].includes(old.tool) ? old.tool : 'baler' };
}
export const cellPos = (k: number, i: number): [number, number] => { const d = FIELDS[k], c = Math.round(d.w / cw(k)); return [d.x + (i % c + 0.5) * cw(k), d.z + (Math.floor(i / c) + 0.5) * ch(k)]; };
export const cellAt = (k: number, x: number, z: number) => { const d = FIELDS[k], c = Math.round(d.w / cw(k)), r = Math.round(d.h / ch(k)), q = (v: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor(v))); return q((z - d.z) / ch(k), r) * c + q((x - d.x) / cw(k), c); };
export const fieldAt = (x: number, z: number, m = 0) => FIELDS.findIndex(d => x > d.x - m && x < d.x + d.w + m && z > d.z - m && z < d.z + d.h + m);

/* ---------- Do'kon: big — sotib olingan, use — hozir ishlatilayotgan katta vositalar ---------- */
export const isBig = (fm: Farm, t: ToolId) => fm.use.includes(t);
export const halfOf = (fm: Farm, t: ToolId) => (t !== 'cart' && isBig(fm, t) ? BIGGER[t].half : TOOLS[t].half);
export const loadMax = (fm: Farm) => (isBig(fm, 'cart') ? BIG_CART : RULES.cartLoad);
export function buyTractor(fm: Farm, i: number): boolean { const p = TRACTORS[i].price; if (fm.garage.includes(i) || fm.coins < p) return false; fm.coins -= p; fm.garage.push(i); fm.tractor = i; fm.wear = 0; return true; }
export function buyUp(fm: Farm, u: UpId): boolean { const p = UPS[u].price; if (fm.up.includes(u) || fm.coins < p) return false; fm.coins -= p; fm.up.push(u); return true; }
/** Avto sug'orish: qurib qolgan, o'sayotgan birinchi tomorqani topadi */
export const thirsty = (fm: Farm): number => (fm.up.includes('auto') ? fm.fields.findIndex((f, k) => f.own && isYard(k) && fm.wet[k] <= 0 && fm.water >= waterCost(fm, k) && info(fm, k).state === 'grow') : -1);
export function buyTool(fm: Farm, t: ToolId): boolean { const p = BIGGER[t].price; if (fm.big.includes(t) || fm.coins < p) return false; fm.coins -= p; fm.big.push(t); useTool(fm, t, true); return true; }
/** big — katta turini ishlatish; sotib olinmagan bo'lsa ulanmaydi */
export function useTool(fm: Farm, t: ToolId, big: boolean): boolean { if (big && !fm.big.includes(t)) return false; fm.use = fm.use.filter(k => k !== t); if (big) fm.use.push(t); return true; }

/** Shu vosita shu katakda ish qila oladimi */
export function canWork(f: Field, i: number, t: ToolId): boolean {
  if (t === 'plow') return f.c[i] !== 'olma' && (f.s[i] < 2 || (f.s[i] === 2 && (f.g[i] < 0.25 || f.c[i] === 'beda')));   // unib chiqqan ekin haydalmaydi. Beda o'zi qayta o'sadi, shuning uchun uni istalgan payt haydab, o'rniga boshqa ekin ekish mumkin
  if (t === 'harrow') return f.s[i] === 3;
  if (t === 'planter') return f.s[i] === 1;
  return f.s[i] === 2 && f.g[i] >= 1 && CROPS[f.c[i]].by === t;
}
/** Vositadan keyin tuproq qanday ko'rinishda qoladi */
export const lookOf = (k: number, t: ToolId, c: CropId): number => (FIELDS[k].crop === 'olma' ? 4 : t === 'plow' ? 3 : t === 'harrow' ? 1 : t === 'planter' ? (FIELDS[k].crop ? 2 : 7) : t === 'digger' ? (FIELDS[k].crop && CROPS[FIELDS[k].crop!].again ? 2 : 5) : c === 'beda' ? 6 : 0);
/** Vosita ostidagi, iz qoldirsa bo'ladigan kataklar */
export function under(fm: Farm, k: number, x: number, z: number, reach: number, t: ToolId | 'tyre'): number[] {
  const f = fm.fields[k], out: number[] = [], want = t === 'tyre' ? -1 : lookOf(k, t, 'bugdoy'), w = reach + Math.max(cw(k), ch(k)); if (!f.own) return out;
  for (let i = 0; i < f.s.length; i++) { const [cx, cz] = cellPos(k, i); if (Math.abs(cx - x) > w || Math.abs(cz - z) > w) continue; if (t === 'tyre' ? f.look[i] !== 4 && f.look[i] !== 6 && (f.s[i] !== 2 || f.g[i] < 0.12) : f.look[i] === want || (t === 'baler' && f.look[i] === 6) || canWork(f, i, t)) out.push(i); }
  return out;
}
export interface Done { list: number[]; cells: number; field: number; bale?: Bale; sapling?: boolean }
/** (x, z) dagi vosita eni bo'yicha kataklarni ishlaydi. Yangi press yoki yashik chiqsa, uni qaytaradi. */
export function work(fm: Farm, x: number, z: number, a: number, half: number): Done {
  const k = fieldAt(x, z, half), out: Done = { list: [], cells: 0, field: k };
  if (k < 0 || !fm.fields[k].own || fm.tool === 'cart') return out;
  const f = fm.fields[k], fx = Math.sin(a), fz = Math.cos(a);
  for (let i = 0; i < f.s.length; i++) {
    const [cx, cz] = cellPos(k, i), dx = cx - x, dz = cz - z;
    if (Math.abs(dx * fx + dz * fz) > 1.1 || Math.abs(dx * fz - dz * fx) > half || !canWork(f, i, fm.tool)) continue;
    out.cells++; out.list.push(i); f.look[i] = lookOf(k, fm.tool, f.c[i]); f.dir[i] = Math.round(a * 20);
    if (!FIELDS[k].crop && (fm.tool === 'baler' || (fm.tool === 'plow' && (f.s[i] === 0 || CROPS[f.c[i]].again)))) f.prev = f.c[i];
    if (fm.tool === 'plow') { f.s[i] = 3; f.g[i] = 0; }
    else if (fm.tool === 'harrow') { f.s[i] = 1; f.g[i] = 0; }
    else if (fm.tool === 'planter') { f.s[i] = 2; f.g[i] = 0; f.c[i] = FIELDS[k].crop ?? fm.seed; }
    else {
      const crop = f.c[i], def = CROPS[crop];
      f.s[i] = def.again ? 2 : 0; f.g[i] = 0;
      const n = (fm.part[crop] ?? 0) + 1; fm.part[crop] = n % def.per;
      if (n < def.per) continue;
      if (crop === 'nihol') { fm.saplings++; out.sapling = true; continue; }
      const box = def.by === 'digger', back = box ? 1.9 : 2.6;
      out.bale = { x: x - fx * back, z: z - fz * back, rot: a, c: crop, y: box ? 0.35 : 0.55, vx: box ? 0 : -fx * 1.6, vz: box ? 0 : -fz * 1.6, box }; fm.bales.push(out.bale);
    }
  }
  return out;
}
/** Daraxtlar va otxona go'ngi hosilni tezlatadi */
export const growBoost = (fm: Farm) => 1 + Math.min(0.5, fm.trees.filter(t => t.g >= 1).length * 0.02) + (fm.feed.horse > 0 ? RULES.manure : 0);
/** Aravadagi beda va somon oxurga tushadi. Nechta o'ram tushganini qaytaradi */
export function giveFeed(fm: Farm, k: Beast): number { let n = 0; for (let i = fm.cart.length - 1; i >= 0 && fm.feed[k] <= 1 - RULES.feedBale * 0.6; i--) if (CROPS[fm.cart[i]].feed) { fm.cart.splice(i, 1); fm.feed[k] = Math.min(1, fm.feed[k] + RULES.feedBale); n++; } return n; }
/** Almashlab ekish: bir xil ekin yerni charchatadi, beda esa tuproqqa azot beradi */
export function turn(fm: Farm, k: number, c: CropId): number { const p = fm.fields[k].prev; return !p || FIELDS[k].crop || (p === c && c === 'beda') ? 1 : p === c ? RULES.sameCrop : p === 'beda' ? RULES.afterBeda : RULES.newCrop; }
/** Yomg'ir: hamma yer nam bo'ladi, suv zaxirasi to'ladi */
export function rainOn(fm: Farm, dt: number, level: number) { if (level < 0.3) return; fm.water = Math.min(waterMax(fm), fm.water + dt * 2.5 * level); fm.fields.forEach((f, k) => { if (f.own) fm.wet[k] = Math.min(1, fm.wet[k] + dt * 0.12 * level); }); }
export function grow(fm: Farm, dt: number) {
  const boost = growBoost(fm);
  for (const k of ['sheep', 'horse'] as Beast[]) fm.feed[k] = Math.max(0, fm.feed[k] - dt / RULES.feedTime);
  if (fm.feed.sheep > 0 && (fm.wool += dt / RULES.woolTime) >= 1) { const n = fm.bales.filter(b => b.c === 'jun').length; if (n < RULES.woolMax) { fm.wool = 0; fm.bales.push({ x: PENS.sheep.x1 + 2.6, z: PENS.sheep.z1 - 3 - n * 2.2, rot: 0, c: 'jun', y: 0.4, vx: 0, vz: 0, box: true }); } else fm.wool = 1; }
  fm.water = Math.min(waterMax(fm), fm.water + dt / (fm.up.includes('pump') ? RULES.pumpEvery : RULES.waterEvery));
  if (fm.up.includes('solar') && (fm.sun += dt / 20) >= 1) { fm.coins += Math.floor(fm.sun); fm.sun %= 1; }
  fm.fields.forEach((f, k) => { if (!f.own) return; const wet = fm.wet[k] > 0 ? 2 : 1; fm.wet[k] = Math.max(0, fm.wet[k] - dt / RULES.dryIn); for (let i = 0; i < f.s.length; i++) if (f.s[i] === 2 && f.g[i] < 1) f.g[i] = Math.min(1, f.g[i] + dt * boost * wet * turn(fm, k, f.c[i]) / CROPS[f.c[i]].grow * (0.9 + (i * 7 % 5) * 0.05)); });
  let grown = 0;
  for (const t of fm.trees) if (t.g < 1 && (t.g += dt / RULES.treeGrow) >= 1) { t.g = 1; grown++; }
  return grown;
}
export const waterMax = (fm: Farm) => (fm.up.includes('pump') ? RULES.pumpWater : RULES.water);
export const waterCost = (fm: Farm, k: number) => Math.round((fm.up.includes('drip') ? 0.5 : 1) * (isYard(k) ? RULES.waterYard : RULES.waterField * Math.sqrt(FIELDS[k].w * FIELDS[k].h / 1200)));
export function pour(fm: Farm, k: number): boolean { if (fm.wet[k] > 0.7 || fm.water < waterCost(fm, k)) return false; fm.water -= waterCost(fm, k); fm.wet[k] = 1; return true; }
/** Panel uchun holat: ekin, o'sish ulushi, qolgan soniya, bosqich (0 — urug' … 4 — hosil) */
export interface Info { crop: CropId; state: 'grow' | 'ripe' | 'empty' | 'plowed' | 'tilled'; grown: number; left: number; stage: number }
export function info(fm: Farm, k: number): Info {
  const f = fm.fields[k], n = f.s.length, live = f.s.filter(v => v === 2).length, tilled = f.s.filter(v => v === 1).length, plowed = f.s.filter(v => v === 3).length, i0 = f.s.indexOf(2), crop = FIELDS[k].crop ?? (i0 >= 0 ? f.c[i0] : fm.seed);
  if (live < n * 0.15) return { crop, state: tilled > n * 0.4 && tilled >= plowed ? 'tilled' : plowed > n * 0.4 ? 'plowed' : 'empty', grown: 0, left: 0, stage: -1 };
  let sum = 0; f.s.forEach((v, i) => { if (v === 2) sum += f.g[i]; }); const grown = sum / live, boost = growBoost(fm);
  return { crop, state: grown > 0.985 ? 'ripe' : 'grow', grown, left: Math.ceil((1 - grown) * CROPS[crop].grow / boost / turn(fm, k, crop) / (fm.wet[k] > 0 ? 2 : 1)), stage: grown > 0.985 ? 4 : grown > 0.65 ? 3 : grown > 0.32 ? 2 : grown > 0.08 ? 1 : 0 };
}
export const worth = (list: CropId[]) => list.reduce((s, c) => s + CROPS[c].price, 0);
/** Tabiat holati 0…1: daraxt va tozalik oshiradi, yerdagi axlat kamaytiradi */
export const nature = (fm: Farm) => Math.max(0, Math.min(1, 0.55 + fm.trees.reduce((s, t) => s + 0.006 + t.g * 0.016, 0) + fm.cleaned * 0.004 - fm.litter.length * 0.03 + (fm.up.includes('solar') ? 0.05 : 0) + (fm.up.includes('drip') ? 0.03 : 0)));

/** O'yinchiga keyingi ish: qaysi vosita va qayerga borish kerak */
export interface Task { tool?: ToolId; x: number; z: number; kind: 'work' | 'bale' | 'store' | 'litter' | 'feed' }
export function nextTask(fm: Farm, store: { x: number; z: number }): Task | null {
  const far = (x: number, z: number) => Math.hypot(x - fm.x, z - fm.z);
  const bale = fm.bales.length ? fm.bales.reduce((m, b) => (far(b.x, b.z) < far(m.x, m.z) ? b : m)) : null;
  const hungry = (['sheep', 'horse'] as Beast[]).filter(k => fm.feed[k] < 0.3).sort((a, b) => fm.feed[a] - fm.feed[b])[0];
  if (hungry && fm.cart.some(c => CROPS[c].feed) && (fm.cart.length >= loadMax(fm) || !bale || fm.cart.length >= 4)) return { tool: 'cart', ...PENS[hungry].drop, kind: 'feed' };
  if (fm.cart.length >= loadMax(fm) || (fm.cart.length && !bale)) return { tool: 'cart', ...store, kind: 'store' };
  if (fm.tool === 'cart' && bale) return { tool: 'cart', x: bale.x, z: bale.z, kind: 'bale' };
  const jobs = (['baler', 'digger', 'planter', 'harrow', 'plow'] as ToolId[]).map(tool => {
    let n = 0, best = Infinity, x = 0, z = 0;
    fm.fields.forEach((f, k) => { if (f.own) for (let i = 0; i < f.s.length; i++) {
      if (!canWork(f, i, tool) || (tool === 'plow' && f.s[i] !== 0)) continue;
      n += cw(k) * ch(k) / 4 * (isYard(k) ? 1.6 : 1); const [cx, cz] = cellPos(k, i), d = far(cx, cz); if (d < best) { best = d; x = cx; z = cz; }
    } });
    return { tool, n, x, z };
  });
  const now = jobs.find(j => j.tool === fm.tool && j.n > 20), job = now ?? (bale ? undefined : jobs.find(j => j.n > 20));
  if (job) return { tool: job.tool, x: job.x, z: job.z, kind: 'work' };
  if (bale) return { tool: 'cart', x: bale.x, z: bale.z, kind: 'bale' };
  if (fm.litter.length) { const l = fm.litter.reduce((m, b) => (far(b.x, b.z) < far(m.x, m.z) ? b : m)); return { x: l.x, z: l.z, kind: 'litter' }; }
  return null;
}
