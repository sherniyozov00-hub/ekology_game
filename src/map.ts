// Karta chizmasi: yo'llar, chorrahalar, dala yo'llari, kanallar va lotoklar. Faqat raqamlar, 3D ga bog'liq emas.
import { HAY, LANE, MARKET, STORAGE, VALLEY, riverX } from './config';
import { BARRENS, DUMPS, FIRES, RECYCLE, onSlab } from './eko';

export type P2 = [number, number];
/** Yo'l eni 13 metr: ikki tomonga keng traktor ham bemalol sig'adi. WIDER — eski 8 metrlik yo'ldan keyin chetdagi narsalar qanchaga surilgani */
export const ROAD = 6.5, WIDER = ROAD - 4, TURN = 7, NODE = ROAD + TURN, END = VALLEY + 8, LINE = 0.82, DRIVE = 3.1;   // yarim eni, burilish radiusi; chet chizig'i chetdan, qator o'rtasi o'qdan
/** Asfalt yo'llar: ew — g'arbdan sharqqa. Markaziy chorraha va uni o'rab turgan aylanma yo'l */
export interface Road { ew: boolean; at: number; a: number; b: number }
export const WEST = -250, EAST = 260, NORTH = -230, SOUTH = 233;
export const ROADS: Road[] = [
  { ew: false, at: 0, a: -END, b: END }, { ew: false, at: WEST, a: NORTH, b: SOUTH }, { ew: false, at: EAST, a: NORTH, b: SOUTH },
  { ew: true, at: 0, a: -END, b: END }, { ew: true, at: NORTH, a: WEST, b: EAST }, { ew: true, at: SOUTH, a: WEST, b: EAST },
];
export interface Cross { x: number; z: number; e: boolean; w: boolean; n: boolean; s: boolean }
export const CROSSES: Cross[] = ROADS.filter(r => !r.ew).flatMap(v => ROADS.filter(r => r.ew).map(h => ({ x: v.at, z: h.at, e: h.b > v.at + 1, w: h.a < v.at - 1, s: v.b > h.at + 1, n: v.a < h.at - 1 })));
/** Eng yaqin yo'l o'qigacha masofa */
export function roadGap(x: number, z: number): number { let g = 1e9; for (const r of ROADS) { const u = r.ew ? x : z, v = r.ew ? z : x, o = Math.max(r.a - u, 0, u - r.b); g = Math.min(g, Math.hypot(v - r.at, o)); } return g; }
export function onRoad(x: number, z: number, m = 0): boolean {
  for (const r of ROADS) { const u = r.ew ? x : z, v = r.ew ? z : x; if (Math.abs(v - r.at) < ROAD + m && u > r.a - ROAD && u < r.b + ROAD) return true; }
  for (const c of CROSSES) { const dx = x - c.x, dz = z - c.z, a = Math.abs(dx), b = Math.abs(dz); if (a < NODE && b < NODE && (dx > 0 ? c.e : c.w) && (dz > 0 ? c.s : c.n) && Math.hypot(a - NODE, b - NODE) > TURN - m) return true; }
  return BAYS.some(b => { const [u, v] = inBay(b, x, z); return v > 0 && v < ROAD + bayDepth(u) + m && Math.abs(u) < BAY.half + BAY.taper; });
}
/** Bekatlar: yo'l chetida to'xtash cho'ntagi, uning ortida baland maydoncha. side — o'qdan qaysi tomonda, u — yo'l bo'ylab o'rtasi. O'ng tomonlama harakat */
export interface Bay { ew: boolean; at: number; side: 1 | -1; u: number; name: string }
export const BAY = { half: 6, taper: 7, deep: 3.1, plat: 7.6, near: ROAD + 3.25, far: ROAD + 6 };
export const BAYS: Bay[] = [
  { ew: false, at: 0, side: 1, u: 34, name: 'Markaz' }, { ew: false, at: 0, side: -1, u: 34, name: 'Markaz' }, { ew: true, at: 0, side: -1, u: 38, name: 'Katta dala' }, { ew: true, at: 0, side: -1, u: 226, name: 'Bozor' },
  { ew: false, at: 260, side: -1, u: -28, name: 'Quyosh stansiyasi' }, { ew: false, at: 260, side: 1, u: 131, name: 'Daryobod' }, { ew: false, at: -250, side: -1, u: 34, name: "Bog'iston" },
];
/** [yo'l bo'ylab, o'qdan tashqariga] */
export const inBay = (b: Bay, x: number, z: number): P2 => (b.ew ? [x - b.u, (z - b.at) * b.side] : [z - b.u, (x - b.at) * b.side]);
export const fromBay = (b: Bay, u: number, v: number): P2 => (b.ew ? [b.u + u, b.at + v * b.side] : [b.at + v * b.side, b.u + u]);
export const bayDepth = (u: number) => BAY.deep * Math.max(0, Math.min(1, (BAY.half + BAY.taper - Math.abs(u)) / BAY.taper));
/** Bekat maydonchasi va uning atrofi */
export const onStop = (x: number, z: number, m = 0) => BAYS.some(b => { const [u, v] = inBay(b, x, z); return Math.abs(u) < BAY.plat + m && v > BAY.near - m && v < BAY.far + m; });
/** Yo'lak bor qishloqlar: x — ko'cha o'qi */
export const VILLAGES: { x: number; a: number; b: number; name: string }[] = [{ x: 0, a: -119, b: -48, name: 'Toza qishloq' }, { x: 0, a: 48, b: 106, name: 'Toza qishloq' }, { x: WEST, a: -132, b: -40, name: "Bog'iston" }, { x: EAST, a: 18, b: 100, name: 'Daryobod' }];
export const WALK: P2 = [ROAD + 0.95, ROAD + 2.95];
export const onWalk = (x: number, z: number, m = 0) => VILLAGES.some(v => { const d = Math.abs(x - v.x); return d > WALK[0] - m && d < WALK[1] + m && z > v.a - m && z < v.b + m; }) || onStop(x, z, m);

/** Yashil tashabbuslar fabrikasi (ko'rgazma zali): markazi, eni (x), uzunligi (z) */
export const FAB = { x: -180, z: -46, w: 30, d: 56 };
export const inFab = (x: number, z: number, m = 0) => Math.abs(x - FAB.x) < FAB.w / 2 + m && Math.abs(z - FAB.z) < FAB.d / 2 + m;
/** Asfaltga ulanadigan tuproq yo'llar */
export interface Lane { x: number; z: number; dir: 'n' | 's' | 'w' | 'e'; half: number }
export const LANES: Lane[] = [
  { x: 60, z: -ROAD, dir: 'n', half: 4 }, { x: 60, z: ROAD, dir: 's', half: 4 }, { x: LANE.x, z: ROAD, dir: 's', half: 4.4 }, { x: LANE.x2, z: ROAD, dir: 's', half: 4.4 }, { x: STORAGE.x, z: -ROAD, dir: 'n', half: 4 }, { x: -ROAD, z: -30, dir: 'w', half: 3 }, { x: HAY.x, z: -ROAD, dir: 'n', half: 3.6 }, { x: FAB.x, z: -ROAD, dir: 'n', half: 4 }, { x: 114, z: -ROAD, dir: 'n', half: 3.6 }, { x: 124.6, z: -ROAD, dir: 'n', half: 3.2 }, { x: ROAD, z: -128.5, dir: 'e', half: 3.4 }, { x: ROAD, z: -139.5, dir: 'e', half: 3.4 }, { x: FAB.x + 22, z: -ROAD, dir: 'n', half: 3 },
  { x: -ROAD, z: RECYCLE.z, dir: 'w', half: 4 }, { x: WEST - ROAD, z: 66, dir: 'w', half: 3.6 }, { x: WEST - ROAD, z: 142, dir: 'w', half: 3.6 }, { x: 60, z: NORTH - ROAD, dir: 'n', half: 3.6 }, { x: -72, z: SOUTH + ROAD, dir: 's', half: 3.6 }, { x: EAST + ROAD, z: -44, dir: 'e', half: 3.6 }, { x: ROAD, z: 112, dir: 'e', half: 3.8 }, { x: EAST - ROAD, z: 112, dir: 'w', half: 3.8 }, { x: -125, z: SOUTH - ROAD, dir: 'n', half: 4.4 }, { x: 22, z: SOUTH - ROAD, dir: 'n', half: 4 }, { x: -66, z: NORTH + ROAD, dir: 's', half: 4.4 }, { x: 82, z: NORTH + ROAD, dir: 's', half: 4 }, { x: EAST - ROAD, z: -60, dir: 'w', half: 3 },
];
/** Yog'och ko'prik: dala yo'li daryodan shu yerda o'tadi */
export const BRIDGE = { x: riverX(112), z: 112, w: 12.8, d: 3.6 };
/** Dala yo'llari: nuqtalar va yarim eni */
export const TRACKS: { pts: P2[]; half: number }[] = [
  { pts: [[59.9, -ROAD - 0.2], [59.9, -76]], half: 4 }, { pts: [[60, ROAD + 0.2], [60, 55]], half: 4 }, { pts: [[-ROAD - 0.2, -30], [-14, -30]], half: 3 }, { pts: [[LANE.x, ROAD + 0.2], [LANE.x, LANE.z1 - 1.6]], half: 4.4 }, { pts: [[LANE.x2, ROAD + 0.2], [LANE.x2, LANE.z1 - 1.6]], half: 4.4 }, { pts: [[HAY.x, -ROAD - 0.2], [HAY.x, HAY.z0]], half: 3.6 }, { pts: [[FAB.x, -ROAD - 0.2], [FAB.x, FAB.z + FAB.d / 2]], half: 4 }, { pts: [[FAB.x, FAB.z - FAB.d / 2], [FAB.x, -84], [FAB.x + 22, -84], [FAB.x + 22, -ROAD - 0.2]], half: 3 },
  ...LANE.rows.flatMap(z => [[LANE.x + 4, -56.4], [LANE.x - 4, LANE.x2 + 4], [LANE.x2 - 4, -204.6]].map(([a, b]) => ({ pts: [[a, z], [b, z]] as P2[], half: 3.2 }))),
  { pts: [[-ROAD - 0.2, RECYCLE.z], [RECYCLE.x + 14, RECYCLE.z]], half: 4 },
  // Bemor joylarga kiradigan qisqa yo'llar
  { pts: [[WEST - ROAD - 0.2, 66], [-262.5, 66]], half: 3.6 }, { pts: [[WEST - ROAD - 0.2, 142], [-262, 142]], half: 3.6 }, { pts: [[60, NORTH - ROAD - 0.2], [60, -246]], half: 3.6 }, { pts: [[-72, SOUTH + ROAD + 0.2], [-72, 246]], half: 3.6 }, { pts: [[EAST + ROAD + 0.2, -44], [280, -44]], half: 3.6 }, { pts: [[ROAD + 0.2, 112], [BRIDGE.x - 12, 112]], half: 3.8 }, { pts: [[BRIDGE.x + 12, 112], [EAST - ROAD - 0.2, 112]], half: 3.8 },
  { pts: [[-125, SOUTH - ROAD - 0.2], [-125, 136]], half: 4.4 }, { pts: [[LANE.x - 4, LANE.z1], [LANE.x2 + 4, LANE.z1]], half: 2.7 }, { pts: [[-129, 179], [-198, 179]], half: 3.4 }, { pts: [[-121, 179], [-61, 179]], half: 3.4 },
  { pts: [[22, SOUTH - ROAD - 0.2], [22, 115.2]], half: 4 }, { pts: [[25.6, 179], [93, 179]], half: 3.4 }, { pts: [[-66, NORTH + ROAD + 0.2], [-66, -162]], half: 4.4 }, { pts: [[82, NORTH + ROAD + 0.2], [82, -162]], half: 4 }, { pts: [[EAST - ROAD - 0.2, -60], [233, -60]], half: 3 }, { pts: [[247.4, 109], [247.4, 42]], half: 3 },
];
/** Tuproq maydonchalar: [x0, z0, x1, z1] */
export const PADS: [number, number, number, number][] = [
  [STORAGE.x - 13, -52, STORAGE.x + 13, STORAGE.z + 13], [-59, -41, -37, -27], [MARKET.x - 17, MARKET.z - 11, MARKET.x + 17, -ROAD], [STORAGE.x - 4, -ROAD - 3.5, STORAGE.x + 4, -ROAD], [-65, -53, -58, -35], [-112.5, -65.6, -56, -52.2], [-59, -57.4, -37, -41], [-65, -35, -57, -20], [-59, -41, -54, -20],
  [109.4, -31, 128.6, -9.5], [110.4, -9.5, 117.6, -ROAD], [121.4, -9.5, 127.8, -ROAD], [9.5, -143.6, 31, -124.4], [ROAD, -131.9, 9.5, -125.1], [ROAD, -142.9, 9.5, -136.1], [FAB.x - 15, -17.6, FAB.x + 15, -13], [34, 99, 102, 109.4], [68.4, 66, 89, 100], [102, 86, 120, 109.4], [232, -68, 241, -36],
];
const boxes = TRACKS.flatMap(t => t.pts.slice(1).map((q, i) => { const p = t.pts[i]; return [Math.min(p[0], q[0]) - t.half, Math.min(p[1], q[1]) - t.half, Math.max(p[0], q[0]) + t.half, Math.max(p[1], q[1]) + t.half]; }));
export const onDirt = (x: number, z: number, m = 0) => onSlab(x, z, m) || PADS.some(([a, b, c, d]) => x > a - m && x < c + m && z > b - m && z < d + m) || boxes.some(([a, b, c, d]) => x > a - m && x < c + m && z > b - m && z < d + m);
/** Dala yo'lining o't bosgan joylari: ikki iz o'rtasi va chetlari. 0 — o't yo'q, aks holda o't bo'yi ulushi */
const beds = TRACKS.flatMap(t => t.pts.slice(1).map((q, i) => { const p = t.pts[i], ew = p[1] === q[1]; return { ew, at: ew ? p[1] : p[0], a: Math.min(ew ? p[0] : p[1], ew ? q[0] : q[1]), b: Math.max(ew ? p[0] : p[1], ew ? q[0] : q[1]), half: t.half + 0.35 }; }));
export function verge(x: number, z: number): number {
  if (PADS.some(([a, b, c, d]) => x > a - 0.2 && x < c + 0.2 && z > b - 0.2 && z < d + 0.2)) return 0; let n = 0, k = 0;
  for (const t of beds) { const u = t.ew ? x : z, v = Math.abs((t.ew ? z : x) - t.at) / t.half; if (v > 1.12 || u < t.a - 0.3 || u > t.b + 0.3) continue; n++; k = v < 0.13 ? 0.52 : v > 0.86 ? 0.72 : 0; } return n === 1 ? k : 0;
}
export const onBridge = (x: number, z: number, m = 0) => Math.abs(x - BRIDGE.x) < BRIDGE.w + m && Math.abs(z - BRIDGE.z) < BRIDGE.d + m;

/* ---------- Suv yo'llari ---------- */
/** Bosh kanal: tuproq ko'tarmali, ichi betonlangan. Yo'l ostidan quvur orqali o'tadi */
export const DAM_Z = -150;
export const CANALS: P2[][] = [[[riverX(DAM_Z) - 13.5, DAM_Z], [10.5, DAM_Z]], [[-10.5, DAM_Z], [-215, DAM_Z], [-215, -10.5]], [[-215, 10.5], [-215, 185]]];
export const POND = { x: -216, z: 201, w: 12.5, d: 13 };
export const CANAL_W = 5;   // ko'tarma etagigacha yarim eni
/** Lotoklar: ustunlardagi beton ariqlar, dalalarga suv olib boradi */
export const FLUMES: P2[][] = [
  [[-209.6, 17], [-175.9, 17]], [[-164.1, 17], [-97, 17]], [[-85, 17], [-50, 17], [-50, 218]], [[riverX(-62) - 16, -62], [65, -62]], [[54, -62], [24, -62]],
  [[riverX(60) - 16, 60], [26, 60]], [[riverX(176) - 16, 176.5], [98, 176.5], [98, 132]], [[98, 178], [98, 221]],
];
/** Nasos stansiyalari: daryo bo'yida */
export const PUMPS: { x: number; z: number; to: number }[] = [{ x: riverX(-62) - 18.5, z: -62, to: -1 }, { x: riverX(60) - 18.5, z: 60, to: -1 }, { x: riverX(176) - 18.5, z: 176.5, to: -1 }, { x: riverX(103) + 15, z: 101, to: 1 }];
/** Nuqtadan siniq chiziqqacha masofa */
export function gapTo(line: P2[], x: number, z: number): number { let g = 1e9; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); g = Math.min(g, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return g; }
export const nearWater = (x: number, z: number, m: number) => CANALS.some(l => gapTo(l, x, z) < CANAL_W + m) || FLUMES.some(l => gapTo(l, x, z) < 0.8 + m) || (Math.abs(x - POND.x) < POND.w + 4 + m && Math.abs(z - POND.z) < POND.d + 4 + m) || PUMPS.some(p => Math.abs(x - p.x) < 5 + m && Math.abs(z - p.z) < 4.5 + m);

/** Tekislangan hududlar: bu yerlarda yer do'nglari yo'q */
export const FLATS: [number, number, number, number][] = [
  [-212, 10, -48, 137], [-206, -94, -150, -6], [-118, -86, -54, -48], [148, 100, 172, 124], [-160, -76, -84, -2], [-238, 126, -50, 226], [-240, -160, -8, -142], [-240, -160, -194, 226], [-142, -222, -10, -150], [8, -222, 138, -142], [14, 106, 104, 226], [28, 54, 142, 118], [170, 34, 252, 176], [184, -126, 256, -30], [18, -70, 134, -56], [-280, -140, -224, -30], [234, 10, 288, 108], [100, 170, 140, 182], [164, -46, 212, -8], [RECYCLE.x - 18, RECYCLE.z - 20, RECYCLE.x + 18, RECYCLE.z + 16],
  ...[...DUMPS.map(d => [d, 13] as const), ...BARRENS.map(d => [d, 23] as const), ...FIRES.map(d => [d, 11] as const)].map(([d, r]): [number, number, number, number] => [d.x - r, d.z - r, d.x + r, d.z + r]),
];
/** Ikkinchi va uchinchi baza: garaj markazi va burilishi (90° ga karrali) */
export interface Base { x: number; z: number; rot: number; hall: boolean; shed: [number, number] | null }
export const BASES: Base[] = [{ x: 60, z: 92, rot: -Math.PI / 2, hall: true, shed: [-8, -36] }, { x: 225, z: -60, rot: 0, hall: true, shed: null }];
/** Dalaning yo'ldan uzoq chetida simto'r bormi: bo'lsa, uning z o'qidagi joyi */
export const wireAt = (f: { x: number; z: number; w: number; h: number; crop?: unknown; rig?: boolean }): number | null => { if (f.crop || f.rig) return null; const z = f.z < 0 ? f.z - 9.8 : f.z + f.h + 9.8; return onDirt(f.x + f.w / 2, z, 3) || roadGap(f.x + f.w / 2, z) < 12 ? null : z; };
