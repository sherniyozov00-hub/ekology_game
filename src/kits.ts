// Kalit naborlari: ochiq qutida tartib bilan terilgan golovka, kalit va treshotkalar. Garajdagi stol ustida turadi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { solid, type Model, type Part } from './models';
import { glossy } from './tractorModel';
const METAL = glossy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.55, color: 0xf4f6fa }), 1), CASE = glossy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), 0.35);
const bare = (g: THREE.BufferGeometry) => { g.deleteAttribute('uv'); return g; }, FOAM = 0x1b1f22, CR = 0xd9e0e4;
const box = (w: number, h: number, d: number, c: number, x: number, y: number, z: number, rx = 0) => solid(bare(new THREE.BoxGeometry(w, h, d).rotateX(rx)), c, x, y, z);
const rod = (r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0, n = 14) => solid(bare(new THREE.CylinderGeometry(r, r, h, n).rotateX(rx).rotateZ(rz)), c, x, y, z);
/** Golovka: olti qirrali teshigi bor silindr */
const socket = (r: number, x: number, y: number, z: number): [Part, Part] => [rod(r, r * 1.7, CR, x, y + r * 0.85, z, 0, 0, 16), rod(r * 0.66, 0.002, FOAM, x, y + r * 1.7 + 0.001, z, 0, 0, 6)];
/** Kalit: bir uchi ochiq, ikkinchisi halqa. L — bo'yi, z o'qi bo'ylab yotadi */
function wrench(L: number, x: number, y: number, z: number): Part[] {
  const k = L / 0.2, s = new THREE.Shape(), a = 0.021 * k, b = 0.0075 * k; s.moveTo(-b, 0); s.lineTo(-b, L * 0.72); s.lineTo(-a, L * 0.8); s.lineTo(-a, L); s.lineTo(-a * 0.42, L); s.lineTo(-a * 0.42, L * 0.88); s.lineTo(a * 0.42, L * 0.88); s.lineTo(a * 0.42, L); s.lineTo(a, L); s.lineTo(a, L * 0.8); s.lineTo(b, L * 0.72); s.lineTo(b, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.006 * k, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 1 }).rotateX(-Math.PI / 2), t = new THREE.TorusGeometry(0.0125 * k, 0.0055 * k, 7, 18).rotateX(-Math.PI / 2); return [solid(bare(g), CR, x, y, z + L / 2), solid(bare(t), CR, x, y + 0.004 * k, z + L / 2 + 0.008 * k)];
}
function screw(L: number, c: number, x: number, y: number, z: number): [Part, Part] { return [rod(0.0035, L * 0.6, CR, x, y + 0.012, z - L * 0.2, Math.PI / 2), rod(0.0115, L * 0.42, c, x, y + 0.012, z + L * 0.28, Math.PI / 2, 0, 8)]; }
export function kitModel(i: number): Model {
  const P: Part[] = [], M: Part[] = [], W = [0.46, 0.6, 0.76, 0.76][i], D = [0.32, 0.42, 0.52, 0.5][i], C = [0xd13a2b, 0x2460b8, 0x33393f, 0xc62420][i]; let y = 0;
  if (i === 3) { // g'ildirakli shkaf: tortmalar, tutqich
    const h = 0.86; P.push(box(0.9, h, 0.54, C, 0, 0.09 + h / 2, 0), box(0.94, 0.03, 0.58, 0x23282c, 0, 0.09 + h + 0.015, 0)); for (let k = 0; k < 6; k++) { const q = [0.09, 0.09, 0.11, 0.13, 0.16, 0.2][k], t = 0.9 - [0, 0.1, 0.2, 0.32, 0.46, 0.63][k]; P.push(box(0.84, q - 0.008, 0.02, 0xa82b1f, 0, t - q / 2 + 0.03, 0.275)); M.push(box(0.76, 0.014, 0.022, CR, 0, t + 0.012, 0.292)); } for (const x of [-0.36, 0.36]) for (const z of [-0.18, 0.18]) P.push(rod(0.045, 0.035, 0x15181b, x, 0.045, z, 0, Math.PI / 2, 18)); for (const z of [-0.18, 0.18]) M.push(rod(0.011, 0.1, CR, -0.5, 0.84, z, 0, Math.PI / 2)); M.push(rod(0.013, 0.4, CR, -0.55, 0.84, 0, Math.PI / 2)); y = h + 0.12;
  }
  // Quti: pastki va qiya ochilgan qopqog'i
  P.push(box(W, 0.055, D, C, 0, y + 0.0275, 0), box(W - 0.03, 0.004, D - 0.03, FOAM, 0, y + 0.056, 0)); { const a = -0.3, L = D, cy = y + 0.055 + Math.cos(a) * L / 2, cz = -D / 2 + Math.sin(a) * L / 2 - 0.02; P.push(box(W, L, 0.045, C, 0, cy, cz - 0.02, a), box(W - 0.03, L - 0.03, 0.004, FOAM, 0, cy + 0.006, cz + 0.0035, a)); const n = 5 + i * 2; for (let k = 0; k < n; k++) { const g = wrench(0.13 + k * 0.012 + i * 0.012, 0, 0, 0); for (const q of g) { q.geo.rotateX(Math.PI / 2 + a).translate((k - (n - 1) / 2) * (W - 0.1) / n, cy + 0.006, cz + 0.008); M.push(q); } } } for (const x of [-W * 0.3, W * 0.3]) M.push(box(0.05, 0.03, 0.012, CR, x, y + 0.045, D / 2 + 0.004)); P.push(box(0.14, 0.02, 0.03, 0x15181b, 0, y + 0.028, D / 2 + 0.012));
  const t = y + 0.058, rows = [2, 3, 4, 4][i], per = [7, 9, 12, 12][i]; for (let r = 0; r < rows; r++) for (let k = 0; k < per; k++) { const q = (0.009 + k * 0.0012) * (1 + r * 0.16), [a, b] = socket(q, -W / 2 + 0.045 + k * (W - 0.09) / (per - 1), t, -D / 2 + 0.04 + r * 0.052); M.push(a); P.push(b); }
  const z = D / 2 - 0.045; for (const [k, x] of (i ? [-W * 0.24, W * 0.2] : [-W * 0.14]).entries()) { const L = 0.17 + k * 0.05; M.push(rod(0.008, L, CR, x, t + 0.012, z, 0, Math.PI / 2), rod(0.021, 0.02, CR, x - L / 2, t + 0.012, z, 0, 0, 20)); P.push(rod(0.0125, L * 0.46, [0xd13a2b, 0xf0b51e][k], x + L * 0.3, t + 0.012, z, 0, Math.PI / 2, 10)); }
  if (!i) for (const [k, c] of [0xf0b51e, 0x2f9e4f, 0x2460b8].entries()) { const [a, b] = screw(0.13, c, W / 2 - 0.05 - k * 0.032, t, D / 2 - 0.09); M.push(a); P.push(b); }
  if (i > 1) for (const [k, c] of [0xf0b51e, 0x2f9e4f, 0x2460b8, 0xe8811a].entries()) { const [a, b] = screw(0.17, c, W / 2 - 0.05 - k * 0.034, t, D / 2 - 0.13); M.push(a); P.push(b); }
  if (i === 3) { const x = 0.05, q = t + 0.012, zz = 0.09; P.push(solid(bare(new THREE.CapsuleGeometry(0.036, 0.09, 6, 16).rotateZ(Math.PI / 2)), 0xf0b51e, x - 0.09, q + 0.028, zz), rod(0.03, 0.05, 0x23282c, x - 0.17, q + 0.028, zz, 0, Math.PI / 2), box(0.045, 0.05, 0.13, 0x23282c, x - 0.05, q + 0.015, zz + 0.06), box(0.085, 0.045, 0.055, 0xf0b51e, x - 0.05, q + 0.012, zz + 0.135)); M.push(rod(0.011, 0.05, CR, x - 0.21, q + 0.028, zz, 0, Math.PI / 2)); }
  const one = (l: Part[], mat: THREE.Material): Part => ({ geo: mergeGeometries(l.map(p => (p.geo.index ? p.geo.toNonIndexed() : p.geo))), mat, name: 'nabor' }); return [one(P, CASE), one(M, METAL)];
}
/** Naborlar turadigan metall stol */
export function kitTable(): Model { const p: Part[] = [box(1.1, 0.04, 0.62, 0x596269, 0, 0.86, 0), box(1.02, 0.03, 0.54, 0x474f55, 0, 0.26, 0), box(1.1, 0.07, 0.02, 0x2b72b8, 0, 0.82, 0.31)]; for (const x of [-0.5, 0.5]) for (const z of [-0.26, 0.26]) p.push(box(0.05, 0.84, 0.05, 0x2b72b8, x, 0.42, z)); return [{ geo: mergeGeometries(p.map(q => q.geo)), mat: CASE, name: 'nabor' }]; }
