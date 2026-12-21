// Harakatlanadigan narsalar: traktor, aravalar, odamlar, dala ko'rinishi, presslar.
import * as THREE from 'three';
import { CELL, FIELDS, RULES, VALLEY, type CropId, type ToolId } from './config';
import { cellPos, type Farm, type Litter } from './farm';
import { box, cut, group, joined, model, solid, type Model } from './models';
import { WHEELS, tractorBody, wheel } from './tractorModel';
import { SHELTER, blocks, groundY, onRoad, rng } from './world';

/* ---------- Traktor ---------- */
export class Tractor {
  root = new THREE.Group();
  v = 0; steer = 0; trail = 0;
  private wheels: { o: THREE.Object3D; r: number; front: boolean }[] = [];
  tools = {} as Record<ToolId, { pivot: THREE.Group; axle: number; }>;
  cartLoad: THREE.InstancedMesh[] = [];

  constructor(scene: THREE.Scene, baleModel: Model) {
    const F: [ToolId, string, number, number][] = [['planter', 'tractor_with_planter', 2.9, 4.1], ['harrow', 'tractor_with_disc_harrow', 6.3, 2.6], ['baler', 'tractor_with_round_baler', 6.8, 2.9]];
    const rear = -1.2;
    this.root.add(group(tractorBody()));
    for (const s of [-1, 1]) for (const front of [true, false]) {
      const w = front ? WHEELS.front : WHEELS.rear, hub = new THREE.Group();
      hub.position.set(s * w.x, w.R, w.z); hub.add(group(wheel(w.R, w.W, w.lugs, s))); this.root.add(hub); this.wheels.push({ o: hub, r: w.R, front });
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
    // Arava: press tashish uchun ochiq platforma
    const cart: Model = [box(2.7, 0.18, 7.2, 0xa4683a, 0, 1.05, -5.2), box(0.16, 0.16, 2, 0x4d5862, 0, 0.75, -0.9), box(0.2, 0.25, 7, 0x4d5862, 0.7, 0.85, -5.2), box(0.2, 0.25, 7, 0x4d5862, -0.7, 0.85, -5.2)];
    for (const z of [-1.7, -8.7]) { for (const x of [-1.25, 0, 1.25]) cart.push(box(0.12, 1.5, 0.12, 0x7a5533, x, 1.8, z)); cart.push(box(2.7, 0.14, 0.1, 0xc98e4e, 0, 2.4, z), box(2.7, 0.14, 0.1, 0xc98e4e, 0, 1.8, z)); }
    for (const x of [-1.2, 1.2]) for (const z of [-3.2, -7.2]) { cart.push(solid(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 14).rotateZ(Math.PI / 2), 0x25282b, x, 0.5, z), solid(new THREE.CylinderGeometry(0.24, 0.24, 0.38, 10).rotateZ(Math.PI / 2), 0xe2b53a, x, 0.5, z)); }
    const pivot = new THREE.Group(); pivot.position.z = rear; pivot.add(group(joined(cart)));
    this.cartLoad = baleSet(baleModel, RULES.cartLoad); for (const m of this.cartLoad) pivot.add(m);
    this.tools.cart = { pivot, axle: 5.2 };
    for (const t of Object.values(this.tools)) this.root.add(t.pivot);
    scene.add(this.root);
  }
  select(id: ToolId, fm: Farm) { for (const [k, t] of Object.entries(this.tools)) t.pivot.visible = k === id; this.trail = fm.a; }

  /** Vosita turgan joy */
  toolPos(fm: Farm): [number, number] {
    const t = this.tools[fm.tool], hx = fm.x - Math.sin(fm.a) * 1.2, hz = fm.z - Math.cos(fm.a) * 1.2;
    return [hx - Math.sin(this.trail) * t.axle, hz - Math.cos(this.trail) * t.axle];
  }
  drive(fm: Farm, gas: number, turn: number, dt: number, working: boolean) {
    const max = gas < 0 ? RULES.reverse : working ? RULES.workSpeed : onRoad(fm.x, fm.z, 1) ? RULES.roadSpeed : RULES.landSpeed, want = gas * max;
    const rate = Math.sign(want) !== Math.sign(this.v) || Math.abs(want) < Math.abs(this.v) ? 14 : 5.5;
    this.v += Math.max(-rate * dt, Math.min(rate * dt, want - this.v));
    this.steer += (turn * 0.86 / (1 + Math.abs(this.v) * 0.06) - this.steer) * Math.min(1, dt * 7);
    const da = -this.v * Math.tan(this.steer) / 2.4 * dt;
    fm.a += da;
    let x = fm.x + Math.sin(fm.a) * this.v * dt, z = fm.z + Math.cos(fm.a) * this.v * dt;
    let hit = false;
    for (const b of blocks) { const d = Math.hypot(x - b.x, z - b.z), r = b.r + 1.3; if (d < r && d > 0) { x = b.x + (x - b.x) / d * r; z = b.z + (z - b.z) / d * r; hit = true; } }
    const y = groundY(x, z);
    if (y < -0.9 || y > 9 || Math.hypot(x, z) > VALLEY - 2) { x = fm.x; z = fm.z; this.v *= -0.3; } else if (hit) this.v *= 0.9;
    fm.x = x; fm.z = z;
    // Arava ulangan joyidan ergashadi
    const t = this.tools[fm.tool];
    let diff = fm.a - this.trail; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.trail += this.v * Math.sin(diff) / t.axle * dt;
    diff = fm.a - this.trail; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.trail = fm.a - Math.max(-1.1, Math.min(1.1, diff));
  }
  pose(fm: Farm, dt: number, time: number) {
    const s = Math.sin(fm.a), c = Math.cos(fm.a), y0 = groundY(fm.x - s * 0.2, fm.z - c * 0.2), y1 = groundY(fm.x + s * 2.4, fm.z + c * 2.4);
    this.root.position.set(fm.x, y0 + Math.sin(time * 31) * 0.008, fm.z);
    this.root.rotation.set(-Math.atan2(y1 - y0, 2.6), fm.a, -this.steer * this.v * 0.012, 'YXZ');
    for (const w of this.wheels) { w.o.children[0].rotation.x += this.v * dt / w.r; if (w.front) w.o.rotation.y = -this.steer; }
    const p = this.tools[fm.tool].pivot; p.rotation.y = this.trail - fm.a;
  }
  showLoad(list: CropId[]) { fillBales(this.cartLoad, list, i => [(i % 2 ? 0.68 : -0.68), 1.9, -2.7 - Math.floor(i / 2) * 1.65, Math.PI / 2]); }
}

/* ---------- Presslar ---------- */
const TINT: Record<CropId, THREE.Color> = { beda: new THREE.Color(0x9fd35a), bugdoy: new THREE.Color(0xffe08a) };
export function baleSet(m: Model, max: number): THREE.InstancedMesh[] {
  return m.map(p => { const mat = (p.mat as THREE.MeshLambertMaterial).clone(); const o = new THREE.InstancedMesh(p.geo, mat, max); o.setColorAt(0, TINT.beda); o.count = 0; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; });
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
export function fillBales(set: THREE.InstancedMesh[], list: CropId[], at: (i: number) => [number, number, number, number]) {
  for (const o of set) {
    o.count = Math.min(list.length, o.instanceMatrix.count);
    for (let i = 0; i < o.count; i++) { const [x, y, z, r] = at(i); o.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, r), ONE)); o.setColorAt(i, TINT[list[i]]); }
    o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true;
  }
}
/** Press modeli: markazi (0, 0, 0), o'qi x bo'ylab */
export function baleModel(): Model {
  const m = cut(model('tractor_with_round_baler'), (_x, _y, z, mat) => z < 6.8 - 9.1 && (mat === 'lona' || mat === 'liso'));
  for (const p of m) { p.geo.translate(0, -0.75, 3); const c = p.geo.attributes.color.array as Float32Array; if (p.name === 'lona') c.fill(0.92); }
  return m;
}
/** G'aramxonada presslar piramida bo'lib teriladi */
export const storeSlot = (i: number): [number, number, number, number] => {
  const back = i % 2, k = Math.floor(i / 2), [row, col] = k < 9 ? [0, k] : [1, k - 9];
  return [SHELTER.x - 6.4 + col * 1.6 + row * 0.8, 0.87 + row * 1.38, SHELTER.z + (back ? -1.7 : 1.2), Math.PI / 2];
};

/* ---------- Dalalar ---------- */
const tuft = (wheat: boolean) => {
  const pos: number[] = [], col: number[] = [], r = rng(wheat ? 3 : 8), n = wheat ? 34 : 30;
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * 1.9, z = (r() - 0.5) * 1.9, a = r() * 7, h = wheat ? 0.9 + r() * 0.35 : 0.4 + r() * 0.35, w = wheat ? 0.035 : 0.09, lx = (r() - 0.5) * 0.3, lz = (r() - 0.5) * 0.3, dx = Math.cos(a) * w, dz = Math.sin(a) * w;
    pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx, h, z + lz); col.push(.75, .78, .6, .75, .78, .6, 1.15, 1.15, 1);
    const hw = wheat ? 0.045 : i % 3 ? 0.1 : 0.06, hh = wheat ? 0.42 : i % 3 ? -0.16 : 0.13, tx = x + lx, tz = z + lz, f = wheat ? [1.15, 1.08, .9] : i % 3 ? [1.2, 1.25, 1.1] : [1.5, .8, 3];
    for (const b of [a, a + 1.6]) pos.push(tx - Math.cos(b) * hw, h - hh * 0.4, tz - Math.sin(b) * hw, tx + Math.cos(b) * hw, h - hh * 0.4, tz + Math.sin(b) * hw, tx, h + hh * 0.6, tz);
    for (let q = 0; q < 6; q++) col.push(...f);
  }
  const g = new THREE.BufferGeometry(), nn = new Float32Array(pos.length);
  for (let i = 1; i < nn.length; i += 3) nn[i] = 1;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
  return g;
};
export class FieldView {
  private tex: THREE.CanvasTexture; private ctx: CanvasRenderingContext2D; private seen: number[] = [];
  private plants: Record<CropId, THREE.InstancedMesh>;
  sign = new THREE.Group();
  constructor(scene: THREE.Scene, private k: number, geo: Record<CropId, THREE.BufferGeometry>, mat: THREE.Material) {
    const d = FIELDS[k], cv = document.createElement('canvas'); cv.width = d.w * 10; cv.height = d.h * 10; this.ctx = cv.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: this.tex, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    p.position.set(d.x + d.w / 2, 0.06, d.z + d.h / 2); p.receiveShadow = true; scene.add(p);
    const n = d.w * d.h / CELL / CELL, mk = (c: CropId) => { const o = new THREE.InstancedMesh(geo[c], mat, n); o.setColorAt(0, new THREE.Color()); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; scene.add(o); return o; };
    this.plants = { beda: mk('beda'), bugdoy: mk('bugdoy') };
    this.sign.add(group(model('farm_sign'))); this.sign.position.set(d.x + d.w / 2, 0, d.z < 0 ? d.z + d.h + 1.6 : d.z - 1.6); this.sign.rotation.y = d.z < 0 ? 0 : Math.PI; scene.add(this.sign);
  }
  ground(fm: Farm) {
    const f = fm.fields[this.k], c = this.ctx; let dirty = false;
    for (let i = 0; i < f.s.length; i++) {
      const t = !f.own ? 9 : f.s[i] === 2 ? (f.c[i] === 'beda' ? 3 : 2) : f.s[i];
      if (this.seen[i] === t) continue;
      this.seen[i] = t; dirty = true;
      const x = i % f.cols * 20, y = Math.floor(i / f.cols) * 20, r = rng(i * 91 + 7);
      c.fillStyle = ['#c9ad62', '#74482a', '#855733', '#6f7a3c', '', '', '', '', '', '#97a255'][t]; c.fillRect(x, y, 20, 20);
      const row = t === 1 ? ['#5d3820', '#8c5a37'] : t === 2 ? ['#6d4426', '#9a693f'] : t === 0 ? ['#b8994c', '#dcc47e'] : t === 3 ? ['#5f6b33', '#7f8b45'] : ['#8b964b', '#a7b063'];
      for (let q = 0; q < 4; q++) { c.fillStyle = row[0]; c.fillRect(x, y + q * 5, 20, 2); }
      for (let q = 0; q < 14; q++) { c.fillStyle = row[q % 2]; c.fillRect(x + r() * 18, y + r() * 18, 2 + r() * 2, 1.5); }
    }
    if (dirty) this.tex.needsUpdate = true;
    this.sign.visible = !f.own;
  }
  crops(fm: Farm) {
    const f = fm.fields[this.k], n = { beda: 0, bugdoy: 0 }, col = new THREE.Color(), gold = new THREE.Color(0xf2c23f), green = new THREE.Color(0x9ad84f), deep = new THREE.Color(0x7cc653);
    for (let i = 0; i < f.s.length; i++) {
      if (f.s[i] !== 2) continue;
      const c = f.c[i], g = f.g[i], [x, z] = cellPos(this.k, i), h = 0.12 + g * 0.9, o = this.plants[c], j = n[c]++;
      o.setMatrixAt(j, M.compose(V.set(x, 0.05, z), Q.setFromAxisAngle(UP, (i % 4) * Math.PI / 2), new THREE.Vector3(1, h, 1)));
      o.setColorAt(j, c === 'bugdoy' ? col.copy(green).lerp(gold, Math.max(0, g * 1.7 - 0.7)) : col.copy(green).lerp(deep, g));
    }
    for (const c of ['beda', 'bugdoy'] as CropId[]) { const o = this.plants[c]; o.count = n[c]; o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; }
  }
}
export const cropGeo = () => ({ beda: tuft(false), bugdoy: tuft(true) });
export const cropMat = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

/* ---------- Odamlar va axlat ---------- */
export function litterModel(): Model {
  const p: Model = [];
  p.push(solid(new THREE.IcosahedronGeometry(0.5, 1).scale(1, 0.85, 1), 0x2f3439, 0, 0.4, 0), solid(new THREE.ConeGeometry(0.16, 0.3, 6), 0x2f3439, 0, 0.92, 0));
  p.push(solid(new THREE.IcosahedronGeometry(0.38, 1).scale(1, 0.8, 1), 0x3d6fb0, 0.75, 0.3, 0.25));
  const bottle = (x: number, z: number, c: number, r: number) => { const g = new THREE.CylinderGeometry(0.09, 0.09, 0.42, 7).rotateZ(Math.PI / 2).rotateY(r); p.push(solid(g, c, x, 0.1, z)); };
  bottle(-0.7, 0.4, 0x8fe0f2, 0.4); bottle(0.2, 0.85, 0x58c26c, 1.6); bottle(-0.5, -0.65, 0xf26b4a, 2.4); p.push(box(0.45, 0.03, 0.35, 0xf4f1e6, 0.65, 0.04, -0.55), box(0.3, 0.26, 0.3, 0xe0b04a, -0.95, 0.13, -0.15));
  return joined(p);
}
const LOOK = { bad: [0x5d4b73, 0x2f3540, 0x3a3046], good: [0x43b04a, 0x3c5a8a, 0xf2c33c] };
export class Person {
  root = new THREE.Group(); good = false; left = 0; drop: number; private dir = 1; private bob = Math.random() * 9;
  private limbs: THREE.Object3D[] = []; x: number; z: number; alongX: boolean; side: number; target: Litter | null = null; pause = 0;
  constructor(scene: THREE.Scene, i: number) {
    this.alongX = i % 2 === 0; this.side = i % 3 ? 5.8 : -5.8; this.dir = i % 2 ? 1 : -1;
    const v = [26, -30, 96, -80][i % 4]; this.x = this.alongX ? v : this.side; this.z = this.alongX ? this.side : v;
    this.drop = 6 + i * 6; this.dress(); scene.add(this.root);
  }
  dress() {
    this.root.clear(); this.limbs = [];
    const [shirt, trousers, hat] = this.good ? LOOK.good : LOOK.bad, add = (parts: Model, x: number, y: number) => { const g = group(joined(parts)); g.position.set(x, y, 0); this.root.add(g); return g; };
    add([box(0.56, 0.72, 0.32, shirt, 0, 1.22, 0), solid(new THREE.IcosahedronGeometry(0.24, 1), 0xe8b48a, 0, 1.84, 0), solid(new THREE.CylinderGeometry(0.25, 0.27, 0.16, 10), hat, 0, 2.02, 0), ...(this.good ? [solid(new THREE.CylinderGeometry(0.44, 0.44, 0.04, 12), hat, 0, 1.95, 0)] : [box(0.3, 0.04, 0.2, hat, 0, 1.95, 0.25)])], 0, 0);
    for (const s of [-1, 1]) { this.limbs.push(add([box(0.2, 0.86, 0.24, trousers, 0, -0.43, 0)], s * 0.15, 0.88)); this.limbs.push(add([box(0.15, 0.62, 0.18, shirt, 0, -0.28, 0), ...(s > 0 ? [this.good ? box(0.05, 1.3, 0.05, 0xa4683a, 0, -0.6, 0.15) : solid(new THREE.IcosahedronGeometry(0.26, 1), 0x2f3439, 0, -0.85, 0)] : [])], s * 0.37, 1.5)); }
  }
  /** true qaytarsa — shu yerga axlat tashladi */
  step(dt: number, near: (x: number, z: number) => Litter | null, clean: (l: Litter) => void): boolean {
    let dropped = false, moving = true;
    if (this.good && this.left > 0) {
      this.target ??= near(this.x, this.z);
      if (this.target) {
        const dx = this.target.x - this.x, dz = this.target.z - this.z, d = Math.hypot(dx, dz);
        this.root.rotation.y = Math.atan2(dx, dz);
        if (d > 0.9) { const v = Math.min(d, 4.2 * dt); this.x += dx / d * v; this.z += dz / d * v; }
        else { moving = false; if ((this.pause += dt) > 1.2) { clean(this.target); this.target = null; this.pause = 0; this.left--; } }
      } else this.left = 0;
    } else {
      const v = 1.5 * dt * this.dir, back = this.alongX ? this.side - this.z : this.side - this.x;
      if (this.alongX) { this.x += v; this.z += Math.max(-2 * dt, Math.min(2 * dt, back)); } else { this.z += v; this.x += Math.max(-2 * dt, Math.min(2 * dt, back)); }
      const p = this.alongX ? this.x : this.z;
      if (Math.abs(p) > 118) this.dir = -Math.sign(p);
      this.root.rotation.y = this.alongX ? (this.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (this.dir > 0 ? 0 : Math.PI);
      if (!this.good && (this.drop -= dt) < 0) { this.drop = RULES.dropEvery * (0.7 + Math.random() * 0.6); dropped = true; }
    }
    this.bob += dt * (this.good && this.left ? 11 : 7);
    const a = moving ? Math.sin(this.bob) * 0.6 : 0.2;
    this.limbs.forEach((l, i) => { l.rotation.x = (i === 0 || i === 3 ? 1 : -1) * a; });
    this.root.position.set(this.x, groundY(this.x, this.z) + Math.abs(Math.sin(this.bob)) * 0.05, this.z);
    return dropped;
  }
  reform() { this.good = true; this.left = RULES.helperCleans; this.dress(); }
}
