// Hudud: relyef, tog'lar, daryo, yo'llar, qishloq va daraxtlar.
import * as THREE from 'three';
import { STATIONS, PENS, POLES_EW, POLES_NS, FIELDS, BARN, MARKET, STORAGE, VALLEY, riverX } from './config';
import { cellPos } from './farm';
import { buildGarages } from './garage';
import { buildIrrigation } from './irrigation';
import { ANI, gritty, wire } from './look';
import { buildStation } from './zapravka';
import { buildBarn, buildHomes, buildMarket, plate } from './village';
import { metres, waterMaterial } from './water';
import { NAT } from './nature';
import { craggy } from './relief';
import { ekoSite, onSlab } from './eko';
import { gapTo, inFab, ROAD, WIDER, BRIDGE, CANALS, END, FLATS, PADS, ROADS, TRACKS, nearWater, onBridge, onDirt, onRoad, onWalk, roadGap, wireAt } from './map';
import { HIVE_BUSH, apiary, box, cut, gather, model, still, type Model } from './models';
import type { Hit, Surface } from './physics';
import { SIDE, buildStreets, type Soft } from './streets';
import { buildFarmyard } from './farmyard';
import { Fabrika } from './fabrika';
import { seeThrough, TRUNK, type Species, type Spot } from './trees';

/* ---------- Shovqin ---------- */
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function rng(seed: number) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

/* ---------- Balandlik ---------- */
export { onDirt, onRoad, onWalk };
function land(x: number, z: number): number {
  const r = Math.hypot(x, z) + (noise(x / 40, z / 40) - 0.5) * 40, river = Math.abs(x - riverX(z));
  let m = smooth(VALLEY - 4, VALLEY + 130, r) * smooth(8, 75, river);
  const road = roadGap(x, z);
  if (Math.hypot(x, z) < VALLEY + 14) m *= smooth(9 + WIDER, 26 + WIDER, road);
  let peaks = 0; if (m > 0) { // qirralar burilib-burilib tushadi, cho'qqilar notekis
    const wx = x + (noise(x / 61 + 9, z / 61) - 0.5) * 46, wz = z + (noise(x / 61, z / 61 + 4) - 0.5) * 46, crest = (s: number, a: number, o: number) => { const u = wx * Math.cos(a) - wz * Math.sin(a), v = wx * Math.sin(a) + wz * Math.cos(a); const q = noise(u / s + o, v / s - o) * 2 - 1; return 1 - Math.sqrt(q * q + 0.004); }, a = crest(120, 0.2, 7), b = crest(52, 0.9, 31), c = crest(25, 1.7, 13), d = crest(12.5, 2.5, 5);
    peaks = a * a * 104 + b * (12 + a * 24) + c * c * (5 + b * 9) + (d - 0.5) * (2.5 + c * 3.5);
  }
  let bumps = (noise(x / 26, z / 26) - 0.5) * 2 + (noise(x / 70 + 3, z / 70) - 0.5) * 3.2; bumps *= smooth(125, 210, Math.hypot(x, z)) * smooth(8 + WIDER, 24 + WIDER, road); if (bumps) for (const [a, b, c, d] of FLATS) bumps *= smooth(0, 14, Math.max(a - x, x - c, b - z, z - d));
  // Yog'och ko'prik uchlarida qirg'oq ko'tarilgan: dala yo'li ko'prikka tekis chiqadi
  const near = 1 - smooth(5, 13, Math.abs(z - BRIDGE.z)); return m * (14 + peaks) + bumps - 4.2 * (1 - smooth(5, 13 - near * 4.5, river));
}
/* Ekrandagi yer uchburchaklari bilan bir xil to'r: g'ildirak yerga botmaydi va muallaq turmaydi */
const SIZE = 1600, SEG = 320, STEP = SIZE / SEG, grid = new Float32Array((SEG + 1) ** 2);
for (let j = 0; j <= SEG; j++) for (let i = 0; i <= SEG; i++) grid[j * (SEG + 1) + i] = land(-SIZE / 2 + i * STEP, -SIZE / 2 + j * STEP);
function mesh(x: number, z: number): number {
  const u = Math.max(0, Math.min(SEG - 0.001, (x + SIZE / 2) / STEP)), v = Math.max(0, Math.min(SEG - 0.001, (z + SIZE / 2) / STEP)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * (SEG + 1) + i;
  const a = grid[k], d = grid[k + 1], b = grid[k + SEG + 1], c = grid[k + SEG + 2];
  return f + g <= 1 ? a + f * (d - a) + g * (b - a) : c + (1 - f) * (b - c) + (1 - g) * (d - c);
}
/** Yer sathi: asfalt va ko'prik biroz baland */
export const groundY = (x: number, z: number) => { if (onRoad(x, z, 0.1) || inFab(x, z, 0.3)) return 0.07; if (onSlab(x, z)) return 0.1; if (onBridge(x, z)) return 0.16; if (onWalk(x, z)) return 0.17; const y = mesh(x, z); return y < -0.5 && onRoad(x, z, 2.2) ? 0.07 : y; };   // ko'prik chetida g'ildirak daryoga tushib ketmaydi

/* ---------- Yer turi va mayda notekislik ---------- */
/** Hayvonlar qo'ralari */
export const inPen = (x: number, z: number, m = 0) => Object.values(PENS).some(p => x > p.x0 - m && x < p.x1 + m && z > Math.min(p.z0, p.barn.z - p.barn.h / 2) - m && z < p.z1 + m);
export const inField = (x: number, z: number, m = 0) => FIELDS.some(f => x > f.x - m && x < f.x + f.w + m && z > f.z - m && z < f.z + f.h + m);
export const surfaceAt = (x: number, z: number): Surface => (onRoad(x, z, 0.6) || onWalk(x, z) || inFab(x, z, 0.4) || onSlab(x, z) ? 'road' : onBridge(x, z) ? 'dirt' : inField(x, z) ? 'soil' : onDirt(x, z) ? 'dirt' : 'grass');
const ROUGH: Record<Surface, number> = { road: 0.008, dirt: 0.035, grass: 0.07, soil: 0.075 };
/** Dala holati: shudgorda g'ildirak balandroq va notekis yuradi. [balandlik, notekislik] — main.ts to'ldiradi */
export const tilth: { at: (x: number, z: number) => [number, number] } = { at: () => [0.04, 1] };
/** G'ildirak sezadigan balandlik: ariqcha va do'ngchalar bilan */
export function rideY(x: number, z: number): number {
  const k = surfaceAt(x, z), n = (noise(x * 0.9, z * 0.9) - 0.5) + (noise(x * 2.3 + 40, z * 2.3) - 0.5) * 0.45, [up, rough] = k === 'soil' ? tilth.at(x, z) : [0, 1];
  return groundY(x, z) + up + n * ROUGH[k] * 1.5 * rough;
}

/* ---------- To'siqlar: tana — aylana, bino — burilgan to'rtburchak ---------- */
export interface Post { x: number; z: number; r: number }
/** guard — yo'l to'sig'i yoki avtobus: urilsa jarima yoziladi */
export interface Wall { x: number; z: number; w: number; d: number; c: number; s: number; R: number; low: boolean; guard?: 'rail' | 'bus' }
const cells = new Map<string, Post[]>(), walls: Wall[] = [], posts: Post[] = [], CS = 10;
export function addPost(x: number, z: number, r: number): Post { const p = { x, z, r }, k = `${Math.floor(x / CS)},${Math.floor(z / CS)}`, l = cells.get(k); posts.push(p); if (l) l.push(p); else cells.set(k, [p]); return p; }
/** w, d — yarim o'lchamlar */
/** low — panjara: traktorni to'xtatadi, arava qanoti ustidan o'tadi */
export const addWall = (x: number, z: number, w: number, d: number, rot = 0, low = false): Wall => { const o = { low, x, z, w, d, c: Math.cos(rot), s: Math.sin(rot), R: Math.hypot(w, d) }; walls.push(o); return o; };
/** Yuradigan to'siq (avtobus) */
export const moveWall = (o: Wall, x: number, z: number, rot: number) => { o.x = x; o.z = z; o.c = Math.cos(rot); o.s = Math.sin(rot); };
/* Mashina atrofidagi to'siqlar har kadrda bir marta yig'iladi: vositaning o'nlab nuqtasi butun kartani emas, faqat shularni tekshiradi */
const NEAR = 24, local = { x: 1e9, z: 1e9, posts: [] as Post[], walls: [] as Wall[] };
export function around(x: number, z: number) {
  local.x = x; local.z = z; local.posts.length = local.walls.length = 0; const n = Math.ceil(NEAR / CS), i = Math.floor(x / CS), j = Math.floor(z / CS);
  for (let a = i - n; a <= i + n; a++) for (let b = j - n; b <= j + n; b++) { const l = cells.get(`${a},${b}`); if (l) local.posts.push(...l); }
  for (const w of walls) if (Math.abs(x - w.x) < w.R + NEAR && Math.abs(z - w.z) < w.R + NEAR) local.walls.push(w);
}
export function hitAt(x: number, z: number, r: number): Hit | null {
  let best: Hit | null = null; const near = Math.abs(x - local.x) < NEAR - 9 && Math.abs(z - local.z) < NEAR - 9 && r < 6;
  if (near) for (const p of local.posts) { const dx = x - p.x, dz = z - p.z, q = r + p.r; if (dx > q || dx < -q || dz > q || dz < -q) continue; const d = Math.hypot(dx, dz), depth = q - d; if (depth > 0 && (!best || depth > best.depth)) best = { nx: dx / (d || 1), nz: dz / (d || 1), depth }; }
  const i = Math.floor(x / CS), j = Math.floor(z / CS);
  if (!near)
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const p of cells.get(`${a},${b}`) ?? []) {
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), depth = r + p.r - d; if (depth > 0 && (!best || depth > best.depth)) best = { nx: dx / (d || 1), nz: dz / (d || 1), depth };
  }
  for (const w of near ? local.walls : walls) {
    const ox = x - w.x, oz = z - w.z; if (Math.abs(ox) > w.R + r || Math.abs(oz) > w.R + r) continue;
    const lx = ox * w.c - oz * w.s, lz = ox * w.s + oz * w.c, cx = Math.max(-w.w, Math.min(w.w, lx)), cz = Math.max(-w.d, Math.min(w.d, lz)); let nx = lx - cx, nz = lz - cz, d = Math.hypot(nx, nz), depth = r - d;
    if (d < 1e-6) { const px = w.w - Math.abs(lx), pz = w.d - Math.abs(lz); if (px < pz) { nx = Math.sign(lx) || 1; nz = 0; depth = r + px; } else { nx = 0; nz = Math.sign(lz) || 1; depth = r + pz; } d = 1; }
    if (depth <= 0 || (best && depth <= best.depth)) continue;
    best = { nx: (nx * w.c + nz * w.s) / d, nz: (-nx * w.s + nz * w.c) / d, depth, guard: w.guard };
  }
  return best;
}
/** (ax, az) dan (bx, bz) ga siljiganda yupqa to'siqni kesib o'tdimi: tez kelgan yoki tiqilib qolgan traktor ham panjara ustidan o'tib ketmaydi */
export function crossed(ax: number, az: number, bx: number, bz: number): boolean {
  for (const w of Math.abs(bx - local.x) < 14 && Math.abs(bz - local.z) < 14 ? local.walls : walls) {
    if (w.w > 0.5 && w.d > 0.5) continue; const ox = bx - w.x, oz = bz - w.z; if (Math.abs(ox) > w.R + 0.5 || Math.abs(oz) > w.R + 0.5) continue; const px = ax - w.x, pz = az - w.z;
    const u0 = px * w.c - pz * w.s, v0 = px * w.s + pz * w.c, u1 = ox * w.c - oz * w.s, v1 = ox * w.s + oz * w.c; if (w.d < w.w ? v0 * v1 < 0 && Math.abs(u1) < w.w : u0 * u1 < 0 && Math.abs(v1) < w.d) return true;
  }
  return false;
}
/** Binolar izi: karta chizish uchun */
export const footprints = () => walls.filter(w => w.w > 1.3 && w.d > 1.3 && !w.low && !nearWater(w.x, w.z, 0.5)).map(w => ({ x: w.x, z: w.z, w: w.w, d: w.d, rot: Math.atan2(w.s, w.c) }));
/** Kamera devor ichiga kirmasligi uchun */
export const indoors = (x: number, z: number, m: number) => (Math.abs(x - SHELTER.x) < SHELTER.w / 2 + 0.6 + m && Math.abs(z - SHELTER.z) < SHELTER.h / 2 + 0.6 + m) || walls.some(w => { if (w.d < 1) return false; const ox = x - w.x, oz = z - w.z; return Math.abs(ox * w.c - oz * w.s) < w.w + m && Math.abs(ox * w.s + oz * w.c) < w.d + m; });
export function allowedAt(x: number, z: number): boolean {
  if (Math.hypot(x, z) > VALLEY - 1) return false; if (onRoad(x, z, 0.4) || onBridge(x, z, 0.3)) return true;
  const y = mesh(x, z); return (y > -0.45 || (y > -1.1 && onDirt(x, z, 0.5))) && y < 12;
}

/** Yer 160 metrlik bo'laklarga bo'lib quriladi: yaqin joylar mayda to'rda, uzoq tog'lar yirik to'rda, ko'rinmagani umuman chizilmaydi */
function terrain(scene: THREE.Scene) {
  const mat = craggy(new THREE.MeshLambertMaterial({ vertexColors: true })), P = 32, c = new THREE.Color(), W = SEG + 1, H = (i: number, j: number) => grid[Math.max(0, Math.min(SEG, j)) * W + Math.max(0, Math.min(SEG, i))];
  for (let cj = 0; cj < SEG; cj += P) for (let ci = 0; ci < SEG; ci += P) {
    const w = Math.min(P, SEG - ci), h = Math.min(P, SEG - cj), mx = (ci + w / 2) * STEP - SIZE / 2, mz = (cj + h / 2) * STEP - SIZE / 2, far = Math.hypot(mx, mz), q = w < P || h < P ? 1 : far > VALLEY + 260 ? 4 : far > VALLEY + 130 ? 2 : 1, nx = w / q, nz = h / q, pos: number[] = [], nor: number[] = [], col: number[] = [], uv: number[] = [], ix: number[] = [];
    const vert = (i: number, j: number, drop: number) => {
      const x = i * STEP - SIZE / 2, z = j * STEP - SIZE / 2, y = H(i, j), dx = (H(i - 1, j) - H(i + 1, j)) / (2 * STEP), dz = (H(i, j - 1) - H(i, j + 1)) / (2 * STEP), L = Math.hypot(dx, 1, dz), flat = 1 / L, n = noise(x / 14, z / 14); pos.push(x, y - drop, z); nor.push(dx / L, flat, dz / L); uv.push(x / 9, z / 9);
const wet = 1 - smooth(11, 34, Math.abs(x - riverX(z))), ditch = Math.hypot(x, z) < 330 && nearWater(x, z, 6) ? 0.7 : 0, worn = Math.hypot(x, z) < VALLEY ? Math.max(1 - smooth(7.5, 15, roadGap(x, z)), onDirt(x, z, 3) ? 0.8 : 0, onDirt(x, z, 7) ? 0.35 : 0) : 0; c.setRGB(Math.max(wet, ditch), n, worn); col.push(c.r, c.g, c.b);
    };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) vert(ci + i * q, cj + j * q, 0);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1, y = (k: number) => pos[k * 3 + 1]; if (y(a) + y(b + 1) > y(b) + y(a + 1) + 0.5 && y(a) > 24) ix.push(a, b, b + 1, a, b + 1, a + 1); else ix.push(a, b, a + 1, b, b + 1, a + 1); }   // tog' qirrasi katak diagonali bo'ylab uzilmasdan o'tadi: aks holda cho'qqi taroqqa o'xshab qoladi
    if (far > VALLEY + 60) { // bo'laklar orasidagi yoriqni yopadigan etak
      const edge = (n: number, at: (k: number) => [number, number], idx: (k: number) => number) => { const s0 = pos.length / 3; for (let k = 0; k <= n; k++) { const [i, j] = at(k); vert(i, j, 9); } for (let k = 0; k < n; k++) { const a = idx(k), b = idx(k + 1), d = s0 + k, e = d + 1; ix.push(a, b, d, b, e, d, a, d, b, b, d, e); } };
      edge(nx, k => [ci + k * q, cj], k => k); edge(nx, k => [ci + k * q, cj + h], k => nz * (nx + 1) + k); edge(nz, k => [ci, cj + k * q], k => k * (nx + 1)); edge(nz, k => [ci + w, cj + k * q], k => k * (nx + 1) + nx);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const o = new THREE.Mesh(g, mat); o.receiveShadow = far < VALLEY + 60; o.matrixAutoUpdate = false; scene.add(o);
  }
}

function strip(scene: THREE.Scene, points: [number, number][], width: number, y: number, mat: THREE.Material, reps = 1) {
  const pos: number[] = [], uv: number[] = [], ix: number[] = [];
  let len = 0;
  points.forEach(([x, z], i) => {
    const [ax, az] = points[Math.max(0, i - 1)], [bx, bz] = points[Math.min(points.length - 1, i + 1)], d = Math.hypot(bx - ax, bz - az), nx = (bz - az) / d, nz = -(bx - ax) / d;
    if (i) len += Math.hypot(x - points[i - 1][0], z - points[i - 1][1]);
    pos.push(x + nx * width, y, z + nz * width, x - nx * width, y, z - nz * width);
    uv.push(0, len / reps, 1, len / reps);
    if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
  return m;
}
let REEDS: Model | undefined;
/** Barglar ikki tomondan bir xil yoritiladi: orqasi qorayib qolmaydi */
const reedMat = () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; m.customProgramCacheKey = () => 'qamish'; return m; };
/** Qamish to'pi: egilgan ingichka barglar va jigarrang boshoqli poyalar */
function reedClump(): Model {
  const r = rng(57), pos: number[] = [], col: number[] = [], nor: number[] = [], A = new THREE.Color(0x4b5a26), B = new THREE.Color(0x9aa85a), H = new THREE.Color(0x5a3a22), S = new THREE.Color(0x7d8a45);
  const tri = (p: number[][], c: THREE.Color[]) => p.forEach((v, i) => { pos.push(v[0], v[1], v[2]); nor.push(0.2, 0.95, 0.2); col.push(c[i].r, c[i].g, c[i].b); });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, R = 0.06 + r() * 0.34, x = Math.cos(a) * R, z = Math.sin(a) * R, h = 1 + r() * 0.95, o = 0.12 + r() * 0.42, w = 0.022 + r() * 0.014, dx = Math.cos(a + r() - 0.5), dz = Math.sin(a + r() - 0.5), sx = -dz * w, sz = dx * w, m = B.clone().lerp(A, 0.45 + r() * 0.3), t = B.clone().multiplyScalar(0.85 + r() * 0.35);
    const p0 = [x - sx, 0, z - sz], p1 = [x + sx, 0, z + sz], q0 = [x + dx * o * 0.3 - sx, h * 0.62, z + dz * o * 0.3 - sz], q1 = [x + dx * o * 0.3 + sx, h * 0.62, z + dz * o * 0.3 + sz], e = [x + dx * o, h, z + dz * o]; tri([p0, p1, q1], [A, A, m]); tri([p0, q1, q0], [A, m, m]); tri([q0, q1, e], [m, m, t]); }
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.6, R = 0.1 + r() * 0.16, x = Math.cos(a) * R, z = Math.sin(a) * R, h = 1.55 + r() * 0.45, tube = (y0: number, y1: number, k: number, c: THREE.Color, d: THREE.Color) => { for (let j = 0; j < 4; j++) { const u = j * Math.PI / 2, v = u + Math.PI / 2, P = (t: number, y: number) => [x + Math.cos(t) * k, y, z + Math.sin(t) * k]; tri([P(u, y0), P(v, y1), P(v, y0)], [c, d, c]); tri([P(u, y0), P(u, y1), P(v, y1)], [c, d, d]); } }; tube(0, h, 0.011, A, S); tube(h, h + 0.24, 0.036, H, H.clone().multiplyScalar(1.25)); tube(h + 0.24, h + 0.36, 0.007, S, S); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.userData.cuts = [81, 153];   // uzoqda barglarining bir qismi chiziladi
  return [{ geo: g, mat: reedMat(), name: 'qamish' }];
}
/** Eni bo'yicha takrorlanmaydigan rasm: chetidagi shaffof joy narigi chetga o'tib ketmaydi */
const hug = (t: THREE.Texture) => { t.wrapS = THREE.ClampToEdgeWrapping; return t; };
function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANI;
  return t;
}
let earth: THREE.Material;
export let soft: Soft;
function roads(scene: THREE.Scene) {
  const opt = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  soft = buildStreets(scene, (x, z, w, d, rot = 0, guard) => { addWall(x, z, w, d, rot).guard = guard; }, addPost, mesh);
  // Tuproq yo'l va maydonchalar
  const photo = NAT.tuproq, soilTone = (c: CanvasRenderingContext2D, w: number, h: number) => { c.fillStyle = '#a8906c'; c.fillRect(0, 0, w, h); const q = rng(9); for (let i = 0; i < 60; i++) { const x = q() * w, y = q() * h, R = w * (0.04 + q() * 0.14), g = c.createRadialGradient(x, y, 0, x, y, R), k = q() < 0.5 ? '120,96,62' : '226,206,168'; g.addColorStop(0, `rgba(${k},.2)`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; for (const a of [0, -w, w]) for (const b of [0, -h, h]) { c.save(); c.translate(a, b); c.fillRect(x - R, y - R, R * 2, R * 2); c.restore(); } } for (let i = 0; i < 2500; i++) { const v = q(), s = w / 1024; c.fillStyle = v < 0.42 ? '#97805a88' : v < 0.85 ? '#bca67f88' : '#83704f99'; c.fillRect(q() * w, q() * h, (1 + q() * 4) * s, (1 + q() * 4) * s); } c.save(); c.globalCompositeOperation = 'hard-light'; const k = Math.min(w, h) / 2; for (let y = 0; y < h; y += k) for (let x = 0; x < w; x += k) c.drawImage(photo, x, y, k, k); c.restore(); };
  const dirt = canvasTex(1024, 1024, c => soilTone(c, 1024, 1024)), dm = gritty(new THREE.MeshLambertMaterial({ map: dirt, ...opt }), 'dirt', 0.5);
  // Dala yo'li: ikki g'ildirak izi, o'rtasida o't, chetlari notekis
  const track = canvasTex(1024, 1024, c => {
    soilTone(c, 1024, 1024); c.scale(4, 4); const q = rng(19); for (const x of [78, 178]) { const g = c.createLinearGradient(x - 24, 0, x + 24, 0); g.addColorStop(0, '#7d653f00'); g.addColorStop(0.5, '#7d653f8c'); g.addColorStop(1, '#7d653f00'); c.fillStyle = g; c.fillRect(x - 24, 0, 48, 256); }
    for (let i = 0; i < 90; i++) { const x = 128 + (q() + q() - 1) * 12, y = q() * 256, R = 6 + q() * 12; for (const o of [0, -256, 256]) { const g = c.createRadialGradient(x, y + o, 0, x, y + o, R); g.addColorStop(0, 'rgba(86,92,44,.34)'); g.addColorStop(1, 'rgba(86,92,44,0)'); c.fillStyle = g; c.fillRect(x - R, y + o - R, R * 2, R * 2); } }
    for (let i = 0; i < 5200; i++) { const d = i / 5200, k = q(); c.strokeStyle = k < 0.16 ? `hsl(${46 + q() * 10} 34% ${44 + q() * 16}%)` : `hsl(${66 + q() * 18} ${20 + q() * 12}% ${20 + d * 14 + q() * 9}%)`; c.lineWidth = 0.28 + q() * 0.34; const x = 128 + (q() + q() + q() - 1.5) * 22 * (0.8 + 0.3 * Math.sin(i * 0.013)), y = q() * 256, h = 2 + q() * 4.4, l = (q() - 0.5) * 4; for (const o of [0, 256]) { c.beginPath(); c.moveTo(x, y + o); c.quadraticCurveTo(x + l * 0.2, y + o - h * 0.6, x + l, y + o - h); c.stroke(); } }
    c.globalCompositeOperation = 'destination-out'; for (let y = 0; y < 256; y++) for (const e of [0, 1]) { const w = 13 + Math.sin(y / 256 * 6.283 * 2 + e * 2) * 6 + Math.sin(y / 256 * 6.283 * 9 + e) * 2 + q() * 5; c.fillStyle = '#000'; c.fillRect(e ? 256 - w : 0, y, w, 1); for (let k = 0; k < 14; k++) { c.fillStyle = `rgba(0,0,0,${q()})`; const X = w + q() * q() * 13; c.fillRect(e ? 255 - X : X, y + q(), 0.4 + q() * 1.1, 0.4 + q()); } }
  }), tm = gritty(new THREE.MeshLambertMaterial({ map: track, transparent: true, depthWrite: false, vertexColors: true, ...opt }), 'dirt', 0.5);
  /** Yo'l uchi boshqa yo'lga yoki maydonchaga ulanmagan bo'lsa, o'tga asta singib tugaydi */
  const joined = (p: [number, number], q: [number, number], own: [number, number][]) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]), x = p[0] + (p[0] - q[0]) / d * 1.5, z = p[1] + (p[1] - q[1]) / d * 1.5; return onRoad(x, z, 2) || onWalk(x, z, 1) || onBridge(x, z, 2) || inFab(x, z, 3) || TRACKS.some(t => t.pts !== own && gapTo(t.pts, x, z) < t.half + 1.5) || PADS.some(([a, b, c, e]) => x > a - 1 && x < c + 1 && z > b - 1 && z < e + 1); };
  const lane = (pts: [number, number][], half: number) => { const L: [number, number][] = []; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let k = i > 1 ? 1 : 0; k <= n; k++) L.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } const m = strip(scene, L, half + 0.35, 0.05, tm, 7), n = L.length, a = new Float32Array(n * 8).fill(1); m.renderOrder = 1; if (!joined(L[0], L[1], pts)) a[3] = a[7] = 0; if (!joined(L[n - 1], L[n - 2], pts)) a[n * 8 - 5] = a[n * 8 - 1] = 0; m.geometry.setAttribute('color', new THREE.BufferAttribute(a, 4)); };
for (const t of TRACKS) lane(t.pts, t.half);
  earth = dm;
  const pad = (x: number, z: number, w: number, h: number) => { const g = new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 7, u.getY(i) * h / 7); const m = new THREE.Mesh(g, dm); m.position.set(x, 0.045, z); m.receiveShadow = true; scene.add(m); };
  // Maydoncha chetlari o'tga notekis singib ketadi
  const hem = canvasTex(256, 1024, c => { soilTone(c, 256, 1024); const q = rng(23); c.globalCompositeOperation = 'destination-out'; for (let y = 0; y < 1024; y += 2) { const w = 88 + Math.sin(y / 1024 * 6.283 * 3) * 34 + Math.sin(y / 1024 * 6.283 * 8 + 1) * 20 + q() * 18; c.fillStyle = '#000'; c.fillRect(w + 46, y, 256, 2); for (let k = 0; k < 26; k++) { c.fillStyle = `rgba(0,0,0,${0.3 + q() * 0.7})`; const g = q(); c.fillRect(w - 20 + g * 70, y + q() * 2, 1 + g * 4, 1 + q() * 2.5); } } }), hm = gritty(new THREE.MeshLambertMaterial({ map: hug(hem), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 'dirt', 0.5);
  for (const [a, b, c, d] of PADS) { const e = 1.7, side = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number) => { const L = Math.hypot(x1 - x0, z1 - z0) / 7, g = new THREE.BufferGeometry(), y = 0.04; g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y, z0, x1, y, z1, x1 + nx * e, y, z1 + nz * e, x0 + nx * e, y, z0 + nz * e], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, L, 1, L, 1, 0], 2)); const up = (x1 - x0) * nz - (z1 - z0) * nx > 0; g.setIndex(up ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]); const m = new THREE.Mesh(g, hm); m.receiveShadow = true; m.renderOrder = 1; scene.add(m); }; side(a, b, c, b, 0, -1); side(a, d, c, d, 0, 1); side(a, b, a, d, -1, 0); side(c, b, c, d, 1, 0); }
  for (const [a, b, c, d] of PADS) pad((a + c) / 2, (b + d) / 2, c - a, d - b);
}

function water(scene: THREE.Scene) {
  const pts = Array.from({ length: 115 }, (_, i): [number, number] => { const z = -800 + i * 14; return [riverX(z), z]; });
  const o = strip(scene, pts, 11.5, -1.5, waterMaterial(23, 1.6), 1); metres(o.geometry, 23, 1); o.receiveShadow = false; o.renderOrder = 1;
}

/* ---------- Binolar ---------- */
export const SHELTER = BARN;

function village(scene: THREE.Scene) {
  const b = still, P = Math.PI;
  /** solid: true — devor o'lchami modelning o'zidan olinadi */
  const put = (name: string, x: number, z: number, rot = 0, solid = true, m = model(name)) => {
    b.add(m, x, name === 'tunnel_portal' || onRoad(x, z) ? 0 : mesh(x, z), z, rot); if (!solid) return;
    let x0 = 9e9, x1 = -9e9, z0 = 9e9, z1 = -9e9;
    for (const { geo } of m) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.15 && p.getY(i) < 2.2) { x0 = Math.min(x0, p.getX(i)); x1 = Math.max(x1, p.getX(i)); z0 = Math.min(z0, p.getZ(i)); z1 = Math.max(z1, p.getZ(i)); } }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, c = Math.cos(rot), s = Math.sin(rot); addWall(x + cx * c + cz * s, z - cx * s + cz * c, (x1 - x0) / 2, (z1 - z0) / 2, rot);
  };
  // Hovli
  buildBarn(scene, addWall);
  put('farmhouse_with_veranda', -48, -66, 0, true, cut(model('farmhouse_with_veranda'), (x, _y, z) => Math.abs(x) < 9.7 && Math.abs(z) < 7.6));
  put('barn', -86, -95, P / 2); yard = buildFarmyard(scene, addWall, addPost, earth); garage = buildGarages(scene, (x, z, w, d) => addWall(x, z, w, d)); put('rural_water_tower', -14, -56);
  // Qishloq
  const homes: [string, number, number, number][] = [
    ['small_farmhouse', 15 + WIDER, -62, -P / 2], ['small_farmhouse_blue', 15 + WIDER, -82, -P / 2], ['small_farmhouse', -15 - WIDER, -92, P / 2], ['small_farmhouse_blue', 15 + WIDER, -102, -P / 2], ['small_farmhouse', -15 - WIDER, -114, P / 2],
    ['small_farmhouse_blue', -15 - WIDER, 58, P / 2], ['small_farmhouse', 15 + WIDER, 62, -P / 2], ['small_farmhouse_blue', 15 + WIDER, 82, -P / 2], ['small_farmhouse', -15 - WIDER, 78, P / 2], ['small_farmhouse', -15 - WIDER, 98, P / 2],
  ];
  // Yangi qishloqlar: g'arbda Bog'iston, daryo ortida Daryobod
  for (const [i, z] of [-122, -104, -60, -44].entries()) homes.push([i % 2 ? 'small_farmhouse' : 'small_farmhouse_blue', -265 - WIDER, z, P / 2], [i % 2 ? 'small_farmhouse_blue' : 'small_farmhouse', -235 + WIDER, z - 5, -P / 2]);
  for (const [i, z] of [28, 46, 64, 82, 98].entries()) homes.push([i % 2 ? 'small_farmhouse' : 'small_farmhouse_blue', 275 + WIDER, z, -P / 2]);
  buildHomes(scene, homes.map(([, x, z, r]) => [x, z, r]), (x, z) => mesh(x, z), addWall); for (const [, x, z] of homes) HOMES.push([x, z]);
  for (const [x, z, r] of [[273 + WIDER, 14, -P / 2], [-264 - WIDER, -20, P / 2]]) { const s = plate("DO'KON", 3.5, 0.84, '#a8261c'); s.position.set(x + Math.sin(r) * 3.24, mesh(x, z) + 3.75, z + Math.cos(r) * 3.24); s.rotation.y = r; scene.add(s); }
  { const s = plate('MAKTAB', 3.24, 0.5, '#14508c'); s.position.set(-270 - WIDER + 3.655, mesh(-270 - WIDER, -82) + 3.05, -82); s.rotation.y = P / 2; scene.add(s); }
  put('rural_school', -270 - WIDER, -82, P / 2); put('roadside_shop', 273 + WIDER, 14, -P / 2); put('roadside_shop', -264 - WIDER, -20, P / 2); put('rural_water_tower', -276, -112); put('rural_water_tower', 290, 60);
  { // Issiqxona plyonkasi yarim shaffof: ichidagi ko'chatlar ko'rinib turadi
    const film = new THREE.MeshPhongMaterial({ color: 0xdfeee9, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, shininess: 70, specular: 0x8a9296 }); film.onBeforeCompile = (s, r) => wire(s as never, r); film.customProgramCacheKey = () => 'plyonka';
    const glass = model('greenhouse').map(q => q.mat.name === 'lona' ? { ...q, mat: film } : q); for (const z of [66, 78]) put('greenhouse', -38, z, P / 2, true, glass); }
   put('windmill_water_pump', 72, -72, 0, true, cut(model('windmill_water_pump'), (x, y, z, m) => m !== 'liso' || x < 3.5 || x > 4.4 || z < 0 || z > 2.4 || (z > 2.1 && y < 0.6)));   // modeldagi qimirlamaydigan sigir olib tashlanadi
  for (const [x, z, a] of [[118, 300, -2.3], [-168, -272, 0.8], [-300, 120, 1.9], [320, -140, -1.2]]) put('mountain_cabin', x, z, a); put('stone_shelter', -330, -60, 1.2); put('stone_shelter', 60, 340, 2.6);
  // Janubiy baza: yoqilg'i shoxobchasi, siloslar, suv minorasi, issiqxonalar
  for (const s of STATIONS) NOZZLES.push(...buildStation(scene, s, addWall, addPost));
   // shiypon tagiga kirsa bo'ladi: faqat sisterna, nasos va ustunlar to'siq put('grain_silos_pair', 124, 80); put('water_tank_tower', 134, 96); put('greenhouse', 110, 74); put('weathered_barn', 40, 74, 0);
  // Sharqiy baza: quyosh stansiyasi; asalarichilik, suv tegirmoni, baliq hovuzi
  put('rural_solar_power_plant', 208, -104); for (const [x, z, a] of HIVES) put('apiary_beehives', x, z, a, true, apiary()); put('water_wheel_mill', riverX(26) - 17, 26, P); put('weathered_barn', -234, -8 - 14, P / 2);
  for (const [x, z, a] of [[-310, 40, 0.4], [36, 300, 1.2], [330, 40, 2.2]]) { put('pond_with_pier', x, z, a, false); addPost(x, z, 6); }
  // Bozor
  put('grain_warehouse', MARKET.x, MARKET.z - 19, 0, true, cut(model('grain_warehouse'), x => x < 10.42)); buildMarket(scene, MARKET.x, MARKET.z, addWall); put('grain_silos_pair', 168.5, -34, 0.3); put('small_farmhouse', 212, 15 + WIDER); put('small_farmhouse_blue', 176, 15 + WIDER);
  const WIDE = (ROAD + 1.1) / 5.1, broad = model('concrete_bridge').map(q => ({ ...q, geo: q.geo.clone().scale(WIDE, 1, 1) }));   // ko'prik ham yo'lga mos keng
  for (const r of ROADS) if (r.ew) { const x = riverX(r.at); b.add(broad, x, 0, r.at, P / 2); for (const s of [-1, 1]) addWall(x, r.at + s * 5.1 * WIDE, 16, 0.3).guard = 'rail'; }
  b.add(model('wooden_bridge'), BRIDGE.x, 0.1, BRIDGE.z, P / 2); for (const s of [-1, 1]) addWall(BRIDGE.x, BRIDGE.z + s * 4, 12.4, 0.2).guard = 'rail';
  const portal = model('tunnel_portal').map(q => ({ ...q, geo: q.geo.clone().scale(1.42, 1.12, 1) }));
  for (const [x, z, r] of [[0, 2 - END, 0], [0, END - 2, P], [2 - END, 0, P / 2], [END - 2, 0, -P / 2]]) { b.add(portal, x, 0, z, r); const u = Math.sign(x) * 2.6, v = Math.sign(z) * 2.6; still.add([box(x ? 0.2 : 15.6, 8, x ? 15.6 : 0.2, 0x050607, 0, 3.8, 0)], x + u, 0, z + v, 0, 1, false); }
  { const q = rng(41); for (let z = -300; z < 300; z += 5) for (const s of [-1, 1]) if (q() < 0.55 && roadGap(riverX(z), z) > 18 && !onBridge(riverX(z), z, 8) && Math.abs(z + 150) > 12) for (let k = 0; k < 3; k++) { const Z = z + q() * 3, X = riverX(Z) + s * (10.6 + q() * 1.6); b.add(REEDS ??= reedClump(), X, mesh(X, Z) - 0.1, Z, q() * 6, 0.85 + q() * 0.6, false); } }
  // Simyog'ochlar va dala orqasidagi simto'rlar
  for (const p of model('wooden_utility_pole')) seeThrough(p.mat);
  const pole = (x: number, z: number, rot: number) => { put('wooden_utility_pole', x, z, rot, false); addPost(x, z, 0.16); };
  for (const v of POLES_EW) pole(v, SIDE, P / 2); for (const v of POLES_NS) pole(-SIDE, v, 0);
  FIELDS.forEach(f => { const z = wireAt(f); if (z === null) return; for (let x = f.x + 3; x < f.x + f.w; x += 6) put('wire_fence', x, z, 0, false); addWall(f.x + f.w / 2, z, f.w / 2 + 1, 0.12); });
}
/** Asalarizorlar: joyi va burilishi */
const HIVES: [number, number, number][] = [[-38, 124, 0], [112, -132, 0.4]];
const HOMES: [number, number][] = [];
/** Zapravka kolonkalari: shlang shu yerdan tortiladi */
export const NOZZLES: [number, number][] = [];
let garage: ReturnType<typeof buildGarages>, yard: ReturnType<typeof buildFarmyard>;

function stones(scene: THREE.Scene) {
  const r = rng(11);
  const scatter = (name: string, n: number, from: number, to: number, s0: number, s1: number, ymin: number, ymax: number) => {
    const at: THREE.Matrix4[] = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (let k = 0; at.length < n && k < n * 60; k++) {
      const a = r() * 6.283, d = Math.sqrt(from * from + r() * (to * to - from * from)), x = Math.cos(a) * d, z = Math.sin(a) * d, y = mesh(x, z); if (onRoad(x, z, 7) || nearWater(x, z, 3) || inField(x, z, 9) || inPen(x, z, 4) || inFab(x, z, 5) || ekoSite(x, z, 3) || onDirt(x, z, 4) || y < ymin || y > ymax || hitAt(x, z, 4)) continue;
      // Tik yonbag'irda tosh muallaq qolmasligi uchun atrofidagi eng past nuqtaga cho'ktiriladi
      let low = y; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) low = Math.min(low, mesh(x + i * 4, z + j * 4)); if (y - low > 1.7) continue;
      const s = s0 + r() * (s1 - s0); at.push(new THREE.Matrix4().compose(new THREE.Vector3(x, (d > VALLEY ? low : y) - (d > VALLEY ? 0.3 : 0.12) * s, z), q.setFromAxisAngle(up, r() * 7).clone(), new THREE.Vector3(s, s * 0.85, s))); if (d < VALLEY) addPost(x, z, (name === 'rock' ? 0.8 : 1.7) * s);
    }
    for (const { geo, mat } of model(name)) { const m = new THREE.InstancedMesh(geo, mat, at.length); at.forEach((k, i) => m.setMatrixAt(i, k)); m.castShadow = m.receiveShadow = true; scene.add(m); m.computeBoundingSphere(); }
  };
  scatter('rock', 60, 120, 390, 0.5, 1.4, -0.2, 14); scatter('rock_large', 110, 400, 580, 0.8, 2.6, 4, 40);
}

/** Olma daraxti o'z katagining shimoliy yarmida turadi: qatorlar orasi 7, ustunlar orasi 7,5 metr, traktor ikki yo'nalishda ham bemalol o'tadi */
export const appleTree = (k: number, i: number): [number, number] => { const [x, z] = cellPos(k, i); return [x, z - 2.2]; };

/* ---------- Daraxtlar: har biri o'z o'rnida ---------- */
function plantTrees(): Spot[] {
  const out: Spot[] = [], r = rng(77), near = new Map<string, Spot[]>(), C = 8;
  /** gap — boshqa daraxtgacha eng kam masofa */
  const put = (t: Species, x: number, z: number, s: number, gap: number, road = 6.5): boolean => {
    const y = mesh(x, z), i = Math.floor(x / C), j = Math.floor(z / C);
    if (onRoad(x, z, road) || nearWater(x, z, 1.4) || onDirt(x, z, 2.5) || inField(x, z, t === 'buta' ? 6.6 : 8) || inPen(x, z, 3) || inFab(x, z, 5) || ekoSite(x, z, t === 'buta' ? 2 : 4) || y < -0.75 || hitAt(x, z, t === 'buta' ? 1.4 : t === 'chinor' ? 3.4 : 2.2)) return false;
    if (Math.hypot(x - STORAGE.x, z - STORAGE.z) < 19 || Math.hypot(x - MARKET.x, z - MARKET.z) < 21) return false;
    const R = Math.ceil(gap / C); for (let a = i - R; a <= i + R; a++) for (let b = j - R; b <= j + R; b++) for (const o of near.get(`${a},${b}`) ?? []) if (Math.hypot(o.x - x, o.z - z) < (o.t === 'buta' ? Math.min(gap, 2.2) : gap)) return false;
    const o = { t, x, y: y - 0.06, z, s }, k = `${i},${j}`, l = near.get(k); if (l) l.push(o); else near.set(k, [o]); out.push(o); return true;
  };
  const j = (v: number) => (r() - 0.5) * 2 * v;
  // 1. Terak ihotalari: katta dalalar atrofida, joy bor tomonlarda
  for (const f of FIELDS) { if (f.crop) continue; const row = (x0: number, z0: number, x1: number, z1: number, t: Species) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 4.3); for (let i = 0; i <= n; i++) put(t, x0 + (x1 - x0) * i / n + j(0.35), z0 + (z1 - z0) * i / n + j(0.35), 0.86 + r() * 0.26, 3); }; const q = 11.2; row(f.x, f.z - q, f.x + f.w, f.z - q, 'terak'); row(f.x, f.z + f.h + q, f.x + f.w, f.z + f.h + q, 'terak'); if (f.lone) { row(f.x - q, f.z, f.x - q, f.z + f.h, 'terak'); row(f.x + f.w + q, f.z, f.x + f.w + q, f.z + f.h, 'terak'); } }
  for (let x = -94; x <= -22; x += 4.2) put('terak', x + j(0.3), -86 + j(0.4), 0.88 + r() * 0.24, 3);
  // 2. Kanal bo'ylab ikki qator tol va terak, yo'llar bo'yida soyali daraxtlar
  for (const l of CANALS) for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; for (let d = 6; d < L - 4; d += 6.2) for (const s of [-1, 1]) { const x = a[0] + (b[0] - a[0]) * d / L + nx * s * 8.2, z = a[1] + (b[1] - a[1]) * d / L + nz * s * 8.2; put(Math.floor(d / 6.2) % 5 === 2 ? 'tol' : 'terak', x + j(0.5), z + j(0.5), 0.82 + r() * 0.28, 4.2, 5); } }
  for (const q of ROADS) for (let v = q.a + 14; v < q.b - 12; v += 8.5) for (const s of [-1, 1]) { const main = q.at === 0, far = Math.abs(v) > 108; if (main && !far) continue; const t: Species = main || Math.floor(v / 8.5) % 3 ? 'terak' : 'chinor'; put(t, (q.ew ? v : q.at + s * (11.5 + WIDER)) + j(0.4), (q.ew ? q.at + s * (11.5 + WIDER) : v) + j(0.4), 0.82 + r() * 0.28, t === 'terak' ? 6 : 8, 4.5); }
  // 3. Majnuntollar daryo bo'yida
  for (let z = -385; z < 385; z += 10) for (const s of [-1, 1]) { if (roadGap(riverX(z), z) < 22 || r() < 0.2) continue; const q = z + j(4); put('tol', riverX(q) + s * (14.5 + r() * 3), q, 0.8 + r() * 0.35, 8); }
  for (let z = -385; z < 385; z += 4) for (const s of [-1, 1]) if (r() < 0.5) put('buta', riverX(z) + s * (12.8 + r() * 5), z + j(2), 0.7 + r() * 0.6, 2.4);
  // 4. Olma bog'i: qator-qator, orasidan traktor o'tadi. Pastroqda o'rikzor
  const k = FIELDS.findIndex(f => f.crop === 'olma'); for (let i = 0; i < Math.round(FIELDS[k].w * FIELDS[k].h / FIELDS[k].cw! / FIELDS[k].ch!); i++) { const [x, z] = appleTree(k, i); out.push({ t: 'orik', x, y: mesh(x, z) - 0.05, z, s: 1.18 }); }
  for (const [x0, z0, x1, z1] of [[-52, 94, -26, 118], [-48, 172, -14, 216], [106, 134, 130, 168], [182, -214, 246, -150], [-202, 102, -177, 128], [-161, 102, -137, 128], [-206, -138, -152, -96], [270, 128, 318, 200], [-318, -40, -274, 20], [100, -128, 134, -88]]) for (let x = x0; x <= x1; x += 6.2) for (let z = z0; z <= z1; z += 6.2) put('orik', x + j(0.25), z + j(0.25), 0.86 + r() * 0.26, 4);
  // 5. Hovli va uylar yonidagi soya daraxtlari
  for (const [x, z, s] of [[-32, -58, 1.12], [-62, -78, 1], [-33, -76, 1.05], [-104, -58, 1.1], [-88, -14, 1], [-20, -72, 0.95], [160, -24, 1.05], [214, -26, 1.1], [205, 30, 1]]) put('chinor', x, z, s, 6);
  for (const [x, z] of HOMES) { const o = Math.abs(x) < 40 ? Math.sign(x) : 0, q = o ? 0 : Math.sign(z); put('chinor', x + o * 9 + j(1), z + q * 9 + (r() < 0.5 ? 5 : -5), 0.75 + r() * 0.2, 6); for (let k = 0; k < 3; k++) put('orik', x + o * (6.5 + r() * 7) + j(3), z + q * 8 + j(7), 0.8 + r() * 0.25, 4.5); for (let k = 0; k < 4; k++) put('buta', x + o * 4.4 + j(4.6), z + j(4.8), 0.55 + r() * 0.35, 1.5, 3); }
  // 6. O'tloqdagi to'dalar: markazda katta daraxt, chetida mayda va buta
  for (const [gx, gz, R] of [[104, 92, 26], [62, 128, 24], [-58, 132, 28], [-130, -72, 26], [-64, -140, 28], [64, -124, 26], [112, -104, 22], [196, 84, 22], [192, -92, 24], [28, 176, 22], [-24, -182, 20], [108, 168, 24], [-120, 158, 24], [-196, -118, 16], [-300, 210, 30], [-330, -130, 30], [-290, -210, 26], [-210, -290, 30], [-90, -300, 32], [70, -310, 32], [190, -300, 28], [310, -210, 30], [350, -40, 28], [330, 130, 30], [300, 240, 30], [200, 310, 30], [90, 290, 30], [-60, 300, 32], [-180, 290, 30], [-360, 20, 26], [-150, 330, 26], [150, -360, 26], [225, 190, 20], [-226, 60, 12], [-228, 110, 10], [40, -110, 20]]) {
    for (let k = 0; k < 60; k++) { const a = r() * 6.283, d = R * Math.sqrt(r()), e = d / R; put('chinor', gx + Math.cos(a) * d, gz + Math.sin(a) * d * 0.8, (1.12 - e * 0.35) * (0.88 + r() * 0.24), 6.2 - e * 1.2); }
    for (let k = 0; k < 26; k++) { const a = r() * 6.283, d = R * (0.75 + r() * 0.5); put('buta', gx + Math.cos(a) * d, gz + Math.sin(a) * d * 0.8, 0.7 + r() * 0.8, 2.6); }
  }
  // 7. Yolg'iz daraxtlar
  for (let k = 0; k < 90; k++) { const a = r() * 6.283, d = 70 + r() * 310; put('chinor', Math.cos(a) * d, Math.sin(a) * d, 0.9 + r() * 0.35, 17); }
  // 8. Tog' yonbag'ri: pastda aralash, yuqorida archa, o'rmon chegarasida siyraklashadi
  for (let k = 0; k < 42000 && out.length < 6400; k++) {
    const a = r() * 6.283, d = VALLEY - 26 + Math.pow(r(), 0.8) * 175, x = Math.cos(a) * d, z = Math.sin(a) * d, y = mesh(x, z); if (y < 0.4 || y > 74) continue;
    const e = 3, steep = Math.hypot(mesh(x + e, z) - mesh(x - e, z), mesh(x, z + e) - mesh(x, z - e)) / (2 * e); if (steep > 1.15) continue;
    const dense = noise(x / 34 + 5, z / 34) * 0.75 + noise(x / 11, z / 11 + 3) * 0.25, limit = 0.36 + smooth(34, 74, y) * 0.42 + smooth(0.7, 1.15, steep) * 0.2; if (dense < limit) continue;
    if (y < 9 && r() < 0.4) put('chinor', x, z, 0.75 + r() * 0.35, 5.5); else put('archa', x, z, (0.72 + r() * 0.5) * (1 - smooth(40, 78, y) * 0.45), 3.6);
  }
  for (const [x, z, a] of HIVES) for (const [u, v, q] of HIVE_BUSH) { const X = x + u * Math.cos(a) + v * Math.sin(a), Z = z - u * Math.sin(a) + v * Math.cos(a); out.push({ t: 'buta', x: X, y: mesh(X, Z) - 0.06, z: Z, s: 0.5 + q * 0.5 }); }
  // 9. Otxona bilan garaj orasidagi kichik bog'
  for (const [x, z, s] of [[-83.4, -23.5, 1.05], [-84.6, -30, 0.95], [-83.2, -36.5, 1.1], [-69, -12.4, 1], [-62.5, -13.6, 0.9]]) put('orik', x, z, s, 4); for (const [x, z] of [[-81.2, -20.4], [-81, -33.2], [-65.6, -11.4], [-59.6, -12.2]]) put('buta', x, z, 0.8, 2);
  for (const o of out) if (TRUNK[o.t] && Math.hypot(o.x, o.z) < VALLEY + 4) addPost(o.x, o.z, TRUNK[o.t] * o.s);
  return out;
}

export function buildWorld(scene: THREE.Scene) {
  terrain(scene); roads(scene); water(scene); village(scene); const irrigation = buildIrrigation(scene, addWall, addPost); stones(scene); const fab = new Fabrika(scene, addWall); gather(scene);
  return { fab, irrigation, garage, yard, spots: plantTrees() };
}
