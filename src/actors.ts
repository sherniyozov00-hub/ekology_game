// Harakatlanadigan narsalar: traktor va aravalarning ko'rinishi, presslar, dalalar, chang va tutun.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BIG_CART, CROPS, FIELDS, TRACTORS, type CropId, type ToolId } from './config';
import { cellPos, ch, cw, isBig, type Farm } from './farm';
import { APPLES, crate, fence, yardCorner, type Kit } from './plants';
import { box, cut, group, joined, model, solid, type Model } from './models';
import { BALE_R, Vehicle, type Rig } from './physics';
import { KLASS, SEAT, Track, WHEELS, driver, klass, klassLabels, steeringWheel, tractorBody, wheel } from './tractorModel';
import { SHELTER, addWall, appleTree, groundY, rideY, rng } from './world';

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
  private bodies: { root: THREE.Group; wheels: { o: THREE.Object3D; r: number; front: boolean; right: boolean; track?: Track }[] }[] = []; kind = 0;
  /** v — oddiy va katta turi; wing — yo'lda yig'iladigan qanoti */
  tools = {} as Record<ToolId, { pivot: THREE.Group; axle: number; v: [THREE.Group, THREE.Group]; wing?: THREE.Object3D }>;
  /** seat — kabinasi baland traktorda o'rindiq, rul va ko'z shuncha yuqori va oldinda */
  seat = 0; private column = new THREE.Group(); cartLoad: Goods; jack = 0; turned = 0;

  constructor(scene: THREE.Scene, goods: GoodsModel) {
    const F: [ToolId, string, number, number][] = [['planter', 'tractor_with_planter', 2.9, 4.1], ['harrow', 'tractor_with_disc_harrow', 6.3, 2.6], ['baler', 'tractor_with_round_baler', 6.8, 2.9]];
    this.man = group(driver()); this.root.add(this.man);
    const column = this.column; column.position.set(0, 2.08, 0.56); column.rotation.x = 0.72 - Math.PI; column.rotation.y = 0; this.helm.add(group(steeringWheel(), false)); column.add(this.helm); this.root.add(column);
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.19).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0x223322 })); this.screen.position.set(-0.42, 2.34, 0.483); this.root.add(this.screen);
    this.body(0);
    for (const [id, name, front, axle] of F) {
      const hitch = front - 4.1;
      const part = cut(model(name), (_x, _y, z, m) => z <= hitch && !(id === 'baler' && (m === 'lona' || z < front - 9.1)), -hitch);
      const sx = id === 'harrow' ? 1.8 : id === 'planter' ? 1.95 : 1.1, mk = (big: boolean) => {
        const v = new THREE.Group(), g = group(part), wing = new THREE.Group(); g.scale.x = sx; v.add(wing); wing.add(g); if (id !== 'baler') { if (big) { g.scale.x = sx * 1.43; wing.add(group(joined(frameModel(id === 'harrow' ? -1.6 : -2.2)))); } return { v, wing }; }
        const W = big ? 9.4 : 6.6, p: Model = [box(W, 0.16, 0.16, 0xc93a2b, 0, 0.75, -1.5), solid(new THREE.CylinderGeometry(0.22, 0.22, W - 0.2, 10).rotateZ(Math.PI / 2), 0x3a4047, 0, 0.36, -1.35)]; // keng yig'gich
        for (let x = -W / 2 + 0.2; x <= W / 2 - 0.2; x += 0.31) p.push(box(0.04, 0.5, 0.05, 0xf2c33c, x, 0.32, -1.1 - (Math.round(x * 10) % 2 ? 0.12 : 0)));
        for (const x of [-W / 2, W / 2]) p.push(box(0.08, 0.7, 0.8, 0xc93a2b, x, 0.5, -1.4)); wing.remove(g); v.add(g); wing.add(group(joined(p)));
        if (big) { g.scale.set(sx * 1.2, 1.14, 1.08); v.add(group(joined([box(2.5, 0.12, 0.12, 0xf2c33c, 0, 2.35, -3), box(0.12, 0.12, 2.4, 0xf2c33c, 1.2, 2.35, -3.3), box(0.12, 0.12, 2.4, 0xf2c33c, -1.2, 2.35, -3.3), solid(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 12), 0xff9a1f, 0.9, 2.5, -3)]))); }
        return { v, wing };
      };
      this.add(id, axle, mk(false).v, mk(true));
    }
    { const m = group(joined(diggerModel())), v = new THREE.Group(), wing = new THREE.Group(); wing.add(group(joined([...diggerModel(1.43), ...frameModel(-1.9)]))); v.add(wing); this.add('digger', 3.6, m, { v, wing }); }
    // Arava: press va yashik tashish uchun ochiq platforma
    const cart: Model = [box(2.7, 0.18, 7.2, 0xa4683a, 0, 1.05, -5.2), box(0.16, 0.16, 2, 0x4d5862, 0, 0.75, -0.9), box(0.2, 0.25, 7, 0x4d5862, 0.7, 0.85, -5.2), box(0.2, 0.25, 7, 0x4d5862, -0.7, 0.85, -5.2)];
    for (const z of [-1.7, -8.7]) { for (const x of [-1.25, 0, 1.25]) cart.push(box(0.12, 1.5, 0.12, 0x7a5533, x, 1.8, z)); cart.push(box(2.7, 0.14, 0.1, 0xc98e4e, 0, 2.4, z), box(2.7, 0.14, 0.1, 0xc98e4e, 0, 1.8, z)); }
    const tyre = (m: Model, x: number, z: number, r: number, c: number) => m.push(solid(new THREE.CylinderGeometry(r, r, 0.36, 18).rotateZ(Math.PI / 2), 0x25282b, x, r, z), solid(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.4, 12).rotateZ(Math.PI / 2), c, x, r, z));
    for (const x of [-1.2, 1.2]) for (const z of [-3.2, -7.2]) tyre(cart, x, z, 0.5, 0xe2b53a);
    // Katta arava: temir ramali, baland to'siqli, uch o'qli — yuk ikki qavat teriladi
    const G2 = 0x3f8f4a, wagon: Model = [box(2.8, 0.2, 7.3, 0x8d979d, 0, 1.05, -5.2), box(0.18, 0.18, 2, 0x343a40, 0, 0.75, -0.9), box(0.22, 0.3, 7.1, 0x343a40, 0.7, 0.82, -5.2), box(0.22, 0.3, 7.1, 0x343a40, -0.7, 0.82, -5.2)];
    for (const z of [-1.6, -8.8]) { for (const x of [-1.32, -0.45, 0.45, 1.32]) wagon.push(box(0.1, 2.8, 0.1, G2, x, 2.45, z)); for (const y of [1.6, 2.4, 3.2, 3.82]) wagon.push(box(2.75, 0.12, 0.08, G2, 0, y, z)); }
    for (const x of [-1.42, 1.42]) { wagon.push(box(0.07, 0.42, 7.2, G2, x, 1.32, -5.2), box(0.03, 0.08, 7.1, 0xf3eee0, x * 1.02, 1.36, -5.2)); for (const z of [-3.9, -6.3]) wagon.push(box(0.09, 0.55, 0.1, 0x343a40, x, 1.36, z)); for (const z of [-3.4, -6.5, -7.7]) tyre(wagon, x * 0.86, z, 0.54, 0xf3eee0); }
    const c0 = group(joined(cart)), c1 = group(joined(wagon)); this.add('cart', 5.2, c0, { v: c1 }); this.cartLoad = new Goods(this.tools.cart.pivot, goods, BIG_CART);
    for (const t of Object.values(this.tools)) this.root.add(t.pivot);
    scene.add(this.root);
  }
  private add(id: ToolId, axle: number, small: THREE.Group, big: { v: THREE.Group; wing?: THREE.Object3D }) { const pivot = new THREE.Group(); pivot.position.z = -1.2; pivot.add(small, big.v); big.v.visible = false; this.tools[id] = { pivot, axle, v: [small, big.v], wing: big.wing }; }
  /** Traktor turini almashtiradi: kuzov va g'ildiraklar birinchi ishlatilganda yasaladi */
  body(kind: number) {
    if (!this.bodies[kind]) {
      const root = new THREE.Group(), spec = WHEELS[kind], b = { root, wheels: [] as Tractor['bodies'][number]['wheels'] }; root.add(kind === KLASS ? group(klass('klass')) : group(tractorBody(kind))); if (kind === KLASS) root.add(klassLabels());
      for (const s of [-1, 1]) for (const front of [true, false]) {
        const w = front ? spec.front : spec.rear, hub = new THREE.Group(); hub.position.set(s * w.x, w.R, w.z);
        if (kind === KLASS) { const axis = new THREE.Group(), o = group(klass(front ? 'klass_front' : 'klass_rear')); o.rotation.y = s < 0 ? Math.PI : 0; axis.add(o); hub.add(axis); b.wheels.push({ o: hub, r: w.R, front, right: s < 0 }); }
        else if (!front && spec.track) { const t = new Track(s); hub.position.set(s * 1.04, 0, 0); hub.add(t.root); b.wheels.push({ o: hub, r: 0, front, right: s < 0, track: t }); }
        else { const axis = new THREE.Group(); axis.add(group(wheel(w.R, w.W, w.lugs, s))); if (!front && spec.dual) { const o = group(wheel(w.R, w.W * 0.95, w.lugs, s)); o.position.x = s * (w.W + 0.1); axis.add(o); } hub.add(axis); b.wheels.push({ o: hub, r: w.R, front, right: s < 0 }); }
        root.add(hub);
      }
      this.bodies[kind] = b; this.root.add(root);
    }
    this.kind = kind; this.seat = SEAT[kind] ?? 0; this.man.position.set(0, this.seat, this.seat); this.column.position.set(0, 2.08 + this.seat, 0.56 + this.seat); this.screen.position.set(-0.42, 2.34 + this.seat, 0.483 + this.seat); this.bodies.forEach((b, i) => { b.root.visible = i === kind; }); const t = TRACTORS[kind], p = this.phys; p.power = t.power; p.fast = t.top; p.agile = t.turn; p.hold = t.grip; p.fat = WHEELS[kind].dual ? 0.45 : 0;
  }
  look(kind: number) { const g = this.bodies[kind].root; g.visible = true; return g; }
  /** Oddiy yoki katta vositani ko'rsatadi */
  sizes(fm: Farm) { for (const [k, t] of Object.entries(this.tools)) { const b = isBig(fm, k as ToolId); t.v[0].visible = !b; t.v[1].visible = b; } }
  select(id: ToolId, fm: Farm) { this.sizes(fm);  for (const [k, t] of Object.entries(this.tools)) t.pivot.visible = k === id; this.phys.trail = fm.a; this.lift = 1; }
  rig(fm: Farm): Rig { const r = RIGS[fm.tool]; return fm.tool === 'cart' ? { ...r, mass: r.mass + fm.cart.length * 280 } : isBig(fm, fm.tool) ? { ...r, mass: r.mass * 1.35, drag: r.drag * 1.4 } : r; }
  toolPos(fm: Farm) { return this.phys.axle(fm, RIGS[fm.tool]); }

  /** Fizika holatini ekranga ko'chiradi. down — vosita yerga tushirilganmi */
  pose(fm: Farm, dt: number, down: boolean) {
    const p = this.phys, r = this.root;
    r.position.set(fm.x, p.y + this.jack, fm.z); r.rotation.set(-p.pitch, fm.a, p.roll, 'YXZ'); r.updateMatrixWorld();
    // Har bir g'ildirak o'z ostidagi yerga tegib turadi, gavda esa prujinada
    const spec = WHEELS[this.kind]; this.bodies[this.kind].wheels.forEach(w => {
      const k = w.front ? (w.right ? 1 : 0) : w.right ? 3 : 2, q = w.front ? spec.front : spec.rear;
      V.set((w.right ? -1 : 1) * q.x, 0, q.z).applyMatrix4(r.matrixWorld); const gap = p.wheels[k] - V.y; w.o.position.y = (w.track ? 0 : q.R) + Math.max(-0.24, Math.min(0.24, gap));
      if (w.track) { w.track.roll((p.v + p.spin * 4 * Math.sign(p.gas)) * dt); return; }
      w.o.children[0].rotation.x += (p.v / w.r + (w.front ? 0.6 : 1) * p.spin * 9 * Math.sign(p.gas)) * dt;
      if (w.front) { const t = Math.tan(p.steer); w.o.rotation.y = -Math.atan(t / (1 + (w.right ? -1 : 1) * 0.34 * t)); }
    });
    this.helm.rotation.z = -this.turned;
    // Arava yer relyefiga moslashadi, borona va seyalka ishlamaganda ko'tariladi
    const g = RIGS[fm.tool], t = this.tools[fm.tool].pivot, [ax, az] = this.toolPos(fm), S = Math.sin(p.trail), C = Math.cos(p.trail);
    this.lift += ((down || fm.tool === 'cart' || fm.tool === 'baler' ? 0 : 1) - this.lift) * Math.min(1, dt * 4);
    const hy = V.set(0, 0, -1.2).applyMatrix4(r.matrixWorld).y, wide = 1.2, l = rideY(ax + C * wide, az - S * wide), q = rideY(ax - C * wide, az + S * wide), ay = (l + q) / 2 + this.lift * (fm.tool === 'harrow' ? 0.42 : 0.24);
    this.tip += (Math.atan2(ay - hy, g.axle) - this.tip) * Math.min(1, dt * 9); this.tilt += (Math.atan2(l - q, wide * 2) - this.tilt) * Math.min(1, dt * 9);
    { const w = this.tools[fm.tool].wing; if (w) { const to = 0.72 + 0.28 * (1 - this.lift) * (fm.tool === 'baler' && !down ? 0 : 1); w.scale.x += (to - w.scale.x) * Math.min(1, dt * 4); } }
    t.rotation.set(this.tip + p.pitch, wrap(p.trail - fm.a), this.tilt - p.roll, 'YXZ');
  }
  showLoad(list: CropId[]) { this.cartLoad.fill(list, i => { const up = i > 7, j = up ? i - 8 : i; return [(j % 2 ? 0.68 : -0.68), up ? 2.5 : 1.15, (up ? -3.5 : -2.7) - Math.floor(j / 2) * 1.65, Math.PI / 2]; }); }
}

/* ---------- Presslar ---------- */
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const TINT = Object.fromEntries(Object.entries(CROPS).map(([k, c]) => [k, new THREE.Color(c.tint)])) as Record<CropId, THREE.Color>;
const HAYTINT: Partial<Record<CropId, THREE.Color>> = { beda: new THREE.Color(0xc3cd73), bugdoy: new THREE.Color(0xf6d583) };
export interface GoodsModel { bale: Model; wood: Model; heap: Model }
export const goodsModel = (): GoodsModel => ({ bale: baleModel(), ...crate() });
/** Press va yashiklar to'plami: at(i) → [x, pastki y, z, burilish, dumalash] */
export class Goods {
  private bale: THREE.InstancedMesh[]; private wood: THREE.InstancedMesh[]; private heap: THREE.InstancedMesh[];
  constructor(root: THREE.Object3D, m: GoodsModel, private max: number) {
    const mk = (parts: Model, tint: boolean) => parts.map(p => { const o = new THREE.InstancedMesh(p.geo, (p.mat as THREE.Material).clone(), max); if (tint) o.setColorAt(0, TINT.beda); o.count = 0; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; root.add(o); return o; });
    this.bale = mk(m.bale, true); this.wood = mk(m.wood, false); this.heap = mk(m.heap, true);
  }
  /** Ko'rgazma paytida yashirib turish */
  show(on: boolean) { for (const o of [...this.bale, ...this.wood, ...this.heap]) o.visible = on && o.count > 0; }
  fill(list: CropId[], at: (i: number) => [number, number, number, number, number?]) {
    let a = 0, b = 0;
    list.slice(0, this.max).forEach((c, i) => {
      const [x, y, z, r, t = 0] = at(i), round = CROPS[c].by === 'baler'; M.compose(V.set(x, y + (round ? 0.75 : 0), z), Q.setFromEuler(E.set(round ? t : 0, r, 0, 'YXZ')), ONE);
      for (const o of round ? this.bale : [...this.wood, ...this.heap]) { o.setMatrixAt(round ? a : b, M); if (o.instanceColor) o.setColorAt(round ? a : b, HAYTINT[c] ?? TINT[c]); }
      if (round) a++; else b++;
    });
    for (const [set, n] of [[this.bale, a], [this.wood, b], [this.heap, b]] as [THREE.InstancedMesh[], number][]) for (const o of set) { o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  }
}
/** Yig'gich: tishlari hosilni ko'taradi, lenta yashikka tashlaydi */
/** Katta vositaning sariq ramasi */
const frameModel = (z: number): Model => { const p: Model = [box(9.2, 0.16, 0.16, 0xf0b51e, 0, 1.12, z)]; for (const x of [-4.4, -3, -1.5, 1.5, 3, 4.4]) p.push(box(0.1, 0.5, 0.1, 0x2b3035, x, 0.9, z)); for (const s of [-1, 1]) { const b = box(3.1, 0.08, 0.08, 0x2b3035); b.geo.rotateZ(-s * 0.2).translate(s * 1.75, 1.42, z); p.push(b, box(0.09, 0.34, 0.05, 0xe8412f, s * 4.6, 1.2, z)); } p.push(box(0.14, 0.7, 0.14, 0x2b3035, 0, 1.45, z)); return p; };
function diggerModel(k = 1): Model {
  const R = 0xd9472b, Y = 0xf0b51e, D = 0x2b3035, p: Model = [box(0.18, 0.18, 2.2, D, 0, 0.75, -1), box(6.6 * k, 0.2, 0.24, R, 0, 0.72, -1.7), box(6.6 * k, 0.12, 0.14, D, 0, 0.42, -1.45)];
  for (let x = -3.1 * k; x <= 3.1 * k; x += 0.31) { const t = box(0.07, 0.04, 0.75, 0xaab4bb); t.geo.rotateX(-0.42).translate(x, 0.2, -1.25); p.push(t, box(0.05, 0.4, 0.05, D, x, 0.52, -1.55)); }
  for (const s of [-1, 1]) { p.push(box(0.08, 0.6, 1, R, s * 3.32 * k, 0.45, -1.6), box(0.1, 0.5, 3, R, s * 0.95, 1.05, -3)); const b = box(2.3, 0.08, 0.6, D); b.geo.rotateZ(s * 0.16).translate(s * 2.05, 0.6, -1.95); p.push(b); for (const z of [-3.6]) { p.push(solid(new THREE.CylinderGeometry(0.52, 0.52, 0.36, 18).rotateZ(Math.PI / 2), 0x1d2023, s * 1.4, 0.52, z), solid(new THREE.CylinderGeometry(0.26, 0.26, 0.4, 12).rotateZ(Math.PI / 2), 0xf3eee0, s * 1.4, 0.52, z)); } }
  const belt = box(1.8, 0.1, 3.1, D); belt.geo.rotateX(0.42).translate(0, 1.25, -3.1); p.push(belt); for (let i = 0; i < 9; i++) { const k = box(1.75, 0.09, 0.06, Y); k.geo.rotateX(0.42).translate(0, 0.78 + i * 0.135, -1.9 - i * 0.305); p.push(k); }
  p.push(box(2.2, 0.14, 1.3, R, 0, 0.72, -3.6), box(2, 0.9, 0.12, R, 0, 1.75, -4.65), box(1.5, 0.08, 1.5, D, 0, 0.32, -5.1), box(0.1, 1.2, 0.1, D, 0.95, 1, -4.6), box(0.1, 1.2, 0.1, D, -0.95, 1, -4.6), box(0.7, 0.5, 0.6, Y, 0, 1.15, -1.35)); return p;
}
/** O'ralgan pichan: markazi (0, 0, 0), o'qi x bo'ylab. Rangi ekinga qarab beriladi */
export function baleModel(): Model {
  const R = BALE_R, W = 1.26, r = rng(5), art = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshLambertMaterial({ map: t, vertexColors: true }); }, tone = () => { const v = 158 + r() * 97; return `rgb(${v},${v * 0.96},${v * 0.82})`; };
  const wrap = art(256, 128, c => { c.fillStyle = '#cfc8b2'; c.fillRect(0, 0, 256, 128); c.lineCap = 'round'; for (let k = 0; k < 2600; k++) { c.strokeStyle = r() < 0.12 ? '#8f8668' : tone(); c.lineWidth = 0.7 + r() * 1.5; const x = r() * 256, y = r() * 128; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8 + r() * 22, y + (r() - 0.5) * 6); c.stroke(); } c.strokeStyle = '#7a7058aa'; c.lineWidth = 1; for (let y = 8; y < 128; y += 13) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y + 1); c.stroke(); } });
  const face = art(128, 128, c => { c.fillStyle = '#d2cab4'; c.fillRect(0, 0, 128, 128); c.lineCap = 'round'; for (let k = 0; k < 1100; k++) { const d = 2 + Math.sqrt(r()) * 62, a = r() * 6.28; c.strokeStyle = tone(); c.lineWidth = 0.8 + r() * 1.5; c.beginPath(); c.arc(64, 64, d, a, a + 0.2 + r() * 0.5); c.stroke(); } c.strokeStyle = '#6b6248a8'; c.lineWidth = 1.7; c.beginPath(); for (let k = 0; k < 440; k++) { const a = k * 0.1, d = 2 + k * 0.142; c.lineTo(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); } c.stroke(); });
  const g = new THREE.CylinderGeometry(R, R, W, 26, 3, true), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), e = Math.abs(y) > W * 0.45 ? 0.955 : 1; p.setX(k, p.getX(k) * e); p.setZ(k, p.getZ(k) * e); } g.computeVertexNormals(); const u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, u.getX(k) * 3);
  const side = solid(g.rotateZ(Math.PI / 2), 0xffffff), ends = solid(mergeGeometries([1, -1].map(s => new THREE.CircleGeometry(R * 0.955, 26).rotateY(s * Math.PI / 2).translate(s * W / 2, 0, 0))), 0xffffff);
  return [{ geo: side.geo, mat: wrap, name: 'pichan' }, { geo: ends.geo, mat: face, name: 'pichan' }];
}
/** G'aramxonada mahsulotlar piramida bo'lib teriladi */
export const storeSlot = (i: number): [number, number, number, number] => {
  const back = i % 2, k = Math.floor(i / 2), [row, col] = k < 9 ? [0, k] : [1, k - 9];
  return [SHELTER.x - 6.4 + col * 1.6 + row * 0.8, 0.12 + row * 1.36, SHELTER.z + (back ? -1.7 : 1.2), Math.PI / 2];
};

/* ---------- Dalalar ---------- */
const LOOKS: Record<number, [string, string, string]> = { 0: ['#c9ad62', '#b8994c', '#dcc47e'], 1: ['#74482a', '#5d3820', '#8c5a37'], 2: ['#7d5030', '#67401f', '#94643c'], 3: ['#6f7a3c', '#5f6b33', '#7f8b45'], 4: ['#7ba04a', '#6b913f', '#8cb058'], 9: ['#97a255', '#8b964b', '#a7b063'] };
const YOUNG = new THREE.Color(0xb9d98a), RIPE = new THREE.Color(0xffffff), GREEN = new THREE.Color(0x86c24e);
/** Egat suvi: pushtalar orasida ko'rinadi */
const POOL = new THREE.MeshPhongMaterial({ color: 0x5f97ad, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0, depthWrite: false });
export class FieldView {
  private tex: THREE.CanvasTexture; private ctx: CanvasRenderingContext2D; private seen: number[] = []; private plants = new Map<CropId, THREE.InstancedMesh>(); private fruit?: THREE.InstancedMesh; private apples?: THREE.InstancedMesh; private pool?: THREE.Mesh; private soil: THREE.MeshLambertMaterial; sign = new THREE.Group();
  constructor(scene: THREE.Scene, private k: number, private kit: Kit) {
    const d = FIELDS[k], cv = document.createElement('canvas'), ridge = !!d.crop && d.crop !== 'olma', cx = d.x + d.w / 2, cz = d.z + d.h / 2; cv.width = d.w * (d.crop ? 24 : 10); cv.height = d.h * (d.crop ? 24 : 10); this.ctx = cv.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; this.soil = new THREE.MeshLambertMaterial({ map: this.tex, ...(ridge ? {} : { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }) });
    const geo = new THREE.PlaneGeometry(d.w, d.h, ridge ? 56 : 1, ridge ? d.h * 8 : 1).rotateX(-Math.PI / 2);
    if (ridge) { // tuproq pushtalari: har metrda bittadan
      const p = geo.attributes.position, q = rng(k * 5 + 1); for (let i = 0; i < p.count; i++) { const z = p.getZ(i), edge = Math.min(1, (d.w / 2 - Math.abs(p.getX(i))) * 1.4 + 0.12, (d.h / 2 - Math.abs(z)) * 3 + 0.1), u = 0.5 - 0.5 * Math.cos((z + d.h / 2) * Math.PI * 2); p.setY(i, (0.02 + Math.pow(u, 0.8) * 0.27 + (q() - 0.5) * 0.06) * edge); } geo.computeVertexNormals();
      this.pool = new THREE.Mesh(new THREE.PlaneGeometry(d.w - 0.6, d.h - 0.4).rotateX(-Math.PI / 2), POOL.clone()); this.pool.position.set(cx, 0.13, cz); this.pool.renderOrder = 1; scene.add(this.pool);
    }
    const p = new THREE.Mesh(geo, this.soil); p.position.set(cx, 0.06, cz); p.receiveShadow = true; scene.add(p);
    const n = Math.round(d.w * d.h / cw(k) / ch(k)), add = (g: THREE.BufferGeometry, m: THREE.Material, max: number, cast: boolean) => { const o = new THREE.InstancedMesh(g, m, max); o.setColorAt(0, new THREE.Color()); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; o.castShadow = cast; scene.add(o); return o; };
    if (d.crop === 'olma') this.apples = add(new THREE.IcosahedronGeometry(0.15, 1), new THREE.MeshPhongMaterial({ specular: 0x666666, shininess: 40 }), n * APPLES.length, true);
    else for (const c of d.crop ? [d.crop as Exclude<CropId, 'olma' | 'jun'>] : (['beda', 'bugdoy'] as const)) { const q = kit[c]; this.plants.set(c, add(q.geo, q.mat, n * (q.single ? 4 : 1), false)); if (q.fruit) this.fruit = add(q.fruit.geo, q.fruit.mat, n * 4, true); }
    if (d.crop) { // panjara ikki uzun tomonda, uchlari traktor kirishi uchun ochiq
      const f = fence(d.w + 1.4); for (const s of [-1, 1]) { const g = group(f); g.position.set(cx, 0, cz + s * (d.h / 2 + 1)); scene.add(g); addWall(cx, cz + s * (d.h / 2 + 1), d.w / 2 + 0.7, 0.1, 0, true); }
      const left = d.x < -100, b = yardCorner(d.crop); b.position.set(left ? d.x + d.w - 2.6 : d.x + 2.6, 0, d.z + d.h + 1.35); b.rotation.y = 0; scene.add(b); addWall(b.position.x, b.position.z + 0.5, 2.4, 0.9, 0, true); this.sign.visible = false;
    } else { this.sign.add(group(model('farm_sign'))); this.sign.position.set(cx, 0, d.z < 0 ? d.z + d.h + 1.6 : d.z - 1.6); this.sign.rotation.y = d.z < 0 ? 0 : Math.PI; scene.add(this.sign); }
  }
  wet(v: number) { if (this.pool) { const m = this.pool.material as THREE.MeshPhongMaterial; m.opacity = Math.min(0.78, v * 1.1); this.pool.visible = v > 0.01; } this.soil.color.setScalar(1 - Math.min(1, v * 1.6) * 0.32); }
  ground(fm: Farm) {
    const f = fm.fields[this.k], c = this.ctx, yard = !!FIELDS[this.k].crop, S = yard ? 24 : 10, W = cw(this.k) * S, Hh = ch(this.k) * S; let dirty = false;
    for (let i = 0; i < f.s.length; i++) {
      const t = !f.own ? 9 : f.c[i] === 'olma' ? 4 : f.s[i] === 2 ? (f.c[i] === 'beda' ? 3 : 2) : f.s[i];
      if (this.seen[i] === t) continue;
      this.seen[i] = t; dirty = true;
      const x = i % f.cols * W, y = Math.floor(i / f.cols) * Hh, r = rng(i * 91 + 7), [base, lo, hi] = yard && t !== 4 ? (t === 0 ? ['#7a5836', '#5f4226', '#977047'] : ['#55351f', '#3c2413', '#74492b']) : LOOKS[t]; c.fillStyle = base; c.fillRect(x, y, W, Hh);
      if (yard && t !== 4) { for (let q = 0; q < Hh / S; q++) { const g = c.createLinearGradient(0, y + q * S, 0, y + (q + 1) * S); g.addColorStop(0, '#1c0f07b0'); g.addColorStop(0.3, '#1c0f0700'); g.addColorStop(0.7, '#1c0f0700'); g.addColorStop(1, '#1c0f07b0'); c.fillStyle = g; c.fillRect(x, y + q * S, W, S); } for (let q = 0; q < 150; q++) { const a = 1 + r() * 2.6; c.fillStyle = r() < 0.5 ? lo : hi; c.beginPath(); c.ellipse(x + r() * W, y + r() * Hh, a * 1.2, a, 0, 0, 7); c.fill(); } if (t === 0) for (let q = 0; q < 26; q++) { c.strokeStyle = '#c6a765'; c.lineWidth = 1.3; const u = x + r() * W, v = y + r() * Hh; c.beginPath(); c.moveTo(u, v); c.lineTo(u + (r() - 0.5) * 12, v + (r() - 0.5) * 6); c.stroke(); } }
      else { if (t !== 4) for (let q = 0; q < Hh / 5; q++) { c.fillStyle = lo; c.fillRect(x, y + q * 5, W, 2); } for (let q = 0; q < W * Hh / 28; q++) { c.fillStyle = q % 2 ? lo : hi; c.fillRect(x + r() * (W - 2), y + r() * (Hh - 2), 2 + r() * 2, 1.5); } }
    }
    if (dirty) this.tex.needsUpdate = true;
    if (!FIELDS[this.k].crop) this.sign.visible = !f.own;
  }
  crops(fm: Farm) {
    this.wet(fm.wet[this.k]);
    const f = fm.fields[this.k], col = new THREE.Color(), n = new Map<CropId, number>(), S = new THREE.Vector3(); let nf = 0;
    if (this.apples) {
      const o = this.apples; let j = 0; f.g.forEach((g, i) => { const [x, z] = appleTree(this.k, i), y = groundY(x, z), k = Math.max(0, (g - 0.3) / 0.7); APPLES.forEach(([a, b, c], q) => { S.setScalar(k * (0.8 + (q % 5) * 0.09)); o.setMatrixAt(j, M.compose(V.set(x + a, y + b * 1.12, z + c), Q.identity(), S)); o.setColorAt(j, col.set(0x9cc23c).lerp(TINT.olma, Math.max(0, k * 1.6 - 0.6))); j++; }); });
      o.count = j; o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; return;
    }
    for (let i = 0; i < f.s.length; i++) {
      if (f.s[i] !== 2) continue;
      const c = f.c[i], g = f.g[i], [x, z] = cellPos(this.k, i), o = this.plants.get(c); if (!o) continue;
      let j = n.get(c) ?? 0;
      if (this.kit[c as Exclude<CropId, 'olma' | 'jun'>].single) for (let q = 0; q < 4; q++) { // har pushtada metriga bittadan o'simlik
        const h = Math.abs(Math.sin(i * 12.9 + q * 78.2) * 43758.5) % 1, v = (0.2 + 0.8 * Math.pow(g, 0.75)) * (0.88 + h * 0.24), px = x + (q % 2 ? 0.5 : -0.5) + (h - 0.5) * 0.24, pz = z + (q > 1 ? 0.5 : -0.5) + (h * 7 % 1 - 0.5) * 0.08;
        Q.setFromAxisAngle(UP, h * 6.28); o.setMatrixAt(j, M.compose(V.set(px, 0.29, pz), Q, S.setScalar(v))); o.setColorAt(j++, col.copy(YOUNG).lerp(RIPE, Math.min(1, g * 1.3)).multiplyScalar(0.9 + h * 0.16));
        if (this.fruit) { const u = Math.max(0, (g - 0.45) / 0.55); if (u > 0.02) { this.fruit.setMatrixAt(nf, M.compose(V.set(px, 0.27, pz), Q, S.setScalar(v * (0.3 + u * 0.7)))); this.fruit.setColorAt(nf++, col.set(0x9fcf5a).lerp(RIPE, Math.max(0, u * 1.8 - 0.8))); } }
      } else {
        const v = 0.92 + (i * 37 % 17) / 100; o.setMatrixAt(j, M.compose(V.set(x, 0.06, z), Q.setFromAxisAngle(UP, i % 2 ? Math.PI : 0), S.set(1, (0.14 + g * 0.86) * v, 1)));
        o.setColorAt(j++, c === 'bugdoy' ? col.copy(GREEN).lerp(RIPE, Math.max(0, g * 1.7 - 0.7)).multiplyScalar(v) : col.copy(YOUNG).lerp(RIPE, g).multiplyScalar(v));
      }
      n.set(c, j);
    }
    for (const [c, o] of this.plants) { o.count = n.get(c) ?? 0; o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; }
    if (this.fruit) { this.fruit.count = nf; this.fruit.visible = nf > 0; this.fruit.instanceMatrix.needsUpdate = true; this.fruit.instanceColor!.needsUpdate = true; }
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

/** Yomg'irlatib sug'orish: tomchilar yer ustidan yoy bo'lib tushadi */
export class Rain {
  private p: THREE.Points; private t = 0; private v: Float32Array; private box = [0, 0, 1, 1];
  constructor(scene: THREE.Scene) { const n = 900, g = new THREE.BufferGeometry(); this.v = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd9f1ff, size: 0.13, transparent: true, opacity: 0.85, depthWrite: false })); this.p.visible = false; this.p.frustumCulled = false; scene.add(this.p); }
  start(x: number, z: number, w: number, h: number) { this.box = [x, z, w, h]; this.t = 2.8; this.p.visible = true; const a = this.p.geometry.attributes.position.array as Float32Array; for (let i = 0; i < a.length / 3; i++) { this.drop(i, a); a[i * 3 + 1] -= Math.random() * 3; } }
  /** Tomchi jo'mraklardan biridan otiladi */
  private drop(i: number, a: Float32Array) { const [x, z, w, h] = this.box, n = Math.max(2, Math.round(w / 9)), k = i % n, b = Math.random() * 6.283, s = 1.5 + Math.random() * h * 0.42; a[i * 3] = x + (k + 0.5) / n * w; a[i * 3 + 1] = 1.2; a[i * 3 + 2] = z + h / 2; this.v[i * 3] = Math.cos(b) * s; this.v[i * 3 + 1] = 4.6 + Math.random() * 2; this.v[i * 3 + 2] = Math.sin(b) * s; }
  step(dt: number) { if (!this.p.visible) return; this.t -= dt; const at = this.p.geometry.attributes.position, a = at.array as Float32Array; let live = false; for (let i = 0; i < a.length / 3; i++) { if (a[i * 3 + 1] < 0.1) { if (this.t > 0) this.drop(i, a); else continue; } live = true; this.v[i * 3 + 1] -= 9.8 * dt; for (let q = 0; q < 3; q++) a[i * 3 + q] += this.v[i * 3 + q] * dt; } at.needsUpdate = true; if (!live) this.p.visible = false; }
}
