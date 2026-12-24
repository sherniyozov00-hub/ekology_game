// Daraxtlar: tana va shoxlar egri quvur bo'lib o'sadi, barglar shox uchlaridagi novdachalarga taqiladi.
// Yaqindagi daraxt to'liq model, uzoqdagisi — o'sha modeldan olingan rasm (telefon uchun yengil).
import * as THREE from 'three';
import { ANI, GRADE, wire } from './look';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Species = 'terak' | 'chinor' | 'tol' | 'orik' | 'archa' | 'buta';
export interface Spot { t: Species; x: number; y: number; z: number; s: number }

const rng = (seed: number) => { let a = seed * 7919 + 13; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wind = { value: 0 }, clear = { value: new THREE.Vector2(4, 12) };
/** Vaqt va kameraga yaqin barglar shaffoflashadigan masofa */
/** Kamera oldini to'sgan tana yoki ustun ham barg kabi yo'qoladi: traktor doim ko'rinib turadi */
export function veil(s: { uniforms: Record<string, THREE.IUniform>; fragmentShader: string }) { s.uniforms.uClear = clear; s.fragmentShader = 'uniform vec2 uClear;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat gone = abs(gl_FragCoord.w - 1.) < 1e-5 ? 1. : smoothstep(uClear.x * .9, uClear.y * .86, 1. / gl_FragCoord.w); if (gone < .999 && gone < fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))))) discard;'); }
export function seeThrough<T extends THREE.Material>(m: T): T {
  const old = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') ? m.onBeforeCompile : null, key = old ? m.customProgramCacheKey() : ''; m.onBeforeCompile = (s, r) => { if (old) old.call(m, s, r); else wire(s as never, r); veil(s as never); };
  m.customProgramCacheKey = () => 'shaffof' + key; return m;
}
export const blow = (t: number, inside: boolean) => { wind.value = t; clear.value.set(inside ? 0.6 : 4.5, inside ? 2 : 13); };

/* ---------- Barg va po'stloq rasmlari ---------- */
/** Shaffof joylarini ham barg rangiga bo'yaydi, aks holda chetlari qorayib ko'rinadi */
export function leafTexture(cv: HTMLCanvasElement, fill: [number, number, number]) {
  const im = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height), w = cv.width, h = cv.height, from = new Uint32Array(im.data.buffer), out = new Uint8Array(im.data.length), to = new Uint32Array(out.buffer), pad = (fill[0] * 0.62 | 0) | (fill[1] * 0.62 | 0) << 8 | (fill[2] * 0.62 | 0) << 16;
  for (let y = 0, a = 0; y < h; y++) for (let x = 0, b = (h - 1 - y) * w; x < w; x++, a++, b++) { const p = from[a]; to[b] = (p >>> 24 > 110 ? p & 0xffffff : pad) | (p & 0xff000000); }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
export const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function leaf(c: CanvasRenderingContext2D, x: number, y: number, a: number, len: number, wide: number, hue: number, sat: number, lum: number) {
  c.save(); c.translate(x, y); c.rotate(a);
  const g = c.createLinearGradient(0, -wide, 0, wide); g.addColorStop(0, `hsl(${hue} ${sat}% ${lum + 7}%)`); g.addColorStop(0.5, `hsl(${hue} ${sat}% ${lum}%)`); g.addColorStop(1, `hsl(${hue + 4} ${sat}% ${lum - 7}%)`);
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.35, -wide, len, 0); c.quadraticCurveTo(len * 0.35, wide, 0, 0); c.fill();
  c.strokeStyle = `hsl(${hue} ${sat - 8}% ${lum + 12}% / .5)`; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(len * 0.85, 0); c.stroke(); c.restore();
}
/** Bargli novda: markazdan har tomonga tarqalgan shoxchalar */
function sprig(seed: number, hue: number, sat: number, lum: number, len: number, wide: number, n: number) {
  const cv = canvas(512, 512), c = cv.getContext('2d')!, r = rng(seed); c.scale(2, 2);
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * 6.28 + r() * 0.5, L = 62 + r() * 44, bx = 128 + Math.cos(a) * L, by = 128 + Math.sin(a) * L, mx = 128 + Math.cos(a + 0.25) * L * 0.5, my = 128 + Math.sin(a + 0.25) * L * 0.5;
    c.strokeStyle = '#5b4a2c'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(128, 128); c.quadraticCurveTo(mx, my, bx, by); c.stroke();
    for (let k = 0; k < n; k++) { const t = 0.15 + r() * 0.9, q = 1 - t, x = q * q * 128 + 2 * q * t * mx + t * t * bx, y = q * q * 128 + 2 * q * t * my + t * t * by; leaf(c, x, y, a + (r() - 0.5) * 2.5, len * (0.7 + r() * 0.6), wide * (0.7 + r() * 0.6), hue + (r() - 0.5) * 16, sat, lum + (r() - 0.5) * 16); }
  }
  return leafTexture(cv, [70, 104, 38]);
}
function needles() {
  const cv = canvas(512, 256), c = cv.getContext('2d')!, r = rng(4); c.scale(2, 2);
  c.lineCap = 'round';
  const twig = (x0: number, y0: number, x1: number, y1: number, w: number, L: number) => {
    c.strokeStyle = '#4a3a24'; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    const a = Math.atan2(y1 - y0, x1 - x0), d = Math.hypot(x1 - x0, y1 - y0);
    for (let i = 0; i < d * 1.5; i++) { const t = r(), s = r() < 0.5 ? 1 : -1, b = a + s * (0.5 + r() * 0.5), l = L * (1.1 - t * 0.4) * (0.7 + r() * 0.5), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; c.strokeStyle = `hsl(${118 + r() * 28} ${28 + r() * 14}% ${19 + r() * 17}%)`; c.lineWidth = 1.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); c.stroke(); }
  };
  twig(2, 64, 246, 64, 4, 13);
  for (let i = 0; i < 9; i++) { const x = 14 + i * 25, L = 58 * (1 - i / 10.5); for (const s of [-1, 1]) twig(x, 64, x + L * 0.75, 64 + s * L, 2, 10); }
  return leafTexture(cv, [44, 68, 40]);
}
function strands() {
  const cv = canvas(256, 1024), c = cv.getContext('2d')!, r = rng(9); c.scale(2, 2);
  for (let i = 0; i < 7; i++) { const x = 14 + i * 17, end = 300 + r() * 200, top = (i * 37 % 7) * 11 + r() * 24; c.strokeStyle = '#8a8a45'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + (r() - 0.5) * 26, end / 2, x + (r() - 0.5) * 14, end); c.stroke(); for (let y = top; y < end; y += 7) for (const s of [-1, 1]) leaf(c, x + (r() - 0.5) * 7, y, Math.PI / 2 - s * (0.35 + r() * 0.4), 24 + r() * 12, 3.6, 76 + r() * 14, 42, 38 + r() * 14); }
  return leafTexture(cv, [112, 128, 56]);
}
function barkTexture(a: string, b: string, birch = false) {
  const cv = canvas(256, 512), c = cv.getContext('2d')!, r = rng(birch ? 6 : 2); c.scale(4, 4); c.fillStyle = a; c.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 900; i++) { c.fillStyle = i % 3 ? b : '#ffffff22'; c.globalAlpha = 0.35 + r() * 0.65; if (birch) c.fillRect(r() * 64, r() * 128, 2 + r() * 9, 0.4 + r() * 0.8); else c.fillRect(r() * 64, r() * 128, 0.3 + r() * 1.1, 3 + r() * 18); } c.globalAlpha = 1;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* ---------- O'stirish ---------- */
class Grower {
  bark: THREE.BufferGeometry[] = []; pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; r: () => number;
  constructor(seed: number, private core: THREE.Vector3) { this.r = rng(seed); }
  rnd = (a: number, b: number) => a + this.r() * (b - a);
  tube(pts: THREE.Vector3[], r0: number, r1: number, seg = 6, flare = 0) {
    const p: number[] = [], n: number[] = [], uv: number[] = [], ix: number[] = []; let len = 0;
    const side = V(1, 0, 0), up = new THREE.Vector3(), f = new THREE.Vector3();
    pts.forEach((q, i) => {
      f.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); up.crossVectors(f, side).normalize(); if (up.lengthSq() < 0.1) up.set(0, 0, 1); side.crossVectors(up, f).normalize();
      if (i) len += q.distanceTo(pts[i - 1]);
      const t = i / (pts.length - 1), R = r0 + (r1 - r0) * t + (i === 0 ? flare : 0);
      for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), nx = side.x * x + up.x * y, ny = side.y * x + up.y * y, nz = side.z * x + up.z * y; p.push(q.x + nx * R, q.y + ny * R, q.z + nz * R); n.push(nx, ny, nz); uv.push(k / seg * 2, len * 0.6); if (i && k < seg) { const b = i * (seg + 1) + k, c = b - seg - 1; ix.push(c, c + 1, b, c + 1, b + 1, b); } }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); this.bark.push(g);
  }
  /** Egri shox: yo'nalishi asta yuqoriga (yoki pastga) buriladi */
  limb(from: THREE.Vector3, dir: THREE.Vector3, len: number, lift: number, wob: number, n = 5): THREE.Vector3[] {
    const out = [from.clone()], d = dir.clone().normalize(), p = from.clone();
    for (let i = 0; i < n; i++) { d.y += lift / n; d.x += this.rnd(-wob, wob); d.z += this.rnd(-wob, wob); d.normalize(); p.addScaledVector(d, len / n); out.push(p.clone()); }
    return out;
  }
  /** Bargli karta. Nurlar toj markazidan tashqariga: yorug'lik toj bo'ylab yumshoq tushadi */
  card(c: THREE.Vector3, ax: THREE.Vector3, ay: THREE.Vector3, w: number, h: number, shade = 1) {
    const X = ax.clone().multiplyScalar(w / 2), Y = ay.clone().multiplyScalar(h / 2), q = [c.clone().sub(X).sub(Y), c.clone().add(X).sub(Y), c.clone().add(X).add(Y), c.clone().sub(X).add(Y)], U = [[0, 0], [1, 0], [1, 1], [0, 1]], n = new THREE.Vector3();
    for (const i of [0, 1, 2, 0, 2, 3]) { n.copy(q[i]).sub(this.core); const deep = Math.min(1, n.length() / 3.2); n.normalize(); n.y += 0.35; n.normalize(); this.pos.push(q[i].x, q[i].y, q[i].z); this.nor.push(n.x, n.y, n.z); this.uv.push(U[i][0], U[i][1]); const k = (0.62 + 0.42 * deep) * shade; this.col.push(k, k, k * 0.96); }
  }
  tuft(c: THREE.Vector3, n: number, size: number, spread: number) {
    for (let i = 0; i < n; i++) { const a = V(this.rnd(-1, 1), this.rnd(-0.5, 0.5), this.rnd(-1, 1)).normalize(), b = V(this.rnd(-1, 1), this.rnd(0.2, 1), this.rnd(-1, 1)).cross(a).normalize(), s = size * this.rnd(0.8, 1.25); this.card(c.clone().add(V(this.rnd(-spread, spread), this.rnd(-spread, spread) * 0.7, this.rnd(-spread, spread))), a, b, s, s, this.rnd(0.88, 1.12)); }
  }
  done() {
    const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); leaf.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); leaf.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); leaf.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return { bark: this.bark.length ? mergeGeometries(this.bark) : null, leaf };
  }
}
const GROW: Record<Species, (seed: number) => { bark: THREE.BufferGeometry | null; leaf: THREE.BufferGeometry }> = {
  chinor(seed) { // keng tojli soya daraxti, ~10 m
    const g = new Grower(seed, V(0, 6.2, 0)), H = g.rnd(6.4, 7.4), trunk = g.limb(V(0, -0.2, 0), V(g.rnd(-0.08, 0.08), 1, g.rnd(-0.08, 0.08)), H, 0.1, 0.05, 6); g.tube(trunk, 0.36, 0.12, 9, 0.22);
    for (let i = 0; i < 10; i++) {
      const t = 0.36 + i / 10 * 0.6, at = trunk[Math.floor(t * 6)].clone().lerp(trunk[Math.min(6, Math.floor(t * 6) + 1)], t * 6 % 1), a = i * 2.4 + g.rnd(-0.3, 0.3), L = g.rnd(3.1, 4.1) * (1 - Math.abs(t - 0.52) * 0.75), out = V(Math.cos(a), g.rnd(0.35, 0.75) + t * 0.5, Math.sin(a)), limb = g.limb(at, out, L, 0.35, 0.12); g.tube(limb, 0.13 * (1.25 - t * 0.6), 0.03, 6);
      g.tuft(limb[5], 6, 2.15, 0.5); g.tuft(limb[4], 4, 1.9, 0.65); g.tuft(limb[3], 2, 1.7, 0.6);
      for (let k = 0; k < 3; k++) { const b = limb[2 + k], sub = g.limb(b, out.clone().add(V(g.rnd(-1, 1), g.rnd(-0.1, 0.9), g.rnd(-1, 1))), L * g.rnd(0.32, 0.5), 0.2, 0.15, 3); g.tube(sub, 0.045, 0.014, 4); g.tuft(sub[3], 5, 1.95, 0.5); }
    }
    g.tuft(trunk[6].clone().add(V(0, 0.8, 0)), 8, 2, 0.8); return g.done();
  },
  terak(seed) { // baland, tor mirzaterak, ~15 m
    const g = new Grower(seed, V(0, 7, 0)), trunk = g.limb(V(0, -0.2, 0), V(0, 1, 0), 14.2, 0, 0.012, 9); g.tube(trunk, 0.24, 0.03, 8, 0.1);
    for (let i = 0; i < 44; i++) {
      const t = 0.1 + i / 44 * 0.87, y = t * 9, at = trunk[Math.floor(y)].clone().lerp(trunk[Math.min(9, Math.floor(y) + 1)], y % 1), a = i * 2.4, wide = Math.sin(Math.min(1, (t + 0.06) * 1.35) * Math.PI * 0.62) * (1.12 - t * 0.62), L = 2.5 * wide + 0.4, limb = g.limb(at, V(Math.cos(a) * 0.62, 1, Math.sin(a) * 0.62), L, 0.5, 0.06, 3); if (i < 30) g.tube(limb, 0.045, 0.012, 4);
      for (const p of [limb[1], limb[3]]) for (let k = 0; k < 2; k++) { const b = g.rnd(0, 6.28); g.card(p.clone().add(V(g.rnd(-0.2, 0.2), g.rnd(-0.2, 0.3), g.rnd(-0.2, 0.2))), V(Math.cos(b), 0, Math.sin(b)), V(Math.cos(a) * 0.18, 1, Math.sin(a) * 0.18).normalize(), 0.75 + wide * 0.75, 1.5, g.rnd(0.88, 1.12)); }
    }
    return g.done();
  },
  orik(seed) { // bog' daraxti: past, dumaloq, ~4.5 m
    const g = new Grower(seed, V(0, 2.7, 0)), trunk = g.limb(V(0, -0.1, 0), V(g.rnd(-0.12, 0.12), 1, g.rnd(-0.12, 0.12)), 1.3, 0, 0.05, 3); g.tube(trunk, 0.15, 0.11, 7, 0.06);
    for (let i = 0; i < 7; i++) { const a = i * 2.4, out = V(Math.cos(a), g.rnd(0.7, 1.3), Math.sin(a)), limb = g.limb(trunk[3], out, g.rnd(1.7, 2.3), 0.3, 0.12, 4); g.tube(limb, 0.07, 0.018, 5); g.tuft(limb[4], 5, 1.15, 0.3); g.tuft(limb[3], 4, 1.05, 0.4); g.tuft(limb[2], 2, 0.9, 0.4); }
    g.tuft(V(0, 3.4, 0), 7, 1.2, 0.6); return g.done();
  },
  tol(seed) { // majnuntol: novdalari suvga egilgan, ~8 m
    const g = new Grower(seed, V(0, 5, 0)), trunk = g.limb(V(0, -0.2, 0), V(g.rnd(-0.2, 0.2), 1, g.rnd(-0.2, 0.2)), 3.8, 0, 0.08, 5); g.tube(trunk, 0.34, 0.2, 8, 0.16);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, out = V(Math.cos(a), g.rnd(1, 1.7), Math.sin(a)), limb = g.limb(trunk[5], out, g.rnd(3.6, 4.8), -1.35, 0.08, 6); g.tube(limb, 0.11, 0.02, 5); g.tuft(limb[2], 2, 1.6, 0.4);
      for (let k = 2; k <= 6; k++) for (let q = 0; q < 3; q++) { const p = limb[k].clone().add(V(g.rnd(-0.5, 0.5), g.rnd(-0.7, 0.35), g.rnd(-0.5, 0.5))), L = Math.min(p.y - 0.35, g.rnd(2.2, 4)), b = g.rnd(0, 6.28); g.card(p.clone().add(V(0, -L / 2 + 0.2, 0)), V(Math.cos(b), 0, Math.sin(b)), V(0, 1, 0), 1.15, L, g.rnd(0.85, 1.15)); }
    }
    // Toj gumbazi: novdalar tepadan pastga gumbaz bo'ylab oqib tushadi
    for (const [e, n, R, w, h] of [[1.25, 5, 2.5, 1.7, 2.6], [0.82, 9, 3, 1.7, 3], [0.42, 11, 3.5, 1.6, 3.2]]) for (let i = 0; i < n; i++) { const b = (i + g.rnd(-0.3, 0.3)) / n * 6.28 + e * 3, q = e + g.rnd(-0.16, 0.16), k = R * g.rnd(0.86, 1.1); g.card(V(Math.cos(q) * Math.cos(b) * k, 4.1 + Math.sin(q) * k * 0.94, Math.cos(q) * Math.sin(b) * k), V(-Math.sin(b), 0, Math.cos(b)), V(-Math.sin(q) * Math.cos(b), Math.cos(q) + 0.25, -Math.sin(q) * Math.sin(b)).normalize(), w, h, g.rnd(0.88, 1.18)); }
    return g.done();
  },
  archa(seed) { // tog' archasi, ~12 m
    const g = new Grower(seed, V(0, 4, 0)), H = g.rnd(10.5, 12.5), trunk = g.limb(V(0, -0.4, 0), V(0, 1, 0), H, 0, 0.01, 7); g.tube(trunk, 0.24, 0.02, 7, 0.08);
    const rows = 17; for (let i = 0; i < rows; i++) {
      const t = 0.1 + i / rows * 0.88, y = t * H, R = (1 - t) ** 0.85 * 3.1 + 0.25, n = t > 0.8 ? 4 : 6;
      for (let k = 0; k < n; k++) { const a = i * 1.1 + k / n * 6.28 + g.rnd(-0.2, 0.2), L = R * g.rnd(0.82, 1.12), droop = -0.42 + t * 0.5, d = V(Math.cos(a), droop, Math.sin(a)).normalize(), side = V(-Math.sin(a), 0, Math.cos(a)); for (const roll of [0.45, -0.45]) g.card(V(0, y, 0).addScaledVector(d, L / 2), d, side.clone().applyAxisAngle(d, roll), L, L * 0.62 + 0.3, g.rnd(0.84, 1.12)); }
    }
    for (const a of [0, 1.05, 2.1]) g.card(V(0, H - 0.4, 0), V(0, 1, 0), V(Math.cos(a), 0, Math.sin(a)), 1.7, 0.6);
    return g.done();
  },
  buta(seed) { const g = new Grower(seed, V(0, 0.2, 0)); for (let i = 0; i < 9; i++) { const a = i * 2.4, R = i ? g.rnd(0.35, 0.95) : 0; g.tuft(V(Math.cos(a) * R, 0.55 + (1 - R) * 0.5, Math.sin(a) * R), 4, 1.05, 0.2); } return g.done(); },
};
/** Yaqinda ko'rinadigan masofa va xilma-xillik */
const LOOK: Record<Species, { near: number; seeds: number[]; tint: [number, number] }> = {
  terak: { near: 95, seeds: [1, 2], tint: [0xffffff, 0xe6f0c4] }, chinor: { near: 95, seeds: [3, 4, 5], tint: [0xffffff, 0xf2eec0] }, tol: { near: 95, seeds: [6, 7], tint: [0xffffff, 0xf4f2cc] },
  orik: { near: 80, seeds: [8, 9], tint: [0xffffff, 0xf0f4c8] }, archa: { near: 90, seeds: [10, 11, 12], tint: [0xffffff, 0xd6e6cf] }, buta: { near: 48, seeds: [13, 14], tint: [0xffffff, 0xf4eebc] },
};
export const TRUNK: Record<Species, number> = { terak: 0.32, chinor: 0.5, tol: 0.5, orik: 0.24, archa: 0.34, buta: 0 };

/* ---------- Materiallar ---------- */
export function leafMaterial(map: THREE.Texture | null, sway: number, fade = true) {
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, ...(map ? { alphaTest: 0.42, alphaToCoverage: true } : {}) });
  m.onBeforeCompile = (s, r) => {
    wire(s as never, r); s.uniforms.uTime = wind; s.uniforms.uSway = { value: sway }; s.uniforms.uClear = fade ? clear : { value: new THREE.Vector2(0.1, 0.3) };
    s.vertexShader = 'uniform float uTime, uSway;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x * .13 + instanceMatrix[3].z * .17, hg = max(0., position.y) * .1;
      transformed.x += (sin(uTime * 1.1 + ph) * hg * hg * .5 + sin(uTime * 3.7 + position.x * 2. + position.y * 1.7 + ph) * .035) * uSway;
      transformed.z += (cos(uTime * .9 + ph) * hg * hg * .4 + cos(uTime * 3.1 + position.z * 2.3 + ph) * .035) * uSway;
      #endif`);
    // Ikki tomoni bir xil yoritiladi: barglar dog'-dog' bo'lib ko'rinmaydi
    s.fragmentShader = 'uniform vec2 uClear;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      // Kamera va traktor orasidagi barglar nuqta-nuqta bo'lib yo'qoladi
      .replace('#include <map_fragment>', `#include <map_fragment>
      float gone = smoothstep(uClear.x, uClear.y, length(vViewPosition)); if (gone < .999 && gone < fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))))) discard;`);
  };
  m.customProgramCacheKey = () => 'barg';   // tebranish kuchi uniformda: hamma barg bitta shader bilan chiziladi
  return m;
}
const far = (map: THREE.Texture, light: { value: THREE.Color }, fog: THREE.Fog) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map }, light, fc: { value: fog.color }, fr: { value: new THREE.Vector2() } }, alphaToCoverage: true,
  vertexShader: `varying vec2 vUv; varying vec3 vC; varying float vD;
    void main(){ vec3 c = instanceMatrix[3].xyz; float s = length(instanceMatrix[0].xyz), h = length(instanceMatrix[1].xyz); vec3 to = cameraPosition - c; to.y = 0.;
      vec3 r = normalize(cross(vec3(0.,1.,0.), to)); vec3 p = c + r * position.x * s + vec3(0., position.y * h, 0.); vUv = vec2(fract(c.x * .37 + c.z * .11) > .5 ? 1. - uv.x : uv.x, uv.y); vC = instanceColor; vec4 m = viewMatrix * vec4(p, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }`,
  fragmentShader: `${GRADE} uniform sampler2D map; uniform vec3 light, fc; uniform vec2 fr; varying vec2 vUv; varying vec3 vC; varying float vD;
    void main(){ vec4 t = texture2D(map, vUv); float a = clamp((t.a - .3) / max(fwidth(t.a), .0001) + .5, 0., 1.); if (a < .02) discard; vec3 c = t.rgb * vC * light * .9; gl_FragColor = vec4(mix(grade(c), fc, smoothstep(fr.x, fr.y, vD)), a);
    #include <colorspace_fragment>
    }`,
});

interface Kind { t: Species; near: THREE.InstancedMesh[]; far: THREE.InstancedMesh; h: number; shade: number; home: THREE.Scene; list: Seat[]; cells?: Map<string, Seat[]> }
const CELL = 60;
/** Bitta daraxtning tayyor hisobi */
interface Seat { k: Kind; x: number; z: number; m: Float32Array; c: [number, number, number] }
export class Forest {
  reach = 1; private kinds: Kind[] = []; private by = {} as Record<Species, Kind[]>; private at = V(1e9, 0, 0);
  light = { value: new THREE.Color(1, 1, 1) }; private fogs: THREE.ShaderMaterial[] = [];
  constructor(scene: THREE.Scene, private fog: THREE.Fog, ready: Record<string, CanvasImageSource & { width: number; height: number }> = {}) {
    const oak = sprig(21, 88, 46, 33, 34, 11, 13), pop = sprig(22, 92, 44, 36, 24, 10, 15), apr = sprig(23, 82, 48, 35, 28, 10, 13), shrub = sprig(24, 80, 40, 33, 22, 8, 15), ndl = needles(), wil = strands();
    const brown = barkTexture('#7b6650', '#54432f'), pale = barkTexture('#b9b49c', '#77725c', true), red = barkTexture('#6b4a35', '#452e20');
    const skin: Record<Species, [THREE.Texture, THREE.Texture, number]> = { chinor: [oak, brown, 1], terak: [pop, pale, 0.8], orik: [apr, red, 0.8], tol: [wil, brown, 1.7], archa: [ndl, red, 0.45], buta: [shrub, brown, 0.6] };
    let snap: THREE.WebGLRenderer | null = null; const pen = () => snap ??= new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    for (const t of Object.keys(LOOK) as Species[]) {
      const [lt, bt, sway] = skin[t], lm = leafMaterial(lt, sway), bm = seeThrough(new THREE.MeshLambertMaterial({ map: bt }));
      this.by[t] = LOOK[t].seeds.map(seed => {
        const { bark, leaf } = GROW[t](seed), box = new THREE.Box3().setFromBufferAttribute(leaf.attributes.position as THREE.BufferAttribute), h = box.max.y * 1.02, w = Math.max(box.max.x, -box.min.x, box.max.z, -box.min.z) * 2.04;
        const near = [...(bark ? [new THREE.InstancedMesh(bark, bm, 130)] : []), new THREE.InstancedMesh(leaf, lm, 130)];
        for (const o of near) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.count = 0; scene.add(o); }
        near[near.length - 1].setColorAt(0, new THREE.Color());
        const quad = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), id = `${t}${seed}`, cv = this.side[id] = this.old(ready[id]) ?? this.shot(pen(), near.map(o => new THREE.Mesh(o.geometry, o.material)), w, h), mat = far(leafTexture(cv, [66, 88, 40]), this.light, fog); this.fogs.push(mat);
        const f = new THREE.InstancedMesh(quad, mat, 1); f.setColorAt(0, new THREE.Color()); f.frustumCulled = false; f.count = 0; scene.add(f);
        const k: Kind = { t, near, far: f, h, shade: 0, home: scene, list: [] }; this.kinds.push(k);
        // Soya xaritasiga faqat eng yaqin daraxtlar chiziladi
        for (const o of near) { let all = 0; o.onBeforeShadow = () => { all = o.count; o.count = k.shade; }; o.onAfterShadow = () => { o.count = all; }; }
        return k;
      });
    }
    { const r = snap as THREE.WebGLRenderer | null; r?.dispose(); r?.forceContextLoss(); }
  }
  side: Record<string, HTMLCanvasElement> = {};
  /** Yon rasmlar oldindan tayyorlab qo'yilgan (tools/pics.py): har ochilishda qayta chizilmaydi */
  private old(im?: CanvasImageSource & { width: number; height: number }) { if (!im) return null; const cv = canvas(im.width, im.height); cv.getContext('2d', { willReadFrequently: true })!.drawImage(im, 0, 0); return cv; }
  /** Daraxtning yon rasmi: uzoqdan ko'rinishi uchun */
  private shot(r: THREE.WebGLRenderer, parts: THREE.Mesh[], w: number, h: number) {
    const H = 640, W = Math.max(96, Math.round(H * w / h)), s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-w / 2, w / 2, h, 0, 0.1, 100); r.setSize(W, H, false); r.setClearColor(0, 0);
    cam.position.set(0, 0, 50); s.add(new THREE.HemisphereLight(0xdff1ff, 0x8a9a5a, 1.42)); const l = new THREE.DirectionalLight(0xfff0cf, 2); l.position.set(0.7, 0.95, 0.75); s.add(l, ...parts); r.render(s, cam);
    const cv = canvas(W, H); cv.getContext('2d')!.drawImage(r.domElement, 0, 0); return cv;
  }
  /** Tugma uchun rasm */
  icon(t: Species) { const g = new THREE.Group(); for (const o of this.by[t][0].near) g.add(new THREE.Mesh(o.geometry, o.material)); return g; }
  /** Doimiy daraxtlar: joyi, burilishi va rangi bir marta hisoblanadi, keyin faqat nusxalanadi */
  set(spots: Spot[]) {
    for (const k of this.kinds) k.list = []; for (const o of spots) { const s = this.seat(o); s.k.list.push(s); }
    for (const k of this.kinds) { const n = k.list.length + 60, old = k.far, f = new THREE.InstancedMesh(old.geometry, old.material, n); f.setColorAt(0, new THREE.Color()); f.frustumCulled = false; f.count = 0; k.home.remove(old); old.dispose(); k.home.add(f); k.far = f; k.cells = new Map(); for (const s of k.list) { const id = `${Math.floor(s.x / CELL)},${Math.floor(s.z / CELL)}`, c = k.cells.get(id); if (c) c.push(s); else k.cells.set(id, [s]); } }
    this.at.x = 1e9;
  }
  private extra: Seat[] = []; private shades: { k: Kind; o: THREE.InstancedMesh }[] = [];
  setPlanted(spots: Spot[]) { this.extra = spots.map(o => this.seat(o)); this.at.x = 1e9; this.fill(); }
  private fill() { for (const { k, o } of this.shades) { const a = o.instanceMatrix.array as Float32Array, n = k.list.length; let i = n; for (const s of this.extra) if (s.k === k && i < o.instanceMatrix.count) a.set(s.m, i++ * 16); o.count = i; o.instanceMatrix.needsUpdate = true; } }
  private all(k: Kind, g: THREE.BufferGeometry, m: THREE.Material) { const o = new THREE.InstancedMesh(g, m, k.list.length + 60), a = o.instanceMatrix.array as Float32Array; k.list.forEach((s, i) => a.set(s.m, i * 16)); o.count = k.list.length; o.frustumCulled = false; return o; }
  /** Toj tepadan: yumaloq soya. Uzoq soya xaritasi va daraxt tagidagi qorong'ilik uchun */
  tops(): THREE.Object3D[] { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); return this.kinds.map(k => { const w = (k.far.geometry as THREE.PlaneGeometry).parameters.width; return this.all(k, new THREE.CircleGeometry(w * 0.4, 9).rotateX(-Math.PI / 2).translate(0, k.h * 0.55, 0), m); }); }
  /** Uzoq soya uchun: hamma daraxtning quyoshga qaragan yassi rasmi */
  casters(sun: { value: THREE.Vector3 }): THREE.Object3D[] {
    const flat = this.kinds.map(k => { const map = (k.far.material as THREE.ShaderMaterial).uniforms.map.value as THREE.Texture, o = this.all(k, k.far.geometry, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: map }, sun }, vertexShader: 'uniform vec3 sun; varying vec2 u; void main(){ vec3 r = normalize(cross(vec3(0., 1., 0.), sun)); u = uv; gl_Position = projectionMatrix * viewMatrix * vec4(instanceMatrix[3].xyz + r * position.x * length(instanceMatrix[0].xyz) + vec3(0., position.y * length(instanceMatrix[1].xyz), 0.), 1.); }', fragmentShader: 'uniform sampler2D map; varying vec2 u; void main(){ if (texture2D(map, u).a < .5) discard; gl_FragColor = vec4(1.); }' })); this.shades.push({ k, o }); return o; }), round = this.tops() as THREE.InstancedMesh[];
    this.kinds.forEach((k, i) => this.shades.push({ k, o: round[i] })); this.fill(); return [...flat, ...round];
  }
  private seat(o: Spot): Seat {
    const h = Math.abs(Math.sin(o.x * 12.9898 + o.z * 78.233) * 43758.5453) % 1, list = this.by[o.t], k = list[Math.floor(h * list.length)], g = (h * 7) % 1, m = new THREE.Matrix4().compose(V(o.x, o.y, o.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), h * 6.28), V(o.s, o.s * (0.93 + g * 0.16), o.s));
    const c = new THREE.Color(LOOK[o.t].tint[0]).lerp(new THREE.Color(LOOK[o.t].tint[1]), g).multiplyScalar(0.88 + ((h * 13) % 1) * 0.22); return { k, x: o.x, z: o.z, m: new Float32Array(m.elements), c: [c.r, c.g, c.b] };
  }
  /** Kamera siljiganda yaqin va uzoq daraxtlar qayta taqsimlanadi. Uzoqdagilar yassi rasm, yaqindagilar to'liq model */
  update(cam: THREE.Vector3) {
    for (const m of this.fogs) (m.uniforms.fr.value as THREE.Vector2).set(this.fog.near, this.fog.far);
    if (this.at.distanceToSquared(cam) < 36) return; this.at.copy(cam);
    for (const k of this.kinds) {
      const R = LOOK[k.t].near * this.reach, R2 = R * R, fm = k.far.instanceMatrix.array as Float32Array, fc = k.far.instanceColor!.array as Float32Array, close: [number, Seat][] = []; let b = 0;
      const far = (s: Seat) => { if (b >= k.far.instanceMatrix.count) return; fm.set(s.m, b * 16); fc.set(s.c, b * 3); b++; }, sort = (s: Seat) => { const d = (s.x - cam.x) ** 2 + (s.z - cam.z) ** 2; if (d < R2) close.push([d, s]); else far(s); };
      if (k.cells) for (const [id, c] of k.cells) { const q = id.split(',').map(Number), dx = Math.max(q[0] * CELL - cam.x, 0, cam.x - (q[0] + 1) * CELL), dz = Math.max(q[1] * CELL - cam.z, 0, cam.z - (q[1] + 1) * CELL); if (dx * dx + dz * dz > R2) for (const s of c) far(s); else for (const s of c) sort(s); }
      for (const s of this.extra) if (s.k === k) sort(s);
      close.sort((p, q) => p[0] - q[0]); k.shade = 0; let a = 0; for (const [d, s] of close) { if (a >= 130) { far(s); continue; } for (const e of k.near) (e.instanceMatrix.array as Float32Array).set(s.m, a * 16); (k.near[k.near.length - 1].instanceColor!.array as Float32Array).set(s.c, a * 3); a++; if (d < 48 * 48) k.shade = a; }
      for (const e of k.near) { e.count = a; e.visible = a > 0; e.instanceMatrix.needsUpdate = true; if (e.instanceColor) e.instanceColor.needsUpdate = true; } k.far.count = b; k.far.visible = b > 0; k.far.instanceMatrix.needsUpdate = true; k.far.instanceColor!.needsUpdate = true;
    }
  }
}

/** Bir tup gul: har biri poyali, hajmli kosacha — tepadan ham, yondan ham gul bo'lib ko'rinadi */
function bloomTuft(colors: string[], r: () => number) {
  const p: number[] = [], c: number[] = [], n: number[] = [], G = new THREE.Color('#5c8f35'), D = new THREE.Color('#38611f'), T = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, ca: THREE.Color, cb: THREE.Color, cd: THREE.Color, N: THREE.Vector3) => { for (const [v, k] of [[a, ca], [b, cb], [d, cd]] as const) { p.push(v.x, v.y, v.z); c.push(k.r, k.g, k.b); n.push(N.x, N.y, N.z); } }, U = V(0, 1, 0);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4, d = i ? 0.16 + r() * 0.42 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.24 + r() * 0.3, top = V(x + (r() - 0.5) * 0.12, h, z + (r() - 0.5) * 0.12), R = 0.062 + r() * 0.03, col = new THREE.Color(colors[i % colors.length]), white = col.r > 0.7 && col.b > 0.5, mid = new THREE.Color(white ? '#f0b51e' : '#2c2016'), rim = col.clone().multiplyScalar(0.92 + r() * 0.16), tilt = V((r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7).normalize(), ex = V(1, 0, 0).cross(tilt).normalize(), ez = tilt.clone().cross(ex);
    for (const s of [0, 1.57]) { const w = V(Math.cos(a + s), 0, Math.sin(a + s)).multiplyScalar(0.007); T(V(x, 0, z).sub(w), V(x, 0, z).add(w), top, D, D, G, U); }
    // Kosacha: qoramtir o'rtasidan yorqin chetiga qarab ochiladi, beshta gulbargi bor
    const at = (k: number, q: number, y: number) => top.clone().addScaledVector(ex, Math.cos(k) * R * q).addScaledVector(ez, Math.sin(k) * R * q).addScaledVector(tilt, y * R), core = 0.3; for (let k = 0; k < 10; k++) { const a0 = k * 0.6283, a1 = a0 + 0.6283, q0 = k % 2 ? 0.84 : 1.06, q1 = k % 2 ? 1.06 : 0.84, A = at(a0, core, 0.05), B = at(a1, core, 0.05), C = at(a0, q0, 0.42), E = at(a1, q1, 0.42), N = tilt; if (k % 2 === 0) T(top, A, at(a0 + 1.2566, core, 0.05), mid, mid, mid, N); T(A, C, E, rim, col, col, N); T(A, E, B, rim, col, rim, N); }
    for (let k = 0; k < 2; k++) { const b = a + k * 2.9 + r(), L = 0.12 + r() * 0.12, w = V(-Math.sin(b), 0, Math.cos(b)).multiplyScalar(0.016), o = V(x, 0, z); T(o.clone().sub(w), o.clone().add(w), V(x + Math.cos(b) * L, 0.1 + r() * 0.14, z + Math.sin(b) * L), D, D, G, U); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}

/* ---------- O't: traktor atrofida doim bor, uzoqda chizilmaydi ---------- */
export class Grass {
  mesh: THREE.InstancedMesh; private seat: { x: number; z: number; ix: number; iz: number; s: number; r: number; on?: boolean }[] = []; private span = 84; private pack = false; private part = 1;
  constructor(scene: THREE.Scene, private height: (x: number, z: number) => number, private ok: (x: number, z: number) => boolean, blooms?: string[]) {
    const r = rng(blooms ? 77 + blooms.length : 31); let g: THREE.BufferGeometry, m: THREE.Material;
    if (blooms) { g = bloomTuft(blooms, r); m = leafMaterial(null, 1.2, false); } else {
      const cv = canvas(384, 384), c = cv.getContext('2d')!; c.scale(3, 3);
      // Chap yarmi — sershira o't, o'ng yarmi — baland, boshoqli va biroz qurigan
      for (const half of [0, 1]) { c.save(); c.beginPath(); c.rect(half * 64, 0, 64, 128); c.clip(); for (let i = 0; i < 58; i++) { const x = half * 64 + 5 + r() * 54, dry = half && r() < 0.24, h = (half ? 52 : 34) + r() * (half ? 68 : 62), b = Math.max(3 - (x - half * 64), Math.min(half * 64 + 61 - x, (r() - 0.5) * 34)), w = 0.55 + r() * 0.75, g = c.createLinearGradient(0, 128, 0, 128 - h), H = dry ? 48 + r() * 12 : 74 + r() * 24, S = dry ? 36 : 34 + r() * 14, L = dry ? 52 + r() * 14 : 33 + r() * 22; g.addColorStop(0, `hsl(${H} ${S}% ${L * 0.52}%)`); g.addColorStop(0.55, `hsl(${H} ${S}% ${L * 0.94}%)`); g.addColorStop(1, `hsl(${H - 6} ${S}% ${L * 1.14}%)`); c.fillStyle = g; c.beginPath(); c.moveTo(x - w, 128); c.quadraticCurveTo(x + b * 0.2 - w, 128 - h * 0.6, x + b, 128 - h); c.quadraticCurveTo(x + b * 0.2 + w, 128 - h * 0.6, x + w, 128); c.fill(); if (dry) for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(x + b * (1 - k * 0.045) + (k % 2 ? 0.8 : -0.8), 128 - h + k * 2, 0.7, 1.6, k % 2 ? 0.4 : -0.4, 0, 7); c.fill(); } } c.restore(); }
      m = leafMaterial(leafTexture(cv, [86, 124, 48]), 1.4, false); g = mergeGeometries([0, 1.05, 2.1].map((a, i) => { const q = new THREE.PlaneGeometry(i === 1 ? 0.62 : 0.85, i === 1 ? 0.74 : 0.52), u = q.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, u.getX(k) * 0.5 + (i === 1 ? 0.5 : 0)); return q.translate(i === 1 ? 0.12 : 0, i === 1 ? 0.33 : 0.22, 0).rotateY(a); })); const nn = g.attributes.normal, k = nn.count; for (let i = 0; i < k; i++) nn.setXYZ(i, 0, 1, 0); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(k * 3).fill(1), 3));
    }
    this.pack = !!blooms; const N = blooms ? 300 : ANI > 6 ? 4300 : 2700; this.mesh = new THREE.InstancedMesh(g, m, N); this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.setColorAt(0, new THREE.Color()); scene.add(this.mesh);
    for (let i = 0; i < N; i++) { this.seat.push({ x: r() * this.span, z: r() * this.span, ix: 1e9, iz: 1e9, s: blooms ? 0.55 + r() * 0.75 : 0.42 + r() ** 1.7 * 0.95, r: r() * 6 }); this.mesh.setColorAt(i, blooms ? new THREE.Color(0xffffff) : new THREE.Color().setHSL(0.2 + r() * 0.08, 0.26, 0.66 + r() * 0.2)); }
  }
  /** Vosita o'tgan joydagi o't yo'qoladi */
  mow(x: number, z: number, r: number) { const m = new THREE.Matrix4().makeScale(0, 0, 0), L = this.span; let any = false; this.seat.forEach((e, i) => { if (Math.hypot(e.x + e.ix * L - x, e.z + e.iz * L - z) > r) return; if (this.pack) { if (e.on && !this.ok(e.x + e.ix * L, e.z + e.iz * L)) { e.ix = 1e9; any = true; } } else if (!this.ok(e.x + e.ix * L, e.z + e.iz * L)) { this.mesh.setMatrixAt(i, m); any = true; } }); if (any && !this.pack) this.mesh.instanceMatrix.needsUpdate = true; }
  thin() { this.part /= 2; if (!this.pack) this.mesh.count = Math.floor(this.mesh.count / 2); }
  update(x: number, z: number) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), p = V(0, 0, 0), s = V(1, 1, 1), L = this.span; let any = false;
    if (this.pack) { // gullar: faqat ko'rinadiganlari ketma-ket teriladi, bo'sh joylar videokartaga yuborilmaydi
      let moved = false; for (const e of this.seat) { const ix = Math.round((x - e.x) / L), iz = Math.round((z - e.z) / L); if (ix !== e.ix || iz !== e.iz) { e.ix = ix; e.iz = iz; moved = true; e.on = this.ok(e.x + ix * L, e.z + iz * L); } } if (!moved) return; let n = 0; const list = this.seat.slice(0, Math.floor(this.seat.length * this.part)); for (const e of list) if (e.on) { const wx = e.x + e.ix * L, wz = e.z + e.iz * L; this.mesh.setMatrixAt(n++, m.compose(p.set(wx, this.height(wx, wz), wz), q.setFromAxisAngle(up, e.r), s.setScalar(e.s))); } this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; return;
    }
    this.seat.forEach((e, i) => { const ix = Math.round((x - e.x) / L), iz = Math.round((z - e.z) / L); if (ix === e.ix && iz === e.iz) return; e.ix = ix; e.iz = iz; any = true; const wx = e.x + ix * L, wz = e.z + iz * L, k = this.ok(wx, wz) ? e.s : 0; this.mesh.setMatrixAt(i, m.compose(p.set(wx, this.height(wx, wz), wz), q.setFromAxisAngle(up, e.r), s.setScalar(k))); });
    if (any) this.mesh.instanceMatrix.needsUpdate = true;
  }
}
