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

/** Qimirlamaydigan narsalar material va hudud bo'yicha birlashadi: ekranda ko'rinmagan hudud chizilmaydi */
export class Batch {
  private buckets = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[]; shade: boolean }>(); private seen = new Map<THREE.Material, string>(); private twin = new Map<string, THREE.Material>();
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
    if (b) b.geos.push(geo); else this.buckets.set(k, { mat, geos: [geo], shade });
  }
  /** Yig'ilgan bo'laklar: soya beradiganlari qaytariladi */
  build(scene: THREE.Object3D): THREE.Mesh[] {
    const out: THREE.Mesh[] = []; for (const { mat, geos, shade } of this.buckets.values()) { const o = new THREE.Mesh(mergeGeometries(geos), mat); o.castShadow = shade; o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); if (shade && !mat.transparent) out.push(o); } this.buckets.clear(); return out;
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
const plain = new THREE.MeshLambertMaterial({ vertexColors: true });
/** Rangli oddiy shakl (arava, odam, shiypon uchun) */
export function solid(geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0): Part {
  let g = geo.index ? geo.toNonIndexed() : geo;
  g = g.translate(x, y, z);
  const n = g.attributes.position.count, c = new THREE.Color(color), arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return { geo: g, mat: plain, name: 'plain' };
}
export const box = (w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0) => solid(new THREE.BoxGeometry(w, h, d), color, x, y, z);
export const joined = (parts: Model): Model => [{ geo: mergeGeometries(parts.map(p => p.geo)), mat: parts[0].mat, name: 'plain' }];
