// Ekinlarning o'yindagi shakli. Rasmlari (src/nature/e_*.webp) batafsil 3D o'simlikdan soyasi bilan olingan: tools/ekin.py. Bu yerda ular yengil shaklga teriladi:
// yaqinda (geo) — to'liq o'simlik, uzoqda (lite) — bir necha karta. Katta dalada bitta shakl 2×2 metr katakni, tomorqada bitta tupni qoplaydi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CropId, FieldCrop, Produce } from './config';
import { NAT } from './nature';
import { canvas, leafMaterial, padTexture } from './trees';

const rng = (seed: number) => { let a = seed * 131 + 7; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
type G = THREE.BufferGeometry; type Rect = [number, number, number, number];
/** Varaqdagi qismlar: x, y, eni, bo'yi — tools/ekin.py dagi bilan bir xil */
const SHEET: Record<string, { size: [number, number]; at: Record<string, Rect> }> = {
  bugdoy: { size: [512, 512], at: { a: [0, 0, 256, 256], b: [256, 0, 256, 256], t: [0, 256, 256, 256] } }, beda: { size: [512, 512], at: { a: [0, 0, 256, 160], b: [256, 0, 256, 160], t: [0, 256, 256, 256] } },
  paxta: { size: [512, 512], at: { a: [0, 0, 256, 236], b: [256, 0, 256, 236], t: [0, 256, 256, 256], k: [256, 256, 128, 128] } }, makka: { size: [768, 512], at: { a: [0, 0, 256, 512], b: [256, 0, 256, 512], t: [512, 0, 256, 256] } },
  kungaboqar: { size: [768, 512], at: { a: [0, 0, 256, 388], b: [256, 0, 256, 388], t: [512, 0, 256, 256], o: [512, 256, 256, 256], q: [0, 388, 124, 124] } },
  kartoshka: { size: [512, 256], at: { a: [0, 0, 256, 256], f: [256, 0, 128, 128] } }, pomidor: { size: [512, 256], at: { a: [0, 0, 256, 256], f: [256, 0, 128, 128], w: [384, 0, 64, 64] } }, sabzi: { size: [512, 256], at: { a: [0, 0, 128, 256], b: [128, 0, 128, 256], k: [256, 0, 64, 64] } },
  piyoz: { size: [512, 256], at: { a: [0, 0, 256, 256], b: [256, 0, 256, 256] } }, gul: { size: [512, 512], at: { a: [0, 0, 256, 256], b: [256, 0, 256, 256], g: [0, 256, 128, 128], h: [128, 256, 128, 128] } },
  tarvuz: { size: [512, 256], at: { a: [0, 0, 256, 256], b: [256, 0, 256, 256] } }, qovun: { size: [512, 256], at: { a: [0, 0, 256, 256], b: [256, 0, 256, 256] } }, karam: { size: [512, 256], at: { a: [0, 0, 256, 256], c: [256, 0, 256, 256] } },
  nihol: { size: [512, 256], at: { a: [0, 0, 256, 256], w: [256, 0, 64, 64] } }, nish: { size: [256, 128], at: { a: [0, 0, 128, 128], g: [128, 0, 128, 128] } },
};
const sheets = new Map<string, THREE.Texture>();
export function sheet(k: string): THREE.Texture { let t = sheets.get(k); if (!t) { const im = NAT['e_' + k], cv = canvas(im.width, im.height); cv.getContext('2d', { willReadFrequently: true })!.drawImage(im, 0, 0); t = padTexture(cv, Object.values(SHEET[k].at)); sheets.set(k, t); } return t; }

/** Kartalar to'plami: har biri varaqdagi bitta qism. Rangi tubida to'qroq, uchida och */
class Bunch {
  list: G[] = []; private R: Rect; constructor(private k: string, private lo = 0.62, private H = 1, private hi = 1.08) { this.R = [0, 0, 0, 0]; }
  /** Tubi (0,0,0) da turgan karta: w × h, bend — uchi orqaga egilishi, n — bo'yiga bo'laklar */
  card(part: string, w: number, h: number, bend = 0, n = bend ? 2 : 1, flip = false): G {
    const { size: [W, H], at } = SHEET[this.k]; this.R = at[part]; const [x, y, a, b] = this.R, e = 1.2, u0 = (x + e) / W, u1 = (x + a - e) / W, v1 = 1 - (y + e) / H, v0 = 1 - (y + b - e) / H, g = new THREE.PlaneGeometry(w, h, 1, n).translate(0, h / 2, 0), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h, q = bend * t; if (bend) { p.setY(i, h * (Math.sin(q) / bend)); p.setZ(i, h * ((1 - Math.cos(q)) / bend)); } const u = flip ? 1 - uv.getX(i) : uv.getX(i); uv.setXY(i, u0 + (u1 - u0) * u, v0 + (v1 - v0) * uv.getY(i)); } g.computeVertexNormals(); return g;
  }
  /** Yotiq karta (tepadan olingan rasm): s × s, turn — chorak burilish, hump — o'rtasi ko'tarilishi */
  flat(part: string, s: number, turn = 0, hump = 0): G { const g = this.card(part, s, s, 0, hump ? 2 : 1).translate(0, -s / 2, 0).rotateX(-Math.PI / 2).rotateY(turn * Math.PI / 2), p = g.attributes.position; if (hump) for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) < s * 0.55) p.setY(i, hump); return g; }
  /** normal: 'up' — tekis yorug'lik (qalin dala), son — tashqariga shuncha qiyalab (dumaloq tup) */
  add(g: G, tone = 1, out = 0, mid = 0) { const N = g.attributes.normal, P = g.attributes.position, c = new Float32Array(P.count * 3), v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.set(P.getX(i), 0, P.getZ(i)); const d = v.length(); if (d > 0.001) v.multiplyScalar(out / d * Math.min(1, d * 5)); v.y = 1 + Math.max(0, P.getY(i) - mid) * 0.2; v.normalize(); N.setXYZ(i, v.x, v.y, v.z); const s = (this.lo + (this.hi - this.lo) * Math.min(1, Math.max(0, P.getY(i) / this.H))) * tone; c.set([s, s, s], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.list.push(g); return this; }
  done() { return mergeGeometries(this.list)!; }
}
export interface Plant { geo: G; lite: G; mat: THREE.Material; fruit?: { geo: G; lite?: G; mat: THREE.Material }; single: boolean }

/** Qalin dala: tik kartalar ikki yo'nalishda, ustida tepadan ko'rinadigan qatlam — tepadan ham, yondan ham zich */
const FIELD: Record<FieldCrop, { h: number; top: number; wide: number; rows: number; lo: number; sway: number; hump: number }> = {
  bugdoy: { h: 1.1, top: 0.80, wide: 1.12, rows: 3, lo: 0.42, sway: 1, hump: 0.05 }, beda: { h: 0.68, top: 0.45, wide: 1.12, rows: 3, lo: 0.5, sway: 0.7, hump: 0.06 }, paxta: { h: 1.02, top: 0.68, wide: 1.12, rows: 2, lo: 0.5, sway: 0.35, hump: 0.1 },
  makka: { h: 2.24, top: 1.42, wide: 1.12, rows: 2, lo: 0.42, sway: 0.7, hump: 0.12 }, kungaboqar: { h: 1.7, top: 1.24, wide: 1.12, rows: 2, lo: 0.45, sway: 0.3, hump: 0.08 },
};
function field(k: FieldCrop, lite: boolean): G {
  const f = FIELD[k], b = new Bunch(k, f.lo, f.h, 1.1), r = rng(k.length * 5 + 3), n = lite ? 1 : f.rows;
  // Yaqinda kartalar har tomonga burilgan: tepadan qaraganda to'r chizig'i ko'rinmaydi. Uzoqda ikkitadan uzun qator yetadi
  if (lite) for (const side of [0, 1]) for (let j = 0; j < 2; j++) { const g = b.card(j ? 'a' : 'b', f.wide, f.h).translate((j - 0.5) * 1.02, 0, side ? 0.3 : -0.3); if (side) g.rotateY(Math.PI / 2); b.add(g, 0.94 + r() * 0.12); }
  else for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const s = 0.92 + r() * 0.14, x = ((j + 0.5) / 4 - 0.5) * 2 + (i % 2 ? 0.12 : -0.12) + (r() - 0.5) * 0.2, z = ((i + 0.5) / n - 0.5) * 2 + (r() - 0.5) * 0.3; b.add(b.card((i + j) % 2 ? 'a' : 'b', f.wide, f.h * s, 0, 1, r() < 0.5).rotateX((r() - 0.5) * 0.16).rotateY((i * 4 + j) * 1.94 + (r() - 0.5) * 0.5).translate(x, 0, z), 0.93 + r() * 0.14); }
  for (let i = 0; i < 4; i++) { const g = b.flat('t', 1.07, i * 3 + 1, lite ? 0 : f.hump).translate(i % 2 ? 0.5 : -0.5, f.top + (r() - 0.5) * 0.03, i > 1 ? 0.5 : -0.5); b.add(g, 0.98 + r() * 0.06); }
  if (k === 'kungaboqar') heads(b, r, lite);
  return b.done();
}
/** Kungaboqar boshlari: hammasi sharqqa qaragan, orqa tomoni yashil */
function heads(b: Bunch, r: () => number, lite: boolean) {
  for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * 0.66 + (r() - 0.5) * 0.3, z = (Math.floor(i / 3) - 1) * 0.66 + (r() - 0.5) * 0.3, y = 1.5 + r() * 0.2, s = 0.4 + r() * 0.08, yaw = Math.PI / 2 + (r() - 0.5) * 0.9, up = -0.5 - r() * 0.45;
    for (const back of lite ? [0] : [0, 1]) { const g = b.card(back ? 'q' : 'o', s, s).translate(0, -s / 2, back ? -0.03 : 0).rotateZ(r() * 6).rotateX(up).rotateY(yaw).translate(x, y, z); b.add(g, back ? 0.86 : 1); } }
}
/** Ochilgan paxta: tupning ustki va yon tomonlarida */
function bolls(lite: boolean): G { const b = new Bunch('paxta', 0.86, 1, 1.1), r = rng(8), n = lite ? 24 : 48; for (let i = 0; i < n; i++) { const s = (lite ? 0.2 : 0.15) * (0.85 + r() * 0.35); b.add(b.card('k', s, s).translate(0, -s / 2, 0).rotateX(-0.25 - r() * 0.75).rotateY(r() * 6.28).translate((r() - 0.5) * 1.95, 0.66 + r() * 0.32, (r() - 0.5) * 1.95)); } return b.done(); }

type YardCrop = Exclude<CropId, FieldCrop | 'olma' | Produce>;
/** Halqa: n ta karta markazdan tashqariga ochiladi. tilt — tikdan og'ish, y — tubi balandligi, off — markazdan uzoqligi */
function ring(b: Bunch, r: () => number, parts: string[], n: number, w: number, h: number, tilt: number, o: { y?: number; off?: number; bend?: number; turn?: number; tone?: number; out?: number; rise?: number } = {}) {
  for (let i = 0; i < n; i++) { const s = 0.88 + r() * 0.24, a = (i + (r() - 0.5) * 0.4) / n * Math.PI * 2 + (o.turn ?? 0), g = b.card(parts[i % parts.length], w * s, h * s, o.bend ?? 0, o.bend ? 2 : 1, r() < 0.5); g.rotateX(tilt + (r() - 0.5) * 0.16).translate(0, (o.y ?? 0) + (o.rise ?? 0) * i / n, o.off ?? 0).rotateY(a); b.add(g, (o.tone ?? 1) * (0.92 + r() * 0.16), o.out ?? 0.6); }
}
const stick = (b: Bunch, h: number, w: number, x: number, tone: number, lean = 0) => { for (const a of [0, Math.PI / 2]) b.add(b.card('w', w, h).rotateY(a).rotateZ(lean).translate(x, 0, 0), tone); };
const YARD: Record<YardCrop, { sway: number; make: (lite: boolean) => G }> = {
  kartoshka: { sway: 0.3, make(L) { const b = new Bunch('kartoshka', 0.5, 0.55), r = rng(3); if (L) { ring(b, r, ['a'], 4, 0.72, 0.66, 0.62, { out: 0.4 }); return b.done(); } ring(b, r, ['a'], 5, 0.5, 0.52, 0.28, { off: 0.04 }); ring(b, r, ['a'], 6, 0.52, 0.52, 0.72, { bend: 0.7, turn: 0.4, off: 0.05 }); ring(b, r, ['a'], 4, 0.44, 0.4, 1.12, { bend: 0.5, turn: 0.9, off: 0.1, tone: 0.9, y: 0.02 }); ring(b, r, ['f'], 3, 0.2, 0.2, 0.2, { y: 0.44, off: 0.12 }); return b.done(); } },
  pomidor: { sway: 0.25, make(L) { const b = new Bunch('pomidor', 0.52, 1.3), r = rng(5); if (L) { for (let i = 0; i < 3; i++) ring(b, r, ['a'], 2, 0.72, 0.66, 0.75 - i * 0.2, { y: 0.1 + i * 0.38, turn: i * 1.1, out: 0.5 }); return b.done(); } stick(b, 1.38, 0.032, 0.05, 0.72); for (let i = 0; i < 5; i++) ring(b, r, ['a'], i > 3 ? 3 : 4, 0.58 - i * 0.03, 0.54 - i * 0.03, 1.02 - i * 0.17, { y: 0.1 + i * 0.235, turn: i * 1.35, off: 0.02, bend: i < 3 ? 0.55 : 0, rise: 0.12 }); ring(b, r, ['f'], 4, 0.15, 0.15, 0.7, { y: 0.55, off: 0.2, rise: 0.6 }); return b.done(); } },
  sabzi: { sway: 0.5, make(L) { const b = new Bunch('sabzi', 0.55, 0.5), r = rng(7); if (L) { ring(b, r, ['a', 'b'], 4, 0.42, 0.62, 0.45, { out: 0.4 }); return b.done(); } for (const a of [0, 1.57]) b.add(b.card('k', 0.085, 0.085).rotateY(a).translate(0, -0.012, 0), 1); ring(b, r, ['a', 'b'], 4, 0.25, 0.56, 0.2, { y: 0.04 }); ring(b, r, ['b', 'a'], 7, 0.27, 0.6, 0.5, { bend: 0.75, turn: 0.5, y: 0.04 }); ring(b, r, ['a', 'b'], 5, 0.25, 0.5, 0.95, { bend: 0.8, turn: 0.2, y: 0.03, tone: 0.92 }); return b.done(); } },
  piyoz: { sway: 0.35, make(L) { const b = new Bunch('piyoz', 0.72, 0.6), r = rng(9); for (let i = 0; i < (L ? 2 : 4); i++) b.add(b.card(i % 2 ? 'b' : 'a', L ? 0.86 : 0.8, 0.8, 0, 1, i > 1).rotateX((r() - 0.5) * 0.14).rotateY(i * (L ? 1.57 : 0.79) + r() * 0.2), 0.95 + r() * 0.1, 0.35); return b.done(); } },
  gul: { sway: 0.4, make(L) { const b = new Bunch('gul', 0.6, 0.45), r = rng(11); for (let i = 0; i < (L ? 2 : 3); i++) b.add(b.card(i % 2 ? 'b' : 'a', 0.62, 0.62).rotateY(i * (L ? 1.57 : 1.05)), 0.95 + r() * 0.1, 0.35); return b.done(); } },
  tarvuz: { sway: 0.15, make: L => palak('tarvuz', L) }, qovun: { sway: 0.15, make: L => palak('qovun', L) },
  karam: { sway: 0.08, make(L) { const b = new Bunch('karam', 0.55, 0.34, 1.1), r = rng(13); if (L) { ring(b, r, ['a'], 4, 0.5, 0.48, 0.85, { out: 0.4 }); return b.done(); } ring(b, r, ['a'], 5, 0.46, 0.46, 0.88, { bend: 0.75, off: 0.03 }); ring(b, r, ['a'], 5, 0.42, 0.42, 0.55, { bend: 0.6, off: 0.03, turn: 0.6 }); ring(b, r, ['c'], 4, 0.36, 0.36, 0.42, { bend: -0.75, off: 0.07, turn: 0.3, y: 0.02 }); return b.done(); } },
  nihol: { sway: 0.35, make(L) { const b = new Bunch('nihol', 0.6, 1.6), r = rng(15); if (L) { stick(b, 1.2, 0.05, 0, 0.55); for (let i = 0; i < 3; i++) ring(b, r, ['a'], 2, 0.8, 0.72, 0.8 - i * 0.28, { y: 0.55 + i * 0.32, turn: i * 1.1 }); return b.done(); } stick(b, 1.5, 0.034, 0.09, 0.72, 0.02); stick(b, 1.55, 0.034, 0, 0.5); for (let i = 0; i < 4; i++) ring(b, r, ['a'], i === 3 ? 3 : 4, 0.56, 0.56, 0.95 - i * 0.24, { y: 0.5 + i * 0.3, turn: i * 1.35, rise: 0.2, off: 0.01 }); return b.done(); } },
};
/** Yer bag'irlab o'sgan palak: ustma-ust yotiq barg to'plamlari, chetlari yerga egilgan */
function palak(k: 'tarvuz' | 'qovun', L: boolean): G {
  const b = new Bunch(k, 0.62, 0.3), r = rng(k.length * 3); for (let i = 0; i < (L ? 1 : 3); i++) { const s = L ? 1.12 : 0.86, g = b.card(i % 2 ? 'b' : 'a', s, s, 0, 2).translate(0, -s / 2, 0).rotateX(-Math.PI / 2), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const d = Math.hypot(p.getX(q), p.getZ(q)) / s; p.setY(q, L ? 0.16 : 0.3 - d * 0.42 + (q % 2) * 0.06); } g.rotateX((r() - 0.5) * 0.3).rotateY(i * 2.1 + r()).translate((r() - 0.5) * 0.3, i * 0.035, (r() - 0.5) * 0.3); b.add(g, 0.94 + r() * 0.12, 0.25); }
  return b.done();
}
/** Lola gullari alohida qatlam: rangini har qatorga o'yin beradi. Joylari poyalar uchida */
function tulips(L: boolean): G {
  const b = new Bunch('gul', 0.94, 1, 1.06), r = rng(4); for (let i = 0; i < (L ? 2 : 3); i++) for (const [x, y] of [[-0.142, 0.5], [0.025, 0.55], [0.155, 0.475]]) { const a = i * (L ? 1.57 : 1.05), X = Math.cos(a) * x, Z = -Math.sin(a) * x, s = (L ? 0.17 : 0.135) * (0.92 + r() * 0.16); for (const q of L ? [0] : [0, 1.57]) b.add(b.card('g', s, s).rotateY(a + q + 0.4).translate(X, y - 0.02, Z), 1, 0.3); b.add(b.flat('h', s * 0.8).rotateY(r() * 3).translate(X, y + s * 0.5, Z), 0.86, 0); } return b.done();
}
/** Yangi unib chiqqan maysa: har 2×2 metrda to'rt qator. grain — bug'doy va makka ingichka bargli bo'lib unadi */
const young = new Map<string, G>();
export function seedlings(grain: boolean, lite: boolean): G {
  const id = `${grain}${lite}`, old = young.get(id); if (old) return old; const b = new Bunch('nish', 0.8, 0.2, 1.1), r = rng(17), n = lite ? 3 : grain ? 6 : 7; for (let i = 0; i < 4; i++) for (let j = 0; j < n; j++) { const x = -0.75 + i * 0.5 + (r() - 0.5) * 0.06, z = ((j + 0.5) / n - 0.5) * 2 + (r() - 0.5) * 0.1, s = (grain ? 0.5 : 0.4) * (0.85 + r() * 0.3) * (lite ? 1.4 : 1); for (const a of grain ? [1.57 + (r() - 0.5) * 0.5] : [r() * 3]) b.add(b.card(grain ? 'g' : 'a', s, grain ? s * 0.85 : s).rotateX(-0.25).rotateY(a).translate(x, 0, z), 0.95 + r() * 0.1); }
  const g = b.done(); young.set(id, g); return g;
}
let sprig: THREE.Material | undefined;
export const seedling = () => sprig ??= leafMaterial(sheet('nish'), 0.4, false, true);

export type Kit = Record<Exclude<CropId, 'olma' | Produce>, Plant>;
/** Har bir ekin birinchi marta kerak bo'lganda yasaladi: o'yin ochilishi sekinlashmaydi */
export function plants(fruit: Partial<Record<CropId, (lite?: boolean) => G>>, shiny: THREE.Material): Kit {
  const make = (k: Exclude<CropId, 'olma' | Produce>): Plant => {
    if (k in FIELD) { const f = k as FieldCrop, mat = leafMaterial(sheet(k), FIELD[f].sway, false, true); return { geo: field(f, false), lite: field(f, true), mat, single: false, fruit: k === 'paxta' ? { geo: bolls(false), lite: bolls(true), mat } : undefined }; }
    const y = YARD[k as YardCrop], mat = leafMaterial(sheet(k), y.sway, false, true), q = fruit[k]; return { geo: y.make(false), lite: y.make(true), mat, single: true, fruit: k === 'gul' ? { geo: tulips(false), lite: tulips(true), mat } : q ? { geo: q(), lite: q(true), mat: shiny } : undefined };
  };
  const out = {} as Kit; for (const k of [...Object.keys(FIELD), ...Object.keys(YARD)] as (keyof Kit)[]) { let p: Plant | undefined; Object.defineProperty(out, k, { get: () => (p ??= make(k)), enumerable: true }); } return out;
}
