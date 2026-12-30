// Ekinlar va yerlar ko'rinishi: o'simliklar, mevalar, taxta belgi, panjara, jihozlar. Rasmlar kod bilan chiziladi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CROPS, type CropId } from './config';
import { box, group, joined, solid, type Model, type Part } from './models';
import { canvas, leaf } from './trees';

type C2 = CanvasRenderingContext2D;
const rng = (seed: number) => { let a = seed * 131 + 7; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
const line = (c: C2, color: string, w: number, ...p: number[]) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); if (p.length > 4) c.quadraticCurveTo(p[2], p[3], p[4], p[5]); else c.lineTo(p[2], p[3]); c.stroke(); };
const dot = (c: C2, x: number, y: number, r: number, color: string | CanvasGradient, ry = r, a = 0) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, r, ry, a, 0, 7); c.fill(); };
/** Keng, tomirli barg: kartoshka, pomidor, karam uchun */
function broad(c: C2, x: number, y: number, a: number, L: number, W: number, h: number, s: number, l: number) {
  c.save(); c.translate(x, y); c.rotate(a); const g = c.createLinearGradient(0, -W, L * 0.4, W); g.addColorStop(0, `hsl(${h} ${s}% ${l + 13}%)`); g.addColorStop(0.55, `hsl(${h + 4} ${s}% ${l}%)`); g.addColorStop(1, `hsl(${h + 8} ${s}% ${l - 9}%)`); c.fillStyle = g;
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(L * 0.12, -W * 1.1, L * 0.62, -W * 1.05, L, 0); c.bezierCurveTo(L * 0.62, W * 1.05, L * 0.12, W * 1.1, 0, 0); c.fill();
  c.strokeStyle = `hsl(${h - 8} ${s - 6}% ${l + 20}% / .75)`; c.lineWidth = Math.max(0.8, L * 0.028); c.beginPath(); c.moveTo(0, 0); c.lineTo(L * 0.92, 0); for (const t of [0.25, 0.45, 0.65]) for (const k of [-1, 1]) { c.moveTo(L * t, 0); c.lineTo(L * (t + 0.17), k * W * 0.6 * (1 - t * 0.4)); } c.stroke(); c.restore();
}
/* ---------- Qator ekinlar (katta dala): eni 256, bo'yi 128 ---------- */
/** Kungaboqar guli: ikki qavat barg, o'rtasida urug'lar */
function sunflower(c: C2, x: number, y: number, R: number, r: () => number) {
  for (const [n, k, l] of [[17, 1.75, 46], [15, 1.5, 54]]) for (let i = 0; i < n; i++) leaf(c, x + Math.cos(i * 6.283 / n) * R * 0.7, y + Math.sin(i * 6.283 / n) * R * 0.7, i * 6.283 / n, R * (k - 0.6), R * 0.24, 44 + r() * 5, 96, l + r() * 7);
  dot(c, x, y, R * 0.86, '#4a2a12'); for (let i = 0; i < 46; i++) { const d = Math.sqrt(i / 46) * R * 0.8, a = i * 2.4; dot(c, x + Math.cos(a) * d, y + Math.sin(a) * d, R * 0.07, i > 28 ? '#a8691f' : i % 3 ? '#6b4018' : '#2c190b'); }
}
/** Ko'sak: ochilgan paxta tolasi */
const boll = (c: C2, x: number, y: number, R: number, r: () => number) => { for (let i = 0; i < 5; i++) leaf(c, x, y + R * 0.5, i * 1.257, R * 1.35, R * 0.3, 30, 34, 34); for (let i = 0; i < 9; i++) { const a = i * 0.8, d = i ? R * 0.55 : 0; dot(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, R * (0.55 + r() * 0.16), i % 3 ? '#ffffff' : '#ebe7dc'); } };
const blossom = (c: C2, x: number, y: number, R: number, color: string, mid: string) => { for (let q = 0; q < 5; q++) dot(c, x + Math.cos(q * 1.257 - 1.57) * R, y + Math.sin(q * 1.257 - 1.57) * R, R * 0.82, color, R * 0.68, q * 1.257 - 1.57); dot(c, x, y, R * 0.42, mid); };
export const shiny = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x555555, shininess: 45 });
/** Rangli meva: paint(x,y,z) normallashgan nuqtaga rang beradi */
/** Tarvuz: aniq qirrali, egri-bugri yo'l-yo'l po'stloq (o'qi x bo'ylab) */
function melon(L: number, R: number, x: number, y: number, z: number, lite = false) {
  const N = lite ? 9 : 18, M = lite ? 4 : 7, pos: number[] = [], nor: number[] = [], col: number[] = [], A = new THREE.Color(0x174a24), B = new THREE.Color(0x86bf5a), C = new THREE.Color(0xc9cf8a);
  const at = (i: number, k: number) => { const t = k / M * Math.PI, a = (i + (k % 2 ? 0.22 : -0.22)) / N * Math.PI * 2 + (i % 2 ? 0.05 : -0.05); return [Math.cos(t), Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a)]; };
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), d = at(i, k + 1), q = i % 2 ? A : k === 3 && i % 6 === 2 ? C : B; for (const v of k === 0 ? [a, c, d] : k === M - 1 ? [a, b, d] : [a, b, c, a, c, d]) { pos.push(x + v[0] * L, y + v[1] * R, z + v[2] * R); nor.push(v[0], v[1], v[2]); col.push(q.r, q.g, q.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return g;
}
function ball(rx: number, ry: number, rz: number, x: number, y: number, z: number, paint: (n: THREE.Vector3, c: THREE.Color) => void, seg = 14) { const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)).toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3), n = new THREE.Vector3(), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p, i); paint(n, c); col.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g.scale(rx, ry, rz).translate(x, y, z); }
/** lite — uzoqdan ko'rinadigan yengil nusxasi */
export const FRUIT: Partial<Record<CropId, (lite?: boolean) => THREE.BufferGeometry>> = {
  pomidor: lite => { const r = rng(4), out: THREE.BufferGeometry[] = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, y = 0.3 + i * 0.12, d = 0.24 + r() * 0.09, R = 0.058 + r() * 0.016; out.push(ball(R, R * 0.88, R, Math.cos(a) * d, y, Math.sin(a) * d, (n, c) => c.set(n.y > 0.86 ? 0x3f7f2f : 0xe23524), lite ? 4 : 7)); } return mergeGeometries(out); },
  tarvuz: lite => mergeGeometries([[0.3, 0.2, 0.2], [-0.34, -0.28, 0.12]].slice(0, lite ? 1 : 2).map(([x, z, R]) => melon(R * 1.16, R, x, R * 0.86, z, lite))),
  qovun: lite => mergeGeometries([[0.3, 0.2, 0.17], [-0.36, -0.24, 0.12]].slice(0, lite ? 1 : 2).map(([x, z, R]) => ball(R * 1.35, R, R, x, R * 0.85, z, (n, c) => { c.set(Math.abs(Math.sin(Math.atan2(n.y, n.z) * 4 + n.x * 3)) < 0.2 || Math.abs(Math.sin(n.x * 9 + n.y * 3)) < 0.14 ? 0xf7e3a0 : 0xe9b32c); }, lite ? 6 : 12))),
  karam: lite => ball(0.185, 0.165, 0.185, 0, 0.2, 0, (n, c) => { const a = Math.atan2(n.x, n.z), v = Math.abs(Math.sin(a * 2.5 + n.y * 1.4)) < 0.1 || Math.abs(Math.sin(a * 7 + n.y * 9)) < 0.12; c.set(v ? 0xe3efbd : 0xb4d684).multiplyScalar(0.72 + 0.28 * Math.max(0, n.y)); }, lite ? 6 : 14),
};
/* ---------- Yashik ---------- */
export function crate(): { wood: Model; heap: Model } {
  const w: Model = [box(1.3, 0.12, 1.3, 0x9a6a3c, 0, 0.12, 0)];
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) w.push(box(1.36, 0.2, 0.05, i % 2 ? 0xc9955a : 0xba8449, 0, 0.32 + i * 0.25, s * 0.65), box(0.05, 0.2, 1.3, i % 2 ? 0xba8449 : 0xc9955a, s * 0.66, 0.32 + i * 0.25, 0)); for (const t of [-1, 1]) w.push(box(0.1, 1.2, 0.1, 0x8a5c33, s * 0.6, 0.6, t * 0.6)); w.push(box(0.14, 0.1, 1.3, 0x7a4f2b, s * 0.45, 0.05, 0)); }
  const h: Model = [], r = rng(5); for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.56, k = 0.78 + r() * 0.3; const g = solid(new THREE.IcosahedronGeometry(0.15 + r() * 0.04, 1).scale(1, 0.9, 1), 0xffffff, Math.cos(a) * d, 1.14 + (0.56 - d) * 0.32, Math.sin(a) * d); (g.geo.attributes.color.array as Float32Array).fill(k); h.push(g); }
  const base = box(1.24, 0.1, 1.24, 0xffffff, 0, 1.06, 0); (base.geo.attributes.color.array as Float32Array).fill(0.6); h.push(base);
  return { wood: joined(w), heap: joined(h) };
}

/** Taglik ustida to'rtta alyumin sut bidoni */
export function cans(): Model {
  const w: Model = [], m: Model = []; for (const z of [-0.5, 0, 0.5]) w.push(box(1.24, 0.09, 0.12, 0x8a5c33, 0, 0.045, z)); for (let i = 0; i < 6; i++) w.push(box(0.17, 0.05, 1.24, i % 2 ? 0xc9955a : 0xba8449, -0.52 + i * 0.208, 0.115, 0));
  const can = () => new THREE.LatheGeometry([[0, 0], [0.245, 0], [0.26, 0.03], [0.26, 0.09], [0.247, 0.11], [0.247, 0.46], [0.26, 0.48], [0.26, 0.52], [0.247, 0.54], [0.235, 0.6], [0.165, 0.71], [0.15, 0.75], [0.15, 0.8], [0.185, 0.815], [0.185, 0.87], [0.17, 0.89], [0.05, 0.905], [0, 0.905]].map(([r, y]) => new THREE.Vector2(r, y)), 20);
  for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) { m.push(solid(can(), 0xc9d0d4, x, 0.14, z)); for (const s of [-1, 1]) { const h = solid(new THREE.TorusGeometry(0.075, 0.016, 5, 10, Math.PI), 0x9aa3a8); h.geo.rotateZ(s * -Math.PI / 2).translate(x + s * 0.235, 0.8, z); m.push(h); } m.push(solid(new THREE.TorusGeometry(0.262, 0.012, 4, 20).rotateX(Math.PI / 2), 0x3a86c8, x, 0.45, z)); }
  const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x8f979c }), a = joined(w), b = joined(m); return [...a, { ...b[0], mat }];
}
/** Taglik ustida fleykalarga terilgan tuxumlar */
export function eggs(): Model {
  const w: Model = [], r = rng(8); for (const z of [-0.5, 0, 0.5]) w.push(box(1.24, 0.09, 0.12, 0x8a5c33, 0, 0.045, z)); for (let i = 0; i < 6; i++) w.push(box(0.17, 0.05, 1.24, i % 2 ? 0xc9955a : 0xba8449, -0.52 + i * 0.208, 0.115, 0));
  for (const x of [-0.29, 0.29]) for (const z of [-0.29, 0.29]) { const n = 7; for (let k = 0; k < n; k++) w.push(box(0.54 - (k % 2) * 0.03, 0.07, 0.54 - (k % 2) * 0.03, [0x9f988c, 0x8b8478][k % 2], x + (r() - 0.5) * 0.01, 0.175 + k * 0.07, z + (r() - 0.5) * 0.01)); for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) w.push(solid(new THREE.SphereGeometry(0.045, 7, 5).scale(1, 1.28, 1), [0xf3e2c8, 0xe2b88c, 0xd9a273, 0xfaf3e6][Math.floor(r() * 4)], x - 0.2 + a * 0.1, 0.69, z - 0.2 + b * 0.1)); }
  return joined(w);
}

/* ---------- Ekin rasmi: belgi, panel va bosqichlar uchun ---------- */
const shade = (c: C2, x: number, y: number, R: number, hi: string, lo: string) => { const g = c.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.1, x, y, R * 1.15); g.addColorStop(0, hi); g.addColorStop(1, lo); return g; };
export function picture(c: C2, k: CropId, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s, s); const r = rng(9), L = (a: number, n = 40, w = 14, h = 100, px = 0, py = -6) => broad(c, px, py, a, n, w, h, 48, 36);
  const spud = (px: number, py: number, R: number, a: number) => { dot(c, px, py, R, shade(c, px, py, R, '#f3dba0', '#b98a45'), R * 0.8, a); for (const [u, v] of [[-0.4, 0.1], [0.3, -0.25], [0.15, 0.35]]) dot(c, px + u * R, py + v * R, R * 0.07, '#8f6530', R * 0.045); };
  if (k === 'jun') { for (const [px, py, R] of [[-20, 8, 20], [18, 10, 21], [0, -10, 22], [-6, 22, 20], [2, 6, 24]]) { dot(c, px, py, R, shade(c, px, py, R, '#ffffff', '#cfc3ac'), R * 0.92); for (let q = 0; q < 3; q++) { c.strokeStyle = '#b9ab92'; c.lineWidth = 1.6; c.beginPath(); c.arc(px + (q - 1) * R * 0.45, py + (q % 2) * R * 0.3 - 2, R * 0.28, 0.4, 4.4); c.stroke(); } } }
  if (k === 'sut') { const g = c.createLinearGradient(-30, 0, 30, 0); g.addColorStop(0, '#8d979c'); g.addColorStop(0.3, '#f4f8fa'); g.addColorStop(0.65, '#c3ccd1'); g.addColorStop(1, '#7c868b'); c.fillStyle = g; c.beginPath(); c.moveTo(-26, 46); c.lineTo(-27, -6); c.quadraticCurveTo(-26, -20, -15, -27); c.lineTo(15, -27); c.quadraticCurveTo(26, -20, 27, -6); c.lineTo(26, 46); c.quadraticCurveTo(0, 53, -26, 46); c.fill(); c.fillRect(-19, -42, 38, 12); c.fillStyle = '#3a86c8'; c.fillRect(-27, 6, 54, 6); line(c, '#8d979c', 4, -27, -14, -36, -20, -30, -32); line(c, '#8d979c', 4, 27, -14, 36, -20, 30, -32); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, 17); c.bezierCurveTo(12, 30, 10, 40, 0, 40); c.bezierCurveTo(-10, 40, -12, 30, 0, 17); c.fill(); }
  if (k === 'tuxum') { for (const [px, py, R, a, b] of [[-20, 4, 17, '#fffaf0', '#d8c3a0'], [20, 4, 17, '#f0c79a', '#b27a48'], [0, -4, 19, '#fff3df', '#d9b88c']] as [number, number, number, string, string][]) dot(c, px, py, R, shade(c, px, py, R, a, b), R * 1.3); c.fillStyle = '#8f887c'; c.beginPath(); c.moveTo(-42, 14); c.quadraticCurveTo(-31, 26, -20, 15); c.quadraticCurveTo(-10, 27, 0, 15); c.quadraticCurveTo(10, 27, 20, 15); c.quadraticCurveTo(31, 26, 42, 14); c.lineTo(35, 42); c.lineTo(-35, 42); c.fill(); c.fillStyle = '#a69f92'; c.fillRect(-35, 37, 70, 6); }
  if (k === 'kartoshka') { for (const a of [-2.5, -2, -1.35, -0.85, -0.4]) L(a, 42, 15); spud(-23, 14, 18, 0.2); spud(23, 14, 18, -0.2); spud(-1, 2, 19, 0.1); spud(0, 24, 18, 0); }
  if (k === 'sabzi') { for (const a of [-2.2, -1.85, -1.5, -1.15, -0.85]) leaf(c, 0, -18, a, 36, 5, 104, 50, 38); for (const [px, a] of [[-14, 0.28], [14, -0.28], [0, 0]]) { c.save(); c.translate(px, -18); c.rotate(a); const g = c.createLinearGradient(-12, 0, 12, 0); g.addColorStop(0, '#ffa04a'); g.addColorStop(1, '#e0650c'); c.fillStyle = g; c.beginPath(); c.moveTo(-12, 0); c.quadraticCurveTo(0, -8, 12, 0); c.quadraticCurveTo(10, 32, 0, 60); c.quadraticCurveTo(-10, 32, -12, 0); c.fill(); for (const q of [12, 24, 36]) line(c, '#c8560a', 1.6, -7, q, 2, q + 1.5); c.restore(); } }
  if (k === 'piyoz') { for (const a of [-2.1, -1.75, -1.4, -1.05]) leaf(c, 0, -14, a, 34, 5, 112, 45, 40); for (const [px, py, R] of [[-19, 12, 20], [19, 12, 20], [0, 22, 22]]) { c.fillStyle = shade(c, px, py, R, '#f6c083', '#b0632a'); c.beginPath(); c.moveTo(px, py - R * 1.35); c.bezierCurveTo(px + R * 0.35, py - R * 0.8, px + R * 1.1, py - R * 0.7, px + R, py + R * 0.1); c.bezierCurveTo(px + R * 0.9, py + R, px - R * 0.9, py + R, px - R, py + R * 0.1); c.bezierCurveTo(px - R * 1.1, py - R * 0.7, px - R * 0.35, py - R * 0.8, px, py - R * 1.35); c.fill(); for (const q of [-0.5, 0, 0.5]) line(c, '#96501f', 1.2, px, py - R, px + q * R * 1.5, py, px + q * R * 0.6, py + R * 0.75); } }
  if (k === 'gul') for (const [px, py, h, z] of [[-24, 2, 332, 0.86], [24, 2, 44, 0.86], [0, -8, 354, 1.05]]) { line(c, '#3f8a35', 5, px * 0.5, 46, px * 0.8, 26, px, py + 8); broad(c, px * 0.5, 44, -1.57 + (px ? Math.sign(px) * 0.5 : 0.35), 38, 8, 106, 44, 36); for (const [d, l] of [[-9, 0], [9, -6], [0, 8]]) { c.fillStyle = `hsl(${h} 78% ${54 + l}%)`; c.beginPath(); c.moveTo(px + d * 0.6, py + 13 * z); c.bezierCurveTo(px + d - 17 * z, py + 6, px + d - 10 * z, py - 18 * z, px + d * 1.2, py - 30 * z); c.bezierCurveTo(px + d + 10 * z, py - 18 * z, px + d + 17 * z, py + 6, px + d * 0.6, py + 13 * z); c.fill(); } }
  if (k === 'olma') { L(-0.5, 34, 12, 96, 6, -22); L(-2.4, 30, 11, 100, -8, -20); dot(c, -16, 14, 22, shade(c, -16, 14, 22, '#ff8f78', '#b91a18'), 23); dot(c, 17, 14, 22, shade(c, 17, 14, 22, '#ff9c80', '#c4211c'), 23); dot(c, 0, 2, 22, shade(c, 0, 2, 22, '#ffab90', '#cf2620'), 23); line(c, '#6b4526', 4, 0, -16, 2, -26, 7, -33); }
  if (k === 'nihol') { line(c, '#7a5333', 5, 0, 24, 2, 0, 0, -30); for (let i = 0; i < 18; i++) broad(c, (r() - 0.5) * 24, -36 + r() * 36, -Math.PI / 2 + (r() - 0.5) * 2.7, 25, 8, 96 + r() * 18, 50, 34 + r() * 14); const g = c.createLinearGradient(-20, 0, 20, 0); g.addColorStop(0, '#d9835a'); g.addColorStop(1, '#a5502c'); c.fillStyle = g; c.beginPath(); c.moveTo(-20, 20); c.lineTo(20, 20); c.lineTo(14, 48); c.lineTo(-14, 48); c.fill(); c.fillRect(-23, 14, 46, 9); }
  if (k === 'pomidor') { for (const a of [-2.4, -1.9, -1.2, -0.7]) L(a, 34, 10, 108, 0, -10); for (const [px, py, R] of [[-20, 12, 20], [20, 12, 20], [0, 22, 22]]) { dot(c, px, py, R, shade(c, px, py, R, '#ff8a70', '#c01f16'), R * 0.9); for (let q = 0; q < 5; q++) leaf(c, px, py - R * 0.72, -1.57 + (q - 2) * 0.75, R * 0.6, 3, 108, 48, 34); } }
  if (k === 'tarvuz') { L(-2.3, 36, 12, 110, -4, -18); L(-0.8, 36, 12, 110, 4, -18); dot(c, -6, 10, 34, shade(c, -6, 10, 34, '#7fc25a', '#1e5c2b'), 29); for (let q = -3; q <= 3; q++) line(c, '#174a22', 5, -6 + q * 9.5, 10 - Math.sqrt(Math.max(0, 1 - (q / 3.6) ** 2)) * 27, -6 + q * 12.5, 10, -6 + q * 9.5, 10 + Math.sqrt(Math.max(0, 1 - (q / 3.6) ** 2)) * 27); c.save(); c.translate(26, 26); c.rotate(-0.25); c.fillStyle = '#2f7d3a'; c.beginPath(); c.arc(0, 0, 23, 0, Math.PI); c.fill(); c.fillStyle = '#f3f7dc'; c.beginPath(); c.arc(0, 0, 20, 0, Math.PI); c.fill(); c.fillStyle = '#ef4038'; c.beginPath(); c.arc(0, 0, 17.5, 0, Math.PI); c.fill(); for (const [a, b] of [[-9, 5], [0, 9], [9, 5], [-4, 4], [5, 3]]) dot(c, a, b, 1.5, '#221a14', 2.4); c.restore(); }
  if (k === 'qovun') { L(-2.3, 34, 14, 94, -4, -16); L(-0.8, 34, 14, 94, 4, -16); dot(c, 0, 12, 37, shade(c, 0, 12, 37, '#ffe48a', '#d3931a'), 27, -0.12); for (let q = -3; q <= 3; q++) line(c, '#fbeab6', 2, q * 10, 12 - Math.sqrt(Math.max(0, 1 - (q / 3.7) ** 2)) * 25, q * 13, 12, q * 10, 12 + Math.sqrt(Math.max(0, 1 - (q / 3.7) ** 2)) * 25); for (const q of [-12, 0, 12]) line(c, '#fbeab6', 1.6, -32 + Math.abs(q) * 0.5, 12 + q, 0, 15 + q * 1.15, 32 - Math.abs(q) * 0.5, 9 + q); }
  if (k === 'karam') { for (let q = 0; q < 9; q++) broad(c, 0, 24, -Math.PI * (q + 0.5) / 9, 48, 21, 112, 32, 38 + (q % 2) * 7); dot(c, 0, 10, 26, shade(c, 0, 10, 26, '#e2f2b4', '#7fb354'), 24); for (const q of [-0.8, -0.35, 0.1, 0.55]) line(c, '#f1f9d4', 2, 0, 32, q * 22, 12, q * 27, -8); }
  if (k === 'paxta') { for (const a of [-2.5, -1.9, -1.2, -0.6]) L(a, 40, 15, 112, 0, 6); line(c, '#7a4a35', 4, 0, 46, 0, 0); for (const [px, py, R] of [[-19, -4, 15], [20, -2, 15], [0, 16, 17], [0, -24, 13]]) boll(c, px, py, R, r); }
  if (k === 'makka') { for (const [px, a] of [[-13, -0.32], [14, 0.3]]) { c.save(); c.translate(px, 18); c.rotate(a); dot(c, 0, -20, 13, shade(c, 0, -20, 24, '#ffe27a', '#d9920f'), 34); for (let q = 0; q < 11; q++) for (const w of [-8, -3, 3, 8]) if (Math.hypot(w / 12, (q - 5) / 6) < 1) dot(c, w, -48 + q * 5.4, 2.4, q % 2 ? '#fff0a8' : '#e8ac22', 2.2); leaf(c, 0, 24, -1.95, 58, 11, 98, 48, 36); leaf(c, 0, 24, -1.2, 58, 11, 94, 48, 42); c.restore(); } }
  if (k === 'kungaboqar') { line(c, '#4f8a35', 6, 0, 50, 0, 0); L(-0.4, 34, 13, 100, 0, 38); L(-2.75, 34, 13, 96, 0, 40); sunflower(c, 0, -8, 24, r); }
  if (k === 'beda') { for (let i = 0; i < 9; i++) { const px = -30 + i * 7.5, h = 44 + r() * 22; line(c, '#4a8a35', 2.6, px * 0.6, 44, px, 44 - h / 2, px * 1.1, 44 - h); for (let q = 0; q < 6; q++) for (const w of [-0.8, 0, 0.8]) leaf(c, px * (0.7 + q * 0.06), 38 - q * h / 7, -1.57 + w, 12, 4, 104, 46, 36 + r() * 10); for (let q = 0; q < 8; q++) dot(c, px * 1.1 + (r() - 0.5) * 9, 42 - h + (r() - 0.5) * 12, 3, `hsl(${272 + r() * 14} 52% ${60 + r() * 12}%)`); } }
  if (k === 'bugdoy') for (let i = 0; i < 7; i++) { const px = -30 + i * 10, a = (i - 3) * 0.16; c.save(); c.translate(px * 0.35, 46); c.rotate(a); line(c, '#cfa044', 2.6, 0, 0, 0, -58); for (let q = 0; q < 7; q++) for (const w of [-1, 1]) dot(c, w * 3.6, -52 - q * 5.4, 4.6, w > 0 ? '#e0a52e' : '#f6cd62', 2.8, w * 0.9 - 1.57); line(c, '#f0d98a', 1.2, 0, -88, 0, -104); c.restore(); }
  c.restore();
}
/** O'sish bosqichi: 0 urug', 1 nihol, 2 yosh o'simlik, 3 gullagan, 4 hosil */
export function stagePic(k: CropId, stage: number): string {
  const cv = canvas(128, 128), c = cv.getContext('2d')!, r = rng(stage + 30);
  if (stage < 4) { dot(c, 64, 104, 54, '#2e1c10', 17); for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = Math.sqrt(r()); dot(c, 64 + Math.cos(a) * d * 51, 101 + Math.sin(a) * d * 14, 2 + r() * 3.4, `hsl(${22 + r() * 9} ${34 + r() * 14}% ${16 + r() * 17}%)`); } }
  const tint = `#${CROPS[k].tint.toString(16).padStart(6, '0')}`;
  if (stage === 0) for (const [x, y] of [[48, 92], [70, 88], [82, 97]]) dot(c, x, y, 10, shade(c, x, y, 10, '#f6e3b4', k === 'kartoshka' ? '#b98a45' : tint), 7.5, 0.3);
  if (stage === 1) { line(c, '#6fae3f', 5, 64, 100, 62, 80, 64, 62); broad(c, 64, 66, -0.5, 32, 11, 96, 52, 42); broad(c, 64, 70, -2.6, 32, 11, 100, 50, 38); broad(c, 64, 62, -1.5, 22, 8, 92, 54, 48); }
  if (stage === 2) for (let i = 0; i < 26; i++) { const a = -Math.PI * (0.08 + r() * 0.84), d = r() * 34; broad(c, 64 + Math.cos(a) * d, 98 + Math.sin(a) * d * 1.7, a + (r() - 0.5), 26, 9, 98 + r() * 12, 46, 30 + i * 0.7); }
  if (stage === 3) { for (let i = 0; i < 38; i++) { const a = -Math.PI * (0.05 + r() * 0.9), d = r() * 42; broad(c, 64 + Math.cos(a) * d, 100 + Math.sin(a) * d * 1.9, a + (r() - 0.5), 28, 10, 98 + r() * 12, 46, 28 + i * 0.6); } for (const [x, y] of [[38, 34], [64, 20], [90, 36], [54, 44], [78, 50]]) blossom(c, x, y, 5.5, k === 'kartoshka' || k === 'olma' || k === 'piyoz' || k === 'sabzi' ? '#fffdf4' : k === 'beda' ? '#c9a6f2' : k === 'gul' ? '#ff7ba0' : k === 'paxta' ? '#fff3d0' : '#ffe04a', '#eba51f'); }
  if (stage === 4) { const g = c.createRadialGradient(64, 66, 20, 64, 66, 62); g.addColorStop(0, '#ffc93080'); g.addColorStop(1, '#ffc93000'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); picture(c, k, 64, 66, 1.05); }
  return cv.toDataURL();
}
export const cropPic = (k: CropId) => { const cv = canvas(128, 128); picture(cv.getContext('2d')!, k, 64, 62, 1.18); return cv.toDataURL(); };

/* ---------- Yer jihozlari: taxta belgi, panjara, qop, jo'mrak, leyka ---------- */
/** Och bo'yalgan taxta lavha: tepasida rasm, pastida yashil yo'lak va oq yozuv. Uzoqdan ham, har ikki tomondan ham o'qiladi */
function plank(W: number, H: number, seed: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = canvas(W, H), c = cv.getContext('2d')!, r = rng(seed), n = 4, h = H / n; for (let i = 0; i < n; i++) { const l = 88 + r() * 4; c.fillStyle = `hsl(${40 + r() * 5} 46% ${l}%)`; c.fillRect(0, i * h, W, h); for (let q = 0; q < 26; q++) { const y = i * h + r() * h, a = r() * 5; c.strokeStyle = `hsl(36 34% ${l - 8 - r() * 14}% / ${0.12 + r() * 0.24})`; c.lineWidth = 0.7 + r() * 1.6; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * 0.3, y + a, W * 0.66, y - a, W, y + r() * 3); c.stroke(); } }
  draw(c); for (let i = 1; i < n; i++) { c.fillStyle = '#4a2e1788'; c.fillRect(0, i * h - 1.5, W, 3); c.fillStyle = '#ffffff44'; c.fillRect(0, i * h + 1.5, W, 1.5); } for (let i = 0; i < 260; i++) { const e = r() < 0.5, x = e ? r() * W : r() < 0.5 ? r() * 16 : W - r() * 16, y = e ? (r() < 0.5 ? r() * 12 : H - r() * 12) : r() * H; c.fillStyle = `rgba(122,82,48,${r() * 0.55})`; c.fillRect(x, y, 2 + r() * 9, 1 + r() * 2.4); }
  c.strokeStyle = '#6b4526'; c.lineWidth = 12; c.strokeRect(6, 6, W - 12, H - 12); for (const x of [30, W - 30]) for (const y of [30, H - 30]) { dot(c, x, y, 8, '#3b3f42'); dot(c, x - 2, y - 2, 5, '#a9b2b7'); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const board = (k: CropId) => plank(512, 320, k.length * 7 + k.charCodeAt(0), c => { c.fillStyle = '#2f7d3a'; c.fillRect(0, 206, 512, 114); c.fillStyle = '#25632e'; c.fillRect(0, 206, 512, 7); picture(c, k, 256, 112, 1.75); c.font = '700 88px Rubik, sans-serif'; c.textAlign = 'center'; const name = CROPS[k].name, w = Math.min(420, c.measureText(name).width); c.fillStyle = '#17401f'; c.fillText(name, 258, 294, w); c.fillStyle = '#ffffff'; c.fillText(name, 256, 291, w); });
let freeMap: THREE.Texture | undefined;
/** Hali olinmagan dala lavhasi: haydalsa, yer o'yinchiniki bo'ladi */
export function plotSign(): THREE.Group {
  const g = new THREE.Group(), W = 3.4, H = 1.42; freeMap ??= plank(768, 320, 41, c => { c.fillStyle = '#e8911c'; c.fillRect(0, 0, 768, 150); c.fillStyle = '#c77612'; c.fillRect(0, 143, 768, 7); c.textAlign = 'center'; c.font = '700 104px Rubik, sans-serif'; c.fillStyle = '#8a4e08'; c.fillText("BO'SH YER", 387, 117); c.fillStyle = '#ffffff'; c.fillText("BO'SH YER", 384, 113); c.fillStyle = '#3a2412'; c.font = '700 62px Rubik, sans-serif'; c.fillText("Haydang, sizniki bo'ladi", 384, 252, 690); });
  const mat = new THREE.MeshLambertMaterial({ map: freeMap }); for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); f.position.set(0, 2.32, s * 0.055); if (s < 0) f.rotation.y = Math.PI; f.castShadow = true; g.add(f); }
  const p: Part[] = [box(W, H, 0.1, 0x7a5230, 0, 2.32, 0), box(W + 0.5, 0.1, 0.3, 0x6b4526, 0, 3.12, 0)]; for (const s of [-1, 1]) p.push(box(0.17, 3.1, 0.17, 0x8a5f39, s * (W / 2 + 0.1), 1.55, 0), box(0.3, 0.16, 0.3, 0x8f8a80, s * (W / 2 + 0.1), 0.06, 0)); g.add(group(joined(p))); return g;
}
const cyl = (r1: number, r2: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0) => solid(new THREE.CylinderGeometry(r1, r2, h, 14).rotateX(rx).rotateZ(rz), c, x, y, z);
/** Belgi yuzi +z ga qaragan. Atrofida qop, yashik, jo'mrak, shlang, leyka, toshlar */
export function yardCorner(k: CropId): THREE.Group {
  const g = new THREE.Group(), map = board(k), mat = new THREE.MeshLambertMaterial({ map }), sign = new THREE.Group();
  for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.88), mat); f.position.z = s * 0.075; if (s < 0) f.rotation.y = Math.PI; f.castShadow = true; sign.add(f); }
  sign.add(group(joined([box(2.84, 1.7, 0.13, 0x7a5230)]))); sign.position.set(0, 2.25, 0.16); g.add(sign);
  const p: Part[] = [...[-1.58, 1.58].flatMap(x => [box(0.17, 3.3, 0.19, 0x8a5f39, x, 1.62, 0.16), box(0.23, 0.07, 0.25, 0x6f4a2a, x, 3.29, 0.16)]), box(3.5, 0.1, 0.3, 0x6b4526, 0, 3.24, 0.16)], tint = CROPS[k].tint;
  // Qop
  const sack = solid(new THREE.LatheGeometry([[0.02, 0], [0.42, 0.02], [0.52, 0.22], [0.5, 0.55], [0.4, 0.8], [0.44, 0.92], [0.47, 0.95], [0.4, 0.93], [0.36, 0.84]].map(([a, b]) => new THREE.Vector2(a, b)), 16), 0xb99a68, -1.95, 0, -0.5); p.push(sack, cyl(0.425, 0.425, 0.05, 0x8c7146, -1.95, 0.78, -0.5));
  const r = rng(3); for (let i = 0; i < 11; i++) { const a = i * 2.4, d = i ? 0.24 : 0; p.push(solid(new THREE.IcosahedronGeometry(0.15, 1).scale(1.1, 0.9, 1), tint, -1.95 + Math.cos(a) * d, 0.9 + (i % 3) * 0.05, -0.5 + Math.sin(a) * d)); }
  // Yashik
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) p.push(box(1, 0.17, 0.04, i % 2 ? 0xc9955a : 0xb98147, -0.75, 0.14 + i * 0.21, -0.5 + s * 0.34), box(0.04, 0.17, 0.66, i % 2 ? 0xb98147 : 0xc9955a, -0.75 + s * 0.49, 0.14 + i * 0.21, -0.5)); } p.push(box(0.96, 0.05, 0.66, 0x8a5c33, -0.75, 0.06, -0.5)); for (let i = 0; i < 14; i++) p.push(solid(new THREE.IcosahedronGeometry(0.14, 1), tint, -1.12 + (i % 5) * 0.185, 0.42 + (i % 2) * 0.06, -0.72 + Math.floor(i / 5) * 0.22));
  // Jo'mrak va ko'k shlang
  p.push(box(0.14, 1.05, 0.14, 0x9a6a3c, 1, 0.52, -0.2), cyl(0.035, 0.035, 0.26, 0x9aa6ad, 1, 0.92, -0.32, Math.PI / 2), cyl(0.04, 0.03, 0.15, 0x9aa6ad, 1, 0.85, -0.45), cyl(0.09, 0.09, 0.03, 0x9aa6ad, 1, 1.05, -0.35), cyl(0.02, 0.02, 0.12, 0x9aa6ad, 1, 0.99, -0.35));
  const hose = new THREE.CatmullRomCurve3([[1, 0.78, -0.45], [1.02, 0.35, -0.5], [0.85, 0.05, -0.5], [0.35, 0.05, -0.35], [0.3, 0.05, -0.75], [0.85, 0.05, -0.88], [1.35, 0.05, -0.62], [1.4, 0.06, -1.1], [1.25, 0.07, -1.9]].map(q => new THREE.Vector3(...(q as [number, number, number])))); p.push(solid(new THREE.TubeGeometry(hose, 60, 0.045, 6), 0x2288cf));
  // Leyka
  p.push(cyl(0.2, 0.23, 0.42, 0xa3afb5, 1.95, 0.22, -0.5), cyl(0.21, 0.2, 0.03, 0x7c888f, 1.95, 0.44, -0.5), solid(new THREE.TorusGeometry(0.18, 0.02, 6, 14, Math.PI), 0x7c888f, 1.95, 0.44, -0.5)); const spout = cyl(0.03, 0.05, 0.5, 0xa3afb5, 0, 0, 0); spout.geo.rotateZ(-0.85).translate(2.32, 0.34, -0.5); const rose = cyl(0.09, 0.04, 0.09, 0x7c888f, 0, 0, 0); rose.geo.rotateZ(-0.85).translate(2.52, 0.51, -0.5); p.push(spout, rose);
  for (const [x, z, s, h] of [[3.1, -0.45, 0.36, 0x9b958b], [-2.75, -0.45, 0.26, 0x8d877d], [3.65, -0.6, 0.2, 0xa8a297], [0.2, -0.2, 0.13, 0x9b958b]]) p.push(solid(new THREE.IcosahedronGeometry(s, 1).scale(1.3, 0.72, 1), h, x, s * 0.3, z)); void r;
  g.add(group(joined(p))); return g;
}
/** Ikki yog'och reykali panjara, x bo'ylab */
export function fence(len: number): Model { const p: Part[] = [], n = Math.round(len / 2.8), r = rng(n); for (let i = 0; i <= n; i++) { const x = -len / 2 + len * i / n; p.push(box(0.2, 1.15, 0.2, 0x8a5f39, x, 0.56, 0), box(0.23, 0.05, 0.23, 0x6f4a2a, x, 1.15, 0)); if (i < n) for (const y of [0.42, 0.86]) { const b = box(len / n, 0.15, 0.07, r() > 0.5 ? 0xa5733f : 0x99683a); b.geo.rotateZ((r() - 0.5) * 0.018).translate(x + len / n / 2, y, 0.02); p.push(b); } } return joined(p); }
/** Olma daraxtidagi olmalar joyi (daraxt markaziga nisbatan) */
export const APPLES = (() => { const r = rng(21), out: [number, number, number][] = []; for (let i = 0; i < 30; i++) { const a = i * 2.4, y = (r() * 2 - 0.9), R = Math.sqrt(Math.max(0.1, 1 - y * y * 0.8)) * (1.75 + r() * 0.35); out.push([Math.cos(a) * R, 2.75 + y * 1.05, Math.sin(a) * R]); } return out; })();
