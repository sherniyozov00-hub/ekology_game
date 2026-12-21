// Harakatlanadigan narsalar: traktor va aravalarning ko'rinishi, presslar, dalalar, chang va tutun.
import * as THREE from 'three';
import { CELL, FIELDS, RULES, type CropId, type ToolId } from './config';
import { cellPos, type Farm } from './farm';
import { box, cut, group, joined, model, solid, type Model } from './models';
import { Vehicle, type Rig } from './physics';
import { WHEELS, driver, steeringWheel, tractorBody, wheel } from './tractorModel';
import { SHELTER, rideY, rng } from './world';

/** Har bir arava: og'irligi, o'qigacha masofa, ish paytidagi qarshilik, to'qnashuv nuqtalari */
export const RIGS: Record<ToolId, Rig> = {
  harrow: { mass: 1500, axle: 2.6, drag: 17000, body: [{ x: 0, z: -3, r: 1.5 }, { x: -2.4, z: -3, r: 0.8 }, { x: 2.4, z: -3, r: 0.8 }] },
  planter: { mass: 1800, axle: 4.1, drag: 9000, body: [{ x: 0, z: -3, r: 1.2 }, { x: -2, z: -3.4, r: 0.9 }, { x: 2, z: -3.4, r: 0.9 }] },
  baler: { mass: 2800, axle: 2.9, drag: 8000, body: [{ x: 0, z: -2.9, r: 1.55 }, { x: -2.7, z: -1.5, r: 0.6 }, { x: 2.7, z: -1.5, r: 0.6 }] },
  cart: { mass: 1300, axle: 5.2, drag: 0, body: [{ x: 0, z: -2.6, r: 1.3 }, { x: 0, z: -5.2, r: 1.3 }, { x: 0, z: -7.8, r: 1.3 }] },
};
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- Traktor ---------- */
export class Tractor {
  root = new THREE.Group();
  phys = new Vehicle(); man: THREE.Group; helm = new THREE.Group(); screen: THREE.Mesh; private lift = 1; private tip = 0; private tilt = 0;
  private wheels: { o: THREE.Object3D; r: number; front: boolean; right: boolean }[] = [];
  tools = {} as Record<ToolId, { pivot: THREE.Group; axle: number; }>;
  cartLoad: THREE.InstancedMesh[] = [];

  constructor(scene: THREE.Scene, baleModel: Model) {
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
  select(id: ToolId, fm: Farm) { for (const [k, t] of Object.entries(this.tools)) t.pivot.visible = k === id; this.phys.trail = fm.a; this.lift = 1; }
  rig(fm: Farm): Rig { const r = RIGS[fm.tool]; return fm.tool === 'cart' ? { ...r, mass: r.mass + fm.cart.length * 280 } : r; }
  toolPos(fm: Farm) { return this.phys.axle(fm, RIGS[fm.tool]); }

  /** Fizika holatini ekranga ko'chiradi. down — vosita yerga tushirilganmi */
  pose(fm: Farm, dt: number, down: boolean) {
    const p = this.phys, r = this.root;
    r.position.set(fm.x, p.y, fm.z); r.rotation.set(-p.pitch, fm.a, p.roll, 'YXZ'); r.updateMatrixWorld();
    // Har bir g'ildirak o'z ostidagi yerga tegib turadi, gavda esa prujinada
    this.wheels.forEach(w => {
      const k = w.front ? (w.right ? 1 : 0) : w.right ? 3 : 2, q = w.front ? WHEELS.front : WHEELS.rear;
      V.set((w.right ? -1 : 1) * q.x, 0, q.z).applyMatrix4(r.matrixWorld); const gap = p.wheels[k] - V.y; w.o.position.y = q.R + Math.max(-0.24, Math.min(0.24, gap));
      w.o.children[0].rotation.x += (p.v / w.r + (w.front ? 0.6 : 1) * p.spin * 9 * Math.sign(p.gas)) * dt;
      if (w.front) { const t = Math.tan(p.steer); w.o.rotation.y = -Math.atan(t / (1 + (w.right ? -1 : 1) * 0.34 * t)); }
    });
    this.helm.rotation.z = -p.steer * 5.2;
    // Arava yer relyefiga moslashadi, borona va seyalka ishlamaganda ko'tariladi
    const g = RIGS[fm.tool], t = this.tools[fm.tool].pivot, [ax, az] = this.toolPos(fm), S = Math.sin(p.trail), C = Math.cos(p.trail);
    this.lift += ((down || fm.tool === 'cart' || fm.tool === 'baler' ? 0 : 1) - this.lift) * Math.min(1, dt * 4);
    const hy = V.set(0, 0, -1.2).applyMatrix4(r.matrixWorld).y, wide = 1.2, l = rideY(ax + C * wide, az - S * wide), q = rideY(ax - C * wide, az + S * wide), ay = (l + q) / 2 + this.lift * (fm.tool === 'harrow' ? 0.42 : 0.24);
    this.tip += (Math.atan2(ay - hy, g.axle) - this.tip) * Math.min(1, dt * 9); this.tilt += (Math.atan2(l - q, wide * 2) - this.tilt) * Math.min(1, dt * 9);
    t.rotation.set(this.tip + p.pitch, wrap(p.trail - fm.a), this.tilt - p.roll, 'YXZ');
  }
  showLoad(list: CropId[]) { fillBales(this.cartLoad, list, i => [(i % 2 ? 0.68 : -0.68), 1.9, -2.7 - Math.floor(i / 2) * 1.65, Math.PI / 2]); }
}

/* ---------- Presslar ---------- */
const TINT: Record<CropId, THREE.Color> = { beda: new THREE.Color(0x9fd35a), bugdoy: new THREE.Color(0xffe08a) };
export function baleSet(m: Model, max: number): THREE.InstancedMesh[] {
  return m.map(p => { const mat = (p.mat as THREE.MeshLambertMaterial).clone(); const o = new THREE.InstancedMesh(p.geo, mat, max); o.setColorAt(0, TINT.beda); o.count = 0; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; });
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
/** at(i) → [x, y, z, burilish, dumalash] */
export function fillBales(set: THREE.InstancedMesh[], list: CropId[], at: (i: number) => [number, number, number, number, number?]) {
  for (const o of set) {
    o.count = Math.min(list.length, o.instanceMatrix.count);
    for (let i = 0; i < o.count; i++) { const [x, y, z, r, t = 0] = at(i); o.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(t, r, 0, 'YXZ')), ONE)); o.setColorAt(i, TINT[list[i]]); }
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
