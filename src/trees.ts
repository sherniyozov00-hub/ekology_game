// Daraxtlar: tana va shoxlar egri quvur bo'lib o'sadi, novdalarga haqiqiy suratdan olingan bargli shoxchalar taqiladi.
// Yaqindagi daraxt to'liq model, uzoqdagisi — o'sha modeldan olingan rasm (telefon uchun yengil).
import * as THREE from 'three';
import { ANI, GRADE, wire } from './look';
import { NAT } from './nature';
import { MEADOW, meadowU } from './relief';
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
/** Bir nechta qismli varaq: har qismning shaffof joyi o'sha qismning o'rtacha rangi bilan to'ldiriladi */
export function padTexture(cv: HTMLCanvasElement, rects: [number, number, number, number][]) {
  const c = cv.getContext('2d')!, W = cv.width, H = cv.height, out = new Uint8Array(W * H * 4), to = new Uint32Array(out.buffer);
  for (const [x, y, w, h] of rects) {
    const d = c.getImageData(x, y, w, h).data, from = new Uint32Array(d.buffer); let r = 0, g = 0, b = 0, n = 1; for (let i = 0; i < d.length; i += 28) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    const pad = (r / n * 0.86 | 0) | (g / n * 0.86 | 0) << 8 | (b / n * 0.86 | 0) << 16; for (let j = 0, a = 0; j < h; j++) for (let i = 0, o = (H - 1 - y - j) * W + x; i < w; i++, a++, o++) { const q = from[a]; to[o] = (q >>> 24 > 150 ? q & 0xffffff : pad) | (q & 0xff000000); }
  }
  const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function leaf(c: CanvasRenderingContext2D, x: number, y: number, a: number, len: number, wide: number, hue: number, sat: number, lum: number) {
  c.save(); c.translate(x, y); c.rotate(a);
  const g = c.createLinearGradient(0, -wide, 0, wide); g.addColorStop(0, `hsl(${hue} ${sat}% ${lum + 7}%)`); g.addColorStop(0.5, `hsl(${hue} ${sat}% ${lum}%)`); g.addColorStop(1, `hsl(${hue + 4} ${sat}% ${lum - 7}%)`);
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.35, -wide, len, 0); c.quadraticCurveTo(len * 0.35, wide, 0, 0); c.fill();
  c.strokeStyle = `hsl(${hue} ${sat - 8}% ${lum + 12}% / .5)`; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(len * 0.85, 0); c.stroke(); c.restore();
}
/* ---------- O'stirish ---------- */
/** Daraxt haqiqiydagidek o'sadi: tana → yo'g'on shox → novda. Har novdaga bargli shoxcha (haqiqiy surat) tubidan taqiladi */
class Grower {
  bark: THREE.BufferGeometry[] = []; pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; r: () => number;
  /** core — toj markazi, wide — toj radiusi: ichkaridagi barglar to'qroq. tall — markaz shuncha balandlikka cho'zilgan: baland daraxtning pasti qorayib qolmaydi */
  constructor(seed: number, private core: THREE.Vector3, private wide = 3.2, private grain = 0.55, private tall = 0) { this.r = rng(seed); }
  rnd = (a: number, b: number) => a + this.r() * (b - a);
  tube(pts: THREE.Vector3[], r0: number, r1: number, seg = 6, flare = 0) {
    const p: number[] = [], n: number[] = [], uv: number[] = [], ix: number[] = []; let len = this.r() * 3; const turns = Math.max(1, Math.round(r0 * 6.28 * this.grain * 1.6));
    const side = V(1, 0, 0), up = new THREE.Vector3(), f = new THREE.Vector3();
    pts.forEach((q, i) => {
      f.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); up.crossVectors(f, side).normalize(); if (up.lengthSq() < 0.1) up.set(0, 0, 1); side.crossVectors(up, f).normalize();
      if (i) len += q.distanceTo(pts[i - 1]);
      const t = i / (pts.length - 1), R = r0 + (r1 - r0) * t ** 0.8;
      for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), nx = side.x * x + up.x * y, ny = side.y * x + up.y * y, nz = side.z * x + up.z * y, root = flare && i < 2 ? (i ? 0.22 : 1) * flare * (0.7 + 0.55 * Math.sin(a * 5 + 1) ** 2) : 0; p.push(q.x + nx * (R + root), q.y + ny * R, q.z + nz * (R + root)); n.push(nx, ny, nz); uv.push(k / seg * turns, len * this.grain); if (i && k < seg) { const b = i * (seg + 1) + k, c = b - seg - 1; ix.push(c, c + 1, b, c + 1, b + 1, b); } }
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
    const X = ax.clone().multiplyScalar(w / 2), Y = ay.clone().multiplyScalar(h / 2), q = [c.clone().sub(X).sub(Y), c.clone().add(X).sub(Y), c.clone().add(X).add(Y), c.clone().sub(X).add(Y)], U = [[0, 0], [1, 0], [1, 1], [0, 1]], n = new THREE.Vector3(), f = X.clone().cross(Y).normalize(); if (f.y < 0) f.multiplyScalar(-1);
    for (const i of [0, 1, 2, 0, 2, 3]) { n.copy(q[i]).sub(this.core); n.y -= Math.max(-this.tall, Math.min(this.tall, n.y)); const deep = Math.min(1, n.length() / this.wide); n.normalize().addScaledVector(f, 0.42); n.y += 0.55; n.normalize(); this.pos.push(q[i].x, q[i].y, q[i].z); this.nor.push(n.x, n.y, n.z); this.uv.push(U[i][0], U[i][1]); const k = (0.58 + 0.48 * deep * deep) * shade; this.col.push(k, k, k * 0.97); }
  }
  /** Tojning shu bo'lagi markazi: barglar nurni undan tashqariga qaratadi */
  heart(v: THREE.Vector3) { this.core = v; }
  /** Osilgan novdalar: b dan h tomonga reach metr chiqib, yoysimon egiladi va L metr pastga tushadi */
  drape(b: THREE.Vector3, h: number, reach: number, L: number, w: number) {
    const o = V(Math.cos(h), 0, Math.sin(h)), x = V(-Math.sin(h), 0, Math.cos(h)).applyAxisAngle(o, this.rnd(-0.5, 0.5)).multiplyScalar(w / 2), at = (u: number, y: number) => b.clone().addScaledVector(o, u).add(V(0, y, 0)), line = [at(0, 0), at(reach * 0.55, 0.12 + reach * this.rnd(0.15, 0.5)), at(reach * 1.12, -L * 0.2), at(reach * (1.12 + this.rnd(-0.12, 0.16)), -L)], len = [0]; for (let i = 1; i < 4; i++) len.push(len[i - 1] + line[i].distanceTo(line[i - 1]));
    const S = this.rnd(0.84, 1.14), full = Math.max(len[3], w * 3.9), flip = this.r() < 0.5, n = new THREE.Vector3(), V1 = (i: number) => (len[3] - len[i]) / full;
    for (let i = 0; i < 3; i++) { const q = [line[i + 1].clone().sub(x), line[i + 1].clone().add(x), line[i].clone().add(x), line[i].clone().sub(x)], U = [[0, V1(i + 1)], [1, V1(i + 1)], [1, V1(i)], [0, V1(i)]]; for (const j of [0, 1, 2, 0, 2, 3]) { n.copy(q[j]).sub(this.core); n.y -= Math.max(-this.tall, Math.min(this.tall, n.y)); const deep = Math.min(1, n.length() / this.wide); n.normalize().addScaledVector(o, 0.5); n.y += 0.5; n.normalize(); this.pos.push(q[j].x, q[j].y, q[j].z); this.nor.push(n.x, n.y, n.z); this.uv.push(flip ? 1 - U[j][0] : U[j][0], U[j][1]); const c = (0.56 + 0.5 * deep * deep) * S; this.col.push(c, c, c * 0.97); } }
  }
  /** Tubi b nuqtada, uchi d tomonga qaragan bargli shoxcha */
  spray(b: THREE.Vector3, d: THREE.Vector3, size: number, wide = 1, pairs = 1) {
    const y = d.clone().normalize(), a = V(this.rnd(-1, 1), this.rnd(-0.3, 0.3), this.rnd(-1, 1)).cross(y).normalize(), s = this.rnd(0.86, 1.12); if (a.lengthSq() < 0.1) a.set(1, 0, 0);
    for (let k = 0; k < pairs; k++) { this.card(b.clone().addScaledVector(y, size * 0.47), a, y, size * wide, size, s); a.applyAxisAngle(y, Math.PI / 2); }
  }
  /** Shoxning t (0…1) joyidagi nuqta va yo'nalish */
  along(l: THREE.Vector3[], t: number): [THREE.Vector3, THREE.Vector3] { const q = Math.min(l.length - 1.001, t * (l.length - 1)), i = Math.floor(q); return [l[i].clone().lerp(l[i + 1], q - i), l[i + 1].clone().sub(l[i]).normalize()]; }
  /** Yo'nalishni atrofga ochadi: ang — burchak, a — aylana bo'ylab joyi */
  fork(d: THREE.Vector3, ang: number, a: number) { const s = V(0, 1, 0).cross(d); if (s.lengthSq() < 0.01) s.set(1, 0, 0); return d.clone().applyAxisAngle(s.normalize(), ang).applyAxisAngle(d.clone().normalize(), a); }
  done() {
    const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); leaf.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); leaf.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); leaf.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return { bark: this.bark.length ? mergeGeometries(this.bark) : null, leaf };
  }
}
const GROW: Record<Species, (seed: number) => { bark: THREE.BufferGeometry | null; leaf: THREE.BufferGeometry }> = {
  chinor(seed) { // keng tojli soya daraxti, 10–12 m
    const g = new Grower(seed, V(0, 5.4, 0), 4.6, 0.55, 0.8), H = g.rnd(5.6, 6.8), trunk = g.limb(V(0, -0.2, 0), V(g.rnd(-0.1, 0.1), 1, g.rnd(-0.1, 0.1)), H, 0.15, 0.07, 6); g.tube(trunk, 0.4, 0.17, 10, 0.24);
    const n = 9; for (let i = 0; i < n; i++) {
      const t = 0.42 + i / n * 0.57, [at, d] = g.along(trunk, t), out = g.fork(d, g.rnd(0.95, 1.2) - t * 0.55, i * 2.4 + g.rnd(-0.3, 0.3)), L = g.rnd(4, 5) * (1.12 - Math.abs(t - 0.62) * 0.9), limb = g.limb(at, out, L, 0.45, 0.13, 5), r0 = 0.17 * (1.25 - t * 0.55); g.tube(limb, r0, 0.035, 6);
      for (let k = 0; k < 6; k++) { const u = 0.3 + k * 0.14, [b, e] = g.along(limb, u), sub = g.limb(b, g.fork(e, g.rnd(0.6, 1.05), k * 2.4 + i), L * g.rnd(0.3, 0.46) * (1.25 - u * 0.5), 0.25, 0.16, 3); g.tube(sub, 0.045, 0.012, 3); for (let q = 0; q < 4; q++) { const [w, x] = g.along(sub, 0.35 + q * 0.2); g.spray(w, g.fork(x, g.rnd(0.5, 1), q * 2.4 + k), g.rnd(1.35, 1.8)); } g.spray(sub[3], sub[3].clone().sub(sub[2]), g.rnd(1.4, 1.8)); }
      const [w, x] = g.along(limb, 0.99); for (let q = 0; q < 3; q++) g.spray(w, g.fork(x, q ? 0.7 : 0.1, q * 3.1), g.rnd(1.5, 1.9));
    }
    const [w, x] = g.along(trunk, 0.99); for (let q = 0; q < 7; q++) g.spray(w.clone().add(V(0, 0.2 + q * 0.12, 0)), g.fork(x, 0.2 + q * 0.12, q * 2.4), 1.8); return g.done();
  },
  terak(seed) { // baland, tor mirzaterak, ~15 m: shoxlari tanaga yopishib tik o'sadi
    const g = new Grower(seed, V(0, 6.8, 0), 1.7, 0.5, 6), trunk = g.limb(V(0, -0.2, 0), V(0, 1, 0), 13.6, 0, 0.014, 9); g.tube(trunk, 0.25, 0.03, 8, 0.1);
    const n = 40; for (let i = 0; i < n; i++) {
      const t = 0.1 + i / n * 0.88, [at] = g.along(trunk, t), a = i * 2.4 + g.rnd(-0.3, 0.3), shape = Math.sin(Math.min(1, (t - 0.02) * 1.28) * Math.PI * 0.66) * (1.16 - t * 0.6), L = 2.9 * shape + 0.5, limb = g.limb(at, V(Math.cos(a) * 0.72, 1, Math.sin(a) * 0.72), L, 0.55, 0.07, 3); if (i < 30) g.tube(limb, 0.05, 0.012, 3);
      for (let q = 0; q < 5; q++) { const [b, e] = g.along(limb, 0.22 + q * 0.19); g.spray(b, g.fork(e, g.rnd(0.25, 0.7), a + q * 2.4), g.rnd(1.05, 1.4), 0.9); }
    }
    const [w] = g.along(trunk, 0.99); for (let q = 0; q < 4; q++) g.spray(w.clone().add(V(0, -0.5 + q * 0.1, 0)), V(g.rnd(-0.2, 0.2), 1, g.rnd(-0.2, 0.2)), 1.3, 0.8); return g.done();
  },
  orik(seed) { // bog' daraxti: past, dumaloq, ~4.5 m
    const g = new Grower(seed, V(0, 2.2, 0), 2, 0.8, 0.3), trunk = g.limb(V(0, -0.1, 0), V(g.rnd(-0.14, 0.14), 1, g.rnd(-0.14, 0.14)), 1.25, 0, 0.07, 3); g.tube(trunk, 0.16, 0.12, 8, 0.07);
    for (let i = 0; i < 6; i++) { const a = i * 2.4 + g.rnd(-0.2, 0.2), limb = g.limb(trunk[3], V(Math.cos(a), g.rnd(0.75, 1.25), Math.sin(a)), g.rnd(1.9, 2.4), 0.35, 0.13, 4); g.tube(limb, 0.075, 0.018, 5);
      for (let k = 0; k < 5; k++) { const u = 0.28 + k * 0.17, [b, e] = g.along(limb, u), sub = g.limb(b, g.fork(e, g.rnd(0.6, 1.1), k * 2.4 + i), g.rnd(0.5, 0.85), 0.2, 0.18, 2); g.tube(sub, 0.022, 0.008, 3); for (let q = 0; q < 3; q++) { const [w, x] = g.along(sub, 0.3 + q * 0.33); g.spray(w, g.fork(x, g.rnd(0.35, 0.95), q * 2.4 + k), g.rnd(0.72, 1)); } }
      const [w, x] = g.along(limb, 0.99); g.spray(w, x, 0.95); }
    for (let q = 0; q < 6; q++) g.spray(V(g.rnd(-0.4, 0.4), 2.6, g.rnd(-0.4, 0.4)), V(g.rnd(-0.6, 0.6), 1, g.rnd(-0.6, 0.6)), 1); return g.done();
  },
  tol(seed) { // majnuntol, ~8 m: tanasi past ayriladi, har shoxi o'z balandligida egiladi va novdalarini har xil uzunlikda tushiradi
    const g = new Grower(seed, V(0, 3, 0), 2.6, 0.55, 0.9), trunk = g.limb(V(0, -0.2, 0), V(g.rnd(-0.24, 0.24), 1, g.rnd(-0.24, 0.24)), 2.9, 0, 0.1, 4); g.tube(trunk, 0.42, 0.27, 9, 0.22);
    const n = 6; for (let i = 0; i < n; i++) {
      const top = i === n - 1, a = i * 2.4 + g.rnd(-0.35, 0.35), [at] = g.along(trunk, top ? 0.98 : 0.72 + i * 0.05), limb = g.limb(at, V(Math.cos(a) * (top ? 0.18 : 0.85), g.rnd(1, 1.7), Math.sin(a) * (top ? 0.18 : 0.85)), top ? 4.3 : g.rnd(2.9, 4.5), -0.35, 0.16, 5); g.tube(limb, top ? 0.2 : 0.17, 0.045, 6);
      const end = limb[5]; g.heart(V(end.x * 0.8, end.y - 1.7, end.z * 0.8));
      for (let k = 0; k < 6; k++) {
        const [f, e] = g.along(limb, 0.42 + k * 0.115), h = a + (k % 2 ? 1 : -1) * g.rnd(0.35, 1.5) + (top ? k * 1.05 : 0), sub = g.limb(f, V(Math.cos(h), g.rnd(0.35, 1) + e.y * 0.2, Math.sin(h)), g.rnd(1.1, 2.1), -1.5, 0.12, 3); g.tube(sub, 0.045, 0.012, 3);
        for (let q = 0; q < 3; q++) { const [w, x] = g.along(sub, 0.3 + q * 0.34), t = Math.atan2(x.z, x.x) + (q - 1) * g.rnd(0.3, 0.9); g.drape(w, t, g.rnd(0.3, 0.75), Math.min(w.y - g.rnd(0.35, 1.5), g.rnd(1.9, 4.7)), g.rnd(0.95, 1.3)); }
      }
      for (let q = 0; q < 5; q++) g.drape(end.clone().add(V(0, g.rnd(-0.35, 0.2), 0)), q * 1.26 + a, g.rnd(0.35, 0.95), Math.min(end.y - 0.8, g.rnd(1.8, 4)), g.rnd(0.8, 1.2));
    }
    return g.done();
  },
  archa(seed) { // tog' archasi, ~12 m: shoxlari qavat-qavat, uchi sal osilgan
    const g = new Grower(seed, V(0, 5, 0), 2.6, 0.6, 4.6), H = g.rnd(10.5, 12.8), trunk = g.limb(V(0, -0.4, 0), V(0, 1, 0), H, 0, 0.012, 7); g.tube(trunk, 0.25, 0.02, 7, 0.08);
    const rows = 19; for (let i = 0; i < rows; i++) {
      const t = 0.09 + i / rows * 0.89, y = t * H, R = (1 - t) ** 0.82 * 3.2 + 0.3, n = t > 0.82 ? 4 : t > 0.5 ? 5 : 7, turn = i * 1.1;
      for (let k = 0; k < n; k++) { const a = turn + k / n * 6.28 + g.rnd(-0.22, 0.22), L = R * g.rnd(0.78, 1.14), limb = g.limb(V(0, y + g.rnd(-0.15, 0.15), 0), V(Math.cos(a), -0.32 + t * 0.62, Math.sin(a)), L, 0.18, 0.05, 2), sz = 0.75 + L * 0.3; if (i < 9) g.tube(limb, 0.03, 0.01, 3);
        const m = Math.max(2, Math.round(L * 1.15)); for (let q = 0; q < m; q++) { const [b, e] = g.along(limb, m > 1 ? 0.1 + q / m * 0.85 : 0.2), flat = V(-Math.sin(a), 0, Math.cos(a)).applyAxisAngle(e, g.rnd(-0.5, 0.5)), y2 = g.fork(e, 0.12, q * 3.1); g.card(b.clone().addScaledVector(y2, sz * 0.45), flat, y2, sz * 1.15, sz, g.rnd(0.84, 1.14)); } }
    }
    for (const a of [0, 1.05, 2.1]) g.card(V(0, H - 0.1, 0), V(Math.cos(a), 0, Math.sin(a)), V(0, 1, 0), 0.7, 1.3); return g.done();
  },
  buta(seed) { const g = new Grower(seed, V(0, -0.5, 0), 1.5); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = i / 16; g.spray(V(Math.cos(a) * q * 0.55, -0.06, Math.sin(a) * q * 0.55), V(Math.cos(a) * (0.25 + q * 1.05), 1, Math.sin(a) * (0.25 + q * 1.05)), g.rnd(1, 1.45)); } for (let i = 0; i < 6; i++) { const a = i * 1.05; g.spray(V(Math.cos(a) * 0.35, 0.45, Math.sin(a) * 0.35), V(Math.cos(a) * 0.7, 1, Math.sin(a) * 0.7), g.rnd(0.8, 1.1)); } return g.done(); },
};
/** Yaqinda ko'rinadigan masofa va xilma-xillik */
const LOOK: Record<Species, { near: number; seeds: number[]; tint: [number, number] }> = {
  terak: { near: 95, seeds: [1, 2], tint: [0xffffff, 0xe6f0c4] }, chinor: { near: 95, seeds: [3, 4, 5], tint: [0xffffff, 0xf2eec0] }, tol: { near: 95, seeds: [6, 7], tint: [0xffffff, 0xf4f2cc] },
  orik: { near: 80, seeds: [8, 9], tint: [0xffffff, 0xf0f4c8] }, archa: { near: 90, seeds: [10, 11, 12], tint: [0xffffff, 0xd6e6cf] }, buta: { near: 48, seeds: [13, 14], tint: [0xffffff, 0xf4eebc] },
};
export const TRUNK: Record<Species, number> = { terak: 0.32, chinor: 0.5, tol: 0.5, orik: 0.24, archa: 0.34, buta: 0.42 };

/* ---------- Materiallar ---------- */
/** crop — ekin: ildizi joyida turadi, uchi shamol to'lqini bilan egiladi va to'lqin o'tganda yarqiraydi */
export function leafMaterial(map: THREE.Texture | null, sway: number, fade = true, crop = false) {
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, ...(map ? { alphaTest: 0.42, alphaToCoverage: true } : {}) });
  m.onBeforeCompile = (s, r) => {
    wire(s as never, r); s.uniforms.uTime = wind; s.uniforms.uSway = { value: sway }; s.uniforms.uCrop = { value: crop ? 1 : 0 }; s.uniforms.uClear = fade ? clear : { value: new THREE.Vector2(0.1, 0.3) };
    s.vertexShader = 'uniform float uTime, uSway, uCrop;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      if (uCrop > .5) {
        vec2 w = (instanceMatrix * vec4(transformed, 1.)).xz; float g = .5 + .5 * sin(dot(w, vec2(.17, .11)) - uTime * 1.5 + sin(w.y * .13 + uTime * .3) * 1.7), q = sin(uTime * 3.3 + w.x * 1.7 + w.y * 1.3), y = max(0., position.y), b = (g * g * .16 + q * .022) * uSway * y * min(1., y * .8 + .2);
        vec3 d = transpose(mat3(instanceMatrix)) * vec3(.84, 0., .54); transformed.xz += d.xz / max(.0001, dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz)) * b; transformed.y -= b * .25; vColor.rgb *= 1. + (g - .5) * .16 * uSway;
      } else {
      float ph = instanceMatrix[3].x * .13 + instanceMatrix[3].z * .17, hg = max(0., position.y) * .1;
      transformed.x += (sin(uTime * 1.1 + ph) * hg * hg * .5 + sin(uTime * 3.7 + position.x * 2. + position.y * 1.7 + ph) * .035) * uSway;
      transformed.z += (cos(uTime * .9 + ph) * hg * hg * .4 + cos(uTime * 3.1 + position.z * 2.3 + ph) * .035) * uSway; }
      #endif`);
    // Ikki tomoni bir xil yoritiladi: barglar dog'-dog' bo'lib ko'rinmaydi
    s.fragmentShader = 'uniform vec2 uClear;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      // Kamera va traktor orasidagi barglar nuqta-nuqta bo'lib yo'qoladi
      .replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef USE_MAP
      { vec2 dx = dFdx(vMapUv) * 512., dy = dFdy(vMapUv) * 512.; diffuseColor.a *= 1. + max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))) * .28; }   // uzoqlashganda barglar siyraklashib ketmaydi
      #endif
      float gone = smoothstep(uClear.x, uClear.y, length(vViewPosition)); if (gone < .999 && gone < fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))))) discard;`);
    // Quyoshga qaraganda barg orasidan nur o'tib turadi
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      { float thru = pow(max(0., dot(normalize(vViewPosition), -directionalLights[0].direction)), 2.5); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05, 1.15, .6) * directionalLights[0].color * thru * .16; }
      #endif`);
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
    const pic = (k: string, fill: [number, number, number]) => { const im = NAT[k], cv = canvas(im.width, im.height); cv.getContext('2d', { willReadFrequently: true })!.drawImage(im, 0, 0); return leafTexture(cv, fill); };
    const hide = (k: string, rgb: boolean) => { const t = new THREE.Texture(NAT[k]); if (rgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; }, bark = (k: string, c = 0xffffff) => seeThrough(new THREE.MeshLambertMaterial({ map: hide('b_' + k, true), normalMap: hide('n_' + k, false), color: c, normalScale: new THREE.Vector2(1.3, 1.3) }));
    const skin: Record<Species, [THREE.Texture, THREE.Material, number]> = { chinor: [pic('chinor', [66, 92, 36]), bark('chinor'), 1], terak: [pic('terak', [96, 122, 52]), bark('terak', 0xd9d8c6), 0.8], orik: [pic('orik', [74, 104, 40]), bark('orik'), 0.8], tol: [pic('tol', [104, 124, 50]), bark('chinor', 0xe4dcc8), 1.7], archa: [pic('archa', [52, 78, 38]), bark('archa'), 0.45], buta: [pic('buta', [58, 84, 36]), bark('orik'), 0.6] };
    let snap: THREE.WebGLRenderer | null = null; const pen = () => snap ??= new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    for (const t of Object.keys(LOOK) as Species[]) {
      const [lt, bm, sway] = skin[t], lm = leafMaterial(lt, sway);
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
  /** Bitta daraxtning yaqindan ko'rinadigan bo'laklari: alohida qo'yish uchun (Yangi yil archasi) */
  sample(t: Species): { parts: THREE.Mesh[]; h: number } { const k = this.by[t][0]; return { h: k.h, parts: k.near.map(o => { const m = new THREE.InstancedMesh(o.geometry, o.material as THREE.Material, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.castShadow = m.receiveShadow = true; return m; }) }; }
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

/** Bir tup gul: har turi o'zicha — oq moychechakning ingichka barglari ko'p, qizil lolaqizg'aldoqniki keng va kosasimon, qolgani beshbargli */
function bloomTuft(colors: string[], r: () => number) {
  const p: number[] = [], c: number[] = [], n: number[] = [], G = new THREE.Color('#5c8f35'), D = new THREE.Color('#38611f'), T = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, ca: THREE.Color, cb: THREE.Color, cd: THREE.Color, N: THREE.Vector3) => { for (const [v, k] of [[a, ca], [b, cb], [d, cd]] as const) { p.push(v.x, v.y, v.z); c.push(k.r, k.g, k.b); n.push(N.x, N.y, N.z); } }, U = V(0, 1, 0);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, d = i ? 0.1 + Math.sqrt(i / 13) * (0.3 + r() * 0.24) : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.2 + r() * 0.32, top = V(x + Math.cos(a) * 0.05 + (r() - 0.5) * 0.08, h, z + Math.sin(a) * 0.05 + (r() - 0.5) * 0.08), col = new THREE.Color(colors[i % colors.length]), white = col.r > 0.7 && col.b > 0.5, red = !white && col.r > 0.45 && col.g < 0.2 && col.b < 0.2;
    const K = white ? 8 : red ? 4 : 5, R = (white ? 0.058 : red ? 0.078 : 0.056) * (0.85 + r() * 0.45), wide = white ? 0.2 : red ? 0.74 : 0.42, cup = white ? 0.12 : red ? 0.62 : 0.3, core = white ? 0.3 : red ? 0.2 : 0.22, mid = new THREE.Color(white ? '#eaa615' : red ? '#1d1412' : '#e9c23a'), deep = col.clone().multiplyScalar(red ? 0.42 : 0.62), tip = col.clone().multiplyScalar(0.94 + r() * 0.14), tilt = V(Math.cos(a) * 0.4 + (r() - 0.5) * 0.7, 1, Math.sin(a) * 0.4 + (r() - 0.5) * 0.7).normalize(), ex = V(1, 0, 0).cross(tilt).normalize(), ez = tilt.clone().cross(ex), turn = r() * 6.28;
    { const w = V(Math.cos(a + 0.8), 0, Math.sin(a + 0.8)).multiplyScalar(0.006), foot = V(x * 0.7, 0, z * 0.7); T(foot.clone().sub(w), foot.clone().add(w), top, D, D, G, U); const w2 = V(-w.z, 0, w.x); T(foot.clone().sub(w2), foot.clone().add(w2), top, D, D, G, U); }
    const at = (k: number, q: number, y: number) => top.clone().addScaledVector(ex, Math.cos(k) * R * q).addScaledVector(ez, Math.sin(k) * R * q).addScaledVector(tilt, y * R);
    for (let k = 0; k < K; k++) { const m = turn + k / K * 6.283, out = ex.clone().multiplyScalar(Math.cos(m)).addScaledVector(ez, Math.sin(m)), N = tilt.clone().addScaledVector(out, -cup * 0.7).normalize(), q = 0.94 + r() * 0.12, A = at(m, 0.1, 0.02), L = at(m - wide, 0.68 * q, cup * 0.7), M = at(m + wide, 0.68 * q, cup * 0.7), E = at(m, q, cup * (red ? 1.15 : 0.8)); T(A, L, E, deep, col, tip, N); T(A, E, M, deep, tip, col, N); }
    const H = cup * 0.32 + 0.1; for (let k = 0; k < 4; k++) T(at(0, 0, H + 0.12), at(turn + k * 1.571, core, H * 0.7), at(turn + k * 1.571 + 1.571, core, H * 0.7), mid, mid, mid, tilt);
    if (i % 2 === 0) for (let k = 0; k < 2; k++) { const b = a + k * 2.9 + r(), L = 0.1 + r() * 0.14, w = V(-Math.sin(b), 0, Math.cos(b)).multiplyScalar(0.013), o = V(x * 0.7, 0, z * 0.7); T(o.clone().sub(w), o.clone().add(w), V(x + Math.cos(b) * L, 0.1 + r() * 0.16, z + Math.sin(b) * L), D, D, G, U); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}

/* ---------- O't: traktor atrofida doim bor, uzoqda chizilmaydi ---------- */
/** O't tupi: shakli suratdan, rangi o'sib turgan joyidagi yer rangidan. R — shu masofada yerga singib yo'qoladi */
function tuftMaterial(R: number, sway: number) {
  const im = NAT.ot, cv = canvas(im.width, im.height); cv.getContext('2d', { willReadFrequently: true })!.drawImage(im, 0, 0); const m = leafMaterial(leafTexture(cv, [120, 120, 120]), sway, false), old = m.onBeforeCompile;
  m.onBeforeCompile = (s, q) => { old.call(m, s, q); Object.assign(s.uniforms, meadowU(), { uR: { value: R } });
    s.vertexShader = `${MEADOW} uniform float uR; varying vec3 vSod;\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec2 w = instanceMatrix[3].xz; vec3 md = meadow(w); vSod = mix(sod(md), vec3(.30, .27, .12), step(.35, uv.x) * .22); transformed *= (1. - smoothstep(uR * .62, uR, distance(w, cameraPosition.xz))) * (1. - md.z * .75) * (.72 + md.y * .5); }`);
    s.fragmentShader = 'varying vec3 vSod;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vSod * 4.5;'); };
  m.customProgramCacheKey = () => 'ot'; return m;
}
export class Grass {
  mesh: THREE.InstancedMesh; private seat: { x: number; z: number; ix: number; iz: number; s: number; r: number; on?: boolean }[] = []; private span = 84; private pack = false; private part = 1;
  /** low — zich past maysa, tall — baland o't tuplari, ranglar berilsa — gullar */
  constructor(scene: THREE.Scene, private height: (x: number, z: number) => number, private ok: (x: number, z: number) => boolean, kind: 'low' | 'tall' | string[]) {
    const blooms = Array.isArray(kind) ? kind : null, low = kind === 'low', strong = ANI > 6, r = rng(blooms ? 77 + blooms.length : low ? 31 : 53); let g: THREE.BufferGeometry, m: THREE.Material;
    if (blooms) { g = bloomTuft(blooms, r); m = leafMaterial(null, 1.2, false); } else {
      this.span = low ? (strong ? 56 : 44) : 88; m = tuftMaterial(this.span / 2, low ? 0.8 : 1.3);
      // Tolalar markazdan har tomonga yotib ochiladi: tepadan qaralganda ham tup bo'lib ko'rinadi
      g = mergeGeometries(Array.from({ length: low ? 5 : 6 }, (_, i) => { const cell = low ? i % 2 : 2, h = low ? 0.52 : 1, q = new THREE.PlaneGeometry(low ? 0.86 : 0.8, h), u = q.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, (u.getX(k) * 0.98 + 0.01 + cell) / 3); return q.translate(0, h / 2 - 0.02, 0).rotateX(low ? 0.6 + (i % 3) * 0.2 : i % 2 ? 0.55 : 0.16).translate(0, 0, 0.03).rotateY(i * (low ? 2.513 : 2.4)); })); const nn = g.attributes.normal, k = nn.count; for (let i = 0; i < k; i++) nn.setXYZ(i, 0, 1, 0); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(k * 3).fill(1), 3));
    }
    this.pack = !!blooms; const N = blooms ? 300 : low ? (strong ? 7600 : 3600) : strong ? 1700 : 900; this.mesh = new THREE.InstancedMesh(g, m, N); this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.setColorAt(0, new THREE.Color()); scene.add(this.mesh);
    for (let i = 0; i < N; i++) { this.seat.push({ x: r() * this.span, z: r() * this.span, ix: 1e9, iz: 1e9, s: blooms ? 0.55 + r() * 0.75 : low ? 0.62 + r() ** 1.5 * 0.75 : 0.5 + r() ** 1.6 * 0.8, r: r() * 6 }); this.mesh.setColorAt(i, blooms ? new THREE.Color(0xffffff) : new THREE.Color().setHSL(0.14 + r() * 0.14, 0.16, 0.8 + r() * 0.16)); }
  }
  /** Yer egasi o'zgarsa, hamma tup joyini qaytadan tekshiradi */
  fresh() { for (const e of this.seat) e.ix = 1e9; }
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
