// Suv yo'llari: daryodagi to'g'on, bosh kanal, lotoklar, nasoslar, hovuz va dalalardagi sug'orish mashinalari.
import * as THREE from 'three';
import { FIELDS, isYard, riverX } from './config';
import { board } from './garage';
import { levee } from './relief';
import { metres, waterMaterial } from './water';
import { CANALS, DAM_Z, FLUMES, POND, PUMPS, gapTo, wireAt, type P2 } from './map';
import { box, group, model, solid, still, type Model, type Part, stack } from './models';

const GREY = 0xb9bab2, DARK = 0x8f918a, STEEL = 0x3a6f9c, RED = 0xc93326;
const one = (p: Part[]): Model => [{ geo: stack(p.map(q => q.geo)), mat: p[0].mat, name: 'plain' }];
const cyl = (r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0, n = 12) => solid(new THREE.CylinderGeometry(r, r, h, n).rotateX(rx).rotateZ(rz), c, x, y, z);
/** Burchaklari yumaloqlangan yo'l */
function smooth(line: P2[], R: number): P2[] {
  const out: P2[] = [line[0]]; for (let i = 1; i < line.length - 1; i++) { const [a, b, c] = [line[i - 1], line[i], line[i + 1]], u = Math.hypot(b[0] - a[0], b[1] - a[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]), p: P2 = [b[0] + (a[0] - b[0]) / u * R, b[1] + (a[1] - b[1]) / u * R], q: P2 = [b[0] + (c[0] - b[0]) / v * R, b[1] + (c[1] - b[1]) / v * R]; for (let k = 0; k <= 6; k++) { const t = k / 6; out.push([(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * b[0] + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * b[1] + t * t * q[1]]); } }
  out.push(line[line.length - 1]); return out;
}
/** Uzun bo'laklarni teng qismlarga bo'ladi: har bo'lak o'z hududida chiziladi */
const chop = (l: P2[], step: number): P2[] => l.flatMap((q, i) => { if (!i) return [q]; const p = l[i - 1], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); return Array.from({ length: n }, (_, k): P2 => [p[0] + (q[0] - p[0]) * (k + 1) / n, p[1] + (q[1] - p[1]) * (k + 1) / n]); });
type Cut = [number, number, number];   // yon masofa, balandlik, rang
/** Kesimni yo'l bo'ylab tortadi */
function sweep(line: P2[], cut: Cut[], closed = false): THREE.BufferGeometry {
  const n = line.length, pos: number[] = [], col: number[] = [], c = new THREE.Color(), at = line.map((p, i) => { const a = line[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = line[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], d1 = [p[0] - a[0], p[1] - a[1]], d2 = [b[0] - p[0], b[1] - p[1]], L1 = Math.hypot(d1[0], d1[1]) || 1, L2 = Math.hypot(d2[0], d2[1]) || 1, x = d1[0] / L1 + d2[0] / L2, z = d1[1] / L1 + d2[1] / L2, L = Math.hypot(x, z) || 1, k = closed ? 1 / Math.max(0.5, Math.sqrt((1 + (d1[0] * d2[0] + d1[1] * d2[1]) / L1 / L2) / 2)) : 1; return [p[0], p[1], z / L * k, -x / L * k]; });
  for (let i = 0; i < (closed ? n : n - 1); i++) { const A = at[i], B = at[(i + 1) % n]; for (let k = 1; k < cut.length; k++) { const [u, y, h] = cut[k - 1], [v, w] = cut[k], P = (o: number[], s: number, t: number) => [o[0] + o[2] * s, t, o[1] + o[3] * s]; c.set(h).multiplyScalar(0.96 + (i * 7 % 5) * 0.02); for (const q of [P(A, u, y), P(B, u, y), P(A, v, w), P(A, v, w), P(B, u, y), P(B, v, w)]) { pos.push(...q); col.push(c.r, c.g, c.b); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
}
function sheet(line: P2[], w: number, y: number): THREE.BufferGeometry { const pos: number[] = [], uv: number[] = [], ix: number[] = []; let L = 0; line.forEach(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / d, nz = -(b[0] - a[0]) / d; if (i) L += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]); pos.push(x + nx * w, y, z + nz * w, x - nx * w, y, z - nz * w); uv.push(0, L, w * 2, L); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }

const BANK: Cut[] = [[5.2, -0.12, 0x64843f], [3.7, 1.02, 0xb79c6e], [2.8, 1.04, GREY], [1.5, 0.12, DARK], [-1.5, 0.12, GREY], [-2.8, 1.04, 0xb79c6e], [-3.7, 1.02, 0x64843f], [-5.2, -0.12, 0]];
const LOTOK: Cut[] = [[0.62, 1.32, GREY], [0.58, 0.98, GREY], [0.34, 0.72, 0xa9aaa2], [-0.34, 0.72, GREY], [-0.58, 0.98, GREY], [-0.62, 1.32, 0xd0d1c9], [-0.5, 1.32, DARK], [-0.46, 1.02, DARK], [-0.26, 0.82, DARK], [0.26, 0.82, DARK], [0.46, 1.02, DARK], [0.5, 1.32, 0xd0d1c9], [0.62, 1.32, 0]];

/** Dalaga suv otadigan joylar: x, y, z, yo'nalish, yoyilishi, otish uzoqligi */
export interface Jet { x: number; y: number; z: number; a: number; wide: number; far: number; /** Buralish markazi: suv yo'lga emas, faqat dalaga tushishi uchun ichkariga surilgan */ mid?: number }
/** out — dala chetigacha masofa, sign — chet qaysi tomonda. Chetga kam, o'rtaga ko'proq buraladi */
const aim = (out: number, far: number, sign: number, inner: number) => { const o = Math.asin(Math.min(1, out / far)); return { wide: o + inner, mid: sign * (o - inner) / 2 }; };
/** Tomorqa purkagichi suvni yerning o'rtasidan sal nariga otadi */
const YARD_FAR = 16.6;
/** Har bir yerning sug'orish nuqtalari: tomorqada panjara bo'ylab purkagichlar, dalada ikkita katta to'p */
export function jetsOf(k: number): Jet[] {
  const d = FIELDS[k], X = d.x + d.w / 2; if (isYard(k)) return [-1, 1].flatMap(s => [0.18, 0.5, 0.82].map(u => ({ x: d.x + d.w * u, y: 0.4, z: d.z + d.h / 2 + s * (d.h / 2 + 0.85), a: s > 0 ? Math.PI : 0, far: YARD_FAR, ...(u === 0.5 ? { wide: 2 } : aim(d.w * 0.16, YARD_FAR, (u > 0.5 ? 1 : -1) * (s > 0 ? -1 : 1), 1.2)) })));
  const side = d.jet ?? (d.z < 0 ? 'n' : 's'), a = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 }[side], flat = side === 'n' || side === 's', far = (flat ? d.h : d.w) * 0.96, out = (flat ? d.w : d.h) * 0.22, turn = side === 'n' || side === 'e' ? 1 : -1;
  // Simto'r bor tomonda to'p shu to'r yoniga, boshqa joyda dala chetiga suriladi: dala boshida burilayotgan traktorga xalaqit bermaydi
  const w = wireAt(d), tight = w !== null && (w < d.z ? side === 'n' : side === 's') ? 6.4 : -1.1, reach = far + tight;
  return [-1, 1].map(s => (flat ? { x: X + s * d.w * 0.26, y: 1.7, z: side === 'n' ? d.z - 2.2 - tight : d.z + d.h + 2.2 + tight, a, far: reach, ...aim(out * 0.96, reach, s * turn, 0.75 * far / reach) } : { x: side === 'w' ? d.x - 1.1 : d.x + d.w + 1.1, y: 1.7, z: d.z + d.h / 2 + s * d.h * 0.26, a, far, ...aim(out, far, s * turn, 0.75) }));
}
/** Suv yerga qaysi tomondan kiradi: 1 — g'arbdan, 2 — sharqdan, 3 — shimoldan, 4 — janubdan. Tomorqaga eng yaqin lotokdan */
export function flowDir(k: number): number {
  const d = FIELDS[k]; if (d.rig) return 1; if (!isYard(k)) return { n: 3, s: 4, w: 1, e: 2 }[d.jet ?? (d.z < 0 ? 'n' : 's')];
  const z = d.z + d.h / 2, near = (x: number) => Math.min(...FLUMES.map(l => gapTo(l, x, z))); return near(d.x) <= near(d.x + d.w) ? 1 : 2;
}
interface Rig { k: number; o: THREE.Group; wheels: THREE.Object3D[]; x: number; run: number }

export function buildIrrigation(scene: THREE.Scene, wall: (x: number, z: number, w: number, d: number, rot?: number, low?: boolean) => void, post: (x: number, z: number, r: number) => void) {
  const plain = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), bank = levee(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const block = (l: P2[], w: number) => { for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], dx = b[0] - a[0], dz = b[1] - a[1]; wall((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(dx) / 2 + (dx ? 0 : w), Math.abs(dz) / 2 + (dz ? 0 : w)); } };
  const lay = (l: P2[], cut: Cut[], step: number, m: THREE.Material = plain) => { for (let i = 0; i < l.length - 1; i += step) { const part = l.slice(i, i + step + 1); if (part.length > 1) still.put(sweep(part, cut), m, part[0][0], part[0][1], false); } };
  const water: [THREE.BufferGeometry, THREE.Material][] = [], wide = waterMaterial(4.7, 1.1), thin = waterMaterial(0.86, 1.5, 0.97), calm = waterMaterial(0, 0.12);

  /* Bosh kanal */
  for (const c of CANALS) { const l = chop(smooth(c, 9), 14); lay(l, BANK, 6, bank); water.push([sheet(l, 2.35, 0.7), wide]); block(c, 4.4); }
  // Yo'l ostidan o'tish joylari: beton devor, qorong'i quvur, temir panjara
  const head = (x: number, z: number, a: number) => still.add(one([box(6.4, 1.5, 0.5, GREY, 0, 0.62, 0), box(6.8, 0.16, 0.8, 0xcfd0c8, 0, 1.42, 0), cyl(0.62, 0.06, 0x14181b, -0.8, 0.7, 0.27, Math.PI / 2, 0, 18), cyl(0.62, 0.06, 0x14181b, 0.8, 0.7, 0.27, Math.PI / 2, 0, 18), ...[-1, 1].flatMap(s => [box(0.07, 0.9, 0.07, STEEL, s * 3.1, 1.95, 0), box(0.07, 0.9, 0.07, STEEL, s * 1.1, 1.95, 0)]), box(6.3, 0.06, 0.06, STEEL, 0, 2.35, 0), box(6.3, 0.05, 0.05, STEEL, 0, 1.95, 0)]), x, 0, z, a);
  for (const [x, z, a] of [[10.5, DAM_Z, Math.PI / 2], [-10.5, DAM_Z, -Math.PI / 2], [-215, -10.5, Math.PI], [-215, 10.5, 0]]) head(x, z, a);
  // Suv taqsimlagich: ko'k temir darvoza va qizil g'ildirak
  const gate = (w: number): Part[] => [box(0.3, 2.3, 0.4, GREY, -w / 2, 1.15, 0), box(0.3, 2.3, 0.4, GREY, w / 2, 1.15, 0), box(w + 0.5, 0.24, 0.5, 0xcfd0c8, 0, 2.35, 0), box(w - 0.2, 1.1, 0.08, STEEL, 0, 1.15, 0), cyl(0.05, 1.5, 0x9aa5ab, 0, 2.6, 0), solid(new THREE.TorusGeometry(0.34, 0.045, 6, 18).rotateX(Math.PI / 2), RED, 0, 3.05, 0), box(0.62, 0.04, 0.05, RED, 0, 3.05, 0), box(0.05, 0.04, 0.62, RED, 0, 3.05, 0)];
  for (const [x, z, a] of [[96, DAM_Z, 1.571], [-40, DAM_Z, 1.571], [-140, DAM_Z, 1.571], [-215, -80, 0], [-215, 30, 0], [-215, 150, 0]]) still.add(one(gate(3.2)), x, 0, z, a);
  still.add(one([...gate(1.4), box(3.4, 0.5, 1.2, GREY, 2.4, 0.85, 0)]), -211.4, 0, 17, 0);

  /* To'g'on: daryoni to'sib, suvni kanalga buradi */
  { const X = riverX(DAM_Z), p: Part[] = []; for (let i = 0; i <= 5; i++) { const x = -11.5 + i * 4.6; p.push(box(1, 6.2, 5.4, GREY, x, -1.6, 0), box(1.2, 0.2, 5.8, 0xcfd0c8, x, 1.55, 0)); if (i < 5) p.push(box(3.6, 3.4, 0.16, STEEL, x + 2.3, -1.1, -1), cyl(0.06, 2.6, 0x9aa5ab, x + 2.3, 2.1, -1), solid(new THREE.TorusGeometry(0.42, 0.05, 6, 18).rotateX(Math.PI / 2), RED, x + 2.3, 3.2, -1), box(0.8, 0.05, 0.06, RED, x + 2.3, 3.2, -1), box(3.6, 0.25, 1.4, 0xd9f1f7, x + 2.3, -1.75, 1.5)); }
    p.push(box(28, 0.28, 2.6, 0xc9cac2, 0, 1.75, 1)); for (const s of [-1, 1]) { for (let x = -14; x <= 14; x += 2) p.push(box(0.07, 1, 0.07, STEEL, x, 2.35, 1 + s * 1.2)); p.push(box(28, 0.06, 0.06, STEEL, 0, 2.85, 1 + s * 1.2)); }
    p.push(box(3.4, 2.8, 3.2, 0xe4d9bf, 14.5, 3, 1), box(4, 0.2, 3.8, 0xa3462f, 14.5, 4.5, 1), box(0.9, 1.9, 0.08, 0x5d3f26, 14.5, 2.7, 2.64), box(0.9, 0.8, 0.08, 0x6db3c9, 13.4, 3.3, 2.64), box(5, 1.8, 6, GREY, -14.8, 0.1, 0), box(5, 1.8, 6, GREY, 14.8, 0.9, 0)); still.add(one(p), X, 0, DAM_Z - 0.2, 0); wall(X, DAM_Z, 17, 3.2); const s = board("TO'G'ON", 3.4, 0.7); s.position.set(X, 1.1, DAM_Z + 2.75); scene.add(s); }

  /* Lotoklar: har besh metrda beton tirgak, uchlarida quduq */
  const well = (x: number, z: number) => { still.add(one([box(1.9, 1.5, 1.9, GREY, 0, 0.7, 0), box(1.4, 0.05, 1.4, 0x3f93b8, 0, 1.38, 0), box(2.1, 0.14, 0.3, 0xcfd0c8, 0, 1.48, -0.9), box(2.1, 0.14, 0.3, 0xcfd0c8, 0, 1.48, 0.9), box(0.3, 0.14, 2.1, 0xcfd0c8, 0.9, 1.48, 0), box(0.3, 0.14, 2.1, 0xcfd0c8, -0.9, 1.48, 0)]), x, 0, z); wall(x, z, 0.95, 0.95); };
  const leg = one([box(0.34, 0.75, 0.24, DARK, 0, 0.34, 0), box(1.05, 0.2, 0.3, DARK, 0, 0.72, 0)]);
  for (const f of FLUMES) { const l = chop(f, 15); lay(l, LOTOK, 5); water.push([sheet(l, 0.43, 1.12), thin]); for (let i = 1; i < f.length; i++) { const [a, b] = [f[i - 1], f[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 5), rot = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let k = 0; k <= n; k++) still.add(leg, a[0] + (b[0] - a[0]) * k / n, 0, a[1] + (b[1] - a[1]) * k / n, rot, 1, false); well(b[0], b[1]); } well(f[0][0], f[0][1]); block(f, 0.7); }

  /* Nasos stansiyalari */
  for (const u of PUMPS) {
    const s = u.to, p: Part[] = [box(7, 0.2, 6.4, 0xa9aaa2, 0, 0.1, 0), box(4.2, 2.9, 4.6, 0xe4d9bf, s * 1, 1.6, -0.6), box(4.24, 0.8, 4.64, 0x3f7f86, s * 1, 0.55, -0.6), box(1.1, 2.1, 0.08, 0x3a6f9c, s * 1.6, 1.25, 1.74), box(1, 0.8, 0.08, 0x9cc7cf, s * 0.1, 2, 1.74)]; for (const q of [-1, 1]) { const r = box(5, 0.12, 2.9, q < 0 ? 0x2f6f93 : 0x3c86ae); r.geo.rotateX(q * 0.3).translate(s * 1, 3.45, -0.6 + q * 1.35); p.push(r); }
    for (const z of [-1.4, 0.4]) { p.push(cyl(0.42, 1.1, 0x2b72b8, s * 4.1, 0.75, z, 0, Math.PI / 2), cyl(0.3, 0.8, 0x4a5158, s * 4.1, 0.75, z + 0.0, Math.PI / 2)); const pipe = cyl(0.24, 9, 0x5f7f92, 0, 0, 0, 0, Math.PI / 2); pipe.geo.rotateZ(s * -0.24 * -1).translate(s * 8.3, -0.2, z); p.push(pipe); } p.push(cyl(0.26, 2.4, 0x5f7f92, -s * 2.2, 1.1, 0, 0, Math.PI / 2), cyl(0.09, 2.6, 0x59646c, s * -2.6, 1.4, 2.4), box(0.5, 0.7, 0.3, 0xd9dcd6, s * -2.6, 1.6, 2.4), box(0.16, 0.2, 0.04, 0x43a04a, s * -2.6, 1.7, 2.57));
    still.add(one(p), u.x, 0, u.z); wall(u.x + s * 1, u.z - 0.6, 2.2, 2.4); wall(u.x + s * 4.2, u.z - 0.5, 0.8, 1.5); wall(u.x + s * 6.6, u.z - 0.5, 1.9, 1.2); const b = board('NASOS', 2.6, 0.6); b.position.set(u.x + s * 1, 2.75, u.z + 1.78); scene.add(b);
  }

  /* Hovuz: kanal oxiridagi suv zaxirasi */
  { const { x, z, w, d } = POND, ring: P2[] = []; for (const [sx, sz, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 5; i++) { const t = (a + i / 5) * Math.PI / 2; ring.push([x + sx * (w - 5) + Math.cos(t) * 5, z + sz * (d - 5) + Math.sin(t) * 5]); }
    still.put(sweep(ring, [[3.6, -0.1, 0x64843f], [1.2, 1.5, 0xb79c6e], [-0.4, 1.52, GREY], [-2.4, 0.2, GREY], [-2.9, 0.1, 0]], true), bank, x, z, false);
    const g = new THREE.PlaneGeometry(w * 2 - 0.6, d * 2 - 0.6).rotateX(-Math.PI / 2).translate(x, 0.98, z); water.push([metres(g, w * 2, d * 2), calm]); wall(x, z, w + 2.6, d + 2.6); // Yog'och ko'prikcha: qirg'oqdan boshlanib suv ustiga chiqadi
    still.add(one([...Array.from({ length: 21 }, (_, i) => box(1.7, 0.07, 0.36, [0xa5733f, 0x98683a, 0xb07d47][i * 7 % 3], 0, 1.63, -4 + i * 0.4)), ...[-1, 1].flatMap(s => [box(0.12, 0.16, 8.3, 0x7a5230, s * 0.62, 1.52, 0), ...[-3.9, -1.2, 1.5].map(q => box(0.16, 2.1, 0.16, 0x6d4829, s * 0.9, 0.95, q)), box(0.18, 0.05, 0.18, 0x8f979c, s * 0.9, 2.02, -3.9)]), box(1.7, 0.1, 0.1, 0x7a5230, 0, 0.75, -3.9)]), x + w - 2.6, 0, z, -Math.PI / 2); }
  for (const [g, m] of water) { const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; o.renderOrder = 1; scene.add(o); }

  /* Dala chetidagi suv to'plari va tomorqa purkagichlari */
  const gun = one([...[0, 2.09, 4.18].map(a => { const l = box(0.06, 1.5, 0.06, 0x8b959c); l.geo.rotateZ(0.42).rotateY(a).translate(Math.cos(a) * 0.3, 0.68, -Math.sin(a) * 0.3); return l; }), cyl(0.09, 0.5, 0x2b72b8, 0, 1.4, 0), (() => { const b = cyl(0.06, 1.3, 0xe8811a, 0, 0, 0); b.geo.rotateX(Math.PI / 2 - 0.5).translate(0, 1.85, 0.5); return b; })()]), head1 = one([cyl(0.035, 0.3, 0x59646c, 0, 0.15, 0, 0, 0, 6), cyl(0.06, 0.1, 0xe8811a, 0, 0.34, 0, 0, 0, 8)]);
  FIELDS.forEach((d, k) => { if (d.rig) return; for (const j of jetsOf(k)) { still.add(isYard(k) ? head1 : gun, j.x, 0, j.z, j.a, 1, false); if (!isYard(k)) post(j.x, j.z, 0.35); } });

  /* Dalani bosib o'tadigan yomg'irlatgich mashina */
  const rigs: Rig[] = []; FIELDS.forEach((d, k) => { if (!d.rig) return; const m = model('center_pivot_irrigation'), S = (d.h + 4) / 63.5, o = new THREE.Group(), g = group(m); g.scale.setScalar(S); g.rotation.y = -Math.PI / 2; g.position.z = 1.4 * S - 2; o.add(g); o.position.set(d.x + 2, 0, d.z); scene.add(o); rigs.push({ k, o, wheels: [], x: 0, run: 0 }); });

  return {
    rigs,
    /** Mashinani ishga tushiradi: bir chetdan ikkinchisiga boradi */
    launch(k: number) { const r = rigs.find(q => q.k === k); if (r) r.run = 1 - (r.run > 0 ? r.x / 2 : 0); return !!r; },
    step(dt: number, spray: (x: number, z0: number, z1: number, dt: number) => void) {
      for (const r of rigs) { const d = FIELDS[r.k]; if (r.run > 0) { r.run = Math.max(0, r.run - dt / 26); r.x = r.run > 0.5 ? (1 - r.run) * 2 : r.run * 2; spray(d.x + 2 + r.x * (d.w - 4), d.z + 0.5, d.z + d.h - 0.5, dt); } r.o.position.x = d.x + 2 + r.x * (d.w - 4); }
    },
  };
}
