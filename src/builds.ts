// Katta maqsadlar: sotib olinganda xaritada paydo bo'ladigan binolar. Asalarichilik, don ombori, shamol turbinasi, biogaz stansiyasi, qayta ishlash sexi.
import * as THREE from 'three';
import { type UpId } from './config';
import { box, group, joined, model, solid, type Model } from './models';
export type BuildId = 'bees' | 'silo' | 'wind' | 'biogas' | 'sexh';
/** Joyi: x, z, burilishi va to'siq yarim o'lchamlari */
export const SITES: Record<BuildId, { x: number; z: number; a: number; w: number; d: number; /** do'konda ko'rsatilganda kameraning joyi va qaraydigan balandligi */ eye: [number, number, number, number] }> = { bees: { x: -49, z: -17, a: 0, w: 4.4, d: 3.4, eye: [-5, 3.2, 8, 0.7] }, silo: { x: -29, z: -65, a: 0, w: 5.4, d: 3, eye: [13, 6, 13, 4.2] }, wind: { x: -76, z: -12, a: 0, w: 1.2, d: 1.2, eye: [13, 5, 27, 11] }, biogas: { x: -67, z: -98, a: 0, w: 9, d: 5.5, eye: [-9, 8, -18, 1.8] }, sexh: { x: -43, z: -97, a: 0, w: 8.2, d: 5.2, eye: [17, 6.5, 6.5, 1.6] } };
const WHITE = 0xf1f3ef, GREY = 0x9aa1a5, DARK = 0x3a4247, GREEN = 0x3f8f4a, TEAL = 0x1f7f8c, PAD = 0xb4aea2;
const cyl = (r: number, h: number, c: number, x: number, y: number, z: number, n = 28, r2 = r) => solid(new THREE.CylinderGeometry(r2, r, h, n), c, x, y, z);
const pipe = (pts: number[][], r: number, c: number) => solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.1), pts.length * 6, r, 8), c);
const rail = (r: number, y: number, c: number, x: number, z: number): Model => { const o: Model = [solid(new THREE.TorusGeometry(r, 0.03, 5, 40).rotateX(Math.PI / 2), c, x, y + 0.9, z)]; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; o.push(cyl(0.025, 0.9, c, x + Math.cos(a) * r, y + 0.45, z + Math.sin(a) * r, 5)); } return o; };
/** Biogaz: ikki yashil gumbazli idish, gaz yig'gich, kichik elektr xona, quvurlar */
export function biogas(): Model {
  const p: Model = [box(19, 0.16, 12, PAD, 0, 0.08, 0)]; for (const [x, z, r, h] of [[-5.2, 0.6, 3.6, 3], [3, 0.9, 3.2, 2.7]]) {
    p.push(cyl(r, h, 0xd9dccf, x, h / 2 + 0.1, z, 40), cyl(r + 0.06, 0.22, DARK, x, h + 0.08, z, 40), solid(new THREE.SphereGeometry(r, 36, 12, 0, 6.2832, 0, Math.PI / 2).scale(1, 0.62, 1), GREEN, x, h + 0.16, z)); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; p.push(box(0.09, h, 0.09, 0xbfc4b6, x + Math.cos(a) * (r + 0.02), h / 2 + 0.1, z + Math.sin(a) * (r + 0.02))); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, g = new THREE.TorusGeometry(r * 1.004, 0.035, 5, 16, Math.PI / 2).rotateY(-a).scale(1, 0.62, 1); p.push(solid(g, 0x347a3e, x, h + 0.16, z)); } for (let i = 0; i < 9; i++) p.push(box(0.6, 0.04, 0.06, GREY, x, 0.4 + i * 0.33, z + r + 0.16)); for (const s of [-1, 1]) p.push(box(0.05, h + 0.9, 0.05, GREY, x + s * 0.3, h / 2 + 0.5, z + r + 0.16)); }
  p.push(box(3.6, 2.5, 2.5, TEAL, 7.2, 1.33, -3.6), box(3.8, 0.16, 2.7, WHITE, 7.2, 2.66, -3.6), box(0.9, 1.9, 0.05, 0x14565f, 6.4, 1.1, -2.33), box(1.1, 0.8, 0.05, DARK, 8, 1.6, -2.33)); for (let i = 0; i < 5; i++) p.push(box(1.06, 0.05, 0.03, 0x7c878c, 8, 1.3 + i * 0.15, -2.3)); p.push(cyl(0.16, 2, GREY, 8.6, 3.6, -4.2, 14), cyl(0.2, 0.12, DARK, 8.6, 4.62, -4.2, 14));
  p.push(pipe([[-5.2, 5.4, 0.6], [-5.2, 5.75, 0.6], [-1.2, 5.75, 0.7], [3, 5.4, 0.9], [3, 4.9, 0.9]], 0.09, 0xf0b51e), pipe([[5.6, 3.2, -1], [6.4, 3.3, -2], [7, 3.1, -3.2], [7, 2.7, -3.4]], 0.09, 0xf0b51e), box(3.2, 0.9, 2.6, 0x8d877c, -4.6, 0.5, -4.4), box(2.9, 0.1, 2.3, 0x4a3018, -4.6, 0.96, -4.4), cyl(0.7, 0.35, 0xc9ccc6, 0.4, 0.3, -4.2, 20), box(0.4, 0.5, 0.4, 0xe8811a, 0.4, 0.7, -4.2)); return p;
}
/** Qayta ishlash sexi: oq-yashil bino, yuk tushirish joyi, quyosh panelli tom, yonida yashiklar */
export function works(): Model {
  const p: Model = [box(18, 0.16, 12.4, PAD, 0, 0.08, 0.2), box(14, 4.2, 8, WHITE, 0, 2.25, -1), box(14.1, 1.05, 8.1, GREEN, 0, 0.7, -1), box(14.6, 0.2, 8.6, 0x59646a, 0, 4.44, -1), box(14.7, 0.34, 0.2, GREEN, 0, 4.4, 3.3)];
  for (let i = 0; i < 28; i++) p.push(box(0.05, 3.1, 0.04, 0xdfe3dd, -6.8 + i * 0.5, 2.7, 3.02)); for (const x of [-4.4, 0]) { p.push(box(2.9, 2.9, 0.08, 0xd5dade, x, 1.72, 3.06)); for (let i = 0; i < 8; i++) p.push(box(2.8, 0.03, 0.03, GREY, x, 0.5 + i * 0.35, 3.12)); p.push(box(3.3, 0.14, 1.5, GREEN, x, 3.5, 3.7), box(3, 0.5, 0.5, 0x6f777b, x, 0.35, 3.4)); } p.push(box(1.1, 2.2, 0.06, TEAL, 3.6, 1.36, 3.06), box(2, 1.1, 0.06, 0x35505c, 5.4, 2.2, 3.06), box(0.05, 1.1, 0.08, WHITE, 5.4, 2.2, 3.08));
  for (let i = 0; i < 6; i++) for (const s of [0, 1]) { const g = box(1.9, 0.06, 1.5, 0x1c3a66); g.geo.rotateX(0.32).translate(-5.4 + i * 2.15, 4.95, -3.1 + s * 2.4); p.push(g); for (const u of [-0.47, 0, 0.47]) { const l = box(0.025, 0.07, 1.46, 0x9fb4c8); l.geo.rotateX(0.32).translate(-5.4 + i * 2.15 + u, 4.955, -3.1 + s * 2.4); p.push(l); } }
  p.push(cyl(0.34, 3.2, 0xc7ccd0, 6, 5.6, -3.6, 20), cyl(0.4, 0.16, DARK, 6, 7.2, -3.6, 20), cyl(1.1, 3.4, 0xd3d8da, 8.1, 1.8, -2.6, 28), solid(new THREE.ConeGeometry(1.1, 0.6, 28), 0xb9c0c4, 8.1, 3.8, -2.6), cyl(1.1, 3.4, 0xd3d8da, 8.1, 1.8, -0.1, 28), solid(new THREE.ConeGeometry(1.1, 0.6, 28), 0xb9c0c4, 8.1, 3.8, -0.1));
  const crate = (x: number, y: number, z: number, c: number): Model => { const o: Model = [box(0.9, 0.05, 0.62, 0xb98a4e, x, y + 0.03, z)]; for (const s of [-1, 1]) o.push(box(0.9, 0.36, 0.04, 0xc99a5a, x, y + 0.2, z + s * 0.3), box(0.04, 0.36, 0.6, 0xb98a4e, x + s * 0.43, y + 0.2, z)); for (let i = 0; i < 8; i++) o.push(solid(new THREE.IcosahedronGeometry(0.12, 1), c, x - 0.3 + (i % 4) * 0.2, y + 0.35, z - 0.13 + Math.floor(i / 4) * 0.26)); return o; }; [[-7.6, 4.4, 0xe8402f], [-7.6, 5.2, 0xff8a2a], [-6.6, 4.8, 0xe8402f], [3, 4.6, 0xff8a2a], [3.9, 4.9, 0x7fc25a]].forEach(([x, z, c], i) => { p.push(...crate(x, 0.16, z, c)); if (i % 2 === 0) p.push(...crate(x, 0.56, z, [0xf2c53d, 0xe8402f, 0xd98a4a][i / 2])); }); return p;
}
/** Shamol turbinasi: ustuni va boshi, parraklari alohida aylanadi */
const mast = (): Model => { const H = 21, p: Model = [box(3, 0.4, 3, PAD, 0, 0.2, 0), cyl(0.62, H, WHITE, 0, H / 2 + 0.3, 0, 26, 0.36), box(0.7, 1.7, 0.06, 0xc9cfcc, 0, 1.3, 0.62), box(1.05, 1.05, 2.7, WHITE, 0, H + 0.7, -0.2), box(0.6, 0.7, 0.3, GREEN, 0, H + 0.7, -1.66), cyl(0.05, 0.5, 0xe23d2c, 0, H + 1.45, -1, 8), ...rail(0.75, 0.42, GREY, 0, 0)]; return p; };
const blades = (): Model => { const p: Model = [solid(new THREE.SphereGeometry(0.55, 20, 12).scale(1, 1, 1.25), WHITE)]; for (let i = 0; i < 3; i++) { const s = new THREE.Shape([new THREE.Vector2(-0.16, 0.3), new THREE.Vector2(0.2, 0.3), new THREE.Vector2(0.52, 1.7), new THREE.Vector2(0.3, 4.5), new THREE.Vector2(0.06, 7.7), new THREE.Vector2(-0.06, 7.7), new THREE.Vector2(-0.16, 3)]), g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }).rotateY(0.28).rotateZ(i * 2.0944); p.push(solid(g, WHITE)); const t = new THREE.BoxGeometry(0.34, 0.5, 0.17).translate(0.05, 7.1, 0.05).rotateY(0.28).rotateZ(i * 2.0944); p.push(solid(t, 0xe23d2c)); } return p; };
export function buildModel(id: BuildId): THREE.Object3D {
  if (id === 'bees') return group(model('apiary_beehives')); if (id === 'silo') return group(model('grain_silos_pair')); if (id === 'biogas') return group(joined(biogas())); if (id === 'sexh') return group(joined(works()));
  const g = new THREE.Group(), r = group(joined(blades())); r.position.set(0, 21.7, 1.5); r.name = 'parrak'; g.add(group(joined(mast())), r); return g;
}
export class Builds {
  private shown: Partial<Record<BuildId, THREE.Object3D>> = {}; private solid = new Set<BuildId>(); private spin: THREE.Object3D | null = null;
  constructor(private scene: THREE.Scene, private wall: (x: number, z: number, w: number, d: number) => unknown, private y: (x: number, z: number) => number) {}
  private place(id: BuildId) { const s = SITES[id], o = buildModel(id), rotor = o.getObjectByName('parrak'); o.position.set(s.x, this.y(s.x, s.z), s.z); o.rotation.y = s.a; this.scene.add(o); if (rotor) this.spin = rotor; o.updateMatrixWorld(true); o.traverse(q => { if (!q.getObjectByName('parrak')) q.matrixAutoUpdate = false; }); return o; }
  /** Sotib olingani joyiga qo'yiladi va to'siq bo'ladi */
  show(up: UpId[]) { for (const id of Object.keys(SITES) as BuildId[]) { if (!up.includes(id) || this.solid.has(id)) continue; const s = SITES[id], o = this.shown[id] ??= this.place(id); o.visible = true; this.solid.add(id); this.wall(s.x, s.z, s.w, s.d); } }
  /** Do'konda ko'rish uchun vaqtincha qo'yiladi, boshqa narsa tanlansa olib tashlanadi */
  private peeked: BuildId | null = null; peek(id: BuildId | null, up: UpId[]) {
    if (id === this.peeked) return; const was = this.peeked; this.peeked = id; if (was && !up.includes(was) && this.shown[was]) this.shown[was]!.visible = false; if (!id || up.includes(id)) return;
    const o = this.shown[id] ??= this.place(id); o.visible = true;
  }
  step(dt: number, wind: number) { if (this.spin) this.spin.rotation.z -= dt * (0.5 + wind * 0.16); }
}
