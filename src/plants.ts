// Ekinlar ko'rinishi, yashiklar, yer belgilari. Har bir ekin rasmi kod bilan chiziladi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CROPS, type CropId } from './config';
import { box, group, joined, solid, type Model } from './models';
import { canvas, leaf, leafMaterial, leafTexture } from './trees';

type C2 = CanvasRenderingContext2D;
const rng = (seed: number) => { let a = seed * 131 + 7; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
const line = (c: C2, color: string, w: number, ...p: number[]) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); if (p.length > 4) c.quadraticCurveTo(p[2], p[3], p[4], p[5]); else c.lineTo(p[2], p[3]); c.stroke(); };
const dot = (c: C2, x: number, y: number, r: number, color: string, ry = r, a = 0) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, r, ry, a, 0, 7); c.fill(); };

/** Bir qator ekin: eni 256, bo'yi 128 (yuqoridan pastga), yon chetlari ulanib ketadi */
const DRAW: Record<Exclude<CropId, 'olma'>, (c: C2, r: () => number) => void> = {
  beda(c, r) { for (let i = 0; i < 62; i++) { const x = r() * 256, h = 58 + r() * 58, b = (r() - 0.5) * 22; line(c, `hsl(${96 + r() * 16} 42% ${26 + r() * 12}%)`, 2, x, 128, x + b * 0.3, 128 - h / 2, x + b, 128 - h); for (let k = 0; k < 8; k++) { const t = 0.25 + r() * 0.75; for (const s of [-1, 0, 1]) leaf(c, x + b * t * t, 128 - h * t, -Math.PI / 2 + s * 0.8 + (r() - 0.5), 9 + r() * 5, 3.4, 98 + r() * 18, 44, 32 + r() * 14); } if (i % 3 === 0) for (let k = 0; k < 9; k++) dot(c, x + b + (r() - 0.5) * 8, 128 - h - 1 + (r() - 0.5) * 12, 2.3, `hsl(${272 + r() * 14} 52% ${58 + r() * 14}%)`); } },
  bugdoy(c, r) { for (let i = 0; i < 74; i++) { const x = r() * 256, h = 74 + r() * 30, b = (r() - 0.5) * 20; line(c, `hsl(${42 + r() * 8} 55% ${48 + r() * 12}%)`, 1.7, x, 128, x + b * 0.2, 128 - h / 2, x + b, 128 - h); if (i % 2) leaf(c, x + b * 0.2, 128 - h * 0.45, -Math.PI / 2 + (r() - 0.5) * 2, 24, 2.4, 46, 48, 54); const a = Math.atan2(-h / 2, b * 0.8); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const px = x + b + Math.cos(a) * k * 3, py = 128 - h + Math.sin(a) * k * 3; dot(c, px + s * 1.8, py, 2.6, `hsl(${40 + r() * 6} 72% ${54 + r() * 14}%)`, 1.7, a); line(c, 'hsl(46 60% 66%)', 0.8, px, py, px + Math.cos(a + s * 0.35) * 11, py + Math.sin(a + s * 0.35) * 11); } } },
  sabzi(c, r) { for (let i = 0; i < 11; i++) { const x = 12 + i * 23.3, n = 9; dot(c, x, 124, 7.5, '#f07c1e', 9); line(c, '#ffa24d', 1.5, x - 4, 119, x + 4, 119); for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + (k / (n - 1) - 0.5) * 1.9 + (r() - 0.5) * 0.2, L = 62 + r() * 42, ex = x + Math.cos(a) * L * 0.8, ey = 116 + Math.sin(a) * L; line(c, 'hsl(98 46% 34%)', 1.8, x, 117, x + Math.cos(a) * L * 0.25, 116 + Math.sin(a) * L * 0.6, ex, ey); for (let q = 0; q < 17; q++) { const t = 0.3 + q / 17 * 0.7, px = x + (ex - x) * t, py = 117 + (ey - 117) * t; for (const s of [-1, 1]) line(c, `hsl(${96 + r() * 14} 50% ${34 + r() * 16}%)`, 1.3, px, py, px + Math.cos(a + s * 0.9) * 10 * (1.25 - t), py + Math.sin(a + s * 0.9) * 10 * (1.25 - t)); } } } },
  kartoshka(c, r) { for (let i = 0; i < 9; i++) { const x = 14 + i * 28.4; for (let k = 0; k < 46; k++) { const a = -Math.PI * r(), d = 10 + r() * 52, px = x + Math.cos(a) * d * 0.62, py = 122 + Math.sin(a) * d * 1.35; leaf(c, px, py, a + (r() - 0.5) * 1.6, 19 + r() * 8, 8.5, 104 + r() * 16, 38, 25 + r() * 15); } for (let k = 0; k < 2; k++) { const px = x + (r() - 0.5) * 36, py = 42 + r() * 40; for (let q = 0; q < 5; q++) dot(c, px + Math.cos(q * 1.257) * 2.6, py + Math.sin(q * 1.257) * 2.6, 2.1, i % 2 ? '#fdfdf6' : '#d9c6f2'); dot(c, px, py, 1.5, '#f6c33a'); } } },
  piyoz(c, r) { for (let i = 0; i < 13; i++) { const x = 10 + i * 19.7; for (let k = 0; k < 7; k++) { const L = 66 + r() * 42, b = (k - 3) * 6 + (r() - 0.5) * 8; line(c, `hsl(${128 + r() * 20} 34% ${32 + r() * 17}%)`, 4.4, x + (k - 3) * 0.7, 116, x + b * 0.3, 116 - L * 0.6, x + b * 1.3, 116 - L); } dot(c, x, 120, 8.5, '#c9803d', 8); line(c, '#e8b071', 1.6, x - 3, 126, x - 5, 119, x - 1, 113); } },
  gul(c, r) { const hue = [352, 332, 44, 14, 288, 0]; for (let i = 0; i < 15; i++) { const x = 9 + i * 17, h = 74 + r() * 30, y = 128 - h, u = hue[Math.floor(r() * 6)], white = r() < 0.14, L = white ? 92 : 56; line(c, 'hsl(104 40% 34%)', 3, x, 128, x + (r() - 0.5) * 8, 128 - h / 2, x, y + 8); for (const s of [-1, 1]) leaf(c, x, 126, -Math.PI / 2 + s * (0.25 + r() * 0.25), 52 + r() * 16, 7, 108 + r() * 12, 36, 33 + r() * 9); for (const [dx, w, l] of [[-5, 6, 0], [5, 6, -4], [0, 6.5, 6]]) { c.fillStyle = `hsl(${u} ${white ? 10 : 76}% ${L + l}%)`; c.beginPath(); c.moveTo(x + dx, y + 12); c.bezierCurveTo(x + dx - w * 1.5, y + 8, x + dx - w, y - 8, x + dx * 1.1, y - 15); c.bezierCurveTo(x + dx + w, y - 8, x + dx + w * 1.5, y + 8, x + dx, y + 12); c.fill(); } } },
  nihol(c, r) { for (let i = 0; i < 5; i++) { const x = 26 + i * 51; line(c, '#c79a5e', 3, x + 7, 128, x + 7, 40); line(c, '#6b4d33', 3.4, x, 128, x + (r() - 0.5) * 6, 70, x, 22); for (let k = 0; k < 44; k++) { const t = r(), y = 14 + t * 66, d = (8 + Math.sin(t * 3.1) * 15) * (r() * 2 - 1), a = Math.atan2(-6, d); if (k % 4 === 0) line(c, '#6b4d33', 1.3, x, y + 8, x + d, y); leaf(c, x + d, y, a + (r() - 0.5), 13 + r() * 5, 5, 90 + r() * 18, 46, 34 + r() * 16); } } },
};
/** [balandlik, qatorlar soni, tebranish] */
const FORM: Record<Exclude<CropId, 'olma'>, [number, number, number]> = { beda: [0.72, 4, 0.9], bugdoy: [1.12, 4, 1.1], sabzi: [0.6, 3, 0.7], kartoshka: [0.72, 3, 0.4], piyoz: [0.66, 3, 0.5], gul: [0.72, 3, 0.6], nihol: [1.55, 2, 0.5] };
export interface Plant { geo: THREE.BufferGeometry; mat: THREE.Material }
export function plants(): Record<Exclude<CropId, 'olma'>, Plant> {
  const out = {} as Record<Exclude<CropId, 'olma'>, Plant>;
  (Object.keys(DRAW) as (keyof typeof DRAW)[]).forEach((k, n) => {
    const cv = canvas(256, 128), [h, rows, sway] = FORM[k]; DRAW[k](cv.getContext('2d')!, rng(n + 3));
    // Har bir o'simlik o'z joyida, tasodifiy burilgan va biroz yon tashlagan: tepadan ham to'liq ko'rinadi
    const quads: THREE.BufferGeometry[] = [], r = rng(n + 40), per = k === 'nihol' ? 3 : 5, wide = k === 'nihol' ? 0.62 : 2 / rows * 1.25;
    for (let i = 0; i < rows; i++) for (let j = 0; j < per; j++) {
      const z = ((i + 0.5) / rows - 0.5) * 2 + (r() - 0.5) * 0.12, x = ((j + 0.5) / per - 0.5) * 2 + (r() - 0.5) * 0.16, yaw = r() * 3.14, big = 0.86 + r() * 0.26;
      for (const t of [0, 1]) { const q = new THREE.PlaneGeometry(wide * big, h * big).translate(0, h * big / 2, 0).rotateX(k === 'nihol' ? 0 : (t ? -1 : 1) * (0.28 + r() * 0.3)).rotateY(yaw + t * 1.57).translate(x, -0.02, z), u = q.attributes.uv, span = k === 'nihol' ? 0.2 : wide / 2, o = k === 'nihol' ? Math.floor(r() * 5) / 5 : r(); for (let v = 0; v < u.count; v++) u.setX(v, o + u.getX(v) * span); quads.push(q); }
    }
    const geo = mergeGeometries(quads), N = geo.attributes.normal, P = geo.attributes.position, col = new Float32Array(P.count * 3);
    for (let i = 0; i < N.count; i++) { N.setXYZ(i, 0, 1, 0); const s = P.getY(i) < 0.1 ? 0.55 : 1.1; col.set([s, s, s], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); const map = leafTexture(cv, [90, 110, 50]); map.wrapS = THREE.RepeatWrapping;
    out[k] = { geo, mat: leafMaterial(map, sway, false) };
  });
  return out;
}

/* ---------- Yashik: yog'och idish va uyum ---------- */
export function crate(): { wood: Model; heap: Model } {
  const w: Model = [box(1.3, 0.12, 1.3, 0x9a6a3c, 0, 0.12, 0)];
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) w.push(box(1.36, 0.2, 0.05, i % 2 ? 0xc9955a : 0xba8449, 0, 0.32 + i * 0.25, s * 0.65), box(0.05, 0.2, 1.3, i % 2 ? 0xba8449 : 0xc9955a, s * 0.66, 0.32 + i * 0.25, 0)); for (const t of [-1, 1]) w.push(box(0.1, 1.2, 0.1, 0x8a5c33, s * 0.6, 0.6, t * 0.6)); w.push(box(0.14, 0.1, 1.3, 0x7a4f2b, s * 0.45, 0.05, 0)); }
  const h: Model = [], r = rng(5); for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.56, k = 0.78 + r() * 0.3; const g = solid(new THREE.IcosahedronGeometry(0.15 + r() * 0.04, 1).scale(1, 0.9, 1), 0xffffff, Math.cos(a) * d, 1.14 + (0.56 - d) * 0.32, Math.sin(a) * d); (g.geo.attributes.color.array as Float32Array).fill(k); h.push(g); }
  const base = box(1.24, 0.1, 1.24, 0xffffff, 0, 1.06, 0); (base.geo.attributes.color.array as Float32Array).fill(0.6); h.push(base);
  return { wood: joined(w), heap: joined(h) };
}

/* ---------- Belgi: ekinning rasmi va nomi ---------- */
function picture(c: C2, k: CropId, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s, s); const r = rng(9);
  if (k === 'sabzi') { for (const a of [-0.5, -0.2, 0.15, 0.45]) leaf(c, 0, -22, -Math.PI / 2 + a, 38, 5, 105, 50, 38); c.fillStyle = '#f47c1c'; c.beginPath(); c.moveTo(-15, -22); c.quadraticCurveTo(0, -30, 15, -22); c.quadraticCurveTo(12, 18, 0, 46); c.quadraticCurveTo(-12, 18, -15, -22); c.fill(); for (const q of [-8, 6, 20]) line(c, '#c95d0c', 2.4, -8 + q * 0.1, q, 3, q + 2); }
  if (k === 'kartoshka') { dot(c, -12, 10, 27, '#c99b5f', 20, 0.3); dot(c, 17, -6, 23, '#dcb377', 17, -0.4); for (const [a, b] of [[-22, 6], [-8, 16], [10, -10], [24, -4], [-2, 2]]) dot(c, a, b, 2.4, '#96683a', 1.6); }
  if (k === 'piyoz') { for (const a of [-0.3, 0, 0.3]) leaf(c, 0, -16, -Math.PI / 2 + a, 30, 4, 110, 45, 40); c.fillStyle = '#cf8237'; c.beginPath(); c.moveTo(0, -24); c.bezierCurveTo(10, -8, 32, -6, 30, 16); c.bezierCurveTo(28, 38, -28, 38, -30, 16); c.bezierCurveTo(-32, -6, -10, -8, 0, -24); c.fill(); for (const q of [-14, 0, 14]) line(c, '#f0b56e', 2, 0, -18, q * 1.6, 8, q * 0.6, 32); }
  if (k === 'gul') { line(c, '#3f8a35', 5, 0, 46, 3, 20, 0, -6); leaf(c, 0, 40, -2.1, 40, 8, 108, 42, 36); leaf(c, 0, 40, -1, 38, 8, 112, 42, 40); for (const [d, h, q] of [[-10, '#e23a62', 0], [10, '#d62e58', 0], [0, '#ff6b8c', 4]] as [number, string, number][]) { c.fillStyle = h; c.beginPath(); c.moveTo(d, q); c.bezierCurveTo(d - 18, -4, d - 12, -30, d * 1.2, -42); c.bezierCurveTo(d + 12, -30, d + 18, -4, d, q); c.fill(); } }
  if (k === 'olma') { dot(c, -10, 8, 24, '#dc2b24', 27); dot(c, 11, 8, 23, '#e8433a', 27); line(c, '#6b4526', 4, 0, -14, 3, -26, 8, -34); leaf(c, 4, -24, -0.4, 26, 7, 100, 50, 40); dot(c, -17, -2, 5, '#ff9a8c', 8, 0.4); }
  if (k === 'nihol') { line(c, '#7a5333', 5, 0, 24, 2, 0, 0, -30); for (let i = 0; i < 15; i++) leaf(c, (r() - 0.5) * 26, -34 + r() * 34, -Math.PI / 2 + (r() - 0.5) * 2.6, 23, 8, 96 + r() * 18, 50, 36 + r() * 12); c.fillStyle = '#b5623a'; c.beginPath(); c.moveTo(-20, 20); c.lineTo(20, 20); c.lineTo(14, 46); c.lineTo(-14, 46); c.fill(); c.fillStyle = '#cf7849'; c.fillRect(-23, 15, 46, 9); }
  c.restore();
}
export function yardSign(k: CropId): THREE.Group {
  const cv = canvas(256, 192), c = cv.getContext('2d')!; c.fillStyle = '#f7ecd0'; c.fillRect(0, 0, 256, 192); c.strokeStyle = '#7a5230'; c.lineWidth = 12; c.strokeRect(6, 6, 244, 180); picture(c, k, 128, 76, 1.12);
  c.fillStyle = '#4a2f1a'; c.font = '700 34px Rubik, sans-serif'; c.textAlign = 'center'; c.fillText(CROPS[k].name, 128, 172);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const g = group(joined([box(0.14, 2.3, 0.14, 0x7a5230, -0.85, 1.15, 0), box(0.14, 2.3, 0.14, 0x7a5230, 0.85, 1.15, 0), box(2.1, 1.6, 0.08, 0x8a6038, 0, 1.75, 0)]));
  for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.5), new THREE.MeshLambertMaterial({ map: t })); f.position.set(0, 1.75, s * 0.05); if (s < 0) f.rotation.y = Math.PI; g.add(f); }
  return g;
}
/** Olma daraxtidagi olmalar joyi (daraxt markaziga nisbatan) */
export const APPLES = (() => { const r = rng(21), out: [number, number, number][] = []; for (let i = 0; i < 30; i++) { const a = i * 2.4, y = (r() * 2 - 0.9), R = Math.sqrt(Math.max(0.1, 1 - y * y * 0.8)) * (1.75 + r() * 0.35); out.push([Math.cos(a) * R, 2.75 + y * 1.05, Math.sin(a) * R]); } return out; })();
