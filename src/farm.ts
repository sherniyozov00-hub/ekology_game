// Ferma mantiqi (3D ga bog'liq emas): dala kataklari, presslar, pul, tabiat.
import type { Roller } from './physics';
import { CELL, CROPS, FIELDS, RULES, type CropId, type ToolId } from './config';

/** 0 — o'rilgan yer, 1 — yumshatilgan, 2 — ekin bor */
export interface Field { own: boolean; s: number[]; g: number[]; c: CropId[]; cols: number; rows: number }
export interface Bale extends Roller { c: CropId }
export interface Tree { x: number; z: number; g: number; kind: number }
export interface Litter { x: number; z: number; rot: number }
export interface Farm {
  coins: number; fields: Field[]; bales: Bale[]; cart: CropId[]; store: CropId[]; trees: Tree[]; litter: Litter[];
  chamber: number; seed: CropId; tool: ToolId; x: number; z: number; a: number; cleaned: number; done: Record<string, number>;
}
export function newFarm(): Farm {
  const fields = FIELDS.map((d, k): Field => {
    const cols = d.w / CELL, rows = d.h / CELL, n = cols * rows;
    // Birinchi dala pishgan beda bilan boshlanadi.
    return { own: k === 0, cols, rows, s: Array(n).fill(k ? 0 : 2), g: Array(n).fill(k ? 0 : 1), c: Array(n).fill('beda') };
  });
  return { coins: RULES.coins, fields, bales: [], cart: [], store: [], trees: [], litter: [], chamber: 0, seed: 'bugdoy', tool: 'baler', x: 1.8, z: -9, a: Math.PI * 0.62, cleaned: 0, done: {} };
}
export const cellPos = (k: number, i: number): [number, number] => { const d = FIELDS[k], f = d.w / CELL; return [d.x + (i % f + 0.5) * CELL, d.z + (Math.floor(i / f) + 0.5) * CELL]; };
export const fieldAt = (x: number, z: number, m = 0) => FIELDS.findIndex(d => x > d.x - m && x < d.x + d.w + m && z > d.z - m && z < d.z + d.h + m);

/** Shu vosita shu katakda ish qila oladimi */
export function canWork(f: Field, i: number, t: ToolId): boolean {
  if (t === 'harrow') return f.s[i] === 0 || (f.s[i] === 2 && f.g[i] < 0.25);
  if (t === 'planter') return f.s[i] === 1;
  return t === 'baler' && f.s[i] === 2 && f.g[i] >= 1;
}
/** (x, z) dagi vosita eni bo'yicha kataklarni ishlaydi. Yangi press chiqsa, uni qaytaradi. */
export function work(fm: Farm, x: number, z: number, a: number, half: number): { cells: number; field: number; bale?: Bale } {
  const k = fieldAt(x, z, half), out: { cells: number; field: number; bale?: Bale } = { cells: 0, field: k };
  if (k < 0 || !fm.fields[k].own || fm.tool === 'cart') return out;
  const f = fm.fields[k], d = FIELDS[k], fx = Math.sin(a), fz = Math.cos(a);
  const c0 = Math.max(0, Math.floor((x - half - 1 - d.x) / CELL)), c1 = Math.min(f.cols - 1, Math.floor((x + half + 1 - d.x) / CELL));
  const r0 = Math.max(0, Math.floor((z - half - 1 - d.z) / CELL)), r1 = Math.min(f.rows - 1, Math.floor((z + half + 1 - d.z) / CELL));
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const i = r * f.cols + c, dx = d.x + (c + 0.5) * CELL - x, dz = d.z + (r + 0.5) * CELL - z;
    if (Math.abs(dx * fx + dz * fz) > 1.6 || Math.abs(dx * fz - dz * fx) > half || !canWork(f, i, fm.tool)) continue;
    out.cells++;
    if (fm.tool === 'harrow') { f.s[i] = 1; f.g[i] = 0; }
    else if (fm.tool === 'planter') { f.s[i] = 2; f.g[i] = 0; f.c[i] = fm.seed; }
    else {
      const crop = f.c[i];
      f.s[i] = crop === 'beda' ? 2 : 0; f.g[i] = 0;
      if (++fm.chamber >= RULES.cellsPerBale) { fm.chamber = 0; out.bale = { x: x - fx * 2.6, z: z - fz * 2.6, rot: a, c: crop, y: 0.55, vx: -fx * 1.6, vz: -fz * 1.6 }; fm.bales.push(out.bale); }
    }
  }
  return out;
}
export function grow(fm: Farm, dt: number) {
  const boost = 1 + Math.min(0.5, fm.trees.filter(t => t.g >= 1).length * 0.02); // daraxtlar hosilga yordam beradi
  for (const f of fm.fields) for (let i = 0; i < f.s.length; i++) if (f.s[i] === 2 && f.g[i] < 1) f.g[i] = Math.min(1, f.g[i] + dt * boost / CROPS[f.c[i]].grow * (0.9 + (i * 7 % 5) * 0.05));
  let grown = 0;
  for (const t of fm.trees) if (t.g < 1 && (t.g += dt / RULES.treeGrow) >= 1) { t.g = 1; grown++; }
  return grown;
}
export const worth = (list: CropId[]) => list.reduce((s, c) => s + CROPS[c].price, 0);
/** Tabiat holati 0…1: daraxt va tozalik oshiradi, yerdagi axlat kamaytiradi */
export const nature = (fm: Farm) => Math.max(0, Math.min(1, 0.55 + fm.trees.reduce((s, t) => s + 0.006 + t.g * 0.016, 0) + fm.cleaned * 0.004 - fm.litter.length * 0.036));

/** O'yinchiga keyingi ish: qaysi vosita va qayerga borish kerak */
export interface Task { tool?: ToolId; x: number; z: number; kind: 'work' | 'bale' | 'store' | 'litter' | 'field' }
export function nextTask(fm: Farm, store: { x: number; z: number }): Task | null {
  const far = (x: number, z: number) => Math.hypot(x - fm.x, z - fm.z);
  const bale = fm.bales.length ? fm.bales.reduce((m, b) => (far(b.x, b.z) < far(m.x, m.z) ? b : m)) : null;
  if (fm.cart.length >= RULES.cartLoad || (fm.cart.length && !bale)) return { tool: 'cart', ...store, kind: 'store' };
  if (fm.tool === 'cart' && bale) return { tool: 'cart', x: bale.x, z: bale.z, kind: 'bale' };
  const jobs = (['baler', 'planter', 'harrow'] as ToolId[]).map(tool => {
    let n = 0, best = Infinity, x = 0, z = 0;
    fm.fields.forEach((f, k) => { if (f.own) for (let i = 0; i < f.s.length; i++) {
      if (!canWork(f, i, tool) || (tool === 'harrow' && f.s[i] !== 0)) continue;
      n++; const [cx, cz] = cellPos(k, i), d = far(cx, cz); if (d < best) { best = d; x = cx; z = cz; }
    } });
    return { tool, n, x, z };
  });
  const now = jobs.find(j => j.tool === fm.tool && j.n > 24), job = now ?? (bale ? undefined : jobs.find(j => j.n > 24));
  if (job) return { tool: job.tool, x: job.x, z: job.z, kind: 'work' };
  if (bale) return { tool: 'cart', x: bale.x, z: bale.z, kind: 'bale' };
  if (fm.litter.length) { const l = fm.litter.reduce((m, b) => (far(b.x, b.z) < far(m.x, m.z) ? b : m)); return { x: l.x, z: l.z, kind: 'litter' }; }
  return null;
}
