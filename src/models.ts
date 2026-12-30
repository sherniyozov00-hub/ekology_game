// Modellarni yuklash, qismlarga ajratish va birlashtirish.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { gritty } from './look';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface Part { geo: THREE.BufferGeometry; mat: THREE.Material; name: string }
export type Model = Part[];
const lib = new Map<string, Model>();
const mats = new Map<string, THREE.Material>();

function material(src: THREE.MeshStandardMaterial): THREE.Material {
  const key = `${src.name}|${src.map?.uuid ?? ''}|${src.type}`;
  let m = mats.get(key);
  if (!m) {
    const opt = { name: src.name, map: src.map, color: src.color, vertexColors: true, side: src.side, alphaTest: src.alphaTest };
    m = src.type === 'MeshBasicMaterial' ? new THREE.MeshBasicMaterial(opt) : new THREE.MeshLambertMaterial(opt);
    mats.set(key, m);
  }
  return m;
}

export async function loadModels(url: string, progress: (f: number) => void) {
  // Kompyuter uchun bitta faylli nusxada modellar sahifaning o'zida turadi: internet ham, server ham kerak emas
  const own = (window as { __GLB?: string }).__GLB; if (own) url = `data:model/gltf-binary;base64,${own}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`models ${res.status}`);
  const total = Number(res.headers.get('content-length')) || 4.2e6, chunks: Uint8Array[] = [];
  let got = 0;
  const reader = res.body!.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); got += value.length; progress(Math.min(1, got / total));
  }
  const buf = new Uint8Array(got);
  let at = 0;
  for (const c of chunks) { buf.set(c, at); at += c.length; }
  const gltf = await new GLTFLoader().parseAsync(buf.buffer, '');
  gltf.scene.updateMatrixWorld(true);
  for (const root of gltf.scene.children) {
    const parts: Model = [];
    root.traverse(o => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      let geo = mesh.geometry.clone();
      for (const [k, a] of Object.entries(geo.attributes)) { // fayldagi butun sonlar oddiy kasrga qaytariladi, aks holda keyingi burish va surishlar buzadi
        const n = a.count, s = Math.min(a.itemSize, k === 'uv' ? 2 : 3), out = new Float32Array(n * s); for (let i = 0; i < n; i++) for (let q = 0; q < s; q++) out[i * s + q] = a.getComponent(i, q); geo.setAttribute(k, new THREE.BufferAttribute(out, s));
      }
      geo.applyMatrix4(mesh.matrixWorld);
      if (geo.index) geo = geo.toNonIndexed();
      if (!geo.attributes.normal) geo.computeVertexNormals();
      for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k);
      const n = geo.attributes.position.count;
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      if (!geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      const mat = material(mesh.material as THREE.MeshStandardMaterial);
      parts.push({ geo, mat, name: mat.name });
    });
    lib.set(root.name, parts);
  }
}
export const model = (name: string): Model => {
  const m = lib.get(name);
  if (!m) throw new Error(`model yo'q: ${name}`);
  return m;
};

/** Asalarizor modelidagi yumaloq butalar: [x, z, yarim eni]. Model ulardan tozalanadi, o'rniga haqiqiy buta ekiladi */
export const HIVE_BUSH: [number, number, number][] = [[-3.6, -1, 0.65], [-3.5, 1.2, 0.55], [3.7, 1, 0.65], [2.4, 1.35, 0.55], [-5, 0.4, 0.85], [5.1, 0.9, 0.75], [-1.6, -2.3, 0.85], [2.6, -2.35, 0.85], [-3.4, 2.6, 0.65], [3.4, 2.6, 0.65], [0.6, -2.35, 0.65], [5, -1.4, 0.65]];
let hives: Model | undefined;
export const apiary = (): Model => hives ??= cut(model('apiary_beehives'), (x, y, z, m) => m !== 'liso' || y > 1.02 || !HIVE_BUSH.some(([a, b, r]) => Math.abs(x - a) < r && Math.abs(z - b) < r));
/** Uchburchaklarni markazi bo'yicha saralab, yangi qism yasaydi */
export function cut(m: Model, keep: (x: number, y: number, z: number, mat: string) => boolean, dz = 0): Model {
  const out: Model = [];
  for (const { geo, mat, name } of m) {
    const p = geo.attributes.position, idx: number[] = [];
    for (let i = 0; i < p.count; i += 3) {
      const c = (f: 'getX' | 'getY' | 'getZ') => (p[f](i) + p[f](i + 1) + p[f](i + 2)) / 3;
      if (keep(c('getX'), c('getY'), c('getZ'), name)) idx.push(i, i + 1, i + 2);
    }
    if (!idx.length) continue;
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv', 'color']) {
      const a = geo.attributes[k], s = a.itemSize, arr = new Float32Array(idx.length * s);
      idx.forEach((v, j) => { for (let q = 0; q < s; q++) arr[j * s + q] = a.array[v * s + q]; });
      g.setAttribute(k, new THREE.BufferAttribute(arr, s));
    }
    out.push({ geo: g.translate(0, 0, dz), mat, name });
  }
  return out;
}
export function group(m: Model, shadow = true): THREE.Group {
  const g = new THREE.Group();
  for (const { geo, mat } of m) { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = shadow; g.add(o); }
  return g;
}

/** Bitta to'rga yig'ilgan vosita. G'ildiraklari (geo.userData.hub = [balandligi, z, radiusi]) o'q bo'yicha alohida turadi: yurganda aylanadi */
export function rig(m: Model): THREE.Group {
  const axles = new Map<string, THREE.BufferGeometry[]>(), rest: Model = []; for (const p of m) { const h = p.geo.userData.hub as number[] | undefined; if (h) { const k = h.join(), l = axles.get(k); if (l) l.push(p.geo); else axles.set(k, [p.geo]); } else rest.push(p); }
  const g = group(joined(rest)); for (const [k, l] of axles) { const [y, z, R] = k.split(',').map(Number), geo = stack(l).translate(0, -y, -z), o = new THREE.Mesh(geo, m[0].mat); o.position.set(0, y, z); o.castShadow = o.receiveShadow = true; o.userData.roll = R; g.add(o); } return g;
}

/* ---------- Uzoqda mayda qismlar chizilmaydi ---------- */
/** Bo'lakning uch qatlami: yirik, o'rta, mayda (har biri [boshi, soni]). O'lchov — eng katta ikki tomonining o'rta geometrigi, metrda */
const FINE = [0.7, 0.3];
function strata(g: THREE.BufferGeometry): [number, number][] {
  const n = g.attributes.position.count, c = g.userData.cuts as [number, number] | undefined; if (c) return [[0, c[0]], [c[0], c[1] - c[0]], [c[1], n - c[1]]];
  if (!g.boundingBox) g.computeBoundingBox(); const v = g.boundingBox!.getSize(new THREE.Vector3()).toArray().sort((a, b) => b - a), k = Math.sqrt(v[0] * v[1]); return k >= FINE[0] ? [[0, n], [0, 0], [0, 0]] : k >= FINE[1] ? [[0, 0], [0, n], [0, 0]] : [[0, 0], [0, 0], [0, n]];
}
/** mergeGeometries kabi, lekin yirik qismlar boshida, maydalari oxirida turadi: uzoqda faqat bosh qismi chiziladi */
export function stack(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (geos.some(g => g.index)) return mergeGeometries(geos)!; const S = geos.map(strata), out = new THREE.BufferGeometry(), total = geos.reduce((s, g) => s + g.attributes.position.count, 0), cuts = [0, 1].map(q => S.reduce((s, l) => s + l[q][1], 0)) as [number, number]; cuts[1] += cuts[0];
  for (const [name, a] of Object.entries(geos[0].attributes) as [string, THREE.BufferAttribute][]) { const w = a.itemSize, arr = new (a.array.constructor as Float32ArrayConstructor)(total * w); let o = 0; for (const q of [0, 1, 2]) geos.forEach((g, i) => { const [from, n] = S[i][q]; if (!n) return; const src = (g.attributes[name] as THREE.BufferAttribute).array; arr.set(src.subarray(from * w, (from + n) * w) as never, o); o += n * w; }); out.setAttribute(name, new THREE.BufferAttribute(arr, w, a.normalized)); }
  out.userData.cuts = cuts; return out;
}
interface Fine { o: THREE.Mesh; box: THREE.Box3; cuts: [number, number]; all: number; now: number }
const fines: Fine[] = [];
/** Kamera qayerdaligiga qarab har bo'lakning qancha qismi chizilishini belgilaydi */
export function detail(at: THREE.Vector3, k = 1) { for (const f of fines) { const d = f.box.distanceToPoint(at) / k, n = d > 170 ? f.cuts[0] : d > 80 ? f.cuts[1] : f.all; if (n !== f.now) { f.now = n; f.o.geometry.setDrawRange(0, n); } } }
/** Og'ir bo'lak o'rtasidan ikkiga bo'linaveradi: soya va rasm faqat kerakli tomonini chizadi */
function split(geos: THREE.BufferGeometry[], at: [number, number][], cap = 36000): THREE.BufferGeometry[][] {
  const size = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count), sum = geos.reduce((s, g) => s + size(g), 0); if (sum < cap || geos.length < 2) return [geos];
  const span = [0, 1].map(k => { const v = at.map(q => q[k]); return Math.max(...v) - Math.min(...v); }), k = span[0] > span[1] ? 0 : 1; if (span[k] < 24) return [geos];
  const order = geos.map((_, i) => i).sort((a, b) => at[a][k] - at[b][k]); let half = 0, n = 0; while (n < order.length - 1 && half < sum / 2) half += size(geos[order[n++]]); const L = order.slice(0, n), R = order.slice(n);
  return [...split(L.map(i => geos[i]), L.map(i => at[i]), cap), ...split(R.map(i => geos[i]), R.map(i => at[i]), cap)];
}
/** Qimirlamaydigan narsalar material va hudud bo'yicha birlashadi: ekranda ko'rinmagan hudud chizilmaydi */
export class Batch {
  private buckets = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[]; at: [number, number][]; shade: boolean }>(); private seen = new Map<THREE.Material, string>(); private twin = new Map<string, THREE.Material>();
  /** Bir xil ko'rinadigan materiallar bitta deb hisoblanadi: ular bitta chaqiruvda chiziladi. Rasmsiz materialning rangi nuqtalarga yoziladi */
  private same(m: THREE.Material): string {
    let id = this.seen.get(m); if (id !== undefined) return id; const q = m as THREE.MeshLambertMaterial & { shininess?: number; specular?: THREE.Color }, own = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile');
    id = own || m.transparent ? m.uuid : [m.type, q.map?.uuid ?? '', q.map ? q.color.getHexString() : '', q.emissive?.getHexString(), q.map ? '' : 'c', q.map && q.vertexColors, m.side, m.alphaTest, q.flatShading, q.shininess, q.specular?.getHexString(), m.polygonOffset, m.polygonOffsetFactor, m.depthWrite].join();
    this.seen.set(m, id); if (!this.twin.has(id)) { let t: THREE.Material = m; if (id !== m.uuid) { const c = (t = m.clone()) as typeof q; if (!q.map) { c.color.set(0xffffff); c.vertexColors = true; } if (m.type !== 'MeshBasicMaterial') gritty(t, 'house'); } this.twin.set(id, t); } return id;
  }
  constructor(private cell = 110) {}
  add(m: Model, x: number, y: number, z: number, rot = 0, s = 1, shade = true) {
    const mtx = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(s, s, s));
    for (const { geo, mat } of m) this.put(geo.clone().applyMatrix4(mtx), mat, x, z, shade);
  }
  put(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, z: number, shade = true) {
    const id = this.same(mat), q = mat as THREE.MeshLambertMaterial;
    if (id !== mat.uuid && !q.map) {
      const n = geo.attributes.position.count, old = q.vertexColors ? geo.attributes.color : undefined, a = new Float32Array(n * 3), { r, g, b } = q.color; for (let i = 0; i < n; i++) a.set([r * (old ? old.getX(i) : 1), g * (old ? old.getY(i) : 1), b * (old ? old.getZ(i) : 1)], i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); geo.deleteAttribute('uv');
    }
    const k = `${id}|${Object.keys(geo.attributes).sort()}|${!!geo.index}|${Math.floor(x / this.cell)},${Math.floor(z / this.cell)},${shade}`, b = this.buckets.get(k); mat = this.twin.get(id)!;
    if (b) { b.geos.push(geo); b.at.push([x, z]); } else this.buckets.set(k, { mat, geos: [geo], at: [[x, z]], shade });
  }
  /** Yig'ilgan bo'laklar: soya beradiganlari qaytariladi */
  build(scene: THREE.Object3D): THREE.Mesh[] {
    // Kam uchburchakli material butun karta uchun bitta bo'lak bo'ladi: mayda chaqiruvlar kamayadi
    const whole = new Map<string, [string, number][]>(); for (const [k, b] of this.buckets) { const p = k.split('|'); p.splice(p.length - 1, 1, k.slice(k.lastIndexOf(',') + 1)); const id = p.join('|'), n = b.geos.reduce((s, g) => s + g.attributes.position.count, 0), l = whole.get(id); if (l) l.push([k, n]); else whole.set(id, [[k, n]]); }
    for (const l of whole.values()) if (l.length > 1 && l.reduce((s, e) => s + e[1], 0) < 9000) { const first = this.buckets.get(l[0][0])!; for (const [k] of l.slice(1)) { first.geos.push(...this.buckets.get(k)!.geos); first.at.push(...this.buckets.get(k)!.at); this.buckets.delete(k); } }
    const out: THREE.Mesh[] = []; for (const { mat, geos, at, shade } of this.buckets.values()) for (const part of split(geos, at)) { const g = stack(part), o = new THREE.Mesh(g, mat); o.castShadow = shade; o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); { const c = g.userData.cuts as [number, number] | undefined, n = g.attributes.position.count; if (c && n - c[0] > 600) { g.computeBoundingBox(); fines.push({ o, box: g.boundingBox!, cuts: c, all: n, now: n }); } } if (shade && !mat.transparent) out.push(o); } this.buckets.clear(); return out;
  }
}
/** Sahnaga qotirilgan hamma mayda buyumlar shu yerga yig'iladi va oxirida bir marta quriladi */
export const still = new Batch();
/** Tayyor yig'ilgan, lekin qimirlamaydigan guruhni umumiy to'plamga qo'shib yuboradi (garaj, og'il va hokazo) */
export function bake(root: THREE.Object3D) {
  root.updateWorldMatrix(true, true); const list: THREE.Mesh[] = [], c = new THREE.Vector3(); root.traverse(o => { if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)) list.push(o); });
  for (const o of list) { const g = (o.geometry as THREE.BufferGeometry).clone().applyMatrix4(o.matrixWorld); if (o.matrixWorld.determinant() < 0) { if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } } g.computeBoundingSphere(); c.copy(g.boundingSphere!.center); still.put(g, o.material as THREE.Material, c.x, c.z, o.castShadow); }
  root.removeFromParent();
}
/** Yerga yopishgan mayda, qimirlamaydigan bo'laklar (maydoncha chetlari, dala yo'llari): bir xil materiallisi bitta to'rga qo'shiladi */
export function gather(scene: THREE.Scene) {
  const sets = new Map<string, THREE.Mesh[]>(); for (const o of scene.children) if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && !o.castShadow && !o.children.length && !Array.isArray(o.material)) { const g = o.geometry as THREE.BufferGeometry; if ((g.index ? g.index.count : g.attributes.position.count) > 900) continue; const k = `${o.material.uuid}|${o.renderOrder}|${o.receiveShadow}|${!!g.index}|${Object.keys(g.attributes).sort()}`; const l = sets.get(k); if (l) l.push(o); else sets.set(k, [o]); }
  for (const l of sets.values()) if (l.length > 1) { const o = new THREE.Mesh(mergeGeometries(l.map(q => { q.updateMatrixWorld(); return (q.geometry as THREE.BufferGeometry).clone().applyMatrix4(q.matrixWorld); })), l[0].material); o.renderOrder = l[0].renderOrder; o.receiveShadow = l[0].receiveShadow; o.matrixAutoUpdate = false; for (const q of l) { q.removeFromParent(); q.geometry.dispose(); } scene.add(o); }
}
/** Ko'p bo'lakli, lekin yaxlit turadigan modelni (zaldagi traktor, ayvondagi vosita) har material uchun bitta to'rga yig'adi. Ko'rinmaydigan bo'laklar tashlanadi */
export function fused(root: THREE.Object3D): THREE.Group {
  root.updateWorldMatrix(true, true); const inv = root.matrixWorld.clone().invert(), sets = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[]; shade: boolean }>(), out = new THREE.Group();
  const walk = (o: THREE.Object3D) => { if (!o.visible) return; if (o instanceof THREE.Mesh) { let g = (o.geometry as THREE.BufferGeometry).clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)); if (o.matrixWorld.determinant() < 0) { if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } } if (g.index) g = g.toNonIndexed(); const m = o.material as THREE.Material, k = `${m.uuid}|${Object.entries(g.attributes).map(([n, a]) => n + a.itemSize + a.array.constructor.name + a.normalized).sort()}`, e = sets.get(k); if (e) { e.geos.push(g); e.shade ||= o.castShadow; } else sets.set(k, { mat: m, geos: [g], shade: o.castShadow }); } o.children.forEach(walk); };
  root.children.forEach(walk); for (const { mat, geos, shade } of sets.values()) { const o = new THREE.Mesh(stack(geos), mat); o.castShadow = shade; o.receiveShadow = true; out.add(o); } return out;
}
/* ---------- Mashina ostidagi yumshoq soya: bulutda va yomg'irda ham mashina yerda turgani bilinadi ---------- */
let under: THREE.MeshBasicMaterial | undefined;
function underMat() {
  if (under) return under; const W = 128, H = 64, d = new Uint8Array(W * H * 4), k = (v: number) => { const q = Math.min(1, Math.max(0, v)); return q * q * (3 - 2 * q); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = ((x % 64) + 0.5) / 32 - 1, v = (y + 0.5) / 32 - 1; d[(y * W + x) * 4 + 3] = 255 * (x < 64 ? k((1 - Math.abs(u)) / 0.62) * k((1 - Math.abs(v)) / 0.34) : k((1 - Math.hypot(u, v)) / 0.8)); }
  const t = new THREE.DataTexture(d, W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return under = new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3, name: 'ost' });
}
/** wheels: [x, z, radius, eni]. body: [yarim eni, orqasi, oldi] */
export function footing(wheels: [number, number, number, number][], body: [number, number, number]): THREE.Mesh {
  const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], quad = (x0: number, z0: number, x1: number, z1: number, u: number, a: number, y: number) => { for (const [i, j] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { P.push(i ? x1 : x0, y, j ? z1 : z0); N.push(0, 1, 0); U.push(u + (i ? 0.49 : 0.01), j); C.push(1, 1, 1, a); } };
  quad(-body[0] - 0.55, body[1] - 0.6, body[0] + 0.55, body[2] + 0.6, 0, 0.62, 0.05); for (const [x, z, r, w] of wheels) quad(x - w * 0.5 - 0.22, z - r * 0.72 - 0.12, x + w * 0.5 + 0.22, z + r * 0.72 + 0.12, 0.5, 0.85, 0.055);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); const m = new THREE.Mesh(g, underMat()); m.name = 'ost'; m.renderOrder = -1; return m;
}
const plain = new THREE.MeshLambertMaterial({ vertexColors: true });
/** Rangli oddiy shakl (arava, odam, shiypon uchun) */
export function solid(geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0): Part {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array as Float32Array;
  if (x || y || z) for (let i = 0; i < p.length; i += 3) { p[i] += x; p[i + 1] += y; p[i + 2] += z; }
  const c = new THREE.Color(color), arr = new Float32Array(p.length);
  for (let i = 0; i < arr.length; i += 3) { arr[i] = c.r; arr[i + 1] = c.g; arr[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return { geo: g, mat: plain, name: 'plain' };
}
export const box = (w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0) => solid(new THREE.BoxGeometry(w, h, d), color, x, y, z);
export const joined = (parts: Model): Model => [{ geo: stack(parts.map(p => p.geo)), mat: parts[0].mat, name: 'plain' }];
