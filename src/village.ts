// Qishloq uylari (hovli devori, naqshli darvoza, uzum ishkomi, quyosh paneli), bozor rastalari va ombor jihozlari. Hammasi kod bilan yasalgan
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ANI, shiny } from './look';
import { BARN } from './config';
import { box, joined, solid, still, type Part } from './models';
import { solar } from './streets';
import { seeThrough } from './trees';

type AddWall = (x: number, z: number, w: number, d: number, rot?: number, low?: boolean) => void;
const rng = (q: number) => () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
/** Oyna: kunduzi osmonni aks ettiradi, tunda bir qismining chirog'i yonadi */
export const pane = shiny(new THREE.MeshStandardMaterial({ color: 0x24404e, roughness: 0.07 })), warm = shiny(new THREE.MeshStandardMaterial({ color: 0x2b434c, roughness: 0.1, emissive: 0xffc069, emissiveIntensity: 0 }));
const WHITE = 0xf3f0e6, WOOD = 0x8a5c33, STONE = 0x8d877c, BLUE = 0x1f8f9c, IRON = 0x3a4247;
interface Kit { p: Part[]; glass: THREE.BufferGeometry[]; lit: THREE.BufferGeometry[]; cells: THREE.BufferGeometry[]; leaf: THREE.BufferGeometry[] }
const cyl = (r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0, n = 10) => solid(new THREE.CylinderGeometry(r, r, h, n).rotateX(rx).rotateZ(rz), c, x, y, z);
/** Uchburchak devor (tom peshonasi): eni d, balandligi h, qalinligi t; x o'qi bo'ylab qalin */
export const gable = (d: number, h: number, t: number, color: number, x: number, y: number, z = 0): Part => { const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]); return solid(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }).translate(0, 0, -t / 2).rotateY(Math.PI / 2), color, x, y, z); };

const WALLS = [[0xeadfc4, 0xb98a55], [0xb9d0d6, 0x4f7f92], [0xe9d2b0, 0x9a5b3c], [0xd8dccb, 0x6f8f6a]], ROOFS = [0xa8452f, 0x9c3f2c, 0x8f4a34], DOORS = [0x1f7f8c, 0x7a4a26, 0x2d6a4a, 0x8c3b2a];
/** Old tomoni +z. Markazi uyning o'rtasida */
export function cottage(seed: number): Kit & { w: number; d: number } {
  const r = rng(seed * 977 + 13), k: Kit = { p: [], glass: [], lit: [], cells: [], leaf: [] }, { p } = k, [wall, band] = WALLS[seed % 4], roof = ROOFS[seed % 3], door = DOORS[(seed * 3 + 1) % 4], w = 8.8, d = 6.4, H = 3.05, B = 0.42, T = B + H, rise = 1.75, tilt = Math.atan2(rise, d / 2), flip = seed % 2 ? -1 : 1;
  p.push(box(w + 0.34, B + 0.5, d + 0.34, STONE, 0, B / 2 - 0.25, 0), box(w, H, d, wall, 0, B + H / 2, 0), box(w + 0.05, 0.62, d + 0.05, band, 0, B + 0.31, 0), box(w + 0.12, 0.1, d + 0.12, WHITE, 0, B + 0.66, 0), box(w + 0.14, 0.16, d + 0.14, WHITE, 0, T - 0.08, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(box(0.34, H, 0.34, WHITE, x * (w / 2 - 0.13), B + H / 2, z * (d / 2 - 0.13)));
  for (const s of [-1, 1]) p.push(gable(d, rise, 0.16, wall, s * (w / 2 - 0.08), T));
  // Tom: ikki qiyalik, oq peshtaxta, qirra, tarnov
  const L = Math.hypot(d / 2, rise) + 0.62; for (const s of [-1, 1]) { const at = (q: Part, up: number, x = 0) => { q.geo.translate(0, up, L / 2 - 0.04).rotateX(tilt).rotateY(s > 0 ? 0 : Math.PI).translate(x, T + rise + 0.05, 0); p.push(q); }; at(box(w + 1.2, 0.13, L, roof), 0.06); for (const x of [-1, 1]) at(box(0.09, 0.24, L + 0.04, WHITE), 0, x * (w / 2 + 0.6)); at(box(w + 1.2, 0.2, 0.08, WHITE, 0, 0, L / 2), 0); at(cyl(0.085, w + 1.24, 0xdfe3e2, 0, -0.03, L / 2 + 0.1, 0, Math.PI / 2, 8), 0); }
  p.push(box(w + 1.24, 0.13, 0.36, 0x7c3324, 0, T + rise + 0.16, 0)); { const x = flip * 2.6, y = T + rise * 0.75; p.push(box(0.72, 1.75, 0.6, 0xa9684a, x, y + 0.45, -0.95), box(0.88, 0.13, 0.76, STONE, x, y + 1.36, -0.95), cyl(0.13, 0.3, IRON, x, y + 1.55, -0.95)); }
  p.push(cyl(0.05, T, 0xdfe3e2, -flip * (w / 2 - 0.12), T / 2, d / 2 + 0.2, 0, 0, 7));
  // Deraza: oq rom, ko'ndalang tirgak, tokcha, naqshli qopqoqlar. a — devor burchagi
  const win = (x: number, z: number, a: number, W: number, shut: boolean) => { const y = B + 1.72, hh = 1.18, q: Part[] = [box(W + 0.24, hh + 0.24, 0.1, WHITE, 0, 0, 0.03), box(W + 0.42, 0.09, 0.26, WHITE, 0, -hh / 2 - 0.15, 0.1), box(0.06, hh, 0.05, WHITE, 0, 0, 0.1), box(W, 0.06, 0.05, WHITE, 0, 0.18, 0.1), box(W + 0.36, 0.12, 0.16, band, 0, hh / 2 + 0.2, 0.05)]; if (shut) for (const s of [-1, 1]) { q.push(box(W * 0.46, hh + 0.12, 0.06, door, s * (W / 2 + 0.14 + W * 0.23), 0, 0.06)); for (let i = 0; i < 5; i++) q.push(box(W * 0.36, 0.045, 0.05, WHITE, s * (W / 2 + 0.14 + W * 0.23), -0.42 + i * 0.21, 0.085)); } for (const e of q) { e.geo.rotateY(a).translate(x, y, z); p.push(e); } (r() < 0.6 ? k.lit : k.glass).push(new THREE.PlaneGeometry(W, hh).translate(0, 0, 0.088).rotateY(a).translate(x, y, z)); };
  const f = d / 2, dx = flip * 2.7; win(-flip * 2.45, f, 0, 1.35, true); win(flip * 0.35, f, 0, 1.15, false); win(-2.3, -f, Math.PI, 1.2, false); win(2.3, -f, Math.PI, 1.2, false); for (const s of [-1, 1]) win(s * w / 2, 0.2, s * Math.PI / 2, 1.2, true);
  // Eshik, ayvoncha, zina
  p.push(box(1.36, 2.42, 0.12, WHITE, dx, B + 1.21, f + 0.02), box(1.08, 2.18, 0.1, door, dx, B + 1.09, f + 0.06)); for (const [y, h] of [[0.55, 0.66], [1.45, 0.86]]) for (const s of [-1, 1]) p.push(box(0.36, h, 0.04, 0x000000 + ((door >> 1) & 0x7f7f7f) + 0x202020, dx + s * 0.25, B + y, f + 0.12)); p.push(cyl(0.035, 0.12, 0xe3c56a, dx + flip * -0.42, B + 1.05, f + 0.17, Math.PI / 2));
  p.push(box(2.3, B, 1.5, STONE, dx, B / 2, f + 0.75), box(2.3, B * 0.5, 0.42, STONE, dx, B * 0.25, f + 1.7)); for (const s of [-1, 1]) p.push(box(0.15, 2.5, 0.15, WOOD, dx + s * 1, B + 1.25, f + 1.32), box(0.42, 0.14, 0.24, WOOD, dx + s * 0.86, B + 2.42, f + 1.32)); p.push(box(2.3, 0.14, 0.16, WOOD, dx, B + 2.55, f + 1.32)); { const q = box(2.7, 0.1, 1.95, roof); q.geo.rotateX(0.2).translate(dx, B + 2.86, f + 0.78); p.push(q); }
  // Quyosh panellari old qiyalikda (har ikki uydan birida) va suv isitgich
  if (seed % 3 !== 2) { const n = 3 + seed % 2, q: THREE.BufferGeometry[] = []; for (let i = 0; i < n; i++) { const g = new THREE.PlaneGeometry(1.02, 1.62).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setY(j, u.getY(j) * 1.5); q.push(g.translate((i - (n - 1) / 2) * 1.12 - flip * 0.9, 0.2, L * 0.5)); p.push((() => { const b = box(1.08, 0.05, 1.68, 0xc9d0d4, (i - (n - 1) / 2) * 1.12 - flip * 0.9, 0.165, L * 0.5); b.geo.rotateX(tilt).translate(0, T + rise + 0.05, 0); return b; })()); } for (const g of q) k.cells.push(g.rotateX(tilt).translate(0, T + rise + 0.05, 0)); }
  // Hovli: g'isht devor, naqshli darvoza, uzum ishkomi, gulzor
  const Z = f - 0.35, gx = flip * -(w / 2 + 1.95); for (const [x, L2] of [[flip * (w / 2 + 0.95), 1.9]]) p.push(box(L2, 1.55, 0.3, wall, x, 0.77, Z), box(L2 + 0.1, 0.12, 0.44, roof, x, 1.6, Z), box(L2 + 0.02, 0.4, 0.33, band, x, 0.2, Z));
  for (const s of [-1, 1]) p.push(box(0.44, 2.7, 0.44, wall, gx + s * 1.62, 1.35, Z), box(0.6, 0.14, 0.6, roof, gx + s * 1.62, 2.76, Z)); p.push(box(3.5, 0.34, 0.3, wall, gx, 2.62, Z), box(3.9, 0.12, 0.62, roof, gx, 2.86, Z));
  for (const s of [-1, 1]) { p.push(box(1.36, 2.2, 0.07, BLUE, gx + s * 0.7, 1.24, Z)); for (const y of [0.32, 1.24, 2.16]) p.push(box(1.32, 0.08, 0.05, 0xd9e6e4, gx + s * 0.7, y, Z + 0.05)); for (const y of [0.78, 1.7]) { const q = box(0.52, 0.52, 0.04, 0xe8c65a); q.geo.rotateZ(Math.PI / 4).translate(gx + s * 0.7, y, Z + 0.05); p.push(q); const c = box(0.3, 0.3, 0.05, 0x176a75); c.geo.rotateZ(Math.PI / 4).translate(gx + s * 0.7, y, Z + 0.055); p.push(c); } }
  { const x0 = gx, D = d - 1.2, zc = Z - 0.5 - D / 2; for (const s of [-1, 1]) for (const q of [-1, 0, 1]) p.push(cyl(0.055, 2.5, 0x9a7548, x0 + s * 1.5, 1.25, zc + q * D / 2, 0, 0, 7)); for (const s of [-1, 1]) p.push(cyl(0.045, D + 0.4, 0x9a7548, x0 + s * 1.5, 2.5, zc, Math.PI / 2, 0, 6)); for (let i = 0; i <= 6; i++) p.push(cyl(0.03, 3.3, 0xa9845a, x0, 2.55, zc - D / 2 + D * i / 6, 0, Math.PI / 2, 5)); for (const q of [-1, 1]) p.push(cyl(0.05, 2.6, 0x5a4128, x0 - 1.4 * q, 1.3, zc + q * (D / 2 - 0.3), 0, 0.05 * q, 6));
    // Barglar: har biri kichik to'rtburchak, ishkom ustida gilam bo'lib yotadi. Orasidan uzum osilib turadi
    const pos: number[] = [], nor: number[] = [], uv: number[] = []; for (let i = 0; i < 74; i++) { const x = x0 + (r() - 0.5) * 3.5, z = zc + (r() - 0.5) * (D + 0.5), y = 2.6 + r() * 0.26, S = 0.42 + r() * 0.3, a = r() * 6.28, q = (r() - 0.5) * 0.8, t = (r() - 0.5) * 0.8, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.PI / 2 + q, t, a, 'YXZ')); const v = [[-S, -S], [S, -S], [S, S], [-S, -S], [S, S], [-S, S]].map(([e, g]) => new THREE.Vector3(e, g, 0).applyMatrix4(m).add(new THREE.Vector3(x, y, z))); v.forEach(e => { pos.push(e.x, e.y, e.z); nor.push(0, 1, 0); }); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); k.leaf.push(g);
    for (let i = 0; i < 9; i++) { const x = x0 + (r() - 0.5) * 2.6, z = zc + (r() - 0.5) * D * 0.9, c = seed % 2 ? 0x5b2a5e : 0xa9c24a; for (const [y, R] of [[2.3, 0.1], [2.18, 0.085], [2.07, 0.055]]) p.push(solid(new THREE.IcosahedronGeometry(R, 0), c, x, y, z)); } }
  return { ...k, w, d };
}

/** Uzum bargi to'plami */
function vine(): THREE.Material {
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d')!, r = rng(5); for (let i = 0; i < 26; i++) { const x = 40 + r() * 176, y = 40 + r() * 176, R = 20 + r() * 16, a = r() * 6.28, l = 24 + r() * 20; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = `hsl(${88 + r() * 18} ${46 + r() * 12}% ${l}%)`; c.beginPath(); for (let k = 0; k <= 10; k++) { const t = k / 10 * 6.283, q = R * (k % 2 ? 0.62 : 1); c.lineTo(Math.cos(t) * q, Math.sin(t) * q); } c.fill(); c.strokeStyle = `hsl(80 45% ${l + 16}%)`; c.lineWidth = 1.6; for (let k = 0; k < 5; k++) { const t = k / 5 * 6.283; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(t) * R * 0.8, Math.sin(t) * R * 0.8); c.stroke(); } c.restore(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return seeThrough(new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.45, side: THREE.DoubleSide, alphaToCoverage: true }));
}

/** Uylarni joylaydi: [x, z, burilish]. Old tomoni yo'lga qaragan */
export function buildHomes(scene: THREE.Scene, homes: [number, number, number][], height: (x: number, z: number) => number, wall: AddWall) {
  const all = { glass: [] as THREE.BufferGeometry[], lit: [] as THREE.BufferGeometry[], cells: [] as THREE.BufferGeometry[] }, leafy = vine();
  homes.forEach(([x, z, a], i) => { const c = cottage(i), y = height(x, z), M = new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z), flip = i % 2 ? -1 : 1, C = Math.cos(a), S = Math.sin(a), at = (u: number, v: number): [number, number] => [x + u * C + v * S, z - u * S + v * C];
    still.put(mergeGeometries(c.p.map(q => q.geo)).applyMatrix4(M), c.p[0].mat, x, z); for (const g of c.leaf) still.put(g.applyMatrix4(M), leafy, x, z); for (const n of ['glass', 'lit', 'cells'] as const) all[n].push(...c[n].map(g => g.applyMatrix4(M)));
    wall(x, z, c.w / 2 + 0.1, c.d / 2 + 0.1, a); const [px, pz] = at(flip * 2.7, c.d / 2 + 0.9); wall(px, pz, 1.2, 0.9, a, true); const [gx, gz] = at(-flip * (c.w / 2 + 1.95), 0); wall(gx, gz, 1.85, c.d / 2 - 0.2, a); const [fx, fz] = at(flip * (c.w / 2 + 0.95), c.d / 2 - 0.35); wall(fx, fz, 0.95, 0.2, a, true); });
  for (const [g, m] of [[all.glass, pane], [all.lit, warm], [all.cells, solar]] as [THREE.BufferGeometry[], THREE.Material][]) if (g.length) { const o = new THREE.Mesh(mergeGeometries(g), m); o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); }
}

/* ---------- Yozuvli taxta ---------- */
export function plate(text: string, w: number, h: number, back = '#138a90', ink = '#ffffff'): THREE.Mesh {
  const cv = document.createElement('canvas'), W = 1024, H = Math.round(1024 * h / w); cv.width = W; cv.height = H; const c = cv.getContext('2d')!; c.fillStyle = back; c.fillRect(0, 0, W, H); c.strokeStyle = '#ffd95a'; c.lineWidth = H * 0.05; c.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H * 0.84); c.fillStyle = ink; c.font = `700 ${H * 0.62}px Rubik,sans-serif`; c.textAlign = 'center'; c.fillText(text, W / 2, H * 0.72, W - H * 0.5); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANI;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), seeThrough(new THREE.MeshLambertMaterial({ map: t }))); o.receiveShadow = true; return o;
}

/* ---------- Bozor ---------- */
/** Rasta: yo'l-yo'l ayvon, stol, yashiklarda meva-sabzavot. Old tomoni +z */
export function stall(seed: number): Part[] {
  const r = rng(seed * 31 + 7), p: Part[] = [], col = [0xc93326, 0x2b72b8, 0x2f8f3d, 0xe0861c][seed % 4], W = 3.6; for (const x of [-1, 1]) for (const z of [-1, 1]) p.push(cyl(0.05, z > 0 ? 2.3 : 2.75, IRON, x * (W / 2 - 0.05), z > 0 ? 1.15 : 1.37, z * 1.05, 0, 0, 7));
  for (let i = 0; i < 9; i++) { const c = i % 2 ? 0xf6f3ea : col, x = -W / 2 + (i + 0.5) * W / 9, q = box(W / 9, 0.045, 2.9, c); q.geo.rotateX(0.2).translate(x, 2.55, 0.12); p.push(q, box(W / 9, 0.26, 0.04, c, x, 2.14, 1.56)); }
  p.push(box(W - 0.2, 0.07, 1.7, 0xb98147, 0, 0.88, 0.15), box(W - 0.2, 0.78, 0.05, 0x8a5c33, 0, 0.47, 0.96)); for (const x of [-1, 1]) p.push(box(0.06, 0.84, 1.6, 0x8a5c33, x * (W / 2 - 0.14), 0.44, 0.15));
  const goods: [number, number, number][] = [[0xd8301f, 0.105, 0.95], [0xe8811a, 0.085, 0.9], [0x6fae3a, 0.17, 0.85], [0xd9b84a, 0.15, 0.85], [0xb98a4e, 0.1, 0.8], [0xb23a6b, 0.09, 1], [0x2f6b2c, 0.19, 0.95], [0xe9c43a, 0.1, 1]];
  for (let i = 0; i < 4; i++) { const x = -1.26 + i * 0.84, [c, R, sq] = goods[(seed * 3 + i) % goods.length]; for (const [a, b, z] of [[0.76, 0.04, 0.72], [0.76, 0.04, -0.42]]) { const q = box(a, 0.2, b, 0xc9955a); q.geo.translate(x, 1.03, z); p.push(q); } for (const s of [-1, 1]) p.push(box(0.04, 0.2, 1.14, 0xc9955a, x + s * 0.38, 1.03, 0.15)); p.push(box(0.72, 0.04, 1.1, 0x9b6f40, x, 0.95, 0.15)); const t = new THREE.Color(); for (let a = -0.3; a <= 0.3; a += R * 1.75) for (let b = -0.33; b <= 0.63; b += R * 1.75) { t.setHex(c).multiplyScalar(0.8 + r() * 0.35); const h = 1.06 + (0.12 - (a * a) * 0.9 - (b - 0.15) ** 2 * 0.25); p.push(solid(new THREE.IcosahedronGeometry(R, 1).scale(1, sq, 1).rotateY(r() * 6), t.getHex(), x + a + (r() - 0.5) * 0.02, h, b)); } p.push(box(0.34, 0.2, 0.02, 0xfaf6e6, x, 0.82, 0.995)); }
  p.push(box(0.4, 0.09, 0.32, 0x59646c, 1.2, 0.97, -0.6), box(0.3, 0.02, 0.26, 0xd9dcd6, 1.2, 1.06, -0.6)); return p;
}
export function buildMarket(scene: THREE.Scene, x: number, z: number, wall: AddWall) {
  const put = (p: Part[], X: number, Z: number, a: number) => { const g = mergeGeometries(p.map(q => q.geo)).rotateY(a).translate(X, 0.04, Z); still.put(g, p[0].mat, X, Z); };
  for (let i = 0; i < 6; i++) { const e = i < 3 ? -1 : 1, X = x + e * 14.6, Z = z - 8.4 + (i % 3) * 4.6, a = e < 0 ? Math.PI / 2 : -Math.PI / 2; put(stall(i), X, Z, a); wall(X, Z, 1.3, 1.85, 0, true); }
  const s = plate('BOZOR', 8.4, 1.15); s.position.set(x, 5.83, z - 19 + 6.18); scene.add(s); const m = plate("Yangi hosil · to'g'ridan dalangizdan", 6.4, 0.5, '#f6f3ea', '#23482f'); m.position.set(x, 3.66, z - 19 + 8.36); scene.add(m);
}

/* ---------- Somonxona ---------- */
/** Uch bo'lmali yog'och bino: o'rta yo'lagi ikki tomondan ochiq, traktor aravasi bilan kirib, narigi tomondan chiqadi */
export function buildBarn(scene: THREE.Scene, wall: (x: number, z: number, w: number, d: number) => void) {
  const { x: X, z: Z, w: W, h: H } = BARN, A = W / 2, B = H / 2, C = 4.1, EAVE = 4.9, TOP = 8.1, WOOD = 0x7a5230, RED = 0xa63a2a, p: Part[] = [box(W + 0.6, 0.14, H + 0.6, 0xb4afa2, 0, 0.05, 0)], tilt = Math.atan2(TOP - EAVE, A), len = Math.hypot(TOP - EAVE, A) + 0.9;
  for (const x of [-A, -C, C, A]) for (const z of [-B, 0, B]) p.push(box(0.36, EAVE + (Math.abs(x) < A ? (TOP - EAVE) * (1 - Math.abs(x) / A) : 0), 0.36, WOOD, x, (EAVE + (Math.abs(x) < A ? (TOP - EAVE) * (1 - Math.abs(x) / A) : 0)) / 2, z));
  for (const z of [-B, 0, B]) { p.push(box(W, 0.3, 0.26, WOOD, 0, EAVE, z)); for (const s of [-1, 1]) { const r = box(len - 0.5, 0.22, 0.22, WOOD); r.geo.rotateZ(-s * tilt).translate(s * A / 2, (EAVE + TOP) / 2 - 0.1, z); p.push(r); } }
  // Qizil taxta devorlar: yonlari to'liq, orqa tomonda faqat chet bo'lmalar yopiq
  for (const s of [-1, 1]) { for (let i = 0; i < 14; i++) p.push(box(0.1, 4.4, 0.88, i % 3 ? RED : 0x953224, s * (A - 0.02), 2.4, -B + 0.5 + i * (H - 0.9) / 13)); for (let i = 0; i < 7; i++) p.push(box(0.92, 4.4, 0.1, i % 3 ? RED : 0x953224, s * (C + 0.6 + i * (A - C - 0.9) / 6), 2.4, -B)); p.push(box(0.16, 0.16, H, 0xf1ecdd, s * (A + 0.05), 4.5, 0), box(0.16, 0.16, H, 0xf1ecdd, s * (A + 0.05), 0.75, 0)); }
  // Peshtoq: ikki uchburchak devor va oq hoshiya
  for (const z of [-B, B]) { const g = gable(W, TOP - EAVE, 0.12, RED, 0, EAVE + 0.1); g.geo.rotateY(Math.PI / 2).translate(0, 0, z); p.push(g); for (const s of [-1, 1]) { const k = box(len, 0.2, 0.1, 0xf1ecdd); k.geo.rotateZ(-s * tilt).translate(s * A / 2, (EAVE + TOP) / 2 + 0.12, z + Math.sign(z) * 0.36); p.push(k); } }
  for (const s of [-1, 1]) { const r = box(len, 0.14, H + 1.6, s < 0 ? 0x3c86ae : 0x347799); r.geo.rotateZ(-s * tilt).translate(s * (A / 2 + 0.16), (EAVE + TOP) / 2 + 0.18, 0); p.push(r); for (let i = 0; i < 13; i++) { const k = box(len, 0.07, 0.08, 0x2c678a); k.geo.rotateZ(-s * tilt).translate(s * (A / 2 + 0.16), (EAVE + TOP) / 2 + 0.28, -B - 0.7 + i * (H + 1.4) / 12); p.push(k); } } p.push(box(0.5, 0.16, H + 1.7, 0x2c678a, 0, TOP + 0.24, 0));
  // Yo'lak chiziqlari, tagliklar, sochilgan somon, narvon, panshaxa
  for (const s of [-1, 1]) { p.push(box(0.14, 0.012, H - 0.6, 0xf0b51e, s * (C - 0.5), 0.13, 0)); for (let i = 0; i < 4; i++) for (const q of [-0.5, 0.5]) p.push(box(5.6, 0.09, 0.14, 0x8a5c33, s * (C + 3.6), 0.17, -B + 2 + i * 3 + q)); }
  const r = rng(17); for (let i = 0; i < 260; i++) { const b = box(0.5 + r() * 0.5, 0.02, 0.05, r() < 0.5 ? 0xdcc078 : 0xc4a55c); b.geo.rotateY(r() * 6.3).translate((r() - 0.5) * (W - 1), 0.135 + r() * 0.02, (r() - 0.5) * (H + 1)); p.push(b); }
  for (const s of [-1, 1]) p.push(box(0.07, 4.6, 0.07, 0x9a6b3d, C + 0.4 + s * 0.24, 2.35, -B + 0.35)); for (let i = 0; i < 11; i++) p.push(box(0.5, 0.05, 0.05, 0x9a6b3d, C + 0.4, 0.4 + i * 0.4, -B + 0.35));
  p.push(box(0.05, 1.7, 0.05, 0xb98147, -C - 0.36, 1, B - 0.4), box(0.4, 0.05, 0.05, 0x8f979c, -C - 0.36, 1.85, B - 0.4)); for (const q of [-0.18, 0, 0.18]) p.push(box(0.04, 0.4, 0.04, 0x8f979c, -C - 0.36 + q, 2.05, B - 0.4));
  still.add(joined(p), X, 0, Z); const s = plate('SOMONXONA', 7.6, 1.15, '#23482f'); s.position.set(X, 5.95, Z + B + 0.22); scene.add(s); const t = plate('SOMONXONA', 7.6, 1.15, '#23482f'); t.position.set(X, 5.95, Z - B - 0.22); t.rotation.y = Math.PI; scene.add(t);
  for (const s of [-1, 1]) { wall(X + s * A, Z, 0.16, B); wall(X + s * (A + C) / 2, Z - B, (A - C) / 2, 0.16); for (const z of [-B, 0, B]) wall(X + s * C, Z + z, 0.2, 0.2); }
}
export const nightWindows = (night: number) => { warm.emissiveIntensity = Math.max(0, night - 0.25) * 1.25; };
export const villageGloss = (env: THREE.Texture | null, k: number) => { for (const m of [pane, warm]) { if (env) m.envMap = env; m.envMapIntensity = k; } };
