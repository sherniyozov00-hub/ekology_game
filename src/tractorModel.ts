// O'zimizning zamonaviy traktorimiz: to'liq kod bilan yasalgan. Orqa o'q z = 0 da, old tomoni +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import label1 from '../assets/klass-label-1.png?inline';
import label2 from '../assets/klass-label-2.png?inline';
import { shiny } from './look';
import { model, solid, type Model, type Part } from './models';

const PAINT = 0xffffff, PAINT2 = 0xb2b9ba, DARK = 0x24282c, STEEL = 0x596069, LIGHT = 0xeceee8, RIM = 0xf3eee0, AMBER = 0xff9a1f;
export const paint = shiny(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.09, specularIntensity: 0.25, color: 0x0f9aa0 }));
export const trim = shiny(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }));
export const dull = new THREE.MeshLambertMaterial({ vertexColors: true });
export const lamp = new THREE.MeshBasicMaterial({ vertexColors: true });
export const glass = shiny(new THREE.MeshStandardMaterial({ color: 0x2f5a68, roughness: 0.06, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));

export const box = (w: number, h: number, d: number, c: number, x = 0, y = 0, z = 0) => solid(new THREE.BoxGeometry(w, h, d), c, x, y, z);
/** Yon ko'rinish chizig'ini [z, y] eni bo'yicha cho'zadi, qirralari yumaloqlanadi */
export function side(pts: [number, number][], width: number, c: number, bevel = 0.05, x = 0): Part {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 6 });
  return solid(g.translate(0, 0, -(width - bevel * 2) / 2).rotateY(-Math.PI / 2), c, x);
}
export const rod = (r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0) => solid(new THREE.CylinderGeometry(r, r, h, 12).rotateX(rx).rotateZ(rz), c, x, y, z);
export const one = (p: Part[], mat: THREE.Material): Part => ({ geo: mergeGeometries(p.map(q => q.geo)), mat, name: 'traktor' });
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
  const rimMat = RIMMAT; return [one(tyre, dull), one(rim, rimMat)];
}
export const RIMMAT = shiny(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide }));
/** Tirkama vositalarning bo'yalgan metali */
export const gear = shiny(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.44 }));
/** Atrof aksi: kuch — kunduzi to'liq, tunda deyarli yo'q */
const GLOSS: [THREE.MeshStandardMaterial, number][] = [[paint, 0.46], [trim, 0.5], [glass, 1.2], [RIMMAT, 0.5], [gear, 0.42]]; let sky: THREE.Texture | null = null;
/** Yangi yaltiroq materialni ham shu ro'yxatga qo'shadi */
export function glossy<T extends THREE.MeshStandardMaterial>(m: T, k: number): T { shiny(m); if (sky) m.envMap = sky; m.envMapIntensity = k; GLOSS.push([m, k]); return m; }
export const gloss = (env: THREE.Texture | null, k: number) => { if (env) sky = env; for (const [m, v] of GLOSS) { if (env) m.envMap = env; m.envMapIntensity = v * k; } };

interface WheelSpec { R: number; W: number; x: number; z: number; lugs: number }
const WR: WheelSpec = { R: 0.98, W: 0.62, x: 1.0, z: 0, lugs: 20 }, WF: WheelSpec = { R: 0.7, W: 0.48, x: 0.95, z: 2.78, lugs: 17 };
/** Har bir traktorning g'ildiraklari: qo'sh g'ildirak yoki zanjir ham bo'ladi */
export const WHEELS: { rear: WheelSpec; front: WheelSpec; dual?: boolean; track?: boolean; crawler?: boolean }[] = [
  { rear: WR, front: WF }, { rear: { ...WR, W: 0.54, lugs: 22 }, front: { ...WF, W: 0.42, R: 0.68 } },
  { rear: { ...WR, R: 1.02, W: 0.6 }, front: { ...WF, R: 0.76, W: 0.56 }, dual: true }, { rear: WR, front: { ...WF, R: 0.8, W: 0.62, x: 0.98 }, track: true },
  { rear: { ...WR, R: 1.02, x: 0.892 }, front: { ...WF, R: 0.74, x: 0.892 } },
  // fleet.ts dagi traktorlar: Zahmat, Paxtakor, Tulpor, Bo'ron, Temirtan
  { rear: { R: 0.98, W: 0.44, x: 0.98, z: 0, lugs: 18 }, front: { R: 0.56, W: 0.3, x: 0.84, z: 2.78, lugs: 14 } },
  { rear: { R: 1.02, W: 0.36, x: 0.98, z: 0, lugs: 20 }, front: { R: 0.52, W: 0.2, x: 0.17, z: 2.78, lugs: 13 } },
  { rear: { R: 1.04, W: 0.68, x: 1.04, z: 0, lugs: 21 }, front: { R: 0.78, W: 0.54, x: 0.98, z: 2.78, lugs: 18 } },
  { rear: { R: 1.04, W: 0.66, x: 1.06, z: 0, lugs: 20 }, front: { R: 1, W: 0.62, x: 1.1, z: 2.78, lugs: 20 }, dual: true },
  { rear: { R: 0.98, W: 0.56, x: 1, z: 0, lugs: 20 }, front: { R: 0.98, W: 0.56, x: 1, z: 2.78, lugs: 20 }, track: true, crawler: true },
];
/** Foydalanuvchi bergan Klass Arion modeli (assets/klass-arion.glb) */
export const KLASS = 4, SEAT: Record<number, number> = { [KLASS]: 0.42 };
export const klass = (name: string): Model => model(name).map(p => ({ ...p, mat: p.mat.name === 'k_paint' ? paint : p.mat.name === 'k_glass' ? glass : p.mat.name === 'k_lamp' ? lamp : dull }));
/** Modelning o'z fayldagi yorliqlari: joyi va o'lchami fayldagidek */
export function klassLabels(): THREE.Group {
  const g = new THREE.Group(), S = 2.78 / 2.43; for (const [url, x0, x1, y0, y1, side] of [[label1, -1.58, -0.52, 1.45, 1.75, 0.612], [label2, -1.39, -0.44, 1.17, 1.39, 0.622]] as [string, number, number, number, number, number][]) {
    const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshLambertMaterial({ map: t });
    for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry((x1 - x0) * S, (y1 - y0) * S).rotateY(s * Math.PI / 2), m); o.position.set(s * side * S, (y0 + y1) / 2 * S, (1.18 - (x0 + x1) / 2) * S); g.add(o); }
  } return g;
}
/** Tutun chiqadigan joy */
export const PIPE = (kind: number): [number, number, number] => ([[-0.86, 3.15, 1.12], [-0.86, 3.15, 1.12], [-0.86, 3.15, 1.12], [-0.86, 3.15, 1.12], [-0.555, 3.45, 3.24], [-0.17, 3.1, 2.06], [-0.17, 3.05, 1.66], [-0.86, 3.14, 0.9], [-0.94, 3.42, 1.2], [-0.3, 3.2, 2.24]] as [number, number, number][])[kind];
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

/** Kapot, fara va old panjara har bir traktorda o'zgacha */
function nose(kind: number, P: Part[], W: Part[], D: Part[], L: Part[]) {
  if (kind === 1) { // Chaqmoq: past va cho'ziq
    P.push(side([[1.12, 1.28], [1.12, 1.98], [1.7, 1.96], [2.55, 1.8], [3.2, 1.56], [3.6, 1.3], [3.62, 1.12], [3.5, 1.02], [2.95, 1.0], [2.2, 1.18]], 0.88, PAINT, 0.15));
    for (const s of [-1, 1]) { W.push(side([[1.2, 1.99], [1.7, 1.985], [2.56, 1.822], [3.18, 1.585], [3.1, 1.6], [2.5, 1.8], [1.7, 1.95], [1.2, 1.955]], 0.12, LIGHT, 0.004, s * 0.13)); D.push(side([[1.5, 1.36], [1.7, 1.66], [2.5, 1.56], [3.0, 1.26], [2.3, 1.26]], 0.03, 0x1a1d20, 0.005, s * 0.442)); for (let i = 0; i < 4; i++) D.push(side([[1.72 + i * 0.25, 1.34], [1.84 + i * 0.25, 1.56 - i * 0.03], [1.9 + i * 0.25, 1.56 - i * 0.03], [1.78 + i * 0.25, 1.34]], 0.02, STEEL, 0.002, s * 0.462)); L.push(side([[3.05, 1.52], [3.52, 1.3], [3.5, 1.24], [3.02, 1.46]], 0.1, 0xfdfbe8, 0.015, s * 0.38)); }
    D.push(box(0.6, 0.16, 0.05, 0x16181a, 0, 1.16, 3.615), side([[3.35, 0.6], [3.35, 0.94], [3.72, 0.98], [3.9, 0.84], [3.82, 0.62]], 0.9, 0x343a40, 0.06)); L.push(box(0.5, 0.035, 0.02, 0xfff3c4, 0, 1.25, 3.63)); return;
  }
  const big = kind === 3, w = big ? 1.14 : 1.04, e = w / 2, f = big ? 3.66 : 3.56, t = big ? 2.1 : 2.05; // Polvon va Alpomish: baland, to'rtburchak
  P.push(side([[1.12, 1.28], [1.12, t], [2.7, t - 0.04], [f - 0.16, t - 0.14], [f, t - 0.36], [f, 1.08], [f - 0.1, 1.0], [2.95, 0.98], [2.2, 1.2]], w, PAINT, 0.12));
  D.push(side([[1.5, t + 0.05], [1.56, t + 0.09], [2.5, t + 0.05], [2.6, t - 0.03], [1.5, t]], 0.5, 0x1a1d20, 0.015));
  for (const s of [-1, 1]) {
    D.push(side([[1.5, 1.34], [1.5, t - 0.2], [f - 0.55, t - 0.26], [f - 0.35, 1.28], [2.4, 1.28]], 0.03, 0x1a1d20, 0.005, s * (e + 0.002))); for (let i = 0; i < (big ? 9 : 8); i++) D.push(box(0.03, 0.42, 0.05, STEEL, s * (e + 0.022), 1.56, 1.64 + i * 0.17));
    W.push(side([[1.18, t - 0.13], [1.18, t - 0.07], [f - 0.4, t - 0.14], [f - 0.38, t - 0.2]], 0.03, LIGHT, 0.004, s * (e + 0.004)));
    L.push(box(0.2, 0.12, 0.04, 0xfdfbe8, s * (e - 0.17), t - 0.5, f + 0.005), box(0.2, 0.06, 0.04, 0xfff3c4, s * (e - 0.17), t - 0.62, f + 0.005)); if (big) L.push(box(0.2, 0.06, 0.04, 0xfff3c4, s * (e - 0.17), t - 0.71, f + 0.005));
  }
  D.push(box(w - 0.62, 0.72, 0.05, 0x16181a, 0, 1.48, f)); for (let i = 0; i < 9; i++) D.push(box(w - 0.64, 0.02, 0.03, STEEL, 0, 1.18 + i * 0.078, f + 0.03)); P.push(box(0.07, 0.72, 0.03, PAINT, 0, 1.48, f + 0.04));
  D.push(side([[f - 0.12, 0.56], [f - 0.12, 1.0], [f + 0.4, 1.0], [f + 0.5, 0.88], [f + 0.5, 0.62], [f + 0.4, 0.54]], big ? 1.3 : 1.12, 0x343a40, 0.07)); for (let i = -2; i < 3; i++) D.push(box(0.02, 0.34, 0.5, DARK, i * 0.22, 0.79, f + 0.21)); W.push(box(0.5, 0.1, 0.02, LIGHT, 0, 0.8, f + 0.51));
}
export function tractorBody(kind = 0): Model {
  const spec = WHEELS[kind], RR = spec.track ? 0.98 : spec.rear.R, FR = spec.front.R;
  const P: Part[] = [], W: Part[] = [], D: Part[] = [], L: Part[] = [], G: THREE.BufferGeometry[] = [];
  // Rama, uzatma qutisi, old o'q
  D.push(side([[-0.75, 0.62], [-0.75, 1.25], [0.9, 1.3], [3.3, 1.12], [3.42, 0.75], [2.2, 0.62]], 0.62, DARK, 0.04));
  D.push(rod(0.17, 1.6, STEEL, 0, 0.98, 0, 0, Math.PI / 2), box(1.5, 0.2, 0.26, STEEL, 0, 0.7, 2.78), rod(0.11, 1.7, DARK, 0, 0.7, 2.78, 0, Math.PI / 2));
  for (const s of [-1, 1]) {
    D.push(side([[0.95, 0.62], [0.95, 1.18], [1.95, 1.18], [2.02, 0.7], [1.85, 0.58]], 0.3, s > 0 ? DARK : 0x33393f, 0.05, s * 0.5));   // bak va akkumulyator
    for (let i = 0; i < 3; i++) D.push(box(0.36, 0.045, 0.36, STEEL, s * 0.86, 0.5 + i * 0.29, 0.98 - i * 0.03));                      // zinapoya
    D.push(box(0.04, 0.75, 0.05, DARK, s * 1.03, 0.8, 1.14));
  }
  if (kind) nose(kind, P, W, D, L); else {
  // Kapot: oldga qarab qiyalagan, burni yumaloq
  P.push(side([[1.12, 1.28], [1.12, 2.0], [1.6, 2.02], [2.5, 1.94], [3.15, 1.78], [3.42, 1.62], [3.52, 1.36], [3.46, 1.06], [2.95, 1.02], [2.2, 1.2]], 0.92, PAINT, 0.13));
  P.push(side([[1.3, 2.0], [1.7, 2.055], [2.7, 1.96], [3.05, 1.83], [2.6, 1.86], [1.7, 1.95]], 0.36, PAINT2, 0.03));
  for (const s of [-1, 1]) {
    D.push(side([[1.55, 1.36], [1.62, 1.72], [2.55, 1.66], [2.86, 1.3], [2.3, 1.3]], 0.03, 0x1a1d20, 0.005, s * 0.462));                // yon panjara
    for (let i = 0; i < 6; i++) D.push(box(0.02, 0.24, 0.035, STEEL, s * 0.482, 1.51, 1.76 + i * 0.13));
    W.push(side([[2.62, 1.66], [2.98, 1.6], [3.3, 1.28], [3.16, 1.25], [2.86, 1.52]], 0.03, LIGHT, 0.006, s * 0.463));                 // bezak chizig'i
    L.push(side([[3.28, 1.58], [3.44, 1.5], [3.5, 1.36], [3.42, 1.38], [3.3, 1.48]], 0.12, 0xfdfbe8, 0.02, s * 0.385));                 // faralar
    L.push(box(0.16, 0.06, 0.03, 0xfff3c4, s * 0.24, 1.2, 3.5));
  }
  D.push(box(0.56, 0.4, 0.05, 0x16181a, 0, 1.38, 3.505)); for (let i = 0; i < 5; i++) D.push(box(0.54, 0.018, 0.03, STEEL, 0, 1.24 + i * 0.07, 3.535));
  // Old yuk va tirgak
  D.push(side([[3.4, 0.62], [3.4, 1.0], [3.86, 1.0], [3.95, 0.9], [3.95, 0.66], [3.85, 0.58]], 1.0, 0x343a40, 0.06), box(0.5, 0.1, 0.02, LIGHT, 0, 0.82, 3.955));
  }
  // Kabina: pol, ustunlar, oynalar, tom
  D.push(side([[-0.55, 1.22], [-0.55, 1.42], [1.12, 1.42], [1.16, 1.25]], 1.5, DARK, 0.04));
  const A = { fz: 1.12, fzt: 0.84, bz: -0.55, bzt: -0.62, y0: 1.42, y1: 2.86, x0: 0.76, x1: 0.68 };
  const post = (x0: number, z0: number, x1: number, z1: number, t = 0.075) => { const a = new THREE.Vector3(x0, A.y0, z0), b = new THREE.Vector3(x1, A.y1, z1), d = b.clone().sub(a), g = new THREE.BoxGeometry(t, d.length(), t).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); D.push(solid(g, 0x181b1e, (x0 + x1) / 2, (A.y0 + A.y1) / 2, (z0 + z1) / 2)); };
  for (const s of [-1, 1]) { post(s * A.x0, A.fz, s * A.x1, A.fzt); post(s * A.x0, A.bz, s * A.x1, A.bzt, 0.1); post(s * A.x0, 0.12, s * A.x1, 0.06, 0.05); }
  const quad = (...v: number[][]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([v[0], v[1], v[2], v[0], v[2], v[3]].flat(), 3)); g.computeVertexNormals(); G.push(g); };
  quad([-A.x0, A.y0, A.fz], [A.x0, A.y0, A.fz], [A.x1, A.y1, A.fzt], [-A.x1, A.y1, A.fzt]); quad([A.x0, 1.9, A.bz], [-A.x0, 1.9, A.bz], [-A.x1, A.y1, A.bzt], [A.x1, A.y1, A.bzt]);
  for (const s of [-1, 1]) quad([s * A.x0, A.y0, A.fz], [s * A.x0, A.y0, A.bz], [s * A.x1, A.y1, A.bzt], [s * A.x1, A.y1, A.fzt]);
  P.push(side([[-0.55, 1.42], [-0.58, 1.9], [-0.5, 1.9], [-0.45, 1.42]], 1.5, PAINT2, 0.02));
  W.push(side([[-0.82, 2.86], [-0.84, 2.98], [-0.7, 3.09], [0.7, 3.1], [1.02, 3.0], [1.08, 2.9], [0.98, 2.85]], 1.62, LIGHT, 0.08));
  P.push(side([[-0.5, 3.09], [-0.4, 3.15], [0.4, 3.15], [0.52, 3.09]], 0.9, PAINT, 0.03));
  for (const s of [-1, 1]) for (const x of [0.32, 0.6]) { L.push(box(0.17, 0.075, 0.03, 0xfdfbe8, s * x, 2.94, 1.075)); L.push(box(0.17, 0.075, 0.03, 0xfdfbe8, s * x, 2.94, -0.845)); }
  if (kind === 1) { W.push(side([[-1.05, 3.06], [-1.12, 3.16], [-0.7, 3.2], [-0.5, 3.1]], 1.3, LIGHT, 0.02)); P.push(side([[-0.8, 2.87], [-0.8, 2.92], [1.07, 2.95], [1.06, 2.9]], 1.66, PAINT, 0.012)); }
  if (kind >= 2) { D.push(box(1.3, 0.1, 0.1, DARK, 0, 3.17, 0.95)); for (let i = 0; i < 6; i++) L.push(box(0.15, 0.08, 0.03, 0xfdfbe8, -0.52 + i * 0.208, 3.17, 1.005)); L.push(rod(0.07, 0.14, AMBER, 0.6, 3.17, -0.45)); }
  L.push(rod(0.07, 0.14, AMBER, -0.6, 3.17, -0.45)); D.push(rod(0.08, 0.04, DARK, -0.6, 3.1, -0.45));
  // Orqa qanotlar g'ildirakni yopib turadi
  for (const s of [-1, 1]) {
    const arc = (r: number, a: number, b: number, n = 10): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [Math.cos(t) * (r + RR - 0.98), RR + Math.sin(t) * (r + RR - 0.98)]; });
    P.push(side([...arc(1.16, 0.32, 2.62), ...arc(1.07, 2.62, 0.32)], 0.6, PAINT, 0.03, s * 1.02)); D.push(side([...arc(1.18, 0.34, 2.6), ...arc(1.1, 2.6, 0.34)], 0.05, DARK, 0.01, s * 1.34));
    P.push(side([[-0.5, 1.4], [-0.75, 1.75], [-0.4, 2.06], [0.25, 2.06], [0.75, 1.7], [0.95, 1.4]], 0.1, PAINT2, 0.03, s * 0.75));
    L.push(box(0.16, 0.1, 0.04, 0xe8301f, s * 1.1, 1.62, -1.02), box(0.1, 0.1, 0.04, AMBER, s * 1.26, 1.62, -1.0));
    // Old qanotlar, ko'zgular
    const f = (r: number, a: number, b: number): [number, number][] => Array.from({ length: 9 }, (_, i) => { const t = a + (b - a) * i / 8; return [2.78 + Math.cos(t) * (r + FR - 0.7), FR + Math.sin(t) * (r + FR - 0.7)]; });
    P.push(side([...f(0.82, 0.75, 2.75), ...f(0.77, 2.75, 0.75)], 0.44, PAINT, 0.015, s * 0.97)); D.push(box(0.35, 0.05, 0.05, DARK, s * 0.62, 1.1, 2.78));
    D.push(rod(0.018, 0.5, DARK, s * 0.98, 2.62, 1.0, 0, Math.PI / 2), box(0.27, 0.44, 0.07, DARK, s * 1.22, 2.42, 1.03)); W.push(box(0.22, 0.38, 0.012, 0xa9d3e6, s * 1.22, 2.42, 0.993));
  }
  // Tutun quvuri kabina ustuni yonida
  D.push(rod(0.055, 1.2, 0x3a4047, -0.86, 2.05, 1.16), rod(0.04, 0.42, STEEL, -0.86, 2.8, 1.16), rod(0.045, 0.14, 0x16181a, -0.86, 3.04, 1.13, 0.5));
  if (kind >= 2) D.push(rod(0.065, 1.35, 0x8e989e, 0.86, 2.1, 1.16), rod(0.05, 0.42, STEEL, 0.86, 2.95, 1.16), rod(0.055, 0.14, 0x16181a, 0.86, 3.19, 1.13, 0.5));
  // Kabina ichi salon.ts da
  // Orqa osma
  D.push(box(0.5, 0.1, 0.35, STEEL, 0, 0.72, -0.98), rod(0.05, 0.3, STEEL, 0, 0.78, -1.12)); for (const s of [-1, 1]) D.push(solid(new THREE.BoxGeometry(0.07, 0.07, 0.75).rotateX(0.12), 0x343a40, s * 0.36, 0.78, -0.95), rod(0.035, 0.6, STEEL, s * 0.36, 1.08, -0.86));
  const gl = mergeGeometries(G);
  return [one(P, paint), one(W, trim), one(D, dull), one(L, lamp), { geo: gl, mat: glass, name: 'oyna' }];
}

/** Haydovchi: kabina ichidan qaralganda yashiriladi */
export function driver(): Model {
  const p = [box(0.42, 0.52, 0.26, 0xf28a2e, 0, 2.08, -0.12), solid(new THREE.IcosahedronGeometry(0.15, 2), 0xe8b48a, 0, 2.5, -0.08), solid(new THREE.CylinderGeometry(0.155, 0.165, 0.1, 14), 0xf4f1e6, 0, 2.6, -0.09), solid(new THREE.CylinderGeometry(0.25, 0.25, 0.02, 16), 0xf4f1e6, 0, 2.56, -0.07)];
  for (const s of [-1, 1]) p.push(solid(new THREE.BoxGeometry(0.1, 0.1, 0.52).rotateX(0.18), 0xf28a2e, s * 0.24, 2.12, 0.28), box(0.15, 0.14, 0.52, 0x34506e, s * 0.12, 1.86, 0.2));
  return [one(p, dull)];
}
