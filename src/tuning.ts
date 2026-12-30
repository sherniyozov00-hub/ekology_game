// Traktor tuningi: nomer, tonirovka, faralar, tom chiroqlari, mayoq, himoya, truba, disk, naqsh, bayroq, ostki nur, taqinchoq, signal.
// Har bir qism alohida shakl bo'lib traktor ustiga o'rnatiladi. Traktorning o'z modeli o'zgarmaydi, zavod holatiga qaytarish mumkin.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { solid, type Part } from './models';
import { KLASS, WHEELS, gear, glossy, lamp } from './tractorModel';
import { PARTS, cleanPlate, type PartId, type Plate, type Tune } from './tunes';

/** Yo'l yoritish kuchi va rangi */
export const beam = (t: Tune): { color: number; power: number } => ({ color: [0xfff6e4, 0xf1f6ff, 0xffd98c, 0xd3e5ff, 0xffffff][t.lamp ?? 0], power: [1, 1.35, 1.1, 1.5, 1.3][t.lamp ?? 0] + [0, 0.35, 0.45, 0.5][t.bar ?? 0] });
export const GLASS = [{ c: 0x2f5a68, o: 0.42, i: 0.1 }, { c: 0x26343a, o: 0.58, i: 0.16 }, { c: 0x141a1d, o: 0.76, i: 0.28 }, { c: 0x040506, o: 0.93, i: 0.42 }, { c: 0xb9ccd6, o: 0.9, i: 0.16 }, { c: 0x2f3fc4, o: 0.78, i: 0.18 }];

/* ---------- Joylar: har bir traktorda o'lchab topilgan ---------- */
interface Spot { roof: [number, number, number, number]; head: [number, number, number, number, number]; bump: [number, number, number]; rear: [number, number]; flank: [number, number, number]; pipe: [number, number, number, number]; hood: [number, number, number]; glassTop: [number, number]; side: [number, number, number, number, number]; shield: [number, number, number, number, number] }
/** roof: [balandlik, old z, orqa z, yarim eni]; head: [x, y, z, eni, bo'yi]; bump: [nomer y, z, yarim eni]; rear: [y, z]; flank: [x, y, z]; pipe: [x, past, tepa, z]; hood: [z0, z1, yarim eni]; glassTop: kabina ichidagi oyna; side: yon ko'zgu [x, y, z, eni, bo'yi]; shield: laboy [yarim eni, past, tepa, past z, tepa z] */
const box4 = (head: Spot['head'], bump: Spot['bump'], hood: Spot['hood'], roof = 3.1): Spot => ({ roof: [roof, 0.95, -0.7, 0.78], head, bump, rear: [2.7, -0.69], flank: [0.665, 0.93, 1.52], pipe: [-0.86, 1.5, 3.12, 1.16], hood, glassTop: [2.7, 0.8], side: [1.22, 2.42, 0.983, 0.23, 0.39], shield: [0.7, 1.45, 2.82, 1.118, 0.853] });
export const SPOTS: Spot[] = [
  box4([0.385, 1.47, 3.49, 0.23, 0.17], [0.8, 3.965, 0.5], [1.3, 3.2, 0.3]), box4([0.3, 1.24, 3.61, 0.22, 0.11], [0.8, 3.9, 0.45], [1.3, 3.1, 0.3]),
  box4([0.35, 1.52, 3.585, 0.25, 0.22], [0.78, 4.085, 0.56], [1.3, 3.4, 0.36], 3.2), box4([0.4, 1.56, 3.685, 0.25, 0.26], [0.78, 4.185, 0.65], [1.3, 3.5, 0.4], 3.2),
  { roof: [4.14, 1.5, -0.45, 0.8], head: [0.49, 1.77, 3.785, 0.23, 0.25], bump: [0.95, 4.465, 0.41], rear: [3.99, -0.545], flank: [1.348, 1.8, 0], pipe: [-0.555, 2.08, 3.42, 3.24], hood: [1.62, 3.58, 0.6], glassTop: [3.27, 1.3], side: [1, 3.45, 1.572, 0.14, 0.33], shield: [0.6, 1.98, 3.86, 1.385, 1.385] },
  { ...box4([0.49, 1.5, 3.13, 0.27, 0.27], [0.82, 3.79, 0.31], [1.3, 3.1, 0.24], 3.05), rear: [2.68, -0.6], flank: [0.31, 0.81, 1.9], pipe: [-0.17, 1.95, 2.95, 2.12], side: [1.14, 2.42, 0.964, 0.21, 0.27], shield: [0.7, 1.46, 2.76, 1.125, 0.99] },
  { ...box4([0.36, 1.62, 3.04, 0.2, 0.2], [1.12, 3.47, 0.2], [1.25, 2.95, 0.2], 3.05), rear: [2.7, -0.68], flank: [0.835, 1.5, 1.98], pipe: [-0.17, 1.95, 2.95, 1.72], side: [1.08, 2.44, 0.964, 0.21, 0.25], shield: [0.68, 1.46, 2.8, 1.125, 0.97] },
  { ...box4([0.37, 1.38, 3.56, 0.2, 0.12], [0.68, 4.27, 0.45], [1.25, 3.35, 0.32], 3.1), rear: [2.72, -0.7], flank: [0.74, 0.9, 1.52], pipe: [-0.89, 1.6, 3.0, 1.12], side: [1.24, 2.46, 0.964, 0.21, 0.39], shield: [0.72, 1.46, 2.84, 1.235, 0.985] },
  { ...box4([0.56, 1.1, 4.11, 0.28, 0.26], [0.95, 4.13, 0.7], [1.3, 3.5, 0.4], 3.1), rear: [2.72, -0.63], flank: [0.86, 0.92, 1.4], pipe: [-0.94, 1.6, 3.2, 1.3], side: [1.3, 2.44, 1.044, 0.21, 0.45], shield: [0.74, 1.48, 2.84, 1.145, 0.99] },
  { ...box4([0.36, 2.1, 3.35, 0.2, 0.18], [1.07, 3.745, 0.46], [1.3, 3.1, 0.4], 3.08), rear: [2.7, -0.62], flank: [1.32, 1.38, 0.5], pipe: [-0.3, 2.08, 3.05, 2.3], side: [1.2, 2.44, 1.084, 0.21, 0.33], shield: [0.74, 1.48, 2.82, 1.125, 1.05] },
  { roof: [2.2, 1.2, 0.9, 0.3], head: [0, 1.036, 2.13, 0.2, 0.2], bump: [0.82, 2.66, 0.09], rear: [0.53, -1.0], flank: [0.77, 0.9, 0], pipe: [0.34, 0.3, 0.36, -0.9], hood: [1.3, 1.8, 0.1], glassTop: [1.5, 2], side: [0.43, 1.44, 1.93, 0.13, 0.1], shield: [0.01, 1.2, 1.3, 2.2, 2.2] },
  { roof: [2.24, 2.55, 1.35, 0.6], head: [0.41, 0.98, 3.13, 0.2, 0.2], bump: [0.755, 3.17, 0.4], rear: [0.57, -1.38], flank: [0.82, 0.95, 0], pipe: [0.34, 0.32, 0.4, -1.25], hood: [1.7, 2.3, 0.1], glassTop: [2.05, 2.5], side: [0.66, 1.62, 2.622, 0.16, 0.225], shield: [0.555, 1.24, 2.1, 2.73, 2.5] },
  { roof: [4, 1.85, 0.2, 0.78], head: [0.8, 2.12, 2.16, 0.24, 0.14], bump: [1.62, 2.2, 0.5], rear: [2.05, -4.62], flank: [1.42, 1.75, -2.9], pipe: [-0.95, 3, 3.95, -3.3], hood: [-4, -2.4, 0.9], glassTop: [3.6, 1.7], side: [1.22, 3.32, 1.883, 0.23, 0.39], shield: [0.7, 2.35, 3.72, 2.018, 1.753] },
];
SPOTS[KLASS].pipe[0] = -0.555;

const box = (w: number, h: number, d: number, c: number, x = 0, y = 0, z = 0) => solid(new THREE.BoxGeometry(w, h, d), c, x, y, z);
const rod = (r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0, n = 12) => solid(new THREE.CylinderGeometry(r, r, h, n).rotateX(rx).rotateZ(rz), c, x, y, z);
const FACE = Math.PI / 2;
const tube = (pts: number[][], r: number, c: number) => solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.12), pts.length * 7, r, 8), c);
const chrome = glossy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.62, color: 0xf2f4fa }), 1.1);
const one = (p: Part[], mat: THREE.Material, shade = true) => { const o = new THREE.Mesh(mergeGeometries(p.map(q => q.geo)), mat); o.castShadow = shade; o.receiveShadow = true; return o; };

/* ---------- Rasmlar ---------- */
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const picture = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
/** Bayroq: ko'k, oq, yashil, orada ingichka qizil, yarim oy va 12 yulduz */
export function drawFlag(kind: number): HTMLCanvasElement {
  const [cv, c] = canvas(256, 128);
  if (kind === 1) {
    for (const [col, y, h] of [['#0099b5', 0, 41], ['#ce1126', 41, 3], ['#ffffff', 44, 40], ['#ce1126', 84, 3], ['#1eb53a', 87, 41]] as [string, number, number][]) { c.fillStyle = col; c.fillRect(0, y, 256, h); }
    c.fillStyle = '#fff'; c.beginPath(); c.arc(32, 20, 14, 0, 7); c.fill(); c.fillStyle = '#0099b5'; c.beginPath(); c.arc(38, 20, 14, 0, 7); c.fill(); c.fillStyle = '#fff';
    for (const [r, from] of [[0, 2], [1, 1], [2, 0]]) for (let i = from; i < 5; i++) { const x = 54 + i * 10, y = 10 + r * 10; c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? 1.6 : 3.9; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
  } else { c.fillStyle = '#f6f8f1'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#3e9b3a'; c.fillRect(0, 0, 256, 14); c.fillRect(0, 114, 256, 14); leaf(c, 128, 64, 44, -0.5, '#3e9b3a', '#2a7527'); }
  return cv;
}
function leaf(c: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, col: string, vein: string) {
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(-r * 0.1, -r * 0.85, r, 0); c.quadraticCurveTo(-r * 0.1, r * 0.85, -r, 0); c.fill();
  c.strokeStyle = vein; c.lineWidth = r * 0.07; c.lineCap = 'round'; c.beginPath(); c.moveTo(-r * 1.2, 0); c.lineTo(r * 0.75, 0); for (const k of [-0.4, 0, 0.35]) for (const s of [-1, 1]) { c.moveTo(r * k, 0); c.lineTo(r * (k + 0.3), s * r * 0.26); } c.stroke(); c.restore();
}
/** Naqshlar kapot bo'ylab cho'ziladi: chapdan o'ngga — kabinadan burungacha */
export function drawWrap(kind: number): HTMLCanvasElement {
  const [cv, c] = canvas(512, 256), W = 512, H = 256;
  if (kind === 1) { for (const [y, h, col] of [[74, 34, '#ffffff'], [148, 34, '#ffffff'], [64, 5, '#20262a'], [187, 5, '#20262a']] as [number, number, string][]) { c.fillStyle = col; c.fillRect(0, y, W, h); } }
  else if (kind === 2) { // atlas: suvga tushgandek chekkali rombsimon gullar
    c.fillStyle = '#fbf3df'; c.fillRect(0, 0, W, H); const C = ['#c81e4a', '#f2b51d', '#1d7d5a', '#20409a', '#7b1c62'], jag = (cx: number, cy: number, w: number, h: number, col: string) => { c.fillStyle = col; for (let i = -16; i <= 16; i++) { const k = 1 - Math.abs(i) / 16.5, e = 0.8 + 0.2 * Math.abs(Math.sin(i * 2.3 + cx)); c.fillRect(cx + i * w / 33, cy - h / 2 * k * e, w / 33 + 0.8, h * k * e); } };
    for (let i = 0; i < 5; i++) { const x = 52 + i * 102; jag(x, 128, 100, 250, C[i % 5]); jag(x, 128, 66, 178, '#fbf3df'); jag(x, 128, 48, 128, C[(i + 1) % 5]); jag(x, 128, 22, 62, C[(i + 2) % 5]); jag(x + 51, 20, 44, 84, C[(i + 3) % 5]); jag(x + 51, 236, 44, 84, C[(i + 3) % 5]); jag(x + 51, 20, 20, 40, '#fbf3df'); jag(x + 51, 236, 20, 40, '#fbf3df'); }
    c.fillStyle = '#7b1c62'; c.fillRect(0, 0, W, 7); c.fillRect(0, H - 7, W, 7);
  } else if (kind === 3) { // olov: burundan orqaga cho'zilgan tillar
    for (const [k, col] of [[1, '#e8341c'], [0.74, '#ff8a1d'], [0.46, '#ffd338']] as [number, string][]) { c.fillStyle = col; c.beginPath(); c.moveTo(W, 0); const n = 7; for (let i = 0; i < n; i++) { const y0 = i / n * H, y1 = (i + 1) / n * H, m = (y0 + y1) / 2, len = (0.42 + 0.5 * Math.abs(Math.sin(i * 2.1 + 0.6))) * W * k, x = W - len; c.lineTo(W - 34 * k, y0); c.bezierCurveTo(W - len * 0.5, y0 + 2, W - len * 0.6, m - 4, x, m - 9 + i % 2 * 14); c.bezierCurveTo(W - len * 0.45, m + 8, W - len * 0.4, y1 - 3, W - 34 * k, y1); } c.lineTo(W, H); c.fill(); }
  } else { let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 34; i++) { const x = r() * W, y = 14 + r() * (H - 28); leaf(c, x, y, 17 + r() * 21, r() * 6.3, ['#8ed15a', '#4ea63a', '#f3f7e6', '#2f7a34'][i % 4], '#00000030'); } }
  return cv;
}
/** Davlat raqami ko'rinishidagi taxtacha: chapda hudud raqami, o'ngda bayroqcha */
export function drawPlate(text: string, style: number): HTMLCanvasElement {
  const [cv, c] = canvas(512, 112), bg = hex(PARTS.plate.opts[style]?.c ?? 0xf6f7f4), ink = style >= 3 ? '#ffffff' : '#14181b', t = cleanPlate(text).trim() || 'TOZA', m = /^(\d\d) (.+)$/.exec(t);
  c.fillStyle = '#0c0e10'; c.beginPath(); c.roundRect(0, 0, 512, 112, 12); c.fill(); c.fillStyle = bg; c.beginPath(); c.roundRect(4, 4, 504, 104, 9); c.fill(); c.strokeStyle = ink; c.lineWidth = 4; c.beginPath(); c.roundRect(10, 10, 492, 92, 6); c.stroke();
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; const put = (s: string, x: number, w: number, size: number) => { c.font = `700 ${size}px Rubik, Arial, sans-serif`; const k = Math.min(1, w / c.measureText(s).width); c.save(); c.translate(x, 60); c.scale(k, 1.08); c.fillText(s, 0, 0); c.restore(); };
  let x0 = 18; if (m) { put(m[1], 56, 76, 66); c.fillRect(98, 10, 4, 92); x0 = 106; }
  const R = 440; put(m ? m[2] : t, (x0 + R) / 2, R - x0 - 14, 78); c.drawImage(drawFlag(1), R + 6, 24, 50, 27); c.font = '700 25px Rubik, Arial, sans-serif'; c.fillText('UZ', R + 31, 78);
  for (const x of [22, 490]) { c.fillStyle = '#8d979d'; c.beginPath(); c.arc(x, 56, 4, 0, 7); if (!m || x > 100) c.fill(); }
  return cv;
}
let halo: THREE.CanvasTexture | null = null;
const glowDot = () => halo ??= (() => { const [cv, c] = canvas(64, 64), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.18, '#ffffffaa'); g.addColorStop(0.5, '#ffffff2a'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return picture(cv); })();

/** Sirtga yopishadigan to'r: nurlar bilan sirt topiladi, naqsh aynan shakl ustiga yotadi */
function drape(body: THREE.Object3D, from: (u: number, v: number) => [number, number, number], dir: [number, number, number], nu: number, nv: number, off: number, jump: number): THREE.BufferGeometry | null {
  const ray = new THREE.Raycaster(), d = new THREE.Vector3(...dir), P: (THREE.Vector3 | null)[] = [], list: THREE.Mesh[] = []; body.updateMatrixWorld(true); const M = body.matrixWorld, inv = M.clone().invert(); body.traverse(o => { if ((o as THREE.Mesh).isMesh) list.push(o as THREE.Mesh); });
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { ray.set(new THREE.Vector3(...from(i / nu, j / nv)).applyMatrix4(M), d.clone().transformDirection(M)); const h = ray.intersectObjects(list, false)[0]; P.push(h ? h.point.clone().applyMatrix4(inv).addScaledVector(d, -off) : null); }
  const pos: number[] = [], uv: number[] = [], at = (i: number, j: number) => P[j * (nu + 1) + i], along = (p: THREE.Vector3) => p.dot(d);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; if (q.some(p => !p)) continue; const a = q.map(p => along(p!)); if (Math.max(...a) - Math.min(...a) > jump) continue; const t = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], out = new THREE.Vector3().subVectors(q[1]!, q[0]!).cross(new THREE.Vector3().subVectors(q[3]!, q[0]!)).dot(d) < 0; for (const k of out ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(q[k]!.x, q[k]!.y, q[k]!.z); uv.push(t[k][0] / nu, t[k][1] / nv); } }
  if (!pos.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getX(i) * d.x + n.getY(i) * d.y + n.getZ(i) * d.z > 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return g;
}

const WRAP: Record<number, THREE.MeshStandardMaterial> = {};
/** Traktorga o'rnatilgan qismlar to'plami */
export class Outfit {
  root = new THREE.Group(); private light: THREE.MeshBasicMaterial | null = null; private blink = 0; private flares: THREE.SpriteMaterial[] = []; private under: THREE.MeshBasicMaterial | null = null; private hang: THREE.Group | null = null; private sway = [0, 0, 0, 0]; private junk: { dispose(): void }[] = [];
  constructor(readonly kind: number, readonly tune: Tune, plate: Plate, body: THREE.Object3D) {
    const S = SPOTS[kind], M: Part[] = [], X: Part[] = [], L: Part[] = [], T = (k: PartId) => tune[k] ?? 0, col = (k: PartId) => PARTS[k].opts[T(k)]?.c ?? 0xffffff;
    const [hx, hy, hz, hw, hh] = S.head, [by, bz, bw] = S.bump, [ry, rf, rb, rw] = S.roof; let front = bz + 0.012;
    // Faralar: yangi blok zavod farasining ustini yopadi
    if (T('lamp') && hx) for (const s of [-1, 1]) {
      const x = s * hx, z = hz + 0.02, c = col('lamp'), r = Math.min(hw, hh * 1.15) / 2; if (T('lamp') !== 2) M.push(box(hw + 0.05, hh + 0.05, 0.12, 0x15181b, x, hy, z - 0.03));
      if (T('lamp') === 1) for (const i of [-1, 0, 1]) L.push(box(hw * 0.27, hh * 0.72, 0.03, c, x + i * hw * 0.33, hy, z + 0.03));
      else if (T('lamp') === 2) { X.push(solid(new THREE.TorusGeometry(r + 0.03, 0.022, 8, 24), 0xe6ecef, x, hy, z + 0.03)); L.push(solid(new THREE.SphereGeometry(r + 0.025, 18, 10).scale(1, 1, 0.42), c, x, hy, z - 0.005)); }
      else if (T('lamp') === 3) L.push(box(hw * 0.94, hh * 0.42, 0.03, c, x, hy + hh * 0.18, z + 0.03), box(hw * 0.94, hh * 0.12, 0.03, 0xffffff, x, hy - hh * 0.28, z + 0.03));
      else L.push(solid(new THREE.TorusGeometry(hh * 0.4, hh * 0.085, 8, 26), 0xffffff, x - hw * 0.0, hy, z + 0.035), solid(new THREE.SphereGeometry(hh * 0.17, 12, 8), 0xdfeaff, x, hy, z + 0.03));
    }
    // Tom chiroqlari
    if (T('bar')) {
      const row = (z: number, s: number, y: number) => { M.push(box(rw * 1.9, 0.11, 0.1, 0x15181b, 0, y, z)); for (let i = 0; i < 12; i++) L.push(box(rw * 1.9 / 13.5, 0.066, 0.02, i % 2 ? 0xffffff : 0xeaf3ff, (i - 5.5) * rw * 1.9 / 12.4, y, z + s * 0.055)); for (const e of [-1, 1]) M.push(box(0.05, 0.1, 0.06, 0x2a2f34, e * rw * 0.72, y - 0.09, z)); };
      if (T('bar') === 2) { M.push(rod(0.024, rw * 1.95, 0x15181b, 0, ry + 0.09, rf - 0.02, 0, FACE)); for (const x of [-0.75, -0.27, 0.27, 0.75]) { M.push(rod(0.115, 0.1, 0x15181b, x * rw, ry + 0.2, rf - 0.01, FACE, 0, 18)); X.push(solid(new THREE.TorusGeometry(0.112, 0.012, 6, 20), 0xe6ecef, x * rw, ry + 0.2, rf + 0.045)); L.push(rod(0.098, 0.02, 0xfff6d8, x * rw, ry + 0.2, rf + 0.045, FACE, 0, 18)); } }
      else { row(rf, 1, ry + 0.16); if (T('bar') === 3) row(rb, -1, ry + 0.16); }
    }
    // Old himoya
    if (T('guard')) {
      const y0 = by - 0.16, top = hy - hh / 2 - 0.1, z = bz + 0.12, w = Math.max(bw + 0.05, hx + 0.05);
      if (T('guard') === 3) { for (let i = 0; i < 10; i++) { const x = (i - 4.5) * bw * 2 / 10; M.push(box(bw * 2 / 10 * 0.86, 0.46, 0.3, i % 2 ? 0xb92f22 : 0xd13a2b, x, by - 0.02, bz + 0.15), box(bw * 2 / 10 * 0.5, 0.07, 0.16, 0x7d2018, x, by + 0.24, bz + 0.13)); } front = bz + 0.315; }
      else { const p = T('guard') === 2 ? X : M, c = T('guard') === 2 ? 0xe6ecef : 0x1d2225, r = 0.042; for (const s of [-1, 1]) { p.push(tube([[s * w * 0.55, y0, bz - 0.06], [s * w * 0.55, y0, z], [s * w * 0.55, top, z - 0.02], [s * w * 0.55, top + 0.05, hz + 0.1]], r, c)); p.push(tube([[s * w * 0.55, y0 + 0.02, z], [s * w, y0 + 0.12, z - 0.06], [s * w, top - 0.12, z - 0.08], [s * w * 0.55, top - 0.02, z - 0.02]], r * 0.82, c)); } p.push(rod(r * 0.9, w * 1.1, c, 0, top - 0.01, z - 0.02, 0, FACE), rod(r * 0.9, w * 1.1, c, 0, y0 + 0.02, z, 0, FACE)); front = z + 0.05; }
    }
    // Tutun quvuri
    if (T('pipe')) {
      const [px, p0, p1, pz] = S.pipe, R = kind === KLASS ? 0.105 : 0.078, stack = (x: number, z: number, a: number, b: number, p: Part[], c: number, tip: number) => { p.push(rod(R, b - a, c, x, (a + b) / 2, z, 0, 0, 18), rod(R + 0.01, 0.04, c, x, a + 0.08, z, 0, 0, 18), rod(R + 0.01, 0.04, c, x, b - 0.05, z, 0, 0, 18)); p.push(solid(new THREE.CylinderGeometry(R - 0.018, R - 0.008, 0.22, 16, 1, true).rotateX(0.5), tip, x, b + 0.08, z - 0.045)); };
      if (T('pipe') === 3) { M.push(rod(0.13, (p1 - p0) * 0.42, 0x4fb14a, px, p0 + (p1 - p0) * 0.45, pz, 0, 0, 20), rod(0.137, 0.05, 0xf3f7e6, px, p0 + (p1 - p0) * 0.56, pz, 0, 0, 20), rod(0.137, 0.05, 0xf3f7e6, px, p0 + (p1 - p0) * 0.34, pz, 0, 0, 20), rod(0.075, 0.34, 0xf3f7e6, px, p1 - 0.12, pz, 0, 0, 16)); }
      else { stack(px, pz, p0, p1 + 0.12, X, 0xe6ecef, 0xe6ecef); if (T('pipe') === 2) stack(-px, kind === KLASS ? 2.975 : pz, p0, p1 + 0.12, X, 0xe6ecef, 0xe6ecef); }
    }
    // Mayoqlar aylanib yonadi
    if (T('beacon')) { const c = col('beacon'), two = T('beacon') === 2, B: Part[] = []; for (const x of two ? [-0.62, 0.62] : [0]) { M.push(rod(0.095, 0.05, 0x15181b, x * rw, ry + 0.07, -0.1, 0, 0, 18)); B.push(solid(new THREE.CapsuleGeometry(0.075, 0.07, 6, 16), 0xffffff, x * rw, ry + 0.19, -0.1)); } this.light = new THREE.MeshBasicMaterial({ color: c, vertexColors: true }); this.junk.push(this.light); this.blink = c; this.root.add(one(B, this.light, false)); for (const x of two ? [-0.62, 0.62] : [0]) this.flare(x * rw, ry + 0.2, -0.1, c, 1.5); }
    // Nomerlar: bitta rasm, tanlangan joylarga osiladi
    if (T('plate')) {
      const tex = picture(drawPlate(plate.text, T('plate'))), mat = new THREE.MeshLambertMaterial({ map: tex }), G: THREE.BufferGeometry[] = []; this.junk.push(tex, mat);
      const put = (x: number, y: number, z: number, turn: number, w = 0.62) => { G.push(new THREE.PlaneGeometry(w, w * 0.219).rotateY(turn).translate(x, y, z)); const d = 0.014; M.push(solid(new THREE.BoxGeometry(w + 0.03, w * 0.219 + 0.03, 0.02).rotateY(turn), 0x15181b, x - Math.sin(turn) * d, y, z - Math.cos(turn) * d)); };
      const big = kind === KLASS ? 0.7 : 0.62; if (plate.at & 1 && hx) put(0, by, front + 0.014, 0); if (plate.at & 2) put(0, S.rear[0], S.rear[1] - 0.012, Math.PI, big);
      if (plate.at & 4) for (const s of [-1, 1]) put(s * (S.flank[0] + 0.016), S.flank[1], S.flank[2], s * FACE, kind === KLASS ? 0.9 : 0.62);
      if (plate.at & 8) { const y = ry + (T('bar') ? 0.36 : 0.16), z = rf - 0.12; put(0, y, z + 0.03, 0, 0.9); put(0, y, z - 0.03, Math.PI, 0.9); for (const s of [-1, 1]) M.push(box(0.03, 0.22, 0.03, 0x2a2f34, s * 0.3, y - 0.14, z)); }
      if (G.length) { const o = new THREE.Mesh(mergeGeometries(G), mat); o.receiveShadow = true; this.root.add(o); }
    }
    // Naqsh kapot ustiga va qanotlarga yotadi
    if (T('wrap')) {
      const mat = WRAP[T('wrap')] ??= glossy(new THREE.MeshStandardMaterial({ map: picture(drawWrap(T('wrap'))), transparent: true, roughness: 0.42, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }), 0.4), [z0, z1, w] = S.hood, G: THREE.BufferGeometry[] = [];
      const top = drape(body, (u, v) => [w - 2 * w * v, 5.5, z0 + (z1 - z0) * u], [0, -1, 0], 30, 10, 0.006, 0.24); if (top) G.push(top);
      for (const s of [-1, 1]) { const g = kind === KLASS ? drape(body, (u, v) => [s * 4, 2.04 - 0.5 * v, -0.86 + 1.72 * u], [-s, 0, 0], 12, 4, 0.006, 0.1) : drape(body, (u, v) => [s * 4, 1.98 - 0.3 * v, 1.24 + (z1 - 1.3) * u], [-s, 0, 0], 26, 6, 0.006, 0.12); if (g) G.push(g); }
      if (G.length) { const o = new THREE.Mesh(mergeGeometries(G), mat); o.receiveShadow = true; o.renderOrder = 1; this.root.add(o); }
    }
    // Ostki nur yerga tushadi
    if (T('neon')) { this.under = new THREE.MeshBasicMaterial({ map: glowDot(), color: col('neon'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); this.junk.push(this.under); const moto = !!WHEELS[kind].moto, o = new THREE.Mesh(new THREE.PlaneGeometry(moto ? 2.9 : 4.6, moto ? 4.8 : 7.4).rotateX(-FACE), this.under); o.position.set(0, 0.07, moto ? 0.9 : 1.4); o.renderOrder = 2; this.root.add(o); const c = col('neon'); for (const s of [-1, 1]) L.push(moto ? box(0.02, 0.02, 1.5, c, s * 0.4, 0.55, 0) : box(0.03, 0.03, 1.7, c, s * 0.33, 0.6, 1.9)); }
    // Kabina oynasiga osiladigan taqinchoq
    if (T('charm')) {
      const h = this.hang = new THREE.Group(), p: Part[] = [rod(0.0035, 0.12, 0xeae2cf, 0, -0.06, 0)], k = T('charm');
      if (k === 1) { p.push(box(0.018, 0.035, 0.008, 0x7a4a24, 0, -0.262, 0)); for (const [y, r] of [[-0.15, 0.035], [-0.185, 0.05], [-0.22, 0.064]]) p.push(solid(new THREE.ConeGeometry(r, 0.07, 4).scale(1, 1, 0.16), 0x3aa845, 0, y, 0)); }
      else if (k === 2) { const c = [0x1b4fa8, 0xffffff, 0x6fc3ee, 0x0c1420], r = [0.055, 0.036, 0.024, 0.012]; r.forEach((q, i) => p.push(rod(q, 0.012 + i * 0.003, c[i], 0, -0.175, 0, FACE, 0, 22))); }
      else { p.push(solid(new THREE.CylinderGeometry(0.05, 0.062, 0.05, 4), 0x17191b, 0, -0.16, 0), solid(new THREE.ConeGeometry(0.052, 0.025, 4), 0x17191b, 0, -0.122, 0)); for (let i = 0; i < 4; i++) p.push(solid(new THREE.BoxGeometry(0.05, 0.012, 0.004).translate(0, 0, 0.041).rotateY(i * FACE + FACE / 2), 0xffffff, 0, -0.172, 0), solid(new THREE.BoxGeometry(0.02, 0.02, 0.004).translate(0, 0, 0.0395).rotateY(i * FACE + FACE / 2), 0xffffff, 0, -0.15, 0)); }
      const o = one(p, gear, false); h.add(o); h.position.set(kind === KLASS ? 0.17 : 0.14, S.glassTop[0] - 0.03, S.glassTop[1] - 0.12); this.root.add(h);
    }
    if (M.length) this.root.add(one(M, gear)); if (X.length) this.root.add(one(X, chrome)); if (L.length) this.root.add(one(L, lamp, false));
    // Tunda faralar atrofida nur
    { const c = beam(tune).color; for (const s of [-1, 1]) this.flare(s * hx, hy, hz + 0.12, c, 0.95); if (T('bar')) for (const x of [-0.45, 0.45]) this.flare(x * rw, ry + 0.18, rf + 0.12, 0xf4f9ff, 1.1); }
  }
  private flare(x: number, y: number, z: number, c: number, size: number) { const m = new THREE.SpriteMaterial({ map: glowDot(), color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }), s = new THREE.Sprite(m); s.position.set(x, y, z); s.scale.setScalar(size); s.userData.beacon = !!this.light && y > 2 && z < 0.3; this.flares.push(m); m.userData.beacon = s.userData.beacon; this.junk.push(m); this.root.add(s); }
  /** v — tezlik, push — oldinga tezlanish, side — yonga tezlanish, night — 0..1, cab — kabina ichidan qaralyapti */
  step(dt: number, clock: number, v: number, push: number, side: number, night: number, cab: boolean) {
    const on = this.light ? Math.pow(Math.max(0, Math.sin(clock * 7.5)), 3) : 0; if (this.light) this.light.color.setHex(this.blink).multiplyScalar(0.45 + on * 1.1);
    for (const m of this.flares) m.opacity = m.userData.beacon ? on * (0.35 + night * 0.65) : cab ? 0 : night * 0.85;
    if (this.under) this.under.opacity = cab ? 0.25 + night * 0.4 : 0.42 + night * 0.58;
    if (this.hang) { // taqinchoq mayatnik kabi tebranadi: gaz bersangiz orqaga, burilsangiz yonga ketadi
      const s = this.sway, h = Math.min(0.05, dt); for (let n = 0; n < 2; n++) { s[1] += (-46 * s[0] - 1.9 * s[1] + push * 3.2) * h / 2; s[0] += s[1] * h / 2; s[3] += (-46 * s[2] - 1.9 * s[3] + side * 3.2) * h / 2; s[2] += s[3] * h / 2; } s[0] = Math.max(-1, Math.min(1, s[0])); s[2] = Math.max(-1, Math.min(1, s[2])); this.hang.rotation.set(s[0], 0.25, s[2]);
    }
  }
  dispose() { this.root.removeFromParent(); this.root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); for (const j of this.junk) j.dispose(); }
}
