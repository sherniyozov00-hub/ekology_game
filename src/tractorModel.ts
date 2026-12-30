// O'zimizning zamonaviy traktorimiz: to'liq kod bilan yasalgan. Orqa o'q z = 0 da, old tomoni +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import label1 from '../assets/klass-label-1.png?inline';
import label2 from '../assets/klass-label-2.png?inline';
import { earthy, shiny } from './look';
import { model, solid, type Model, type Part, stack } from './models';

const STEEL = 0x596069, RIM = 0xf3eee0;
export const paint = shiny(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.09, specularIntensity: 0.25, color: 0x0f9aa0 }));
export const trim = shiny(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }));
export const dull = earthy(new THREE.MeshLambertMaterial({ vertexColors: true })), rubber = earthy(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
paint.userData.grime = trim.userData.grime = true;
export const lamp = new THREE.MeshBasicMaterial({ vertexColors: true });
export const glass = shiny(new THREE.MeshStandardMaterial({ color: 0x2f5a68, roughness: 0.06, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));

export const box = (w: number, h: number, d: number, c: number, x = 0, y = 0, z = 0) => solid(new THREE.BoxGeometry(w, h, d), c, x, y, z);
/** Yon ko'rinish chizig'ini [z, y] eni bo'yicha cho'zadi, qirralari yumaloqlanadi */
export function side(pts: [number, number][], width: number, c: number, bevel = 0.05, x = 0): Part {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 6 });
  return solid(g.translate(0, 0, -(width - bevel * 2) / 2).rotateY(-Math.PI / 2), c, x);
}
export const rod = (r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0, n = 12) => solid(new THREE.CylinderGeometry(r, r, h, n).rotateX(rx).rotateZ(rz), c, x, y, z);
export const one = (p: Part[], mat: THREE.Material): Part => ({ geo: stack(p.map(q => q.geo)), mat, name: 'traktor' });
const lathe = (pts: [number, number][], c: number, seg = 32) => solid(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg).rotateZ(Math.PI / 2), c);

/** G'ildirak: markazi (0,0,0), o'qi x bo'ylab, tashqi tomoni out (+1 yoki −1) */
export function wheel(R: number, W: number, lugs: number, out: number): Model {
  const h = W / 2, tyre: Part[] = [lathe([[R * 0.6, -h * 0.82], [R * 0.72, -h], [R * 0.9, -h * 0.98], [R * 0.96, -h * 0.8], [R * 0.965, 0], [R * 0.96, h * 0.8], [R * 0.9, h * 0.98], [R * 0.72, h], [R * 0.6, h * 0.82]], 0x1d2023, 40)];
  for (let i = 0; i < lugs; i++) for (const s of [-1, 1]) {
    const g = new THREE.BoxGeometry(W * 0.56, R * 0.075, R * 0.085).rotateY(s * 0.62).translate(s * W * 0.235, R * 0.975, 0).rotateX((i + (s > 0 ? 0.5 : 0)) / lugs * Math.PI * 2);
    tyre.push(solid(g, 0x2a2e32));
  }
  const o = out, rim: Part[] = [lathe([[R * 0.61, -h * 0.8], [R * 0.57, -h * 0.5], [R * 0.57, h * 0.5], [R * 0.61, h * 0.8]], RIM), lathe([[0.001, 0.12], [R * 0.2, 0.12], [R * 0.24, 0.05], [R * 0.44, -0.03], [R * 0.57, 0.1]].map(([r, y]) => [r, -y * o * 1.4] as [number, number]), RIM, 28)];
  for (const p of rim) (p.geo.attributes.normal.array as Float32Array).forEach((_, i, a) => { if (i % 3 === 0 && Math.sign(a[i]) !== o && Math.abs(a[i]) > 0.5) { a[i] *= -1; a[i + 1] *= -1; a[i + 2] *= -1; } });
  rim.push(rod(R * 0.13, 0.16, STEEL, o * 0.2, 0, 0, 0, Math.PI / 2));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; rim.push(rod(R * 0.024, 0.05, STEEL, o * 0.17, Math.cos(a) * R * 0.17, Math.sin(a) * R * 0.17, 0, Math.PI / 2)); }
  // Disk teshiklari va qovurg'alari
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; tyre.push(solid(new THREE.CylinderGeometry(R * 0.058, R * 0.058, 0.012, 14).scale(1, 1, 1.5).rotateZ(Math.PI / 2).translate(o * 0.0, R * 0.4, 0).rotateX(a), 0x14171a, o * (h > 0.2 ? 0.058 : 0.05))); }
  const rimMat = RIMMAT; return [one(tyre, rubber), one(rim, rimMat)];
}
export const RIMMAT = shiny(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide }));
RIMMAT.userData.grime = true;
/** Tirkama vositalarning bo'yalgan metali */
export const gear = shiny(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.44 }));
gear.userData.grime = true; gear.userData.steel = true;
/** Atrof aksi: kuch — kunduzi to'liq, tunda deyarli yo'q */
const GLOSS: [THREE.MeshStandardMaterial, number][] = [[paint, 0.46], [trim, 0.5], [glass, 1.2], [RIMMAT, 0.5], [gear, 0.62]]; let sky: THREE.Texture | null = null;
/** Yangi yaltiroq materialni ham shu ro'yxatga qo'shadi */
export function glossy<T extends THREE.MeshStandardMaterial>(m: T, k: number): T { shiny(m); if (sky) m.envMap = sky; m.envMapIntensity = k; GLOSS.push([m, k]); return m; }
export const gloss = (env: THREE.Texture | null, k: number) => { if (env) sky = env; for (const [m, v] of GLOSS) { if (env) m.envMap = env; m.envMapIntensity = v * k; } };

interface WheelSpec { R: number; W: number; x: number; z: number; lugs: number }
const WR: WheelSpec = { R: 0.98, W: 0.62, x: 1.0, z: 0, lugs: 20 }, WF: WheelSpec = { R: 0.7, W: 0.48, x: 0.95, z: 2.78, lugs: 17 };
/** Har bir traktorning g'ildiraklari: qo'sh g'ildirak yoki zanjir ham bo'ladi */
export const WHEELS: { rear: WheelSpec; front: WheelSpec; dual?: boolean; track?: boolean; crawler?: boolean; moto?: boolean; /** orqa g'ildiragi buriladigan mashina: old o'q o'rniga orqada turadi */ tail?: number }[] = [
  { rear: WR, front: WF }, { rear: { ...WR, W: 0.54, lugs: 22 }, front: { ...WF, W: 0.42, R: 0.68 } },
  { rear: { ...WR, R: 1.02, W: 0.6 }, front: { ...WF, R: 0.76, W: 0.56 }, dual: true }, { rear: WR, front: { ...WF, R: 0.8, W: 0.62, x: 0.98 }, track: true },
  { rear: { ...WR, R: 1.02, x: 0.892 }, front: { ...WF, R: 0.74, x: 0.892 } },
  // fleet.ts dagi traktorlar: Zahmat, Paxtakor, Tulpor, Bo'ron, Temirtan
  { rear: { R: 0.98, W: 0.44, x: 0.98, z: 0, lugs: 18 }, front: { R: 0.56, W: 0.3, x: 0.84, z: 2.78, lugs: 14 } },
  { rear: { R: 1.02, W: 0.36, x: 0.98, z: 0, lugs: 20 }, front: { R: 0.52, W: 0.2, x: 0.17, z: 2.78, lugs: 13 } },
  { rear: { R: 1.04, W: 0.68, x: 1.04, z: 0, lugs: 21 }, front: { R: 0.78, W: 0.54, x: 0.98, z: 2.78, lugs: 18 } },
  { rear: { R: 1.04, W: 0.66, x: 1.06, z: 0, lugs: 20 }, front: { R: 1, W: 0.62, x: 1.1, z: 2.78, lugs: 20 }, dual: true },
  { rear: { R: 0.98, W: 0.56, x: 1, z: 0, lugs: 20 }, front: { R: 0.98, W: 0.56, x: 1, z: 2.78, lugs: 20 }, track: true, crawler: true },
  // Muraveylar (muravey.ts): old g'ildiragi bitta, rul bilan birga buriladi
  { rear: { R: 0.31, W: 0.15, x: 0.6, z: 0, lugs: 0 }, front: { R: 0.31, W: 0.13, x: 0, z: 2.25, lugs: 0 }, moto: true },
  { rear: { R: 0.33, W: 0.16, x: 0.6, z: 0, lugs: 0 }, front: { R: 0.32, W: 0.15, x: 0, z: 2.7, lugs: 0 }, moto: true, dual: true },
  // Kombayn: katta yetakchi g'ildiragi oldinda, kichigi orqada va o'sha buriladi
  { rear: { R: 1.12, W: 0.78, x: 1.42, z: 0, lugs: 20 }, front: { R: 0.62, W: 0.42, x: 1.12, z: 2.78, lugs: 15 }, tail: -3.3 },
];
/** Foydalanuvchi bergan Klass Arion modeli (assets/klass-arion.glb) */
export const KLASS = 4, SEAT: Record<number, number> = { [KLASS]: 0.42, 10: -0.83, 11: -0.79, 12: 0.9 };
/** O'rindiq oldinga qancha surilgani: baland kabinada balandligi bilan teng, muraveyda haydovchi ancha oldinda */
export const FORE = (kind: number) => (WHEELS[kind].moto ? WHEELS[kind].front.z - 0.93 : SEAT[kind] ?? 0);
export const klass = (name: string): Model => model(name).map(p => ({ ...p, mat: p.mat.name === 'k_paint' ? paint : p.mat.name === 'k_glass' ? glass : p.mat.name === 'k_lamp' ? lamp : dull }));
/** Modelning o'z fayldagi yorliqlari: joyi va o'lchami fayldagidek */
export function klassLabels(): THREE.Group {
  const g = new THREE.Group(), S = 2.78 / 2.43; for (const [url, x0, x1, y0, y1, side] of [[label1, -1.58, -0.52, 1.45, 1.75, 0.612], [label2, -1.39, -0.44, 1.17, 1.39, 0.622]] as [string, number, number, number, number, number][]) {
    const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshLambertMaterial({ map: t });
    for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry((x1 - x0) * S, (y1 - y0) * S).rotateY(s * Math.PI / 2), m); o.position.set(s * side * S, (y0 + y1) / 2 * S, (1.18 - (x0 + x1) / 2) * S); g.add(o); }
  } return g;
}
/** Tutun chiqadigan joy */
export const PIPE = (kind: number): [number, number, number] => ([[-0.86, 3.15, 1.12], [-0.86, 3.15, 1.12], [-0.86, 3.15, 1.12], [-0.86, 3.15, 1.12], [-0.555, 3.45, 3.24], [-0.17, 3.1, 2.06], [-0.17, 3.05, 1.66], [-0.86, 3.14, 0.9], [-0.94, 3.42, 1.2], [-0.3, 3.2, 2.24], [0.34, 0.36, -0.9], [0.34, 0.38, -1.25], [-0.95, 3.95, -3.3]] as [number, number, number][])[kind];
/** Zanjir: uchburchak tasma, ustidagi tishlar yurganda siljiydi. Pastki nuqtasi y = 0 */
export class Track {
  root = new THREE.Group(); drive = new THREE.Group(); private pads: THREE.InstancedMesh; private path: [number, number, number][] = []; private len = 0; private at = 0; private n = 36;
  /** long — kuzov bo'ylab cho'zilgan zanjir: orqada yetaklovchi, oldinda yo'naltiruvchi g'ildirak */
  constructor(out: number, private long = false) {
    const wide = long ? 0.54 : 0.62, C: [number, number, number][] = long ? [[-0.12, 0.74, 0.58], [2.86, 0.56, 0.5], [0.62, 0.27, 0.25], [2.2, 0.27, 0.25]] : [[0, 1.16, 0.44], [1.02, 0.36, 0.3], [-1.02, 0.36, 0.3]], hull = (e: number) => { // aylanalarning tashqi qobig'i
      const p: [number, number][] = []; for (const [z, y, r] of C) for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; p.push([z + Math.cos(a) * (r + e), y + Math.sin(a) * (r + e)]); }
      p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (q: [number, number][]) => { const h: [number, number][] = []; for (const v of q) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], v) <= 0) h.pop(); h.push(v); } h.pop(); return h; };
      return [...half(p), ...half([...p].reverse())];
    };
    const outer = hull(0), inner = hull(-0.055), shape = new THREE.Shape(outer.map(v => new THREE.Vector2(...v))); shape.holes.push(new THREE.Path(inner.map(v => new THREE.Vector2(...v))));
    const belt = solid(new THREE.ExtrudeGeometry(shape, { depth: wide, bevelEnabled: false }).translate(0, 0, -wide / 2).rotateY(-Math.PI / 2), 0x1b1e20), parts: Part[] = [belt];
    for (const [z, r, y] of long ? [[2.86, 0.46, 0.56], [0.62, 0.23, 0.27], [1.15, 0.23, 0.27], [1.68, 0.23, 0.27], [2.2, 0.23, 0.27], [0.9, 0.1, 1.08], [1.9, 0.1, 0.98]] : [[1.02, 0.29, 0.36], [-1.02, 0.29, 0.36], [0.36, 0.19, 0.25], [-0.36, 0.19, 0.25]]) for (const s of [-1, 1]) parts.push(rod(r, 0.2, 0x2a2e32, s * 0.17, y, z, 0, Math.PI / 2), rod(r * 0.7, 0.22, RIM, s * 0.17, y, z, 0, Math.PI / 2), rod(r * 0.2, 0.26, STEEL, s * 0.17, y, z, 0, Math.PI / 2));
    parts.push(long ? side([[-0.1, 0.62], [-0.1, 0.86], [0.5, 0.8], [2.86, 0.68], [2.86, 0.46], [2.4, 0.36], [0.5, 0.36]], 0.12, 0x343a40, 0.03, out * 0.24) : side([[-1.05, 0.3], [-1.05, 0.44], [-0.2, 0.62], [-0.12, 1.1], [0.12, 1.1], [0.2, 0.62], [1.05, 0.44], [1.05, 0.3]], 0.14, 0x343a40, 0.02, out * 0.3)); this.root.add(mesh(one(parts, dull)));
    const gear: Part[] = [rod(0.37, 0.4, 0x343a40, 0, 0, 0, 0, Math.PI / 2), rod(0.24, 0.5, RIM, 0, 0, 0, 0, Math.PI / 2), rod(0.1, 0.68, STEEL, 0, 0, 0, 0, Math.PI / 2)]; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; gear.push(solid(new THREE.BoxGeometry(0.42, 0.08, 0.09).rotateX(a), STEEL, 0, Math.cos(a) * 0.37, -Math.sin(a) * 0.37)); } for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; gear.push(rod(0.03, 0.56, 0x343a40, 0, Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0, Math.PI / 2)); }
    this.drive.add(mesh(one(gear, dull))); this.drive.position.set(0, C[0][1], C[0][0]); if (long) this.drive.scale.set(0.95, 1.32, 1.32); this.root.add(this.drive);
    outer.forEach((a, i) => { const b = outer[(i + 1) % outer.length]; this.path.push([a[0], a[1], this.len]); this.len += Math.hypot(b[0] - a[0], b[1] - a[1]); }); this.path.push([outer[0][0], outer[0][1], this.len]);
    const pad = mergeGeometries([-1, 1].map(s => new THREE.BoxGeometry(wide / 2, 0.075, 0.07).rotateY(s * 0.3).translate(s * wide / 4, 0.03, 0))); this.pads = new THREE.InstancedMesh(pad, new THREE.MeshLambertMaterial({ color: 0x2a2e32 }), this.n = long ? 52 : 36); this.pads.castShadow = true; this.pads.frustumCulled = false; this.root.add(this.pads); this.roll(0);
  }
  roll(d: number) {
    this.at = ((this.at + d) % this.len + this.len) % this.len; this.drive.rotation.x += d / (this.long ? 0.58 : 0.44); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), one1 = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < this.n; i++) { const t = (((i / this.n) * this.len - this.at) % this.len + this.len) % this.len; let k = 1; while (k < this.path.length - 1 && this.path[k][2] < t) k++; const [az, ay, al] = this.path[k - 1], [bz, by, bl] = this.path[k], u = (t - al) / (bl - al || 1); this.pads.setMatrixAt(i, m.compose(v.set(0, ay + (by - ay) * u, az + (bz - az) * u), q.setFromAxisAngle(X, Math.atan2(by - ay, -(bz - az))), one1)); }
    this.pads.instanceMatrix.needsUpdate = true;
  }
}
const mesh = (p: Part) => { const o = new THREE.Mesh(p.geo, p.mat); o.castShadow = o.receiveShadow = true; return o; };
