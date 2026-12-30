// Qo'yxona va otxona: binolar, qo'ra, oxur, pichan g'aramlari va tirik hayvonlar.
import * as THREE from 'three';
import { wire } from './look';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BEASTS, FIELDS, PENS, type Beast, type CropId } from './config';
import type { Goods } from './actors';
import { bake, box, group, model, solid, still, type Model, type Part, stack } from './models';
import { fence } from './plants';
import { wireAt } from './map';
import { board } from './garage';
import type { Sound } from './sound';

const WOOD = 0x8a5f39, DARK = 0x5d3f26, STRAW = 0xd8b65c, rnd = (s: number) => { let a = s * 977 + 5; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
const merged = (p: Part[]): Model => [{ geo: stack(p.map(q => q.geo)), mat: p[0].mat, name: 'plain' }];
const cyl = (r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0) => solid(new THREE.CylinderGeometry(r, r, h, 14).rotateX(rx).rotateZ(rz), c, x, y, z);
/** Ikki nishabli tom: w — uzunligi (x), d — eni (z) */
function gable(w: number, d: number, y: number, rise: number, c: number, rib: number): Part[] { const p: Part[] = [], half = d / 2 + 0.7, L = Math.hypot(half, rise), a = Math.atan2(rise, half); for (const s of [-1, 1]) { const r = box(w + 1.4, 0.14, L, c); r.geo.rotateX(s * a).translate(0, y + rise / 2, s * half / 2); p.push(r); } p.push(box(w + 1.5, 0.14, 0.4, rib, 0, y + rise + 0.05, 0)); return p; }
function gableEnd(d: number, y: number, rise: number, x: number, c: number): Part { const s = new THREE.Shape([[-d / 2, 0], [d / 2, 0], [0, rise * d / (d + 1.4)]].map(([a, b]) => new THREE.Vector2(a, b))); return solid(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }).rotateY(Math.PI / 2).translate(0, y, 0), c, x - 0.08); }
/** Sochilgan somon alohida yig'iladi: yerda yotadi, soyasi yo'q */
let STRAWS: Part[] = [];
const straw = (_: Part[], x0: number, x1: number, z0: number, z1: number, n: number, seed: number) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const b = solid(new THREE.PlaneGeometry(0.18 + r() * 0.36, 0.014 + r() * 0.008).rotateX(-Math.PI / 2), [STRAW, 0xc79f45, 0xb9a052, 0xe3c878][Math.floor(r() * 4)]); b.geo.rotateY(r() * 6.3).translate(x0 + r() * (x1 - x0), 0.12, z0 + r() * (z1 - z0)); STRAWS.push(b); } };
const strewn = (x: number, z: number, y = 0) => { if (!STRAWS.length) return; const g = group(merged(STRAWS), false); g.position.set(x, y, z); STRAWS = []; bake(g); };
let HAYMAT: THREE.Material | undefined;
function hayMaterial() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d')!, r = rnd(77); c.fillStyle = '#8d7430'; c.fillRect(0, 0, 512, 512); c.lineCap = 'round';
  for (let i = 0; i < 2600; i++) { const d = i / 2600; c.strokeStyle = `hsl(${43 + r() * 14} ${42 + r() * 18}% ${28 + d * 34 + r() * 10}%)`; c.lineWidth = 1.6 + r() * 2.4; const x = r() * 512, y = r() * 512, t = r() * 6.3, l = 22 + r() * 46; for (const ox of [0, x < 60 ? 512 : -512]) { c.beginPath(); c.moveTo(x + ox, y); c.quadraticCurveTo(x + ox + Math.cos(t) * l * 0.5 + r() * 8, y + Math.sin(t) * l * 0.5, x + ox + Math.cos(t) * l, y + Math.sin(t) * l); c.stroke(); } }
  const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; return new THREE.MeshLambertMaterial({ map: x, side: THREE.DoubleSide });
}
/** Yog'och oxur: ichidagi pichan ozuqa miqdoriga qarab ko'tariladi */
function rack(len: number): { frame: Model; hay: THREE.Mesh } {
  const p: Part[] = []; for (const s of [-1, 1]) { for (const y of [0.35, 0.6, 0.85]) p.push(box(len, 0.13, 0.06, y > 0.7 ? 0xa5733f : 0x99683a, 0, y, s * 0.42)); for (let x = -len / 2; x <= len / 2 + 0.01; x += len / 3) p.push(box(0.12, 1, 0.12, WOOD, x, 0.5, s * 0.46)); } for (const s of [-1, 1]) p.push(box(0.06, 0.62, 0.84, 0x99683a, s * len / 2, 0.6, 0)); p.push(box(len, 0.06, 0.84, DARK, 0, 0.3, 0));
  // Pichan: yumshoq uyum, ustida somon chizilgan rasm va chiqib turgan poyalar
  const W = len - 0.2, g = new THREE.BoxGeometry(W, 0.7, 0.74, Math.round(len * 5), 2, 6), a = g.attributes.position, r = rnd(len * 3); for (let i = 0; i < a.count; i++) if (a.getY(i) > 0.3) { const x = a.getX(i), z = a.getZ(i); a.setY(i, 0.42 + Math.sin(x * 2.3) * 0.05 + Math.sin(x * 5.1 + z * 7) * 0.045 - Math.abs(z) * Math.abs(z) * 1.5); } g.computeVertexNormals();
  const uv: number[] = []; for (let i = 0; i < a.count; i++) uv.push(a.getX(i) * 0.9, a.getZ(i) * 0.9 + a.getY(i) * 0.5); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const P: number[] = [], U: number[] = [], K: number[] = []; for (let i = 0; i < len * 46; i++) { const x = (r() - 0.5) * W, z = (r() - 0.5) * 0.8, y = 0.36 - z * z * 1.4, t = r() * 6.3, l = 0.14 + r() * 0.2, dx = Math.cos(t) * l, dz = Math.sin(t) * l * 0.7, u = r(), v = r(); P.push(x - dz * 0.05, y, z + dx * 0.05, x + dz * 0.05, y, z - dx * 0.05, x + dx, y + 0.03 + r() * 0.13, z + dz); U.push(u, v, u + 0.02, v, u, v + 0.02); K.push(0, 1, 0, 0, 1, 0, 0, 1, 0); }
  const wisps = new THREE.BufferGeometry(); wisps.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wisps.setAttribute('normal', new THREE.Float32BufferAttribute(K, 3)); wisps.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const hay = new THREE.Mesh(mergeGeometries([g.toNonIndexed(), wisps]), HAYMAT ??= hayMaterial()); hay.castShadow = true; return { frame: merged(p), hay };
}
function sheepfold(): Part[] { // old tomoni (janub, +z) ochiq uzun og'il
  const { w, h } = PENS.sheep.barn, p: Part[] = [box(w, 0.1, h, 0xb89a62, 0, 0.05, 0)], X = w / 2, Z = h / 2;
  const stone = (x: number, z: number, len: number, along: boolean, seed: number) => { const r = rnd(seed); for (let k = 0; k < 3; k++) for (let q = -len / 2; q < len / 2 - 0.05;) { const L = Math.min(0.6 + r() * 0.6, len / 2 - q), v = 0.8 + r() * 0.25, c = new THREE.Color(0xa39b8c).multiplyScalar(v).getHex(); p.push(along ? box(L - 0.04, 0.4, 0.42 + r() * 0.06, c, x + q + L / 2, 0.22 + k * 0.42, z) : box(0.42 + r() * 0.06, 0.4, L - 0.04, c, x, 0.22 + k * 0.42, z + q + L / 2)); q += L; } };
  stone(0, -Z, w, true, 1); stone(-X, 0, h, false, 2); stone(X, 0, h, false, 3); p.push(box(w, 1.9, 0.14, 0xa87a4b, 0, 2.2, -Z)); for (const s of [-1, 1]) p.push(box(0.14, 1.9, h, 0xa87a4b, s * X, 2.2, 0), gableEnd(h, 3.1, 1.9, s * X, 0x9c6f42)); for (let x = -X + 0.4; x < X; x += 0.8) p.push(box(0.05, 1.9, 0.05, 0x8a6037, x, 2.2, -Z + 0.08));
  for (let i = 0; i <= 4; i++) p.push(box(0.28, 3.1, 0.28, DARK, -X + i * w / 4, 1.55, Z)); p.push(box(w, 0.3, 0.3, DARK, 0, 3.1, Z)); for (let i = 1; i < 4; i++) { p.push(box(0.2, 3.1, 0.2, DARK, -X + i * w / 4, 1.55, 0), box(0.18, 0.2, h, DARK, -X + i * w / 4, 3.1, 0)); for (const y of [0.4, 0.75, 1.1]) p.push(box(0.06, 0.12, h * 0.5, 0xa5733f, -X + i * w / 4, y, -h * 0.25)); }
  p.push(...gable(w, h, 3.15, 1.9, 0xa8482f, 0x8a3823)); straw(p, -X + 0.5, X - 0.5, -Z + 0.5, Z, 1500, 4); return p;
}
function stable(): Part[] { // beshta bo'lma: yarim eshiklar, ichi qorong'i
  const { w, h } = PENS.horse.barn, p: Part[] = [box(w, 0.12, h, 0x9d9a92, 0, 0.06, 0)], X = w / 2, Z = h / 2, WALL = 0xe9dcc0, RED = 0x9c3b28, n = 5, bay = w / n;
  p.push(box(w, 3.3, 0.18, WALL, 0, 1.65, -Z)); for (const s of [-1, 1]) p.push(box(0.18, 3.3, h, WALL, s * X, 1.65, 0), gableEnd(h, 3.3, 2.1, s * X, RED), box(0.2, 0.7, h + 0.04, 0x8d8577, s * X, 0.35, 0), box(0.22, 1.1, 1.1, 0x6db3c9, s * X, 2, 0), box(0.24, 1.2, 0.09, 0xffffff, s * X, 2, 0), box(0.24, 0.09, 1.2, 0xffffff, s * X, 2, 0));
  p.push(box(w, 0.75, 0.2, WALL, 0, 2.93, Z), box(w - 0.3, 2.6, 0.05, 0x241a12, 0, 1.3, Z - 1.6));
  for (let i = 0; i <= n; i++) { const x = -X + i * bay; p.push(box(i % n ? 1.5 : 0.8, 2.6, 0.2, WALL, x + (i ? (i === n ? -0.4 : 0) : 0.4), 1.3, Z), box(i % n ? 1.54 : 0.84, 0.7, 0.24, 0x8d8577, x + (i ? (i === n ? -0.4 : 0) : 0.4), 0.35, Z), box(0.1, 2.6, 1.6, WALL, x, 1.3, Z - 0.8)); }
  for (let i = 0; i < n; i++) { const x = -X + (i + 0.5) * bay, W = bay - 1.5; p.push(box(W, 1.25, 0.1, RED, x, 0.72, Z + 0.06)); for (const [a, b, c, d] of [[0, 1.3, W, 0.12], [0, 0.16, W, 0.12], [-W / 2 + 0.06, 0.73, 0.12, 1.2], [W / 2 - 0.06, 0.73, 0.12, 1.2]]) p.push(box(c, d, 0.06, 0xf3eadb, x + a, b, Z + 0.13)); for (const s of [-1, 1]) { const k = box(0.1, Math.hypot(W, 1.2) - 0.2, 0.05, 0xf3eadb); k.geo.rotateZ(s * Math.atan2(W, 1.2)).translate(x, 0.73, Z + 0.12); p.push(k); } p.push(box(1.35, 1.25, 0.08, RED, x + W / 2 + 0.72, 1.98, Z + 0.13), box(1.4, 0.1, 0.06, 0xf3eadb, x + W / 2 + 0.72, 1.98, Z + 0.18), solid(new THREE.TorusGeometry(0.13, 0.03, 6, 14, Math.PI * 1.5), 0x3a4047, x, 2.92, Z + 0.13), solid(new THREE.BoxGeometry(W - 0.2, 0.5, 0.9, 6, 1, 3), 0xc9a64c, x, 0.4, Z - 1)); }
  for (let i = 0; i <= n; i++) p.push(box(0.2, 3.1, 0.2, DARK, -X + i * bay, 1.55, Z + 1.9)); p.push(box(w + 0.3, 0.22, 0.22, DARK, 0, 3.12, Z + 1.9)); const lean = box(w + 1, 0.1, 2.4, 0x7f2f20); lean.geo.rotateX(0.14).translate(0, 3.36, Z + 1.05); p.push(lean); // old ayvoncha
  p.push(...gable(w, h, 3.35, 2.1, 0x8f3524, 0x74291b)); return p;
}

/** Molxona: oldi ochiq, temir ustunli zamonaviy og'il. Yonida oq sutxona va po'lat sut idishi */
function dairy(): Part[] {
  const { w, h } = PENS.cow.barn, X = w / 2, Z = h / 2, WALL = 0xece6d8, STEEL = 0x9aa3a8, p: Part[] = [box(w, 0.14, h, 0xa9a69e, 0, 0.07, 0), box(w - 6, 0.05, 2.2, 0x8f8c85, 3, 0.165, Z - 1.4)], n = 5, L = w - 6, x0 = -X + 6, bay = L / n;
  p.push(box(L, 1.25, 0.2, WALL, 3, 0.62, -Z), box(L, 0.12, 0.26, 0x7d8a90, 3, 1.3, -Z), box(0.2, 3.5, h, WALL, X, 1.75, 0), gableEnd(h, 3.5, 1.7, X, 0x5f8799), gableEnd(h, 3.5, 1.7, -X, 0x5f8799), box(L, 0.5, 0.06, 0xcfe3ea, 3, 3.2, -Z));
  for (let i = 0; i <= n; i++) { const x = x0 + i * bay; for (const z of [Z, 0, -Z]) p.push(box(0.2, 3.5, 0.2, STEEL, x, 1.75, z), box(0.36, 0.14, 0.36, 0x6f7a80, x, 0.2, z)); const t = box(0.14, 0.18, h, STEEL, x, 3.42, 0); p.push(t); for (const s of [-1, 1]) { const b = box(0.09, 0.09, 1.7, STEEL); b.geo.rotateX(s * 0.72).translate(x, 2.92, s * -(Z - 0.62)); p.push(b); } }
  p.push(box(L, 0.24, 0.22, STEEL, 3, 3.42, Z), box(L, 0.2, 0.2, STEEL, 3, 3.42, -Z));
  // yotoq joylari: egilgan quvurlar va somon to'shama
  for (let i = 0; i < 12; i++) { const x = x0 + 0.9 + i * (L - 1.8) / 11; p.push(cyl(0.035, 2, 0xb9c2c6, x, 1.05, -Z + 1.35, Math.PI / 2), cyl(0.035, 2, 0xb9c2c6, x, 0.55, -Z + 1.35, Math.PI / 2), cyl(0.04, 1.1, 0xb9c2c6, x, 0.6, -Z + 2.35)); } p.push(box(L - 0.4, 0.12, 2.5, 0xc9a653, 3, 0.2, -Z + 1.45)); straw(p, x0 + 0.4, X - 0.4, -Z + 0.3, -Z + 2.9, 900, 8); straw(p, x0 + 0.4, X - 0.4, -Z + 2.9, Z, 260, 9);
  // sutxona
  p.push(box(5.9, 3.5, h, WALL, -X + 2.95, 1.75, 0), box(5.96, 0.6, h + 0.06, 0x6f94a6, -X + 2.95, 0.3, 0), box(1.3, 2.3, 0.1, 0x3f7f9d, -X + 1.7, 1.2, Z + 0.04), box(0.1, 0.1, 0.12, 0xe8e2c8, -X + 2.2, 1.2, Z + 0.1), box(1.5, 1.1, 0.08, 0x5b7f8f, -X + 4.1, 2, Z + 0.03)); for (const [a, b, c, d] of [[0, 0.58, 1.66, 0.1], [0, -0.58, 1.66, 0.1], [-0.78, 0, 0.1, 1.2], [0.78, 0, 0.1, 1.2], [0, 0, 0.07, 1.1]]) p.push(box(c, d, 0.1, 0xffffff, -X + 4.1 + a, 2 + b, Z + 0.06));
  // po'lat sut idishi sutxonaning orqasida yotadi
  const T = -X + 3, B = -Z - 1.35; p.push(cyl(0.95, 3, 0xd3dadd, T, 1.45, B, 0, Math.PI / 2)); for (const s of [-1, 1]) p.push(solid(new THREE.SphereGeometry(0.95, 16, 8).scale(0.3, 1, 1), 0xc2cacd, T + s * 1.5, 1.45, B)); for (const x of [-1, 1]) for (const s of [-1, 1]) p.push(box(0.12, 0.7, 0.12, 0x7f898d, T + x, 0.35, B + s * 0.6)); p.push(cyl(0.22, 0.2, 0xaab4b8, T, 2.45, B), cyl(0.05, 0.8, 0xaab4b8, T + 1, 0.7, B + 0.9, Math.PI / 2));
  p.push(...gable(w, h, 3.55, 1.7, 0x4f7c92, 0x3f677b)); return p;
}
/** Tovuqxona: oyoqli yog'och uycha, narvoncha va tuxum qutilari */
function coop(): Part[] {
  const { w, h } = PENS.hen.barn, X = w / 2, Z = h / 2, Y = 0.75, WOODY = 0xc48a4e, p: Part[] = [box(w, 0.14, h, DARK, 0, Y, 0)]; for (const x of [-X + 0.2, 0, X - 0.2]) for (const z of [-Z + 0.2, Z - 0.2]) p.push(box(0.2, Y, 0.2, DARK, x, Y / 2, z));
  for (let i = 0; i < 6; i++) { const y = Y + 0.23 + i * 0.31, c = i % 2 ? WOODY : 0xb77e44; p.push(box(w, 0.29, 0.1, c, 0, y, -Z + 0.05), box(0.1, 0.29, h, c, -X + 0.05, y, 0), box(0.1, 0.29, h, c, X - 0.05, y, 0)); if (i > 3) p.push(box(w, 0.29, 0.1, c, 0, y, Z - 0.05)); else p.push(box(1.5, 0.29, 0.1, c, -X + 0.75, y, Z - 0.05), box(w - 2.4, 0.29, 0.1, c, X - (w - 2.4) / 2, y, Z - 0.05)); }
  p.push(box(0.92, 1.24, 0.04, 0x1f1610, -X + 1.95, Y + 0.66, Z - 0.2), box(1.1, 0.12, 0.16, 0xf1e8d6, -X + 1.95, Y + 1.32, Z), box(0.12, 1.3, 0.16, 0xf1e8d6, -X + 1.44, Y + 0.65, Z), box(0.12, 1.3, 0.16, 0xf1e8d6, -X + 2.46, Y + 0.65, Z));
  const ramp = box(0.8, 0.07, 1.9, 0x9b6a3a); ramp.geo.rotateX(0.4).translate(-X + 1.95, Y / 2 + 0.05, Z + 0.86); p.push(ramp); for (let i = 0; i < 6; i++) p.push(box(0.8, 0.05, 0.06, 0x6f4a2a, -X + 1.95, 0.12 + i * 0.123, Z + 1.62 - i * 0.29));
  p.push(box(1.7, 0.8, 0.05, 0x20262a, X - 1.3, Y + 1.0, Z + 0.01)); for (const y of [0.6, 1.4]) p.push(box(1.86, 0.1, 0.12, 0xf1e8d6, X - 1.3, Y + y, Z + 0.02)); for (let i = 0; i <= 8; i++) p.push(box(i % 8 ? 0.02 : 0.1, 0.8, 0.09, i % 8 ? 0xb9bec0 : 0xf1e8d6, X - 2.18 + i * 0.22, Y + 1, Z + 0.03));
  for (let i = 0; i < 3; i++) { const z = -Z + 0.65 + i * 1.12; p.push(box(0.6, 0.6, 1.06, WOODY, X + 0.3, Y + 0.45, z)); const lid = box(0.78, 0.07, 1.12, 0x4c7a3a); lid.geo.rotateZ(-0.22).translate(X + 0.32, Y + 0.84, z); p.push(lid); }
  p.push(...gable(w, h, Y + 1.98, 1.25, 0x4f8a3f, 0x3d6f31), gableEnd(h, Y + 1.98, 1.25, -X + 0.06, WOODY), gableEnd(h, Y + 1.98, 1.25, X - 0.06, WOODY)); return p;
}
/** Tovuq to'ri: yog'och panjara ustiga tortilgan mayda sim to'r */
let NET: THREE.Material | undefined;
function netting(len: number) {
  if (!NET) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d')!; c.strokeStyle = '#d5dcde'; c.lineWidth = 3; for (const [x, y] of [[0, 0], [32, 32], [64, 0], [0, 64], [64, 64]]) { c.beginPath(); c.moveTo(x - 32, y); c.lineTo(x, y - 32); c.lineTo(x + 32, y); c.lineTo(x, y + 32); c.closePath(); c.stroke(); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; NET = new THREE.MeshLambertMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false }); }
  const g = new THREE.PlaneGeometry(len, 1.45), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * len / 0.26, u.getY(i) * 1.45 / 0.26); const o = new THREE.Mesh(g, NET); o.position.y = 0.78; return o;
}

/* ---------- Hayvonlar ---------- */
interface Look { /** oyoqlar qayerda: berilmasa butun pastki qism qimirlaydi. two — ikki oyoqli */ legs?: [number, number][]; two?: boolean; spots?: boolean; stride: number; swing: number; call: [names: Parameters<Sound['play']>[0][], every: number, more: number, gain: number]; size: number; hip: number; soft: number; neck: [number, number]; bow: number; walk: number; run: number; r: number; coats: number[] }
const LOOK: Record<Beast, Look> = {
  sheep: { stride: 5.2, swing: 0.42, call: [['sheep1', 'sheep2', 'sheep3'], 1.6, 7, 0.9], size: 0.95, hip: 0.58, soft: 0.2, neck: [0.95, 0.52], bow: 0.95, walk: 0.7, run: 3.4, r: 0.75, coats: [0xf6f1e6, 0xefe7d6, 0xfaf6ee, 0xe5d9c4, 0x6b5a4c] },
  horse: { stride: 2.9, swing: 0.2, call: [['neigh', 'snort1', 'snort2', 'snort1', 'snort2'], 6, 13, 0.9], size: 1, hip: 0.98, soft: 0.22, neck: [1.42, 0.52], bow: 1.05, walk: 1.2, run: 6, r: 1.2, coats: [0x15120f, 0x5a2f18, 0x8c8a86, 0x33211a] },
  cow: { legs: [[0.5, 0.13], [-0.7, 0.19]], spots: true, stride: 2.7, swing: 0.24, call: [['cow'], 7, 16, 0.85], size: 1.04, hip: 0.72, soft: 0.22, neck: [1.0, 0.66], bow: 1.5, walk: 0.85, run: 3.4, r: 1.2, coats: [0x15110e, 0x17120f, 0x6b2f14, 0x120f0d, 0x8a4a20, 0x1a1512, 0x5a2712, 0x14100d] },
  hen: { legs: [[0.03, 0.4]], two: true, stride: 15, swing: 0.7, call: [['hen', 'hen', 'hen', 'rooster'], 3, 7, 0.5], size: 0.34, hip: 0.5, soft: 0.12, neck: [0.95, 0.22], bow: 1.9, walk: 0.55, run: 2.6, r: 0.24, coats: [0xf4efe4, 0x8a3f18, 0xf4efe4, 0x9a4a1c, 0x2a2320, 0xc98a4a, 0x7a3614, 0xf4efe4] },
};
interface Animal { x: number; z: number; a: number; tx: number; tz: number; v: number; ph: number; bow: number; to: number; wait: number; size: number }
/** Oyoq va bo'yinni protsessor emas, videokarta qimirlatadi: hamma hayvon bitta chizishda chiqadi */
function alive(base: THREE.Material, L: Look, phong: boolean, key: string) {
  const wool = key === 'sheep' && base.name === 'h_body'; const m = phong ? new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 42, specular: 0x3a3a3a }) : new THREE.MeshLambertMaterial({ vertexColors: true });
  m.customProgramCacheKey = () => `jonivor-${key}${wool ? '-jun' : ''}`;   // har hayvonning o'lchamlari o'z shaderida
  m.onBeforeCompile = (s, r) => { wire(s as never, r); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 pose; ${L.legs ? 'attribute vec2 limb;' : 'const vec2 limb = vec2(1.);'} ${L.spots ? 'attribute vec4 coat; varying vec4 vCoat;' : ''} ${L.legs || wool ? 'varying vec3 vCow;' : ''} vec3 bend(vec3 p, out float na){ na = 0.;
 if (p.y < ${L.hip.toFixed(2)}) { float k = smoothstep(${L.hip.toFixed(2)}, ${(L.hip - L.soft).toFixed(2)}, p.y) * limb.x; if (${L.legs ? 'k > 0.' : `p.z > -${(L.hip * 1.1).toFixed(2)}`}) { float s = pose.x + (${L.two ? 'p.x > 0.' : '(p.z > 0.) == (p.x > 0.)'} ? 0. : 3.1416), w = sin(s) * pose.y * k, h = ${L.hip.toFixed(2)} - p.y; p.z += sin(w) * h; p.y += h * (1. - cos(w)) + max(0., cos(s)) * pose.y * .16 * k; } }
 float nk = smoothstep(0., .42, (p.z - ${L.neck[1].toFixed(2)}) + (p.y - ${L.neck[0].toFixed(2)}) * .45) * step(${(L.neck[0] - 0.45).toFixed(2)}, p.y); if (nk > 0.) { float w = pose.z * nk, y = p.y - ${L.neck[0].toFixed(2)}, z = p.z - ${L.neck[1].toFixed(2)}; na = w; p.y = ${L.neck[0].toFixed(2)} + y * cos(w) - z * sin(w); p.z = ${L.neck[1].toFixed(2)} + y * sin(w) + z * cos(w); }
 float tl = ${L.legs ? 'limb.y' : `smoothstep(${(-L.hip * 0.86).toFixed(2)}, ${(-L.hip * 1.35).toFixed(2)}, p.z)`}; p.x += sin(pose.w) * tl * .16; return p; }`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat na; vec3 bent = bend(position, na); objectNormal.yz = vec2(objectNormal.y * cos(na) - objectNormal.z * sin(na), objectNormal.y * sin(na) + objectNormal.z * cos(na));').replace('#include <begin_vertex>', `vec3 transformed = bent;${L.spots ? ' vCoat = coat;' : ''}${L.legs || wool ? ' vCow = position;' : ''}`);
    // Qo'y juni: mayda-mayda jingalak, chuquri to'q, uchi yorug'
    if (wool) s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vCow; float curlH; float curls(vec3 p){ p += .9 * sin(p.yzx * .71 + 1.3); vec3 a = sin(p), b = sin(p.zxy * 1.93 + 2.1); return (a.x * a.y + a.y * a.z + a.z * a.x) * .24 + (b.x * b.y + b.y * b.z) * .16 + .5; }`).replace('#include <color_fragment>', `#include <color_fragment>
{ float D = length(vViewPosition); curlH = curls(vCow * 62.) * (1. - smoothstep(7., 18., D)) + .5 * smoothstep(7., 18., D); float big = curls(vCow * 17. + 4.); diffuseColor.rgb *= (.66 + .56 * curlH) * (.91 + .15 * big) * mix(vec3(.93, .87, .76), vec3(1.), smoothstep(.45, .85, vCow.y)); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = emboss(normal, vViewPosition, curlH * .011, 1. - smoothstep(7., 20., length(vViewPosition)));');
    // Tovuq pati: qator-qator, uchi to'qroq
    if (L.two) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCow;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 q = vec2(vCow.z * 9. + vCow.y * 3., abs(vCow.x) * 6. + vCow.y * 9.); q.x += .5 * mod(floor(q.y), 2.); vec2 e = fract(q) - vec2(.5, .1); float sc = smoothstep(.42, .62, length(e * vec2(1., .8))); diffuseColor.rgb *= 1.03 - .13 * sc * smoothstep(.42, .5, vCow.y) * (1. - smoothstep(1.15, 1.3, vCow.y)); }`);
    // Ola sigir: dog'lar chizilmaydi, har sigirda o'z raqamidan chiqadi. Bosh to'q, peshanasi va oyoqlari oq
    if (L.spots) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCoat; varying vec3 vCow;').replace('#include <color_fragment>', `#include <color_fragment>
{ float w = smoothstep(.8, .97, min(vColor.r, min(vColor.g, vColor.b))), e = vCoat.a; vec3 q = vCow * vec3(3.1, 2.7, 2.5) + e * vec3(1.7, 3.1, 5.3); q += .55 * sin(q.zxy * 1.6 + e); float f = sin(q.x) * cos(q.y) + sin(q.y) * cos(q.z) + sin(q.z) * cos(q.x) + .12 * sin(q.x * 6. + q.z * 5.) * sin(q.y * 7.);
 f += .25 + 1.7 * smoothstep(.98, 1.12, vCow.z) - 3.4 * smoothstep(.62, .42, vCow.y) - 1.2 * smoothstep(.74, .6, vCow.y) - 3.2 * (1. - smoothstep(.02, .055, abs(vCow.x + .012 * sin(vCow.y * 30.)))) * smoothstep(1.1, 1.2, vCow.z); if (e > 20.) f = 3. - 3.2 * smoothstep(.3, .22, vCow.y) * step(e, 24.);
 f += .16 * sin(vCow.y * 61. + sin(vCow.z * 37.) * 2.) * sin(vCow.z * 53. + vCow.x * 40.);
 float fur = fract(sin(dot(floor(vCow * vec3(90., 45., 45.)), vec3(12.9, 78.2, 37.7))) * 43758.5); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.84, .8, .73), vCoat.rgb * (.85 + .5 * smoothstep(1.1, 1.4, vCow.y)), smoothstep(-.05, .05, f)), w) * (.95 + .1 * fur) * (.72 + .28 * smoothstep(.35, .95, vCow.y)); }`); };
  return m;
}
/** Belgi rasmi uchun bitta hayvon: jun rangi (sigirda dog'lari ham) uchlarga bo'yaladi */
export function portrait(kind: Beast): THREE.Object3D {
  const L = LOOK[kind], o = group(model(kind)); o.children.forEach((q, i) => { const m = q as THREE.Mesh; if (i) return; const g = m.geometry = m.geometry.clone(), p = g.attributes.position, c = g.attributes.color.clone() as THREE.BufferAttribute, dark = new THREE.Color(L.coats[0]), e = 2.74; m.material = new THREE.MeshLambertMaterial({ vertexColors: true, color: L.spots ? 0xffffff : { sheep: 0xffffff, horse: 0x5a3a26, hen: 0xb4602a, cow: 0xffffff }[kind] });
    if (L.spots) for (let k = 0; k < p.count; k++) { if (Math.min(c.getX(k), c.getY(k), c.getZ(k)) < 0.9) continue; const x = p.getX(k), y = p.getY(k), z = p.getZ(k); let a = x * 3.1 + e * 1.7, b = y * 2.7 + e * 3.1, d = z * 2.5 + e * 5.3; [a, b, d] = [a + 0.55 * Math.sin(d * 1.6 + e), b + 0.55 * Math.sin(a * 1.6 + e), d + 0.55 * Math.sin(b * 1.6 + e)]; const f = Math.sin(a) * Math.cos(b) + Math.sin(b) * Math.cos(d) + Math.sin(d) * Math.cos(a) + 0.25 + (z > 1.05 ? 1.7 : 0) - (y < 0.52 ? 3.4 : 0) - (y < 0.67 ? 1.2 : 0) - (z > 1.15 && Math.abs(x) < 0.035 ? 3.2 : 0); if (f > 0) c.setXYZ(k, dark.r, dark.g, dark.b); }
    g.setAttribute('color', c); }); return o;
}
/** Oyoq (x) va dum (y) uchlari: qaysi nuqta qimirlashini oldindan belgilab qo'yamiz, qorin va yelin joyida turadi */
function limbs(g: THREE.BufferGeometry, L: Look) {
  if (!L.legs) return; const p = g.attributes.position, c = g.attributes.color, a = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), pink = L.spots && c.getX(i) > c.getY(i) * 1.35 && y > 0.36; let w = 0; for (const [at, half] of L.legs) w = Math.max(w, 1 - Math.min(1, Math.max(0, (Math.abs(z - at) - half) / 0.06))); a[i * 2] = pink ? 0 : w; a[i * 2 + 1] = L.two ? 0 : z < -0.9 ? Math.min(1, Math.max(0, (1.2 - y) / 0.6)) : 0; } g.setAttribute('limb', new THREE.BufferAttribute(a, 2));
}
export class Herd {
  list: Animal[] = []; private mesh: THREE.InstancedMesh[] = []; private lite: THREE.InstancedMesh[] = []; private pose: THREE.InstancedBufferAttribute; private L: Look; private call = 4; private t = 0; mid: [number, number]; private live = 99;
  private cock: { mesh: THREE.InstancedMesh[]; pose: THREE.InstancedBufferAttribute } | null = null; private hut?: { x: number; z: number; w: number; h: number };
  constructor(scene: THREE.Scene, private kind: Beast, private rackAt: { x: number; z: number; len: number }) {
    const p = PENS[kind], L = this.L = LOOK[kind], n = p.count, r = rnd({ sheep: 3, horse: 8, cow: 5, hen: 11 }[kind]); if (p.barn.z + p.barn.h / 2 > p.z0) this.hut = p.barn; this.mid = [(p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2]; this.pose = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    for (let i = 0; i < n; i++) { const x = p.x0 + 3 + r() * (p.x1 - p.x0 - 6), z = p.z0 + 3 + r() * (p.z1 - p.z0 - 6); this.list.push({ x, z, a: r() * 6.28, tx: x, tz: z, v: 0, ph: r() * 6, bow: 0, to: r() > 0.5 ? 1 : 0, wait: r() * 6, size: L.size * (0.88 + r() * 0.2) * (kind === 'sheep' && i % 5 === 4 ? 0.62 : 1) }); }
    for (const o of this.list) for (let i = 0; i < 2; i++) this.round(o, i ? p.x0 + 4 : rackAt.x, i ? p.z1 - 2.4 : rackAt.z, i ? 1.6 : rackAt.len / 2 + 0.3, (i ? 0.5 : 0.75) + L.r * 0.6, 0);
    if (this.hut) for (const o of this.list) this.round(o, this.hut.x, this.hut.z, this.hut.w / 2 + 0.4, this.hut.h / 2 + 0.4, 0);
    const coat = L.spots ? new THREE.InstancedBufferAttribute(new Float32Array(this.list.flatMap((_, i) => [...new THREE.Color(L.coats[i % L.coats.length]).toArray(), i === 4 ? 22 : i === 6 ? 26 : i * 1.37])), 4) : null, dress = (g: THREE.BufferGeometry) => { g.setAttribute('pose', this.pose); if (coat) g.setAttribute('coat', coat); limbs(g, L); return g; };
    for (const part of model(kind)) { const g = dress(part.geo.clone()); const o = new THREE.InstancedMesh(g, alive(part.mat, L, kind === 'horse', kind), n), body = part.mat.name === 'h_body'; for (let i = 0; i < n; i++) o.setColorAt(i, new THREE.Color(body && !L.spots ? L.coats[i % L.coats.length] : 0xffffff)); o.castShadow = o.receiveShadow = true; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(this.mid[0], 1, this.mid[1]), Math.hypot(p.x1 - p.x0, p.z1 - p.z0) / 2 + 3); scene.add(o); this.mesh.push(o);
      const f = model(`${kind}_far`).find(q => q.mat.name === part.mat.name); if (f) { const h = dress(f.geo.clone()); const l = new THREE.InstancedMesh(h, o.material, n); l.instanceMatrix = o.instanceMatrix; l.instanceColor = o.instanceColor; l.boundingSphere = o.boundingSphere; l.receiveShadow = true; l.visible = false; scene.add(l); this.lite.push(l); } }
    if (kind === 'hen') { // tovuqlar orasida bitta xo'roz yuradi
      const pose = new THREE.InstancedBufferAttribute(new Float32Array(4), 4); this.cock = { pose, mesh: model('cock').map(part => { const g = part.geo.clone(); g.setAttribute('pose', pose); limbs(g, L); const o = new THREE.InstancedMesh(g, alive(part.mat, L, false, kind), 1); o.setColorAt(0, new THREE.Color(part.mat.name === 'h_body' ? 0xb4511a : 0xffffff)); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o; }) };
    }
    this.place(0);
  }
  get seen() { return this.list.slice(0, this.live); }
  /** Nechtasi bor: sotib olinmaganlari ko'rinmaydi */
  count(n: number) { this.live = Math.min(this.list.length, n); for (const k of [...this.mesh, ...this.lite]) k.count = this.live; }
  /** Traktor yaqinlashsa qochadi, ozuqa bo'lsa oxurga keladi, bo'lmasa o'tlab yuradi */
  step(dt: number, by: { x: number; z: number; v: number }, food: number, snd: Sound, scare: boolean) {
    const p = PENS[this.kind], L = this.L, near = Math.hypot(by.x - this.mid[0], by.z - this.mid[1]); for (const k of this.mesh) k.visible = near < 34; if (this.cock) for (const k of this.cock.mesh) k.visible = near < 60; for (const k of this.lite) { k.visible = near >= 34 && near < 170; k.castShadow = near < 80; } if (near > 170) return; this.t += dt; const m = L.r + 0.5;
    const herd = this.list.slice(0, this.live); if (!herd.length) return;
    for (const [i, o] of herd.entries()) {
      const dx = o.x - by.x, dz = o.z - by.z, d = Math.hypot(dx, dz), fear = (d < 7 && Math.abs(by.v) > 2) || (scare && d < 26);
      if (fear) { o.tx = o.x + dx / d * 9 + Math.sin(i * 7) * 3; o.tz = o.z + dz / d * 9 + Math.cos(i * 5) * 3; o.wait = 0; o.v = Math.max(o.v, L.run * 0.9); }
      else if ((o.wait -= dt) < 0 && (Math.hypot(o.tx - o.x, o.tz - o.z) < 0.7 || o.wait < -26)) { const eat = food > 0.02 && (i * 13 + Math.floor(this.t / 25)) % 3 > 0, R = this.rackAt, q = ((i * 0.618 + Math.floor(this.t / 40) * 0.3) % 1 - 0.5) * (R.len - 1); if (eat) { o.tx = R.x + q; o.tz = R.z + 0.95 + L.r * 0.7; o.wait = 9 + (i % 4) * 3; } else { const u = Math.random(), w = Math.random(); o.tx = p.x0 + m + u * (p.x1 - p.x0 - 2 * m); o.tz = p.z0 + m + w * (p.z1 - p.z0 - 2 * m); o.wait = 5 + Math.random() * 11; } }
      o.tx = Math.max(p.x0 + m, Math.min(p.x1 - m, o.tx)); o.tz = Math.max(p.z0 + m, Math.min(p.z1 - m, o.tz));
      for (const [x, z, hx, hz] of [[this.rackAt.x, this.rackAt.z, this.rackAt.len / 2 + 0.4, 0.8 + L.r * 0.6], [p.x0 + 4, p.z1 - 2.4, 1.7, 0.6 + L.r * 0.6]]) if (Math.abs(o.tx - x) < hx && Math.abs(o.tz - z) < hz) o.tz = z + (o.tz < z && z - hz > p.z0 + m ? -hz : z + hz < p.z1 - m ? hz : -hz);
      const R = this.rackAt, hx = R.len / 2 + 0.3, side = (o.z - R.z) * (o.tz - R.z) < 0, cross = side ? o.x + (o.tx - o.x) * (R.z - o.z) / (o.tz - o.z) - R.x : 99, way = Math.abs(cross) < hx + 0.1, end = R.x + (o.x + o.tx > 2 * R.x ? 1 : -1) * (hx + 0.8);   // oxurning narigi tomoniga uchidan aylanib o'tadi
      const gx = (way ? end : o.tx) - o.x, gz = (way ? (Math.abs(o.x - R.x) < hx ? o.z : R.z) : o.tz) - o.z, g = Math.hypot(gx, gz) + (way ? 1 : 0), go = g > 0.55, atRack = !go && Math.abs(o.z - this.rackAt.z) < 2.4 && Math.abs(o.x - this.rackAt.x) < this.rackAt.len / 2 + 0.5, want = go ? Math.atan2(gx, gz) : atRack ? Math.PI : o.a, turn = Math.atan2(Math.sin(want - o.a), Math.cos(want - o.a));
      o.a += Math.max(-2.6 * dt, Math.min(2.6 * dt, turn)); const top = go ? (o.v > L.walk * 1.4 && (fear || g > 5) ? L.run : L.walk) * Math.max(0.15, Math.cos(turn)) : 0; o.v += Math.max(-4 * dt, Math.min(3 * dt, top - o.v)); o.x += Math.sin(o.a) * o.v * dt; o.z += Math.cos(o.a) * o.v * dt;
      for (const q of herd) if (q !== o) { const ex = o.x - q.x, ez = o.z - q.z, e = Math.hypot(ex, ez), k = L.r * 1.5; if (e < k && e > 0.01) { o.x += ex / e * (k - e) * 0.5; o.z += ez / e * (k - e) * 0.5; } }
      this.round(o, this.rackAt.x, this.rackAt.z, this.rackAt.len / 2 + 0.3, 0.75 + L.r * 0.6, dt); this.round(o, p.x0 + 4, p.z1 - 2.4, 1.6, 0.5 + L.r * 0.6, dt); if (this.hut) this.round(o, this.hut.x, this.hut.z, this.hut.w / 2 + 0.4, this.hut.h / 2 + 0.4, dt);
      o.x = Math.max(p.x0 + m, Math.min(p.x1 - m, o.x)); o.z = Math.max(p.z0 + m, Math.min(p.z1 - m, o.z)); o.ph += o.v * dt * L.stride;
      const down = o.v > 0.25 ? 0 : atRack ? 0.55 + Math.sin(this.t * 3 + i) * 0.06 : (Math.floor(this.t / 7 + i * 1.7) % 4 ? 1 : 0) * (0.94 + Math.sin(this.t * 4 + i * 2) * 0.06); o.bow += (down - o.bow) * Math.min(1, dt * 2.4);
    }
    this.place(this.t);
    if ((this.call -= dt) < 0) { const o = herd[Math.floor(Math.random() * herd.length)], small = 1 + (1 - o.size / this.L.size) * 0.9, [names, every, more, gain] = L.call; this.call = every + Math.random() * (food > 0.02 ? more : more * 0.5); snd.play(names[Math.floor(Math.random() * names.length)], { at: [o.x, o.z], rate: small * (0.94 + Math.random() * 0.14), gain }); }
  }
  /** Oxur ustidan yurib o'tmaydi: yonidan aylanib o'tadi */
  private round(o: Animal, x: number, z: number, hx: number, hz: number, dt: number) {
    const dx = o.x - x, dz = o.z - z, px = hx - Math.abs(dx), pz = hz - Math.abs(dz); if (px <= 0 || pz <= 0) return;
    if (px < pz) o.x += (dx < 0 ? -1 : 1) * px; else { o.z += (dz < 0 ? -1 : 1) * pz; if ((o.tz - z) * dz < 0) o.x += (dx < 0 ? -1 : 1) * (this.L.walk + 0.3) * dt; }
  }
  private place(t: number) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), T = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
    this.list.forEach((o, i) => { m.compose(v.set(o.x, (this.L.two ? 0.055 : 0.09) + Math.abs(Math.sin(o.ph)) * Math.min(0.1, o.v * 0.018), o.z), this.L.two ? q.setFromAxisAngle(U, o.a).multiply(T.setFromAxisAngle(X, o.bow * 0.42)) : q.setFromAxisAngle(U, o.a), s.setScalar(this.cock && i === 1 ? 0 : o.size)); for (const k of this.mesh) k.setMatrixAt(i, m); this.pose.setXYZW(i, o.ph, Math.min(0.62, o.v * this.L.swing + (o.v > 0.1 ? 0.12 : 0)), o.bow * this.L.bow, t * 1.7 + i * 2); });
    if (this.cock) { const o = this.list[1], c = this.cock; m.makeRotationY(o.a).scale(s.setScalar(o.size * 1.18)).setPosition(o.x, 0.055, o.z); for (const k of c.mesh) { k.setMatrixAt(0, m); k.instanceMatrix.needsUpdate = true; } c.pose.setXYZW(0, o.ph, Math.min(0.62, o.v * this.L.swing), o.bow * this.L.bow * 0.7, 0); c.pose.needsUpdate = true; }
    this.pose.needsUpdate = true; for (const k of this.mesh) k.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- Hammasini joyiga qo'yish ---------- */
export function buildFarmyard(scene: THREE.Scene, wall: (x: number, z: number, w: number, d: number, rot?: number, low?: boolean) => void, post: (x: number, z: number, r: number) => void, soil: THREE.Material) {
  const racks = {} as Record<Beast, { x: number; z: number; len: number; hay: THREE.Mesh }>;
  const HOUSE: Record<Beast, () => Part[]> = { sheep: sheepfold, horse: stable, cow: dairy, hen: coop }, SIGN: Record<Beast, [y: number, z: number, x: number]> = { sheep: [3.75, 0.35, 0], horse: [4.1, 1.2, 0], cow: [4.05, 0.5, 3], hen: [3.25, 0.62, 0] }, FEED: Record<Beast, [len: number, dx: number, dz: number, h: number, d: number]> = { sheep: [9, 3, 5, 1, 1], horse: [6, -3, 6.5, 1.25, 1.1], cow: [12, 3, 3.6, 0.95, 1.15], hen: [3.4, -5, 2.6, 0.34, 0.62] };
  for (const k of BEASTS) {
    const p = PENS[k], b = p.barn, g = group(merged(HOUSE[k]())), W = p.x1 - p.x0, H = p.z1 - p.z0, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2; g.position.set(b.x, 0, b.z); bake(g); strewn(b.x, b.z, k === 'cow' ? 0.13 : 0); wall(b.x, b.z, b.w / 2, b.h / 2); if (k === 'cow') wall(b.x - b.w / 2 + 3, b.z - b.h / 2 - 1.35, 1.9, 1);
    const s = board(p.name.toUpperCase(), k === 'hen' ? 3.6 : 5.6, k === 'hen' ? 0.68 : 1.05); s.rotation.y = 0; s.position.set(b.x + SIGN[k][2], SIGN[k][0], b.z + b.h / 2 + SIGN[k][1]); scene.add(s);
    if (k !== 'horse') { const e = new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), u = e.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * W / 7, u.getY(i) * H / 7); const o = new THREE.Mesh(e, soil); o.position.set(cx, 0.05, cz); o.receiveShadow = true; scene.add(o); }
    for (const [x, z, len, rot] of [...(k === 'hen' ? [[cx, p.z0, W, 0]] : []), [cx, p.z1, W, 0], [p.x0, cz, H, Math.PI / 2], [p.x1, cz, H, Math.PI / 2]] as number[][]) { still.add(fence(len), x, 0, z, rot, 1); wall(x, z, rot ? 0.1 : len / 2, rot ? len / 2 : 0.1, 0, true); if (k === 'hen') { const n = netting(len); n.position.x = x; n.position.z = z; n.rotation.y = rot; scene.add(n); } }
    const [len, dx, dz, high, deep] = FEED[k], low = k === 'hen' ? 0.4 : 1, r = rack(len), at = { x: cx + dx, z: p.z0 + dz, len }, f = group(r.frame); f.scale.set(1, high, deep); f.position.set(at.x, 0.05, at.z); r.hay.position.y = 0.72; f.add(r.hay); scene.add(f); racks[k] = { ...at, hay: r.hay };
    const e: Part[] = [box(2.6, 0.55 * low, 0.9, 0x8d979d, p.x0 + 4, 0.05 + 0.275 * low, p.z1 - 2.4), box(2.4, 0.04, 0.7, 0x4fa8d0, p.x0 + 4, 0.055 + 0.55 * low, p.z1 - 2.4)], q = rnd(k.length); // suv oxuri va sochilgan pichan
    straw(e, at.x - len / 2 - 1, at.x + len / 2 + 1, at.z - 1.6, at.z + 2, 420, 6); if (k !== 'hen') for (let i = 0; i < 4; i++) e.push(cyl(0.16, 0.34, 0x3a75a8, p.x1 + 1.1, 0.24, p.z1 - 7 - i * 0.55 - q() * 0.1)); bake(group(merged(e))); strewn(0, 0);
  }
  /* Pichan g'aramlari: piramida bo'lib taxlangan va dala chetidagi yakka o'ramlar */
  const at: [number, number, number, number, number?][] = [], kinds: CropId[] = [], put = (x: number, y: number, z: number, a: number, c: CropId) => { at.push([x, y, z, a, y * 3]); kinds.push(c); if (y < 0.2) post(x, z, 0.78); };
  const pile = (x: number, z: number, rows: number, deep: number, along: boolean, c: CropId) => { for (let d = 0; d < deep; d++) for (let r = 0; r < rows; r++) for (let i = 0; i < rows - r; i++) { const u = (i - (rows - r - 1) / 2) * 1.53, v = (d - (deep - 1) / 2) * 1.3; put(x + (along ? u : v), 0.06 + r * 1.31, z + (along ? v : u), along ? Math.PI / 2 : 0, c); } };
  pile(-123.4, -43, 3, 2, false, 'beda'); pile(-113, -51.5, 4, 2, false, 'bugdoy'); pile(-86, -52.6 + 6, 2, 1, true, 'bugdoy'); pile(-34.5, -55.5, 3, 2, false, 'beda'); pile(-44, -10.5, 3, 1, true, 'bugdoy');
  const r = rnd(12); for (const f of FIELDS.slice(0, 5)) { const w = wireAt(f), s = f.z < 0 ? 1 : -1, z = w === null ? f.z < 0 ? f.z - 3 : f.z + f.h + 3 : w + s * 1.05; for (const u of [0.1, 0.17, 0.62, 0.92]) put(f.x + f.w * u + r() * 1.6, 0.05, z + s * r() * 0.12, r() * 3, r() > 0.5 ? 'beda' : 'bugdoy'); }
  return { racks, hay: { at, kinds }, fill: (g: Goods) => g.fill(kinds, i => at[i]) };
}
