// Modellarni yuklash, qismlarga ajratish va birlashtirish.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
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
  const total = 4.96e6, chunks: Uint8Array[] = [];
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
      for (const [k, a] of Object.entries(geo.attributes)) if ((a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) geo.setAttribute(k, (a as THREE.BufferAttribute).clone());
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

/** Qimirlamaydigan narsalar material bo'yicha bitta to'rga birlashadi: telefon uchun yengil */
export class Batch {
  private buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(m: Model, x: number, y: number, z: number, rot = 0, s = 1) {
    const mtx = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(s, s, s));
    for (const { geo, mat } of m) this.put(geo.clone().applyMatrix4(mtx), mat);
  }
  put(geo: THREE.BufferGeometry, mat: THREE.Material) { const b = this.buckets.get(mat); if (b) b.push(geo); else this.buckets.set(mat, [geo]); }
  build(scene: THREE.Object3D) {
    for (const [mat, geos] of this.buckets) { const o = new THREE.Mesh(mergeGeometries(geos), mat); o.castShadow = o.receiveShadow = true; scene.add(o); }
  }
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
