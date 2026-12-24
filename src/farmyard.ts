// Qo'yxona va otxona: binolar, qo'ra, oxur, pichan g'aramlari va tirik hayvonlar.
import * as THREE from 'three';
import { wire } from './look';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FIELDS, PENS, type Beast, type CropId } from './config';
import type { Goods } from './actors';
import { bake, box, group, model, solid, still, type Model, type Part } from './models';
import { fence } from './plants';
import { board } from './garage';
import type { Sound } from './sound';

const WOOD = 0x8a5f39, DARK = 0x5d3f26, STRAW = 0xd8b65c, rnd = (s: number) => { let a = s * 977 + 5; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
const merged = (p: Part[]): Model => [{ geo: mergeGeometries(p.map(q => q.geo)), mat: p[0].mat, name: 'plain' }];
const cyl = (r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0) => solid(new THREE.CylinderGeometry(r, r, h, 14).rotateX(rx).rotateZ(rz), c, x, y, z);
/** Ikki nishabli tom: w — uzunligi (x), d — eni (z) */
function gable(w: number, d: number, y: number, rise: number, c: number, rib: number): Part[] { const p: Part[] = [], half = d / 2 + 0.7, L = Math.hypot(half, rise), a = Math.atan2(rise, half); for (const s of [-1, 1]) { const r = box(w + 1.4, 0.14, L, c); r.geo.rotateX(s * a).translate(0, y + rise / 2, s * half / 2); p.push(r); for (let x = -w / 2 - 0.4; x <= w / 2 + 0.4; x += 1) { const k = box(0.09, 0.08, L, rib); k.geo.rotateX(s * a).translate(x, y + rise / 2 + 0.1, s * half / 2); p.push(k); } } p.push(box(w + 1.5, 0.14, 0.4, rib, 0, y + rise + 0.05, 0)); return p; }
function gableEnd(d: number, y: number, rise: number, x: number, c: number): Part { const s = new THREE.Shape([[-d / 2, 0], [d / 2, 0], [0, rise * d / (d + 1.4)]].map(([a, b]) => new THREE.Vector2(a, b))); return solid(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }).rotateY(Math.PI / 2).translate(0, y, 0), c, x - 0.08); }
const straw = (p: Part[], x0: number, x1: number, z0: number, z1: number, n: number, seed: number) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const b = solid(new THREE.PlaneGeometry(0.18 + r() * 0.36, 0.014 + r() * 0.008).rotateX(-Math.PI / 2), [STRAW, 0xc79f45, 0xb9a052, 0xe3c878][Math.floor(r() * 4)]); b.geo.rotateY(r() * 6.3).translate(x0 + r() * (x1 - x0), 0.12, z0 + r() * (z1 - z0)); p.push(b); } };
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

/* ---------- Hayvonlar ---------- */
interface Look { size: number; hip: number; soft: number; neck: [number, number]; bow: number; walk: number; run: number; r: number; coats: number[] }
const LOOK: Record<Beast, Look> = {
  sheep: { size: 0.95, hip: 0.58, soft: 0.2, neck: [0.95, 0.52], bow: 0.95, walk: 0.7, run: 3.4, r: 0.75, coats: [0xf6f1e6, 0xefe7d6, 0xfaf6ee, 0xe5d9c4, 0x6b5a4c] },
  horse: { size: 1, hip: 0.98, soft: 0.22, neck: [1.42, 0.52], bow: 1.05, walk: 1.2, run: 6, r: 1.2, coats: [0x15120f, 0x5a2f18, 0x8c8a86, 0x33211a] },
};
interface Animal { x: number; z: number; a: number; tx: number; tz: number; v: number; ph: number; bow: number; to: number; wait: number; size: number }
/** Oyoq va bo'yinni protsessor emas, videokarta qimirlatadi: hamma hayvon bitta chizishda chiqadi */
function alive(base: THREE.Material, L: Look, phong: boolean) {
  void base; const m = phong ? new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 42, specular: 0x3a3a3a }) : new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s, r) => { wire(s as never, r); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 pose; vec3 bend(vec3 p, out float na){ na = 0.;
 if (p.y < ${L.hip.toFixed(2)}) { float k = smoothstep(${L.hip.toFixed(2)}, ${(L.hip - L.soft).toFixed(2)}, p.y); if (p.z > -${(L.hip * 1.1).toFixed(2)}) { float s = pose.x + ((p.z > 0.) == (p.x > 0.) ? 0. : 3.1416), w = sin(s) * pose.y * k, h = ${L.hip.toFixed(2)} - p.y; p.z += sin(w) * h; p.y += h * (1. - cos(w)) + max(0., cos(s)) * pose.y * .16 * k; } }
 float nk = smoothstep(0., .42, (p.z - ${L.neck[1].toFixed(2)}) + (p.y - ${L.neck[0].toFixed(2)}) * .45) * step(${(L.neck[0] - 0.45).toFixed(2)}, p.y); if (nk > 0.) { float w = pose.z * nk, y = p.y - ${L.neck[0].toFixed(2)}, z = p.z - ${L.neck[1].toFixed(2)}; na = w; p.y = ${L.neck[0].toFixed(2)} + y * cos(w) - z * sin(w); p.z = ${L.neck[1].toFixed(2)} + y * sin(w) + z * cos(w); }
 float tl = smoothstep(${(-L.hip * 0.86).toFixed(2)}, ${(-L.hip * 1.35).toFixed(2)}, p.z); p.x += sin(pose.w) * tl * .16; return p; }`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat na; vec3 bent = bend(position, na); objectNormal.yz = vec2(objectNormal.y * cos(na) - objectNormal.z * sin(na), objectNormal.y * sin(na) + objectNormal.z * cos(na));').replace('#include <begin_vertex>', 'vec3 transformed = bent;'); };
  return m;
}
export class Herd {
  list: Animal[] = []; private mesh: THREE.InstancedMesh[] = []; private lite: THREE.InstancedMesh[] = []; private pose: THREE.InstancedBufferAttribute; private L: Look; private call = 4; private t = 0; mid: [number, number];
  constructor(scene: THREE.Scene, private kind: Beast, private rackAt: { x: number; z: number; len: number }) {
    const p = PENS[kind], L = this.L = LOOK[kind], n = p.count, r = rnd(kind === 'sheep' ? 3 : 8); this.mid = [(p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2]; this.pose = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    for (let i = 0; i < n; i++) { const x = p.x0 + 3 + r() * (p.x1 - p.x0 - 6), z = p.z0 + 3 + r() * (p.z1 - p.z0 - 6); this.list.push({ x, z, a: r() * 6.28, tx: x, tz: z, v: 0, ph: r() * 6, bow: 0, to: r() > 0.5 ? 1 : 0, wait: r() * 6, size: L.size * (0.88 + r() * 0.2) * (kind === 'sheep' && i % 5 === 4 ? 0.62 : 1) }); }
    for (const o of this.list) for (let i = 0; i < 2; i++) this.round(o, i ? p.x0 + 4 : rackAt.x, i ? p.z1 - 2.4 : rackAt.z, i ? 1.6 : rackAt.len / 2 + 0.3, (i ? 0.5 : 0.75) + L.r * 0.6, 0);
    for (const part of model(kind)) { const g = part.geo.clone(); g.setAttribute('pose', this.pose); const o = new THREE.InstancedMesh(g, alive(part.mat, L, kind === 'horse'), n), body = part.mat.name === 'h_body'; for (let i = 0; i < n; i++) o.setColorAt(i, new THREE.Color(body ? L.coats[i % L.coats.length] : 0xffffff)); o.castShadow = o.receiveShadow = true; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(this.mid[0], 1, this.mid[1]), Math.hypot(p.x1 - p.x0, p.z1 - p.z0) / 2 + 3); scene.add(o); this.mesh.push(o);
      const f = model(`${kind}_far`).find(q => q.mat.name === part.mat.name); if (f) { const h = f.geo.clone(); h.setAttribute('pose', this.pose); const l = new THREE.InstancedMesh(h, o.material, n); l.instanceMatrix = o.instanceMatrix; l.instanceColor = o.instanceColor; l.boundingSphere = o.boundingSphere; l.receiveShadow = true; l.visible = false; scene.add(l); this.lite.push(l); } }
    this.place(0);
  }
  /** Traktor yaqinlashsa qochadi, ozuqa bo'lsa oxurga keladi, bo'lmasa o'tlab yuradi */
  step(dt: number, by: { x: number; z: number; v: number }, food: number, snd: Sound, scare: boolean) {
    const p = PENS[this.kind], L = this.L, near = Math.hypot(by.x - this.mid[0], by.z - this.mid[1]); for (const k of this.mesh) k.visible = near < 34; for (const k of this.lite) { k.visible = near >= 34 && near < 170; k.castShadow = near < 80; } if (near > 170) return; this.t += dt; const m = L.r + 0.5;
    for (const [i, o] of this.list.entries()) {
      const dx = o.x - by.x, dz = o.z - by.z, d = Math.hypot(dx, dz), fear = (d < 7 && Math.abs(by.v) > 2) || (scare && d < 26);
      if (fear) { o.tx = o.x + dx / d * 9 + Math.sin(i * 7) * 3; o.tz = o.z + dz / d * 9 + Math.cos(i * 5) * 3; o.wait = 0; o.v = Math.max(o.v, L.run * 0.9); }
      else if ((o.wait -= dt) < 0 && (Math.hypot(o.tx - o.x, o.tz - o.z) < 0.7 || o.wait < -26)) { const eat = food > 0.02 && (i * 13 + Math.floor(this.t / 25)) % 3 > 0, R = this.rackAt, q = ((i * 0.618 + Math.floor(this.t / 40) * 0.3) % 1 - 0.5) * (R.len - 1); if (eat) { o.tx = R.x + q; o.tz = R.z + 0.95 + L.r * 0.7; o.wait = 9 + (i % 4) * 3; } else { const u = Math.random(), w = Math.random(); o.tx = p.x0 + m + u * (p.x1 - p.x0 - 2 * m); o.tz = p.z0 + m + w * (p.z1 - p.z0 - 2 * m); o.wait = 5 + Math.random() * 11; } }
      o.tx = Math.max(p.x0 + m, Math.min(p.x1 - m, o.tx)); o.tz = Math.max(p.z0 + m, Math.min(p.z1 - m, o.tz));
      for (const [x, z, hx, hz] of [[this.rackAt.x, this.rackAt.z, this.rackAt.len / 2 + 0.4, 0.8 + L.r * 0.6], [p.x0 + 4, p.z1 - 2.4, 1.7, 0.6 + L.r * 0.6]]) if (Math.abs(o.tx - x) < hx && Math.abs(o.tz - z) < hz) o.tz = z + (o.tz < z && z - hz > p.z0 + m ? -hz : z + hz < p.z1 - m ? hz : -hz);
      const R = this.rackAt, hx = R.len / 2 + 0.3, side = (o.z - R.z) * (o.tz - R.z) < 0, cross = side ? o.x + (o.tx - o.x) * (R.z - o.z) / (o.tz - o.z) - R.x : 99, way = Math.abs(cross) < hx + 0.1, end = R.x + (o.x + o.tx > 2 * R.x ? 1 : -1) * (hx + 0.8);   // oxurning narigi tomoniga uchidan aylanib o'tadi
      const gx = (way ? end : o.tx) - o.x, gz = (way ? (Math.abs(o.x - R.x) < hx ? o.z : R.z) : o.tz) - o.z, g = Math.hypot(gx, gz) + (way ? 1 : 0), go = g > 0.55, atRack = !go && Math.abs(o.z - this.rackAt.z) < 2.4 && Math.abs(o.x - this.rackAt.x) < this.rackAt.len / 2 + 0.5, want = go ? Math.atan2(gx, gz) : atRack ? Math.PI : o.a, turn = Math.atan2(Math.sin(want - o.a), Math.cos(want - o.a));
      o.a += Math.max(-2.6 * dt, Math.min(2.6 * dt, turn)); const top = go ? (o.v > L.walk * 1.4 && (fear || g > 5) ? L.run : L.walk) * Math.max(0.15, Math.cos(turn)) : 0; o.v += Math.max(-4 * dt, Math.min(3 * dt, top - o.v)); o.x += Math.sin(o.a) * o.v * dt; o.z += Math.cos(o.a) * o.v * dt;
      for (const q of this.list) if (q !== o) { const ex = o.x - q.x, ez = o.z - q.z, e = Math.hypot(ex, ez), k = L.r * 1.5; if (e < k && e > 0.01) { o.x += ex / e * (k - e) * 0.5; o.z += ez / e * (k - e) * 0.5; } }
      this.round(o, this.rackAt.x, this.rackAt.z, this.rackAt.len / 2 + 0.3, 0.75 + L.r * 0.6, dt); this.round(o, p.x0 + 4, p.z1 - 2.4, 1.6, 0.5 + L.r * 0.6, dt);
      o.x = Math.max(p.x0 + m, Math.min(p.x1 - m, o.x)); o.z = Math.max(p.z0 + m, Math.min(p.z1 - m, o.z)); o.ph += o.v * dt * (this.kind === 'sheep' ? 5.2 : 2.9);
      const down = o.v > 0.25 ? 0 : atRack ? 0.55 + Math.sin(this.t * 3 + i) * 0.06 : (Math.floor(this.t / 7 + i * 1.7) % 4 ? 1 : 0) * (0.94 + Math.sin(this.t * 4 + i * 2) * 0.06); o.bow += (down - o.bow) * Math.min(1, dt * 2.4);
    }
    this.place(this.t);
    if ((this.call -= dt) < 0) { const o = this.list[Math.floor(Math.random() * this.list.length)], small = 1 + (1 - o.size / this.L.size) * 0.9; if (this.kind === 'sheep') { this.call = 1.6 + Math.random() * (food > 0.02 ? 7 : 3.5); snd.play((['sheep1', 'sheep2', 'sheep3'] as const)[Math.floor(Math.random() * 3)], { at: [o.x, o.z], rate: small * (0.94 + Math.random() * 0.14), gain: 0.9 }); } else { this.call = 6 + Math.random() * 13; const q = Math.random(); snd.play(q < 0.3 ? 'neigh' : q < 0.65 ? 'snort1' : 'snort2', { at: [o.x, o.z], rate: 0.95 + Math.random() * 0.1, gain: 0.9 }); } }
  }
  /** Oxur ustidan yurib o'tmaydi: yonidan aylanib o'tadi */
  private round(o: Animal, x: number, z: number, hx: number, hz: number, dt: number) {
    const dx = o.x - x, dz = o.z - z, px = hx - Math.abs(dx), pz = hz - Math.abs(dz); if (px <= 0 || pz <= 0) return;
    if (px < pz) o.x += (dx < 0 ? -1 : 1) * px; else { o.z += (dz < 0 ? -1 : 1) * pz; if ((o.tz - z) * dz < 0) o.x += (dx < 0 ? -1 : 1) * (this.L.walk + 0.3) * dt; }
  }
  private place(t: number) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
    this.list.forEach((o, i) => { m.compose(v.set(o.x, 0.09 + Math.abs(Math.sin(o.ph)) * Math.min(0.1, o.v * 0.018), o.z), q.setFromAxisAngle(U, o.a), s.setScalar(o.size)); for (const k of this.mesh) k.setMatrixAt(i, m); this.pose.setXYZW(i, o.ph, Math.min(0.62, o.v * (this.kind === 'sheep' ? 0.42 : 0.2) + (o.v > 0.1 ? 0.12 : 0)), o.bow * this.L.bow, t * 1.7 + i * 2); });
    this.pose.needsUpdate = true; for (const k of this.mesh) k.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- Hammasini joyiga qo'yish ---------- */
export function buildFarmyard(scene: THREE.Scene, wall: (x: number, z: number, w: number, d: number, rot?: number, low?: boolean) => void, post: (x: number, z: number, r: number) => void, soil: THREE.Material) {
  const racks = {} as Record<Beast, { x: number; z: number; len: number; hay: THREE.Mesh }>;
  for (const k of ['sheep', 'horse'] as Beast[]) {
    const p = PENS[k], b = p.barn, g = group(merged(k === 'sheep' ? sheepfold() : stable())), W = p.x1 - p.x0, H = p.z1 - p.z0, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2; g.position.set(b.x, 0, b.z); bake(g); wall(b.x, b.z, b.w / 2, b.h / 2);
    const s = board(p.name.toUpperCase(), 5.6, 1.05); s.rotation.y = 0; s.position.set(b.x, k === 'sheep' ? 3.75 : 4.1, b.z + b.h / 2 + (k === 'sheep' ? 0.35 : 1.2)); scene.add(s);
    if (k === 'sheep') { const e = new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), u = e.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * W / 7, u.getY(i) * H / 7); const o = new THREE.Mesh(e, soil); o.position.set(cx, 0.05, cz); o.receiveShadow = true; scene.add(o); }
    for (const [x, z, len, rot] of [[cx, p.z1, W, 0], [p.x0, cz, H, Math.PI / 2], [p.x1, cz, H, Math.PI / 2]] as number[][]) { still.add(fence(len), x, 0, z, rot, 1); wall(x, z, rot ? 0.1 : len / 2, rot ? len / 2 : 0.1, 0, true); }
    const len = k === 'sheep' ? 9 : 6, r = rack(len), at = { x: cx + (k === 'sheep' ? 3 : -3), z: p.z0 + (k === 'sheep' ? 5 : 6.5), len }, f = group(r.frame); if (k === 'horse') f.scale.set(1, 1.25, 1.1); f.position.set(at.x, 0.05, at.z); r.hay.position.y = 0.72; f.add(r.hay); scene.add(f); racks[k] = { ...at, hay: r.hay };
    const e: Part[] = [box(2.6, 0.55, 0.9, 0x8d979d, p.x0 + 4, 0.32, p.z1 - 2.4), box(2.4, 0.04, 0.7, 0x4fa8d0, p.x0 + 4, 0.605, p.z1 - 2.4)], q = rnd(k.length); // suv oxuri va sochilgan pichan
    straw(e, at.x - len / 2 - 1, at.x + len / 2 + 1, at.z - 1.6, at.z + 2, 420, 6); for (let i = 0; i < 4; i++) e.push(cyl(0.16, 0.34, 0x3a75a8, p.x1 + 1.1, 0.24, p.z1 - 7 - i * 0.55 - q() * 0.1)); bake(group(merged(e)));
  }
  /* Pichan g'aramlari: piramida bo'lib taxlangan va dala chetidagi yakka o'ramlar */
  const at: [number, number, number, number, number?][] = [], kinds: CropId[] = [], put = (x: number, y: number, z: number, a: number, c: CropId) => { at.push([x, y, z, a, y * 3]); kinds.push(c); if (y < 0.2) post(x, z, 0.78); };
  const pile = (x: number, z: number, rows: number, deep: number, along: boolean, c: CropId) => { for (let d = 0; d < deep; d++) for (let r = 0; r < rows; r++) for (let i = 0; i < rows - r; i++) { const u = (i - (rows - r - 1) / 2) * 1.53, v = (d - (deep - 1) / 2) * 1.3; put(x + (along ? u : v), 0.06 + r * 1.31, z + (along ? v : u), along ? Math.PI / 2 : 0, c); } };
  pile(-124.5, -55, 4, 2, false, 'beda'); pile(-113, -51.5, 4, 2, false, 'bugdoy'); pile(-86, -52.6 + 6, 2, 1, true, 'bugdoy'); pile(-34.5, -55.5, 3, 2, false, 'beda'); pile(-44, -10.5, 3, 1, true, 'bugdoy');
  const r = rnd(12); for (const f of FIELDS.slice(0, 5)) { const z = f.z < 0 ? f.z - 3 : f.z + f.h + 3; for (const u of [0.12, 0.2, 0.74, 0.9]) put(f.x + f.w * u + r() * 2, 0.05, z + (r() - 0.5) * 1.2, r() * 3, r() > 0.5 ? 'beda' : 'bugdoy'); }
  return { racks, hay: { at, kinds }, fill: (g: Goods) => g.fill(kinds, i => at[i]) };
}
