// Harakatlanadigan narsalar: traktor va aravalarning ko'rinishi, presslar, dalalar, chang va tutun.
import * as THREE from 'three';
import { CROPS, FIELDS, RULES, type CropId, type ToolId } from './config';
import { cellPos, ch, cw, type Farm } from './farm';
import { APPLES, crate, yardSign, type Plant } from './plants';
import { box, cut, group, joined, model, solid, type Model } from './models';
import { Vehicle, type Rig } from './physics';
import { WHEELS, driver, steeringWheel, tractorBody, wheel } from './tractorModel';
import { SHELTER, appleTree, groundY, rideY, rng } from './world';

/** Har bir arava: og'irligi, o'qigacha masofa, ish paytidagi qarshilik, to'qnashuv nuqtalari */
export const RIGS: Record<ToolId, Rig> = {
  harrow: { mass: 1500, axle: 2.6, drag: 17000, body: [{ x: 0, z: -3, r: 1.5 }, { x: -2.4, z: -3, r: 0.8 }, { x: 2.4, z: -3, r: 0.8 }] },
  planter: { mass: 1800, axle: 4.1, drag: 9000, body: [{ x: 0, z: -3, r: 1.2 }, { x: -2, z: -3.4, r: 0.9 }, { x: 2, z: -3.4, r: 0.9 }] },
  baler: { mass: 2800, axle: 2.9, drag: 8000, body: [{ x: 0, z: -2.9, r: 1.55 }, { x: -2.7, z: -1.5, r: 0.6 }, { x: 2.7, z: -1.5, r: 0.6 }] },
  digger: { mass: 2200, axle: 3.6, drag: 11000, body: [{ x: 0, z: -3.2, r: 1.5 }, { x: -2.5, z: -2, r: 0.8 }, { x: 2.5, z: -2, r: 0.8 }] },
  cart: { mass: 1300, axle: 5.2, drag: 0, body: [{ x: 0, z: -2.6, r: 1.3 }, { x: 0, z: -5.2, r: 1.3 }, { x: 0, z: -7.8, r: 1.3 }] },
};
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- Traktor ---------- */
export class Tractor {
  root = new THREE.Group();
  phys = new Vehicle(); man: THREE.Group; helm = new THREE.Group(); screen: THREE.Mesh; private lift = 1; private tip = 0; private tilt = 0;
  private wheels: { o: THREE.Object3D; r: number; front: boolean; right: boolean }[] = [];
  tools = {} as Record<ToolId, { pivot: THREE.Group; axle: number; }>;
  cartLoad: Goods; jack = 0; turned = 0;

  constructor(scene: THREE.Scene, goods: GoodsModel) {
    const F: [ToolId, string, number, number][] = [['planter', 'tractor_with_planter', 2.9, 4.1], ['harrow', 'tractor_with_disc_harrow', 6.3, 2.6], ['baler', 'tractor_with_round_baler', 6.8, 2.9]];
    const rear = -1.2;
    this.root.add(group(tractorBody())); this.man = group(driver()); this.root.add(this.man);
    const column = new THREE.Group(); column.position.set(0, 2.08, 0.56); column.rotation.x = 0.72 - Math.PI; column.rotation.y = 0; this.helm.add(group(steeringWheel(), false)); column.add(this.helm); this.root.add(column);
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.19).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0x223322 })); this.screen.position.set(-0.42, 2.34, 0.483); this.root.add(this.screen);
    for (const s of [-1, 1]) for (const front of [true, false]) {
      const w = front ? WHEELS.front : WHEELS.rear, hub = new THREE.Group();
      hub.position.set(s * w.x, w.R, w.z); hub.add(group(wheel(w.R, w.W, w.lugs, s))); this.root.add(hub); this.wheels.push({ o: hub, r: w.R, front, right: s < 0 });
    }
    for (const [id, name, front, axle] of F) {
      const hitch = front - 4.1;
      const part = cut(model(name), (_x, _y, z, m) => z <= hitch && !(id === 'baler' && (m === 'lona' || z < front - 9.1)), -hitch);
      const pivot = new THREE.Group(); pivot.position.z = rear; const g = group(part); g.scale.x = id === 'harrow' ? 1.8 : id === 'planter' ? 1.95 : 1.1; pivot.add(g);
      if (id === 'baler') { // keng yig'gich
        const p: Model = [box(6.6, 0.16, 0.16, 0xc93a2b, 0, 0.75, -1.5), solid(new THREE.CylinderGeometry(0.22, 0.22, 6.4, 10).rotateZ(Math.PI / 2), 0x3a4047, 0, 0.36, -1.35)];
        for (let x = -3.1; x <= 3.1; x += 0.31) p.push(box(0.04, 0.5, 0.05, 0xf2c33c, x, 0.32, -1.1 - (Math.round(x * 10) % 2 ? 0.12 : 0)));
        for (const x of [-3.3, 3.3]) p.push(box(0.08, 0.7, 0.8, 0xc93a2b, x, 0.5, -1.4));
        pivot.add(group(joined(p)));
      }
      this.tools[id] = { pivot, axle };
    }
    { const pivot = new THREE.Group(); pivot.position.z = rear; pivot.add(group(joined(diggerModel()))); this.tools.digger = { pivot, axle: 3.6 }; }
    // Arava: press va yashik tashish uchun ochiq platforma
    const cart: Model = [box(2.7, 0.18, 7.2, 0xa4683a, 0, 1.05, -5.2), box(0.16, 0.16, 2, 0x4d5862, 0, 0.75, -0.9), box(0.2, 0.25, 7, 0x4d5862, 0.7, 0.85, -5.2), box(0.2, 0.25, 7, 0x4d5862, -0.7, 0.85, -5.2)];
    for (const z of [-1.7, -8.7]) { for (const x of [-1.25, 0, 1.25]) cart.push(box(0.12, 1.5, 0.12, 0x7a5533, x, 1.8, z)); cart.push(box(2.7, 0.14, 0.1, 0xc98e4e, 0, 2.4, z), box(2.7, 0.14, 0.1, 0xc98e4e, 0, 1.8, z)); }
    for (const x of [-1.2, 1.2]) for (const z of [-3.2, -7.2]) { cart.push(solid(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 14).rotateZ(Math.PI / 2), 0x25282b, x, 0.5, z), solid(new THREE.CylinderGeometry(0.24, 0.24, 0.38, 10).rotateZ(Math.PI / 2), 0xe2b53a, x, 0.5, z)); }
    const pivot = new THREE.Group(); pivot.position.z = rear; pivot.add(group(joined(cart)));
    this.cartLoad = new Goods(pivot, goods, RULES.cartLoad);
    this.tools.cart = { pivot, axle: 5.2 };
    for (const t of Object.values(this.tools)) this.root.add(t.pivot);
    scene.add(this.root);
  }
  select(id: ToolId, fm: Farm) { for (const [k, t] of Object.entries(this.tools)) t.pivot.visible = k === id; this.phys.trail = fm.a; this.lift = 1; }
  rig(fm: Farm): Rig { const r = RIGS[fm.tool]; return fm.tool === 'cart' ? { ...r, mass: r.mass + fm.cart.length * 280 } : r; }
  toolPos(fm: Farm) { return this.phys.axle(fm, RIGS[fm.tool]); }

  /** Fizika holatini ekranga ko'chiradi. down — vosita yerga tushirilganmi */
  pose(fm: Farm, dt: number, down: boolean) {
    const p = this.phys, r = this.root;
    r.position.set(fm.x, p.y + this.jack, fm.z); r.rotation.set(-p.pitch, fm.a, p.roll, 'YXZ'); r.updateMatrixWorld();
    // Har bir g'ildirak o'z ostidagi yerga tegib turadi, gavda esa prujinada
    this.wheels.forEach(w => {
      const k = w.front ? (w.right ? 1 : 0) : w.right ? 3 : 2, q = w.front ? WHEELS.front : WHEELS.rear;
      V.set((w.right ? -1 : 1) * q.x, 0, q.z).applyMatrix4(r.matrixWorld); const gap = p.wheels[k] - V.y; w.o.position.y = q.R + Math.max(-0.24, Math.min(0.24, gap));
      w.o.children[0].rotation.x += (p.v / w.r + (w.front ? 0.6 : 1) * p.spin * 9 * Math.sign(p.gas)) * dt;
      if (w.front) { const t = Math.tan(p.steer); w.o.rotation.y = -Math.atan(t / (1 + (w.right ? -1 : 1) * 0.34 * t)); }
    });
    this.helm.rotation.z = -this.turned;
    // Arava yer relyefiga moslashadi, borona va seyalka ishlamaganda ko'tariladi
    const g = RIGS[fm.tool], t = this.tools[fm.tool].pivot, [ax, az] = this.toolPos(fm), S = Math.sin(p.trail), C = Math.cos(p.trail);
    this.lift += ((down || fm.tool === 'cart' || fm.tool === 'baler' ? 0 : 1) - this.lift) * Math.min(1, dt * 4);
    const hy = V.set(0, 0, -1.2).applyMatrix4(r.matrixWorld).y, wide = 1.2, l = rideY(ax + C * wide, az - S * wide), q = rideY(ax - C * wide, az + S * wide), ay = (l + q) / 2 + this.lift * (fm.tool === 'harrow' ? 0.42 : 0.24);
    this.tip += (Math.atan2(ay - hy, g.axle) - this.tip) * Math.min(1, dt * 9); this.tilt += (Math.atan2(l - q, wide * 2) - this.tilt) * Math.min(1, dt * 9);
    t.rotation.set(this.tip + p.pitch, wrap(p.trail - fm.a), this.tilt - p.roll, 'YXZ');
  }
  showLoad(list: CropId[]) { this.cartLoad.fill(list, i => [(i % 2 ? 0.68 : -0.68), 1.15, -2.7 - Math.floor(i / 2) * 1.65, Math.PI / 2]); }
}

/* ---------- Presslar ---------- */
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const TINT = Object.fromEntries(Object.entries(CROPS).map(([k, c]) => [k, new THREE.Color(c.tint)])) as Record<CropId, THREE.Color>;
export interface GoodsModel { bale: Model; wood: Model; heap: Model }
export const goodsModel = (): GoodsModel => ({ bale: baleModel(), ...crate() });
/** Press va yashiklar to'plami: at(i) → [x, pastki y, z, burilish, dumalash] */
export class Goods {
  private bale: THREE.InstancedMesh[]; private wood: THREE.InstancedMesh[]; private heap: THREE.InstancedMesh[];
  constructor(root: THREE.Object3D, m: GoodsModel, private max: number) {
    const mk = (parts: Model, tint: boolean) => parts.map(p => { const o = new THREE.InstancedMesh(p.geo, (p.mat as THREE.Material).clone(), max); if (tint) o.setColorAt(0, TINT.beda); o.count = 0; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; root.add(o); return o; });
    this.bale = mk(m.bale, true); this.wood = mk(m.wood, false); this.heap = mk(m.heap, true);
  }
  fill(list: CropId[], at: (i: number) => [number, number, number, number, number?]) {
    let a = 0, b = 0;
    list.slice(0, this.max).forEach((c, i) => {
      const [x, y, z, r, t = 0] = at(i), round = CROPS[c].by === 'baler'; M.compose(V.set(x, y + (round ? 0.75 : 0), z), Q.setFromEuler(E.set(round ? t : 0, r, 0, 'YXZ')), ONE);
      for (const o of round ? this.bale : [...this.wood, ...this.heap]) { o.setMatrixAt(round ? a : b, M); if (o.instanceColor) o.setColorAt(round ? a : b, TINT[c]); }
      if (round) a++; else b++;
    });
    for (const [set, n] of [[this.bale, a], [this.wood, b], [this.heap, b]] as [THREE.InstancedMesh[], number][]) for (const o of set) { o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  }
}
/** Yig'gich: tishlari hosilni ko'taradi, lenta yashikka tashlaydi */
function diggerModel(): Model {
  const R = 0xd9472b, Y = 0xf0b51e, D = 0x2b3035, p: Model = [box(0.18, 0.18, 2.2, D, 0, 0.75, -1), box(6.6, 0.2, 0.24, R, 0, 0.72, -1.7), box(6.6, 0.12, 0.14, D, 0, 0.42, -1.45)];
  for (let x = -3.1; x <= 3.1; x += 0.31) { const t = box(0.07, 0.04, 0.75, 0xaab4bb); t.geo.rotateX(-0.42).translate(x, 0.2, -1.25); p.push(t, box(0.05, 0.4, 0.05, D, x, 0.52, -1.55)); }
  for (const s of [-1, 1]) { p.push(box(0.08, 0.6, 1, R, s * 3.32, 0.45, -1.6), box(0.1, 0.5, 3, R, s * 0.95, 1.05, -3)); const b = box(2.3, 0.08, 0.6, D); b.geo.rotateZ(s * 0.16).translate(s * 2.05, 0.6, -1.95); p.push(b); for (const z of [-3.6]) { p.push(solid(new THREE.CylinderGeometry(0.52, 0.52, 0.36, 18).rotateZ(Math.PI / 2), 0x1d2023, s * 1.4, 0.52, z), solid(new THREE.CylinderGeometry(0.26, 0.26, 0.4, 12).rotateZ(Math.PI / 2), 0xf3eee0, s * 1.4, 0.52, z)); } }
  const belt = box(1.8, 0.1, 3.1, D); belt.geo.rotateX(0.42).translate(0, 1.25, -3.1); p.push(belt); for (let i = 0; i < 9; i++) { const k = box(1.75, 0.09, 0.06, Y); k.geo.rotateX(0.42).translate(0, 0.78 + i * 0.135, -1.9 - i * 0.305); p.push(k); }
  p.push(box(2.2, 0.14, 1.3, R, 0, 0.72, -3.6), box(2, 0.9, 0.12, R, 0, 1.75, -4.65), box(1.5, 0.08, 1.5, D, 0, 0.32, -5.1), box(0.1, 1.2, 0.1, D, 0.95, 1, -4.6), box(0.1, 1.2, 0.1, D, -0.95, 1, -4.6), box(0.7, 0.5, 0.6, Y, 0, 1.15, -1.35)); return p;
}
/** Press modeli: markazi (0, 0, 0), o'qi x bo'ylab */
export function baleModel(): Model {
  const m = cut(model('tractor_with_round_baler'), (_x, _y, z, mat) => z < 6.8 - 9.1 && (mat === 'lona' || mat === 'liso'));
  for (const p of m) { p.geo.translate(0, -0.75, 3); const c = p.geo.attributes.color.array as Float32Array; if (p.name === 'lona') c.fill(0.92); }
  return m;
}
/** G'aramxonada mahsulotlar piramida bo'lib teriladi */
export const storeSlot = (i: number): [number, number, number, number] => {
  const back = i % 2, k = Math.floor(i / 2), [row, col] = k < 9 ? [0, k] : [1, k - 9];
  return [SHELTER.x - 6.4 + col * 1.6 + row * 0.8, 0.12 + row * 1.36, SHELTER.z + (back ? -1.7 : 1.2), Math.PI / 2];
};

/* ---------- Dalalar ---------- */
const LOOKS: Record<number, [string, string, string]> = { 0: ['#c9ad62', '#b8994c', '#dcc47e'], 1: ['#74482a', '#5d3820', '#8c5a37'], 2: ['#7d5030', '#67401f', '#94643c'], 3: ['#6f7a3c', '#5f6b33', '#7f8b45'], 4: ['#7ba04a', '#6b913f', '#8cb058'], 9: ['#97a255', '#8b964b', '#a7b063'] };
const YOUNG = new THREE.Color(0xb9d98a), RIPE = new THREE.Color(0xffffff), GREEN = new THREE.Color(0x86c24e);
export class FieldView {
  private tex: THREE.CanvasTexture; private ctx: CanvasRenderingContext2D; private seen: number[] = []; private plants = new Map<CropId, THREE.InstancedMesh>(); private apples?: THREE.InstancedMesh; sign = new THREE.Group();
  constructor(scene: THREE.Scene, private k: number, kit: Record<Exclude<CropId, 'olma'>, Plant>) {
    const d = FIELDS[k], cv = document.createElement('canvas'); cv.width = d.w * 10; cv.height = d.h * 10; this.ctx = cv.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: this.tex, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    p.position.set(d.x + d.w / 2, 0.06, d.z + d.h / 2); p.receiveShadow = true; scene.add(p);
    const n = Math.round(d.w * d.h / cw(k) / ch(k));
    if (d.crop === 'olma') { const o = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.15, 1), new THREE.MeshPhongMaterial({ specular: 0x666666, shininess: 40 }), n * APPLES.length); o.setColorAt(0, new THREE.Color()); o.frustumCulled = false; o.castShadow = true; scene.add(o); this.apples = o; }
    else for (const c of d.crop ? [d.crop as Exclude<CropId, 'olma'>] : (['beda', 'bugdoy'] as const)) { const o = new THREE.InstancedMesh(kit[c].geo, kit[c].mat, n); o.setColorAt(0, new THREE.Color()); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; scene.add(o); this.plants.set(c, o); }
    if (d.crop) { // tomorqa: yog'och hoshiya va rasmli belgi
      const e: Model = []; for (const s of [-1, 1]) { e.push(box(d.w + 0.4, 0.2, 0.18, 0x9a6a3c, 0, 0.1, s * (d.h / 2 + 0.1)), box(0.18, 0.2, d.h, 0x9a6a3c, s * (d.w / 2 + 0.1), 0.1, 0)); } const g = group(joined(e)); g.position.set(d.x + d.w / 2, 0, d.z + d.h / 2); scene.add(g);
      const b = yardSign(d.crop), left = d.x < -100; b.position.set(left ? d.x + d.w + 1.1 : d.x - 1.1, 0, d.z - 1.2); b.rotation.y = left ? 0.5 : -0.5; scene.add(b); this.sign.visible = false;
    } else { this.sign.add(group(model('farm_sign'))); this.sign.position.set(d.x + d.w / 2, 0, d.z < 0 ? d.z + d.h + 1.6 : d.z - 1.6); this.sign.rotation.y = d.z < 0 ? 0 : Math.PI; scene.add(this.sign); }
  }
  ground(fm: Farm) {
    const f = fm.fields[this.k], c = this.ctx, W = cw(this.k) * 10, Hh = ch(this.k) * 10; let dirty = false;
    for (let i = 0; i < f.s.length; i++) {
      const t = !f.own ? 9 : f.c[i] === 'olma' ? 4 : f.s[i] === 2 ? (f.c[i] === 'beda' ? 3 : 2) : f.s[i];
      if (this.seen[i] === t) continue;
      this.seen[i] = t; dirty = true;
      const x = i % f.cols * W, y = Math.floor(i / f.cols) * Hh, r = rng(i * 91 + 7), [base, lo, hi] = LOOKS[t]; c.fillStyle = base; c.fillRect(x, y, W, Hh);
      if (t !== 4) for (let q = 0; q < Hh / 5; q++) { c.fillStyle = lo; c.fillRect(x, y + q * 5, W, 2); }
      for (let q = 0; q < W * Hh / 28; q++) { c.fillStyle = q % 2 ? lo : hi; c.fillRect(x + r() * (W - 2), y + r() * (Hh - 2), 2 + r() * 2, 1.5); }
    }
    if (dirty) this.tex.needsUpdate = true;
    if (!FIELDS[this.k].crop) this.sign.visible = !f.own;
  }
  crops(fm: Farm) {
    const f = fm.fields[this.k], col = new THREE.Color(), n = new Map<CropId, number>(), S = new THREE.Vector3();
    if (this.apples) {
      const o = this.apples; let j = 0; f.g.forEach((g, i) => { const [x, z] = appleTree(this.k, i), y = groundY(x, z), k = Math.max(0, (g - 0.3) / 0.7); APPLES.forEach(([a, b, c], q) => { S.setScalar(k * (0.8 + (q % 5) * 0.09)); o.setMatrixAt(j, M.compose(V.set(x + a, y + b * 1.12, z + c), Q.identity(), S)); o.setColorAt(j, col.set(0x9cc23c).lerp(TINT.olma, Math.max(0, k * 1.6 - 0.6))); j++; }); });
      o.count = j; o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; return;
    }
    for (let i = 0; i < f.s.length; i++) {
      if (f.s[i] !== 2) continue;
      const c = f.c[i], g = f.g[i], [x, z] = cellPos(this.k, i), o = this.plants.get(c); if (!o) continue;
      const j = n.get(c) ?? 0; n.set(c, j + 1);
      const v = 0.92 + (i * 37 % 17) / 100; o.setMatrixAt(j, M.compose(V.set(x, 0.06, z), Q.setFromAxisAngle(UP, i % 2 ? Math.PI : 0), S.set(1, (0.14 + g * 0.86) * v, 1)));
      o.setColorAt(j, c === 'bugdoy' ? col.copy(GREEN).lerp(RIPE, Math.max(0, g * 1.7 - 0.7)).multiplyScalar(v) : col.copy(YOUNG).lerp(RIPE, g).multiplyScalar(v));
    }
    for (const [c, o] of this.plants) { o.count = n.get(c) ?? 0; o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; }
  }
}

/* ---------- Axlat ---------- */
export function litterModel(): Model {
  const p: Model = [];
  p.push(solid(new THREE.IcosahedronGeometry(0.5, 1).scale(1, 0.85, 1), 0x2f3439, 0, 0.4, 0), solid(new THREE.ConeGeometry(0.16, 0.3, 6), 0x2f3439, 0, 0.92, 0));
  p.push(solid(new THREE.IcosahedronGeometry(0.38, 1).scale(1, 0.8, 1), 0x3d6fb0, 0.75, 0.3, 0.25));
  const bottle = (x: number, z: number, c: number, r: number) => { const g = new THREE.CylinderGeometry(0.09, 0.09, 0.42, 7).rotateZ(Math.PI / 2).rotateY(r); p.push(solid(g, c, x, 0.1, z)); };
  bottle(-0.7, 0.4, 0x8fe0f2, 0.4); bottle(0.2, 0.85, 0x58c26c, 1.6); bottle(-0.5, -0.65, 0xf26b4a, 2.4); p.push(box(0.45, 0.03, 0.35, 0xf4f1e6, 0.65, 0.04, -0.55), box(0.3, 0.26, 0.3, 0xe0b04a, -0.95, 0.13, -0.15));
  return joined(p);
}

/* ---------- Chang va tutun ---------- */
export class Dust {
  private n = 150; private i = 0; private p = new Float32Array(this.n * 3); private c = new Float32Array(this.n * 3); private a = new Float32Array(this.n * 2); private vel = new Float32Array(this.n * 4); private geo = new THREE.BufferGeometry();
  constructor(scene: THREE.Scene) {
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); this.geo.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); this.geo.setAttribute('look', new THREE.BufferAttribute(this.a, 2));
    const o = new THREE.Points(this.geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 400 } },
      vertexShader: 'attribute vec2 look; attribute vec3 color; varying vec3 vC; varying float vA; uniform float h; void main(){ vC = color; vA = look.x; vec4 m = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * m; gl_PointSize = min(220., look.y * h / max(.6, -m.z)); }',
      fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = vA * smoothstep(1., .1, d); if (a < .01) discard; gl_FragColor = vec4(vC, a);\n#include <colorspace_fragment>\n}' }));
    o.frustumCulled = false; scene.add(o); this.mat = o.material as THREE.ShaderMaterial;
  }
  mat: THREE.ShaderMaterial;
  puff(x: number, y: number, z: number, color: THREE.Color, size: number, up: number, life: number, alpha: number) {
    const i = this.i = (this.i + 1) % this.n, r = () => Math.random() - 0.5;
    this.p.set([x + r() * 0.4, y, z + r() * 0.4], i * 3); this.c.set([color.r, color.g, color.b], i * 3); this.a.set([alpha, size], i * 2); this.vel.set([r() * 0.9 + 0.3, up, r() * 0.9, alpha / life], i * 4);
  }
  step(dt: number) {
    for (let i = 0; i < this.n; i++) { if (this.a[i * 2] <= 0) continue; for (let k = 0; k < 3; k++) this.p[i * 3 + k] += this.vel[i * 4 + k] * dt; this.vel[i * 4 + 1] *= 1 - dt * 0.8; this.a[i * 2] = Math.max(0, this.a[i * 2] - this.vel[i * 4 + 3] * dt); this.a[i * 2 + 1] += dt * 1.1; }
    for (const k of ['position', 'color', 'look']) this.geo.attributes[k].needsUpdate = true;
  }
}
