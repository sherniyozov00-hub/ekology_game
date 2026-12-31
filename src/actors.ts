// Harakatlanadigan narsalar: traktor va aravalarning ko'rinishi, presslar, dalalar, chang va tutun.
import { GATE, REEL, baler, digger, dish, flatbed, harrow, mower, picker, planter, sprayer, steel, tyre } from './implements';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { laneEast, BIG_CART, COMBINE, HARVESTER, CROPS, FIELDS, RULES, TRACTORS, type CropId, type Produce, type ToolId } from './config';
import { isComb, bare, cellAt, cellPos, ch, cw, halfOf, isBig, lookOf, under, type Farm, light } from './farm';
import { LOOKS, SoilMap, wildMaterial, type Rect, type Spot3 } from './soil';
import { APPLES, cans, crate, eggs, plotSign, yardCorner } from './plants';
import { seedling, seedlings, type Kit } from './ekin';
import { box, footing, group, joined, rig, solid, type Model } from './models';
import { roadGap } from './map';
import type { Jet } from './irrigation';
import { BALE_R, HARVEST, HULLS, MOTO, TRACTOR, Vehicle, type Chassis, type Rig } from './physics';
import { BED, cabDriver, motoWheel, muravey, rider } from './muravey';
import { GLASS, Outfit } from './tuning';
import { PARTS, boost, type Plate, type Tune } from './tunes';
import { fleetBody } from './fleet';
import { Salon, helm, moody } from './salon';
import { FORE, KLASS, RIMMAT, gear, glass, glossy, SEAT, Track, WHEELS, klass, klassLabels, wheel } from './tractorModel';
import { slice, wings } from './wings';
import { COMBINED, OUTLINE, rim, type Spot2 } from './outline';
import { SHELTER, addWall, appleTree, groundY, hitAt, rideY, rng, type Wall } from './world';

/** Har bir arava: og'irligi, o'qigacha masofa, ish paytidagi qarshilik. Chetlari src/outline.ts da */
export const RIGS: Record<ToolId, Rig> = {
  plow: { mount: true, mass: 1700, axle: 3.4, drag: 12500, body: [] },
  harrow: { mount: true, mass: 1500, axle: 2.6, drag: 9500, body: [] },
  leveler: { mass: 2100, axle: 7.4, work: 5, drag: 9000, body: [] },
  planter: { mass: 1800, axle: 4.1, drag: 6500, body: [] },
  sprayer: { mount: true, mass: 1500, axle: 2.45, drag: 300, body: [] },
  // O'rgich oldinda: work manfiy — ish joyi tirkama nuqtasidan oldinga
  mower: { mount: true, mass: 1900, axle: 2, work: -7.1, drag: 5200, body: [] },
  picker: { mass: 1700, axle: 4.3, work: 2.7, drag: 900, body: [] },
  baler: { mass: 2800, axle: 2.9, drag: 5500, body: [] },
  digger: { mass: 2200, axle: 3.6, drag: 8500, body: [] },
  cart: { mass: 1300, axle: 5.2, drag: 0, body: [] },
};
/** Plug korpuslari: o'rtadan yon masofa va uzunasiga joyi (tirkama nuqtasidan) */
export const bodies = (big: boolean) => { const n = big ? 14 : 10; return Array.from({ length: n }, (_, i) => ({ x: ((n - 1) / 2 - i) * 0.5, z: -1.55 - i * (big ? 0.3 : 0.4) })); };
const LIFT: Record<ToolId, number> = { plow: 0.62, harrow: 0.45, leveler: 0, planter: 0.38, sprayer: 0.25, mower: 0, picker: 0, baler: 0, digger: 0, cart: 0 };
const LITTLE = 0.56;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- Traktor ---------- */
export class Tractor {
  root = new THREE.Group();
  phys = new Vehicle(); man: THREE.Group; private crew: THREE.Group[] = []; helm = new THREE.Group(); screen: THREE.Mesh; private frame = new THREE.Group(); lift = 1; private heads: THREE.Object3D[] = []; private tanks: THREE.Object3D[] = []; /** yig'iladigan qismlar: k — burilishi, axis — qaysi o'q atrofida, slide — yig'ilganda shuncha siljiydi */ folds: { o: THREE.Object3D; k: number; axis?: 'y' | 'z'; slide?: [number, number, number]; shrink?: boolean; at?: THREE.Vector3 }[] = []; private spins: { id: ToolId; o: THREE.Object3D; axis: 'x' | 'y'; k: number }[] = []; private gates: THREE.Object3D[] = []; private gate = 9; private tip = 0; private tilt = 0; private mounds: THREE.Mesh[] = []; private pile = 0;
  private bodies: { root: THREE.Group; wheels: { o: THREE.Object3D; r: number; front: boolean; right: boolean; track?: Track }[] }[] = []; kind = 0;
  private shells: Chassis[] = [];
  /** v — oddiy va katta turi */
  private rolls: { id: ToolId; o: THREE.Object3D }[] = [];
  tools = {} as Record<ToolId, { pivot: THREE.Group; axle: number; v: [THREE.Group, THREE.Group] }>;
  /** seat — kabinasi baland traktorda o'rindiq, rul va ko'z shuncha yuqori va oldinda */
  seat = 0; fore = 0; private column = new THREE.Group(); cartLoad: Goods; /** muravey kuzovidagi yuk: kichikroq press va yashiklar */ little: Goods; bed = new THREE.Group(); jack = 0; turned = 0;

  constructor(scene: THREE.Scene, goods: GoodsModel) {
    this.man = new THREE.Group(); this.man.add(this.crew[0] = group(cabDriver())); this.root.add(this.man);
    const column = this.column; column.position.set(0, 2.08, 0.56); column.rotation.x = 0.72 - Math.PI; column.rotation.y = 0; column.add(this.helm); this.root.add(column);
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.19).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0x223322 })); this.screen.position.set(-0.42, 2.34, 0.483); this.root.add(this.screen); { const m = new THREE.MeshLambertMaterial({ color: 0x15181b }), k = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.23, 0.028), m), leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), m); k.position.z = 0.017; leg.position.set(0.02, -0.22, 0.09); leg.rotation.x = 0.55; this.frame.add(k, leg); this.screen.add(this.frame); }   // Klass kabinasida xarita ekrani muallaq turmasin
    this.body(0);
    // Yo'lda qanotlari yuqoriga yig'iladi: keng vosita ham tor yo'l va darvozadan bemalol o'tadi. H — o'rta qismining yarim eni, y — oshiq-moshig'i
    const wing = (v: THREE.Object3D, H: number, y: number) => { const w = wings(v, H, y); w.forEach((o, i) => this.folds.push({ o, k: (i ? 1 : -1) * 1.42 })); return w; };
    { // Borona butunicha ko'tariladi. Selkaning ikki cheti ko'tarilib, o'rtasining ustiga taxlanadi. Pressda faqat oldingi yig'gichi yig'iladi
      const comb = (W: number) => { const v = rig(harrow(W)); wing(v, 1.7, 0.55); return v; }, seed = (W: number) => { const v = rig(planter(W)), H = W / 4; wings(v, H, 0).forEach((o, i) => this.folds.push({ o, k: 0, slide: [(i ? -1 : 1) * (H + 0.04), 1.62, 0] })); return v; };
      const press = (W: number, big: boolean) => { const { frame, head, gate } = baler(W, big), v = new THREE.Group(), front = new THREE.Group(), door = new THREE.Group(); door.position.set(0, ...GATE(big)); door.add(group(joined(gate))); this.gates.push(door); const h = rig(head); wing(h, 1.6, 0.5); front.add(h); v.add(rig(frame), front, door); this.heads.push(front); return v; };
      this.add('harrow', 2.6, comb(7), comb(10)); this.add('planter', 4.1, seed(7), seed(10)); this.add('baler', 2.9, press(6.6, false), press(9.4, true));
    }
    { // Yig'gich: tishli old qismi alohida, richag bosilganda faqat u tushadi
      const mk = (W: number) => { const m = digger(W), v = new THREE.Group(), head = new THREE.Group(), h = rig(m.head); wing(h, 1.7, 0.5); head.add(h); v.add(rig(m.frame), head); this.heads.push(head); return v; };
      this.add('digger', 3.6, mk(6.6), mk(9.4));
    }
    { // Purkagich: ikki qanoti ikki bukilib ko'tariladi, dalada to'liq yoyiladi
      const mk = (W: number) => { const m = sprayer(W), v = new THREE.Group(); v.add(rig(m.frame)); for (const i of [0, 1]) { const s = i ? 1 : -1, a = new THREE.Group(), b = new THREE.Group(); a.position.set(s * m.hinge[0], m.hinge[1], m.hinge[2]); b.position.x = s * m.reach; a.add(group(joined(m.inner[i])), b); b.add(group(joined(m.outer[i]))); v.add(a); this.folds.push({ o: a, k: s * 1.5 }, { o: b, k: -s * 3.02 }); } return v; };
      this.add('sprayer', 2.45, mk(12), mk(16));
    }
    { // O'rgich: jatka oldinda, richag uni ko'taradi, barabani aylanadi
      const mk = (W: number) => { const m = mower(W), tank = group(joined(m.frame)), v = new THREE.Group(), head = new THREE.Group(), reel = new THREE.Group(), turn = joined(m.reel), H = 1.75, y = 0.75, body = group(joined(m.head)), sides = wing(body, H, y); reel.position.set(...REEL); head.userData.tilt = -0.045; head.add(body, reel); for (const p of turn) { const o = new THREE.Mesh(slice(p.geo, H, 0)!, p.mat); o.castShadow = true; reel.add(o); sides.forEach((w, i) => { const e = i ? 1 : -1, g = slice(p.geo, H, e as 1 | -1); if (!g) return; const c = new THREE.Group(), q = new THREE.Mesh(g.translate(-e * H, 0, 0), p.mat); q.castShadow = true; c.position.set(0, REEL[1] - y, REEL[2]); c.add(q); w.add(c); this.spins.push({ id: 'mower', o: c, axis: 'x', k: 1.5 }); }); } tank.name = 'idish'; this.tanks.push(tank); v.add(tank, head); this.heads.push(head); this.spins.push({ id: 'mower', o: reel, axis: 'x', k: 1.5 }); return v; };
      this.add('mower', 2, mk(7), mk(10));
    }
    { // Olma tergich: yon to'rlari yo'lda yuqoriga yig'iladi, cho'tkalari aylanadi
      const mk = (W: number) => { const m = picker(W), v = new THREE.Group(); v.add(rig(m.frame)); for (const i of [0, 1]) { const s = i ? 1 : -1, a = new THREE.Group(), b = new THREE.Group(); a.position.set(s * m.hinge[0], m.hinge[1], m.hinge[2]); b.position.set(s * m.at[0], m.at[1], m.at[2]); b.add(group(joined(m.brush))); a.add(group(joined(m.arm[i])), b); v.add(a); this.folds.push({ o: a, k: s * 1.15 }); this.spins.push({ id: 'picker', o: b, axis: 'y', k: s * 2.2 }); } return v; };
      this.add('picker', 4.3, mk(6.8), mk(10));
    }
    { // Dlinnabaza: uzun rama, o'rtasida tekislovchi pichoqlar. Richag faqat pichoqlarni tushiradi
      const mk = (big: boolean) => { const m = levelerModel(big), v = new THREE.Group(), head = new THREE.Group(); { const h = group(m.blade); wing(h, 1.75, 0.5); head.add(h); } v.add(rig(m.frame), head); this.heads.push(head); const h = heap(big ? 9 : 6.2); v.add(h); this.mounds.push(h); return v; };
      this.add('leveler', 7.4, mk(false), mk(true));
    }
    { // Plug yo'lda traktor ortiga qator bo'lib buriladi: yon tomonga chiqib turmaydi
      const mk = (big: boolean) => { const m = plowModel(big), v = group(joined(m.hitch)), turn = new THREE.Group(), body = rig(m.beam), [x, z] = m.mid; body.position.set(-x, 0, -z); turn.position.set(x, 0, z); turn.add(body); const tele = group(joined(m.cross)); v.add(turn, tele); this.folds.push({ o: tele, k: 0, shrink: true }, { o: turn, k: 0.2 - m.yaw, axis: 'y', slide: [-x, 0, -1.35 - m.long / 2 - z] }); return v; };
      this.add('plow', 3.4, mk(false), mk(true));
    }
    // Arava: press va yashik tashish uchun ochiq platforma
    const cart = flatbed();
    // Katta arava: temir ramali, baland to'siqli, uch o'qli — yuk ikki qavat teriladi
    const G2 = 0x3f8f4a, wagon: Model = [box(2.8, 0.2, 7.3, 0x8d979d, 0, 1.05, -5.2), box(0.18, 0.18, 2, 0x343a40, 0, 0.75, -0.9), box(0.22, 0.3, 7.1, 0x343a40, 0.7, 0.82, -5.2), box(0.22, 0.3, 7.1, 0x343a40, -0.7, 0.82, -5.2)];
    for (const z of [-1.6, -8.8]) { for (const x of [-1.32, -0.45, 0.45, 1.32]) wagon.push(box(0.1, 2.8, 0.1, G2, x, 2.45, z)); for (const y of [1.6, 2.4, 3.2, 3.82]) wagon.push(box(2.75, 0.12, 0.08, G2, 0, y, z)); }
    for (const x of [-1.42, 1.42]) { wagon.push(box(0.07, 0.42, 7.2, G2, x, 1.32, -5.2), box(0.03, 0.08, 7.1, 0xf3eee0, x * 1.02, 1.36, -5.2)); for (const z of [-3.9, -6.3]) wagon.push(box(0.09, 0.55, 0.1, 0x343a40, x, 1.36, z)); for (const z of [-3.4, -6.5, -7.7]) wagon.push(...tyre(x * 0.86, z, 0.54, 0.36)); }
    const c0 = rig(cart), c1 = rig(wagon), rolls = (zs: number[], r: number): [number, number, number, number][] => zs.flatMap(z => [-1.2, 1.2].map(x => [x, z, r, 0.34] as [number, number, number, number])); c0.add(footing(rolls([-3.2, -7.2], 0.5), [1.1, -8.4, -1.9])); c1.add(footing(rolls([-3.4, -6.5, -7.7], 0.54), [1.1, -8.4, -1.9])); this.add('cart', 5.2, c0, c1); this.cartLoad = new Goods(this.tools.cart.pivot, goods, BIG_CART); this.bed.scale.setScalar(LITTLE); this.tools.cart.pivot.add(this.bed); this.little = new Goods(this.bed, goods, 6);
    for (const [id, t] of Object.entries(this.tools)) { this.root.add(t.pivot); t.pivot.traverse(o => { if (o.userData.roll) this.rolls.push({ id: id as ToolId, o }); if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)) { const m = o.material as THREE.MeshLambertMaterial; if (m.type === 'MeshLambertMaterial' && m.vertexColors && !m.map) o.material = gear; } }); }
    for (const f of this.folds) { f.at = f.o.position.clone(); this.fold(f, 1); }   // boshida qanotlar yig'ilgan
    scene.add(this.root);
  }
  private add(id: ToolId, axle: number, small: THREE.Group, big: THREE.Group) { const pivot = new THREE.Group(); pivot.position.z = -1.2; pivot.add(small, big); big.visible = false; this.tools[id] = { pivot, axle, v: [small, big] }; }
  private fold(f: Tractor['folds'][number], e: number) { f.o.rotation[f.axis ?? 'z'] = f.k * e; if (f.shrink) f.o.scale.x = 1 - e * 0.9; if (f.slide) { const [x, y, z] = f.slide, u = Math.min(1, e * 2), w = Math.max(0, e * 2 - 1), up = y > 0; f.o.position.set(f.at!.x + x * (up ? w : e), f.at!.y + y * (up ? u : e), f.at!.z + z * e); } }
  /** Traktor turini almashtiradi: kuzov va g'ildiraklar birinchi ishlatilganda yasaladi */
  body(kind: number) {
    if (!this.bodies[kind]) {
      const root = new THREE.Group(), spec = WHEELS[kind], b = { root, wheels: [] as Tractor['bodies'][number]['wheels'] }; const moto = spec.moto ? muravey(kind) : null; root.add(moto ? group(moto.body) : kind === KLASS ? group(klass('klass')) : group(fleetBody(kind))); if (moto) root.add(moto.signs); if (kind === KLASS) root.add(klassLabels());
      for (const s of [-1, 1]) for (const front of spec.crawler ? [false] : [true, false]) {
        if (moto && front && s < 0) continue;   // old g'ildiragi bitta
        const w = front ? spec.front : spec.rear, hub = new THREE.Group(); hub.position.set(s * w.x, w.R, front ? spec.tail ?? w.z : w.z);
        if (moto) { const axis = new THREE.Group(); axis.add(group(motoWheel(w.R, w.W, s, front && !spec.dual))); if (!front && spec.dual) { const o = group(motoWheel(w.R, w.W, s)); o.position.x = s * (w.W + 0.03); axis.add(o); } hub.add(axis); if (front) hub.add(group(moto.front)); b.wheels.push({ o: hub, r: w.R, front, right: s < 0 }); }
        else if (kind === KLASS) { const axis = new THREE.Group(), o = group(klass(front ? 'klass_front' : 'klass_rear')); o.rotation.y = s < 0 ? Math.PI : 0; axis.add(o); hub.add(axis); b.wheels.push({ o: hub, r: w.R, front, right: s < 0 }); }
        else if (!front && spec.track) { const t = new Track(s, spec.crawler); hub.position.set(s * (spec.crawler ? w.x : 1.04), 0, 0); hub.add(t.root); b.wheels.push({ o: hub, r: 0, front, right: s < 0, track: t }); }
        else { const axis = new THREE.Group(); axis.add(group(wheel(w.R, w.W, w.lugs, s))); if (!front && spec.dual) { const o = group(wheel(w.R, w.W * 0.95, w.lugs, s)); o.position.x = s * (w.W + 0.1); axis.add(o); } hub.add(axis); b.wheels.push({ o: hub, r: w.R, front, right: s < 0 }); }
        root.add(hub);
      }
      { const at = b.wheels.map(w => { const p = w.o.position, q = w.front ? spec.front : spec.rear, two = !w.front && spec.dual ? q.W * 0.5 + 0.05 : 0; return [p.x + Math.sign(p.x) * two, p.z, w.track ? 1.5 : q.R, (w.track ? 0.55 : q.W) + two * 2] as [number, number, number, number]; }), zs = at.map(q => q[1]);
        root.add(footing(at, [Math.max(...at.map(q => Math.abs(q[0]))), Math.min(...zs) - (moto ? 0.6 : 0.4), Math.max(...zs) + (spec.crawler ? 1.4 : 0.4)])); }
      this.bodies[kind] = b; this.root.add(root);
    }
    this.kind = kind; this.seat = SEAT[kind] ?? 0; const moto = !!WHEELS[kind].moto, fore = this.fore = FORE(kind); { const n = moto ? kind - 9 : 0; if (!this.crew[n]) this.man.add(this.crew[n] = group(rider(kind))); this.crew.forEach((c, i) => { c.visible = i === n; }); this.man.position.set(0, moto ? 0 : this.seat, moto ? 0 : fore); } this.column.visible = !moto; this.column.position.set(0, 2.08 + this.seat, 0.56 + this.seat); if (moto) { this.screen.position.set(0, 1.27, WHEELS[kind].front.z - 0.42); this.screen.rotation.x = 0.5; this.screen.scale.setScalar(0.62); } else { this.screen.position.set(-0.42, 2.34 + this.seat, 0.483 + this.seat); this.screen.rotation.x = 0; this.screen.scale.setScalar(1); } this.bodies.forEach((b, i) => { b.root.visible = i === kind; }); const p = this.phys; this.tuned(kind, this.outfit[kind]?.tune ?? {});
    p.car = moto ? MOTO[kind - 10] : this.shells[kind] ??= { ...TRACTOR, body: HULLS[kind] ?? HARVEST };
  }
  /** Tuningning haydashga ta'siri: motor, balon, yuk toshlari */
  private tuned(kind: number, tune: Tune) { const t = TRACTORS[kind] ?? HARVESTER, b = boost(tune), p = this.phys; p.power = t.power * b.power; p.fast = t.top * b.fast; p.agile = t.turn; p.hold = t.grip * b.grip; }
  look(kind: number) { return this.bodies[kind].root; }
  /** Tuning: kerakli qismlar o'rnatiladi. O'zgarmagan bo'lsa, hech narsa qilinmaydi */
  salon: (Salon | undefined)[] = []; private wheel = -1; private grip(style: number) { if (style === this.wheel) return; this.wheel = style; this.helm.clear(); this.helm.add(helm(style)); }
  outfit: (Outfit | undefined)[] = []; private worn: string[] = []; private panes: THREE.MeshStandardMaterial[] = []; private rims: THREE.MeshStandardMaterial[] = []; private inCab = false; private wag = 0; private wasV = 0; /** 0 — kunduz, 1 — tun */ dark = 0;
  dress(kind: number, tune: Tune, plate: Plate, kit = 0): boolean {
    if (kind === this.kind) this.tuned(kind, tune);
    if (kind === this.kind) this.grip(tune.helm ?? 0); const key = JSON.stringify([tune, plate, kit]); if (this.worn[kind] === key) return false; this.worn[kind] = key; const now = this.kind; if (!this.bodies[kind]) { this.body(kind); if (now !== kind) this.body(now); }
    const root = this.bodies[kind].root; this.outfit[kind]?.dispose();
    if (!this.panes[kind]) { // oynasi va diski boshqa traktorlardan alohida bo'yaladi
      const pane = this.panes[kind] = glossy(glass.clone(), 1.2), rim = this.rims[kind] = glossy(RIMMAT.clone(), 0.5); root.traverse(o => { const m = o as THREE.Mesh; if (m.material === glass) m.material = pane; else if (m.material === RIMMAT) m.material = rim; });
    }
    const paint = PARTS.rim.opts[tune.rim ?? 0].c!, metal = tune.rim === 2 || tune.rim === 3 || tune.rim === 8, rim = this.rims[kind]; rim.color.setHex(tune.rim ? paint : 0xffffff); rim.metalness = metal ? 0.85 : 0; rim.roughness = metal ? 0.2 : 0.42; if (kind === KLASS) this.redisk(root, tune.rim ? paint : null);
    { const k = [1, 1.1, 0.9, 1.26][tune.tyre ?? 0]; for (const w of this.bodies[kind].wheels) if (!w.track) w.o.children[0].scale.x = k; }
    this.pane(kind, tune.tint ?? 0); const o = this.outfit[kind] = new Outfit(kind, { ...tune }, plate, root.children[0]); root.add(o.root); if (WHEELS[kind].moto) return true; this.salon[kind]?.dispose(); const s = this.salon[kind] = new Salon(kind, tune, kit); s.fine.visible = this.inCab; root.add(s.root); return true;
  }
  /** Klass diski modelda qizil rangda bo'yalgan: shu nuqtalargina boshqa rang oladi, zavod rangi saqlab qo'yiladi */
  private redisk(root: THREE.Object3D, c: number | null) {
    const to = new THREE.Color(c ?? 0); root.traverse(o => { const m = o as THREE.Mesh, a = m.isMesh && m.geometry.attributes.color as THREE.BufferAttribute; if (!a || m.parent === root.children[0]) return; const was = (m.geometry.userData.was ??= (a.array as Float32Array).slice()) as Float32Array, p = a.array as Float32Array; let any = false;
      for (let i = 0; i < p.length; i += 3) { if (was[i] < 0.2 || was[i + 1] > was[i] * 0.4) continue; any = true; const k = was[i] / 0.45; if (c === null) { p[i] = was[i]; p[i + 1] = was[i + 1]; p[i + 2] = was[i + 2]; } else { p[i] = to.r * k; p[i + 1] = to.g * k; p[i + 2] = to.b * k; } } if (any) a.needsUpdate = true; });
  }
  private pane(kind: number, t: number) { const g = GLASS[t] ?? GLASS[0], m = this.panes[kind]; if (!m) return; m.color.setHex(g.c); m.opacity = this.inCab ? g.i : g.o; m.metalness = t >= 4 ? 0.9 : 0; m.roughness = t >= 4 ? 0.03 : 0.06; m.userData.t = t; }
  /** Kabina ichidan qaralganda oyna tiniqroq, lekin tonirovka baribir seziladi */
  indoors(on: boolean) { this.inCab = on; for (const s of this.salon) if (s) s.fine.visible = on; this.panes.forEach((m, k) => this.pane(k, (m.userData.t as number) ?? 0)); }
  /** Oddiy yoki katta vositani ko'rsatadi */
  sizes(fm: Farm) { for (const o of this.tanks) o.visible = this.kind !== COMBINE; for (const [k, t] of Object.entries(this.tools)) { const b = isBig(fm, k as ToolId); t.v[0].visible = !b; t.v[1].visible = b; } if (WHEELS[this.kind].moto) for (const v of this.tools.cart.v) v.visible = false; }
  select(id: ToolId, fm: Farm) { this.sizes(fm); for (const [k, t] of Object.entries(this.tools)) t.pivot.visible = k === id; this.phys.trail = fm.a; this.lift = 1; }
  /** hard — tuproq qattiqligi. Yig'ilgan don, press kamerasi va idishdagi dori ham og'irlik qo'shadi: yuklangan traktor sekinroq tezlashadi */
  rig(fm: Farm, hard = 1): Rig {
    if (WHEELS[this.kind].moto) return { mount: true, mass: 40 + fm.cart.length * 95, axle: -0.9, drag: 0, body: [] };
    const r = RIGS[fm.tool], big = isBig(fm, fm.tool), load = fm.tool === 'cart' ? fm.cart.length * 280 : fm.tool === 'mower' ? Math.min(2600, fm.don * 4) : fm.tool === 'sprayer' ? 250 + Math.min(900, fm.dori[fm.kind] * 3) : fm.tool === 'baler' ? 340 * Math.min(1, Math.max(0, ...['bugdoy', 'beda', 'makka', 'paxta', 'kungaboqar'].map(c => (fm.part[c as CropId] ?? 0) / CROPS[c as CropId].per))) : 0;
    const e = Math.round(this.lift * this.lift * (3 - 2 * this.lift) * 40) / 40; return { ...r, key: fm.tool + big + (isComb(fm) ? 'k' : ''), body: this.rim(fm, e), full: () => rim(isComb(fm) ? COMBINED : OUTLINE[fm.tool][big ? 1 : 0], e, true), mass: r.mass * (big && fm.tool !== 'cart' ? 1.35 : 1) + load, drag: r.drag * (big && fm.tool !== 'cart' ? 1.4 : 1) * hard };
  }
  private edge = { key: '', e: -1, l: [] as Spot2[] };
  private rim(fm: Farm, e: number): Spot2[] { const k = fm.tool + isBig(fm, fm.tool) + isComb(fm); if (this.edge.key !== k || this.edge.e !== e) this.edge = { key: k, e, l: rim(isComb(fm) ? COMBINED : OUTLINE[fm.tool][isBig(fm, fm.tool) ? 1 : 0], e) }; return this.edge.l; }
  /** Shu holatda vositaning cheti to'siqqa eng ko'pi bilan necha metr botadi */
  private dips(fm: Farm, lift: number): number { const S = Math.sin(this.phys.trail), C = Math.cos(this.phys.trail), x = fm.x - Math.sin(fm.a) * 1.2, z = fm.z - Math.cos(fm.a) * 1.2; let d = 0; for (const b of rim(isComb(fm) ? COMBINED : OUTLINE[fm.tool][isBig(fm, fm.tool) ? 1 : 0], lift * lift * (3 - 2 * lift))) d = Math.max(d, hitAt(x + S * b.z + C * b.x, z + C * b.z - S * b.x, b.r)?.depth ?? 0); return d; }
  /** Press orqa qopqog'ini ochib, tayyor o'ramni tashlaydi */
  eject() { this.gate = 0; }
  /** Vosita yerga ishlov berayotgan nuqta */
  toolPos(fm: Farm) { const r = WHEELS[this.kind].moto ? this.rig(fm) : RIGS[fm.tool]; return this.phys.axle(fm, r, r.work ?? r.axle); }

  /** Tekislagich oldida to'planib boradigan tuproq uyumi: 0 — yo'q, 1 — to'la */
  push(on: boolean, dt: number, v: number) { this.pile += ((on ? 1 : 0) - this.pile) * Math.min(1, dt * (on ? 0.9 : 2.5)); for (const m of this.mounds) { m.visible = this.pile > 0.04; m.scale.set(1, this.pile * (1 + Math.sin(performance.now() * 0.011) * 0.05 * Math.min(1, v)), 0.5 + this.pile * 0.5); } }

  /** Fizika holatini ekranga ko'chiradi. down — vosita yerga tushirilganmi */
  pose(fm: Farm, dt: number, down: boolean) {
    const p = this.phys, r = this.root;
    r.position.set(fm.x, p.y + this.jack, fm.z); r.rotation.set(-p.pitch, fm.a, p.roll, 'YXZ'); r.updateMatrixWorld();
    // Har bir g'ildirak o'z ostidagi yerga tegib turadi, gavda esa prujinada
    const spec = WHEELS[this.kind]; this.bodies[this.kind].wheels.forEach(w => {
      const k = w.front ? (w.right ? 1 : 0) : w.right ? 3 : 2, q = w.front ? spec.front : spec.rear, tail = w.front ? spec.tail : undefined;
      V.set((w.right ? -1 : 1) * q.x, 0, tail ?? q.z).applyMatrix4(r.matrixWorld); const gap = (tail ? rideY(V.x, V.z) + this.jack : p.wheels[k]) - V.y; w.o.position.y = (w.track ? 0 : q.R) + Math.max(-0.24, Math.min(0.24, gap));
      if (w.track) { w.track.roll((p.v + p.spin * 4 * Math.sign(p.gas)) * dt); return; }
      w.o.children[0].rotation.x += (p.v / w.r + (w.front ? 0.6 : 1) * p.spin * 9 * Math.sign(p.gas)) * dt;
      if (w.front) { const t = Math.tan(p.steer); w.o.rotation.y = (tail ? 1 : -1) * Math.atan(t / (1 + (w.right ? -1 : 1) * 0.34 * t)); }
    });
    this.helm.rotation.z = -this.turned; this.wag += dt; { const g = dt > 0 ? (p.v - this.wasV) / Math.max(dt, 0.008) : 0; this.wasV = p.v; this.outfit[this.kind]?.step(dt, this.wag, p.v, Math.max(-6, Math.min(6, g)), Math.max(-6, Math.min(6, p.v * p.v * Math.tan(p.steer) / 2.78)), this.dark, this.inCab); const s = this.salon[this.kind]; if (s) { s.step(dt, p.v, p.rpm, Math.max(-6, Math.min(6, p.v * p.v * Math.tan(p.steer) / 2.78))); moody(this.dark, this.outfit[this.kind]!.tune); } }
    if (spec.moto) { this.tools.cart.pivot.rotation.set(0, 0, 0); return; }
    // Arava yer relyefiga moslashadi, borona va seyalka ishlamaganda ko'tariladi
    const g = RIGS[fm.tool], t = this.tools[fm.tool].pivot, front = (g.work ?? 0) < 0, [ax, az] = this.phys.axle(fm, g, front ? g.work : g.axle), S = Math.sin(p.trail), C = Math.cos(p.trail);
    { const to = down || fm.tool === 'cart' ? 0 : 1, next = this.lift + Math.max(-dt * 1.3, Math.min(dt * 1.1, to - this.lift)); if (Math.abs(next - this.lift) > 1e-4) { const d = this.dips(fm, next); if (d < 0.05 || d <= this.dips(fm, this.lift) + 0.002) this.lift = next; } }   // qanot yoyilganda daraxt yoki panjaraga tegadigan bo'lsa, joy ochilguncha kutadi
    const eased = this.lift * this.lift * (3 - 2 * this.lift); for (const h of this.heads) { h.position.y = eased * 0.4; h.rotation.x = eased * ((h.userData.tilt as number) ?? 0.1); }
    const hy = V.set(0, 0, -1.2).applyMatrix4(r.matrixWorld).y, wide = 1.2, l = rideY(ax + C * wide, az - S * wide), q = rideY(ax - C * wide, az + S * wide), ay = (l + q) / 2 + eased * LIFT[fm.tool] + (fm.tool === 'plow' ? -0.03 : 0);
    if (this.gate < 3) { this.gate += dt; const q = this.gate, o = q < 0.28 ? q / 0.28 : q < 1.5 ? 1 : Math.max(0, 1 - (q - 1.5) / 0.7), e = o * o * (3 - 2 * o); for (const d of this.gates) d.rotation.x = e * 1.25; }
    if (!RIGS[fm.tool].mount || eased < 0.4) for (const q of this.rolls) if (q.id === fm.tool) q.o.rotation.x += p.v / (q.o.userData.roll as number) * dt;   // tirkama g'ildiragi yer bilan aylanadi, ko'tarilganda turadi
    for (const f of this.folds) this.fold(f, eased); for (const q of this.spins) if (q.id === fm.tool) q.o.rotation[q.axis] += q.k * (1 - eased) * (0.8 + Math.abs(p.v)) * dt;
    this.tip += ((front ? -Math.atan2(ay - hy, -g.work!) : Math.atan2(ay - hy, g.axle)) - this.tip) * Math.min(1, dt * 9); this.tilt += (Math.atan2(l - q, wide * 2) - this.tilt) * Math.min(1, dt * 9);
    t.rotation.set(this.tip + p.pitch, wrap(p.trail - fm.a), this.tilt - p.roll, 'YXZ');
  }
  private loadAt(i: number): [number, number, number, number] { if (WHEELS[this.kind].moto) { const [z0, z1, , y] = BED(this.kind), n = (this.kind === 10 ? 2 : 3), row = (z1 - z0) / n; return [(i % 2 ? 0.36 : -0.36) / LITTLE, (y + 0.03) / LITTLE, (z1 - row * (Math.floor(i / 2) + 0.5) + 1.2) / LITTLE, Math.PI / 2]; } const up = i > 7, j = up ? i - 8 : i; return [(j % 2 ? 0.68 : -0.68), up ? 2.5 : 1.15, (up ? -3.5 : -2.7) - Math.floor(j / 2) * 1.65, Math.PI / 2]; }
  showLoad(list: CropId[]) { const m = WHEELS[this.kind].moto; this.cartLoad.fill(m ? [] : list, i => this.loadAt(i)); this.little.fill(m ? list.slice(0, TRACTORS[this.kind].moto) : [], i => this.loadAt(i)); }
  /** Aravadagi i-joyning kartadagi nuqtasi */
  loadPoint(i: number) { const [x, y, z] = this.loadAt(i); return new THREE.Vector3(x, y + 0.75, z).applyMatrix4(WHEELS[this.kind].moto ? this.bed.matrixWorld : this.tools.cart.pivot.matrixWorld); }
}

/* ---------- Presslar ---------- */
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const TINT = Object.fromEntries(Object.entries(CROPS).map(([k, c]) => [k, new THREE.Color(c.tint)])) as Record<CropId, THREE.Color>;
const DRY = new THREE.Color(1.5, 1.12, 0.62);
const HAYTINT: Partial<Record<CropId, THREE.Color>> = { beda: new THREE.Color(0xc3cd73), bugdoy: new THREE.Color(0xf6d583), paxta: new THREE.Color(0xffffff), makka: new THREE.Color(0xb9c26a), kungaboqar: new THREE.Color(0xc9a24a) };
export interface GoodsModel { bale: Model; wood: Model; heap: Model; sut: Model; tuxum: Model; /** qayta ishlashga boradigan chiqindi */ chiqindi: Model }
export const goodsModel = (): GoodsModel => ({ bale: baleModel(), ...crate(), sut: cans(), tuxum: eggs(), chiqindi: litterModel().map(p => ({ ...p, geo: p.geo.clone().scale(0.92, 0.95, 0.72) })) });
/** Press va yashiklar to'plami: at(i) → [x, pastki y, z, burilish, dumalash] */
export class Goods {
  /** Yuk turi → chiziladigan to'plam: o'ram, yashik, sut bidonlari, tuxum fleykalari */
  private sets: Record<'bale' | 'crate' | 'sut' | 'tuxum' | 'chiqindi', THREE.InstancedMesh[]>;
  constructor(root: THREE.Object3D, m: GoodsModel, private max: number) {
    const mk = (parts: Model, tint: boolean) => parts.map(p => { const o = new THREE.InstancedMesh(p.geo, (p.mat as THREE.Material).clone(), max); if (tint) o.setColorAt(0, TINT.beda); o.count = 0; o.visible = false; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; root.add(o); return o; });
    this.sets = { bale: mk(m.bale, true), crate: [...mk(m.wood, false), ...mk(m.heap, true)], sut: mk(m.sut, false), tuxum: mk(m.tuxum, false), chiqindi: mk(m.chiqindi, false) };
  }
  /** Ko'rgazma paytida yashirib turish */
  show(on: boolean) { for (const o of Object.values(this.sets).flat()) o.visible = on && o.count > 0; }
  fill(list: CropId[], at: (i: number) => [number, number, number, number, number?]) {
    const n = { bale: 0, crate: 0, sut: 0, tuxum: 0, chiqindi: 0 };
    list.slice(0, this.max).forEach((c, i) => {
      const [x, y, z, r, t = 0] = at(i), round = CROPS[c].by === 'baler', k = round ? 'bale' : c === 'sut' || c === 'tuxum' || c === 'chiqindi' ? c : 'crate'; M.compose(V.set(x, y + (round ? 0.75 : 0), z), Q.setFromEuler(E.set(round ? t : 0, r, 0, 'YXZ')), ONE);
      for (const o of this.sets[k]) { o.setMatrixAt(n[k], M); if (o.instanceColor) o.setColorAt(n[k], HAYTINT[c] ?? TINT[c]); } n[k]++;
    });
    for (const k of ['bale', 'crate', 'sut', 'tuxum', 'chiqindi'] as const) for (const o of this.sets[k]) { if (!o.count && !n[k]) continue; o.count = n[k]; o.visible = n[k] > 0; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  }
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
/** O'rilgan poya uyumi: bir katak uzunlikda, ustidan somonlar chiqib turadi. z — uyum bo'ylab */
export function heapModel(): THREE.BufferGeometry {
  const r = rng(91), nx = 9, nz = 7, W = 1.9, L = 2.24, p: number[] = [], c: number[] = [], n: number[] = [], H = (i: number, j: number) => { const u = i / nx * 2 - 1; return Math.max(0, 1 - Math.abs(u) ** 2.2) * 0.52 * (0.86 + 0.28 * Math.abs(Math.sin(i * 2.7 + (j % nz) * 4.1))); }, P = (i: number, j: number) => [(i / nx - 0.5) * W + Math.sin((j % nz) * 2.1 + i) * 0.05, H(i, j), (j / nz - 0.5) * L];
  const T = (a: number[], b: number[], d: number[], k: number) => { const e = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...d), new THREE.Vector3(...a))).normalize(); if (e.y < 0) e.multiplyScalar(-1); for (const q of [a, b, d]) { p.push(...q); c.push(k, k * 0.97, k * 0.9); n.push(e.x, e.y, e.z); } };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const k = 0.5 + r() * 0.26, a = P(i, j), b = P(i, j + 1), d = P(i + 1, j), e = P(i + 1, j + 1); T(a, b, d, k); T(d, b, e, k * (0.92 + r() * 0.16)); }
  for (let q = 0; q < 150; q++) { const u = r() * 2 - 1, z = (r() - 0.5) * L, y = Math.max(0, 1 - Math.abs(u) ** 2.2) * 0.52 * 0.95 + 0.02, a = (r() - 0.5) * 2.2 + (r() < 0.25 ? 1.57 : 0), l = 0.16 + r() * 0.26, t = (r() - 0.35) * 0.3, x = u * W / 2, dx = Math.sin(a) * l, dz = Math.cos(a) * l, w = 0.011 + r() * 0.008, k = 0.72 + r() * 0.42; T([x - dx, y - t * 0.4, z - dz], [x + dx + Math.cos(a) * w, y + t, z + dz - Math.sin(a) * w], [x + dx - Math.cos(a) * w, y + t, z + dz + Math.sin(a) * w], k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
/** Zararkunanda qo'ng'iz: katak boshiga uchtadan */
function beetles(): THREE.BufferGeometry {
  const p: Model = []; for (const [x, y, z, a] of [[-0.5, 0, 0.35, 0.4], [0.45, 0.16, -0.2, 2.2], [0.05, 0.3, 0.6, 4]]) for (const [g, c, dz, dy] of [[new THREE.IcosahedronGeometry(0.12, 1).scale(0.86, 0.62, 1.25), 0xe04a1e, 0, 0], [new THREE.IcosahedronGeometry(0.06, 1), 0x1b1512, 0.15, -0.01], [new THREE.BoxGeometry(0.016, 0.02, 0.27), 0x1b1512, -0.01, 0.066]] as [THREE.BufferGeometry, number, number, number][]) { const q = solid(g.translate(0, dy, dz).rotateY(a).translate(x, y, z), c); p.push(q); }
  return joined(p)[0].geo;
}
/** Somonxona: o'ramlar chap bo'lmada, yashiklar o'ng bo'lmada qator-qator taxlanadi. n — shu turdagi nechanchisi */
export const storeSlot = (n: number, round: boolean): [number, number, number, number, number?] => {
  const lay = Math.floor(n / 28), k = n % 28, row = Math.floor(k / 4), col = k % 4, x = 5.3 + col * 1.42, z = -SHELTER.h / 2 + 1.35 + row * 1.6;
  return round ? [SHELTER.x - x - 0.1, 0.22 + lay * 1.34, SHELTER.z + z, Math.PI / 2, lay] : [SHELTER.x + x, 0.22 + lay * 0.92, SHELTER.z + z, 0];
};
/** Uchib o'tadigan buyumlar: aravaga sakragan o'ram, somonxonaga taxlanayotgan yuk, daraxtdan tushgan olma */
export class Fly {
  private list: { c: CropId; apple: boolean; a: THREE.Vector3; b: () => THREE.Vector3; t: number; T: number; h: number; spin: number; end?: () => void }[] = []; private goods: Goods; private red: THREE.InstancedMesh;
  constructor(scene: THREE.Scene, m: GoodsModel) { this.goods = new Goods(scene, m, 24); this.red = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 1), new THREE.MeshPhongMaterial({ color: 0xe03a22, specular: 0x666666, shininess: 40 }), 160); this.red.count = 0; this.red.frustumCulled = false; this.red.castShadow = true; scene.add(this.red); }
  toss(c: CropId, a: THREE.Vector3, b: () => THREE.Vector3, T: number, h: number, end?: () => void, apple = false) { if (this.list.length > 180) { end?.(); return; } this.list.push({ c, a, b, t: 0, T, h, spin: Math.random() * 6, end, apple }); }
  get busy() { return this.list.some(o => !o.apple); }
  step(dt: number) {
    if (!this.list.length && !this.red.count && !this.live) return; for (const o of this.list) o.t += dt / o.T; const done = this.list.filter(o => o.t >= 1); if (done.length) { this.list = this.list.filter(o => o.t < 1); for (const o of done) o.end?.(); }
    const at = (o: Fly['list'][number]) => { const e = o.b(), t = Math.max(0, o.t), k = t * t * (3 - 2 * t); return V.set(o.a.x + (e.x - o.a.x) * k, o.a.y + (e.y - o.a.y) * k + Math.sin(t * Math.PI) * o.h, o.a.z + (e.z - o.a.z) * k); };
    let n = 0; for (const o of this.list) if (o.apple && o.t > 0) { const p = at(o); this.red.setMatrixAt(n++, M.compose(p, Q.setFromEuler(E.set(o.spin + o.t * 5, o.spin, 0)), ONE)); } this.red.count = Math.min(160, n); this.red.instanceMatrix.needsUpdate = true;
    const big = this.list.filter(o => !o.apple).slice(0, 24); this.goods.fill(big.map(o => o.c), i => { const p = at(big[i]); return [p.x, p.y, p.z, big[i].spin * 0 + Math.PI / 2, big[i].t * 3]; }); this.live = big.length > 0;
  }
  private live = false;
}

/* ---------- Dalalar ---------- */
const YOUNG = new THREE.Color(1.22, 1.3, 0.8), RIPE = new THREE.Color(0xffffff), GREEN = new THREE.Color(0.36, 0.74, 0.2), GOLD = new THREE.Color(1.42, 1.14, 0.56), BUD = new THREE.Color(0.42, 0.62, 0.2), TAN = new THREE.Color(1.5, 1.02, 0.7), TULIP = [0xd8262c, 0xf6bf1c, 0xf07ba6, 0xffffff, 0x8b3fb0, 0xf27a22].map(c => new THREE.Color(c));
/** Egat suvi: pushtalar orasida ko'rinadi */
function plowModel(big: boolean): { hitch: Model; beam: Model; /** teleskop to'sin: plug yig'ilganda ichiga kiradi */ cross: Model; mid: [number, number]; yaw: number; long: number } {
  const B = bodies(big), R = 0xd9472b, D = 0x2b3035, S = 0xb7c0c6, a = B[0], b = B[B.length - 1], p: Model = [], h: Model = [], L = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(a.x - b.x, a.z - b.z);
  const beam = box(0.2, 0.22, L + 0.9, R, 0, 0, 0); beam.geo.rotateY(yaw).translate((a.x + b.x) / 2, 0.98, (a.z + b.z) / 2); p.push(beam);
  for (const s of [-1, 1]) { const k = box(0.1, 0.12, 1.9, R); k.geo.rotateX(-0.32).rotateY(s * 0.2).translate(s * 0.24, 1.2, -0.9); h.push(k); } h.push(box(0.8, 0.12, 0.14, D, 0, 0.62, -0.12), box(0.13, 1, 0.13, D, -0.3, 1.05, -0.16), box(0.13, 1, 0.13, D, 0.3, 1.05, -0.16), box(0.74, 0.13, 0.13, D, 0, 1.5, -0.16));
  const cross = box(Math.abs(a.x) * 1.1, 0.16, 0.16, R, a.x * 0.5, 0.98, a.z + 0.1);
  for (const q of B) { // tirgak, ag'dargich (egilgan temir), uchi va pichoq g'ildirakcha
    const leg = box(0.07, 0.8, 0.16, D); leg.geo.rotateX(0.14).translate(q.x, 0.6, q.z); p.push(leg);
    const m = new THREE.PlaneGeometry(0.62, 0.46, 8, 6), v = m.attributes.position; for (let i = 0; i < v.count; i++) { const u = v.getX(i) / 0.62 + 0.5, h = v.getY(i) / 0.46 + 0.5; v.setXYZ(i, q.x + 0.18 - u * 0.44 - h * h * u * 0.14, -0.06 + h * 0.46, q.z + 0.24 - u * 0.5 + Math.sin(h * 2.4) * 0.1 * (0.4 + u)); } const back = m.clone(); const ix = back.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } m.computeVertexNormals(); back.computeVertexNormals(); back.translate(0, 0, -0.02); p.push(solid(m, S), solid(back, 0x8d979d));
    const tip = box(0.3, 0.05, 0.16, 0xe2e7ea); tip.geo.rotateY(0.7).rotateX(0.25).translate(q.x + 0.12, -0.06, q.z + 0.32); p.push(tip, steel(dish(0.21, 0.018, 16), 0.21, q.x + 0.22, 0.16, q.z + 0.55), box(0.04, 0.62, 0.05, D, q.x + 0.18, 0.5, q.z + 0.5));
  }
  const w = b.z + 0.5, x = b.x - 0.55; p.push(...tyre(x, w, 0.34, 0.2), box(0.1, 0.75, 0.1, D, x + 0.2, 0.7, w), box(0.5, 0.1, 0.1, R, x + 0.35, 1, w)); // chuqurlik g'ildiragi
  return { hitch: h, beam: p, cross: [cross], mid: [(a.x + b.x) / 2, (a.z + b.z) / 2], yaw, long: L + 0.9 };
}
/** Pichoq oldidagi tuproq uyumi */
function heap(w: number): THREE.Mesh {
  const g = new THREE.PlaneGeometry(w, 1.5, Math.round(w * 7), 9).rotateX(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3), r = rng(23), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { const v = p.getZ(i) / 1.5 + 0.5, x = p.getX(i) / w * 2, b = Math.sin(v * Math.PI) * (0.42 + 0.1 * Math.sin(p.getX(i) * 3.1) + r() * 0.1) * (1 - Math.pow(Math.abs(x), 6)); p.setY(i, Math.max(0, b)); p.setZ(i, p.getZ(i) + (r() - 0.5) * 0.08); c.set(0x5a3a22).multiplyScalar(0.72 + b * 1.1 + r() * 0.25); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); o.position.set(0, 0.03, -4.1); o.castShadow = o.receiveShadow = true; o.visible = false; return o;
}
/** Dlinnabaza (yer tekislagich): sariq rama, ko'k pichoqlar, orqada to'rt g'ildirak */
function levelerModel(big: boolean): { frame: Model; blade: Model } {
  const Y = 0xf0b51e, B = 0x1f6fb5, D = 0x2b3035, S = 0xc3ccd1, W = big ? 9.2 : 6.4, p: Model = [], q: Model = [], beam = (m: Model, a: [number, number, number], b: [number, number, number], w: number, c: number) => { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new THREE.BoxGeometry(w, w, v.length()); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.clone().normalize())); m.push(solid(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)); };
  for (const s of [-1, 1]) { beam(p, [s * 0.12, 0.62, 0], [s * 1.05, 0.95, -2.4], 0.16, Y); beam(p, [s * 1.05, 0.95, -2.3], [s * 1.05, 0.95, -7.9], 0.18, Y); beam(p, [s * 1.05, 1.75, -3.4], [s * 1.05, 1.75, -6.8], 0.12, Y); beam(p, [s * 1.05, 0.95, -2.4], [s * 1.05, 1.75, -3.4], 0.11, Y); beam(p, [s * 1.05, 1.75, -6.8], [s * 1.05, 0.95, -7.8], 0.11, Y); for (let i = 0; i < 4; i++) { const z = -3.4 - i * 0.85; beam(p, [s * 1.05, 1.75, z], [s * 1.05, 0.95, z - 0.42], 0.07, Y); beam(p, [s * 1.05, 0.95, z - 0.42], [s * 1.05, 1.75, z - 0.85], 0.07, Y); } }
  for (const z of [-2.4, -3.9, -6, -7.9]) p.push(box(2.2, 0.14, 0.14, Y, 0, 0.95, z)); for (const z of [-3.4, -6.8]) p.push(box(2.2, 0.1, 0.1, Y, 0, 1.75, z)); p.push(box(0.5, 0.12, 0.3, D, 0, 0.6, -0.05));
  for (const s of [-1, 1]) p.push(solid(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 10), D, s * 0.7, 1.5, -5), solid(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 8), S, s * 0.7, 0.95, -5));
  p.push(box(3.6, 0.16, 0.16, D, 0, 0.42, -7.9)); for (const x of [-1.75, -0.75, 0.75, 1.75]) p.push(...tyre(x, -7.9, 0.42, 0.3)); for (const s of [-1, 1]) p.push(box(0.12, 0.5, 0.12, D, s * 1.05, 0.68, -7.9));
  p.push(box(1.5, 0.34, 0.03, B, 0, 1.36, -6.86)); for (const s of [-1, 1]) p.push(box(0.03, 0.28, 0.5, 0xe23d2c, s * 1.15, 1.36, -7.3));
  // Pichoqlar: old qirqish, o'rtadagi cho'michsimon katta pichoq, orqadagi silliqlagich
  for (const [z, h, w] of [[-3.7, 0.3, W * 0.86], [-5, 0.62, W], [-6.3, 0.22, W]]) { const g = new THREE.CylinderGeometry(h, h, w, 10, 1, true, Math.PI * 0.5, Math.PI * 0.62).rotateZ(Math.PI / 2).rotateX(0.1).translate(0, h * 0.86, z + h * 0.5), back = g.clone(), ix = back.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } back.computeVertexNormals(); back.translate(0, 0, -0.03); q.push(solid(g, B), solid(back, 0x17578f)); q.push(box(w, 0.05, 0.1, S, 0, 0.03, z + 0.02), box(w, 0.09, 0.09, D, 0, h * 1.5, z)); for (const s of [-1, 1]) q.push(box(0.05, h * 1.5, h * 1.1, B, s * w / 2, h * 0.75, z + h * 0.35)); for (const s of [-1, 1]) q.push(box(0.1, 0.95 - h, 0.1, D, s * 1.05, (0.95 + h) / 2 + 0.05, z)); }
  if (big) for (const s of [-1, 1]) beam(q, [s * 1.05, 1.02, -5], [s * W * 0.46, 0.8, -5], 0.12, Y);
  return { frame: p, blade: joined(q) };
}
const POOL = new THREE.MeshPhongMaterial({ color: 0x5f97ad, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0, depthWrite: false });
let wild: THREE.Material | undefined;
/** Bitta ekin qatlami: traktor yaqinidagi tuplar to'liq shaklda, naridagilari yengil shaklda chiziladi. Traktor siljiganda qayta taqsimlanadi */
class Layer {
  near: THREE.InstancedMesh; far: THREE.InstancedMesh; n = 0; private m: Float32Array; private c: Float32Array; private at = { x: 1e9, z: 1e9 }; fresh = true;
  /** R — to'liq shakl chegarasi, reach — bundan narida umuman chizilmaydi */
  constructor(add: (g: THREE.BufferGeometry, m: THREE.Material, max: number, cast: boolean) => THREE.InstancedMesh, geo: THREE.BufferGeometry, lite: THREE.BufferGeometry, public mat: THREE.Material, max: number, private R: number, private reach = 1e9, cast = false) { this.near = add(geo, mat, max, cast); this.far = add(lite, mat, max, false); this.m = new Float32Array(max * 16); this.c = new Float32Array(max * 3); }
  put(M: THREE.Matrix4, col: THREE.Color) { M.toArray(this.m, this.n * 16); col.toArray(this.c, this.n++ * 3); }
  reset() { this.n = 0; this.fresh = true; }
  deal(x: number, z: number, q: number) {
    if (!this.fresh && Math.hypot(x - this.at.x, z - this.at.z) < 2.5) return; const all = q > this.R; if (!this.fresh && all && !this.near.count && this.reach > 1e8) return; this.fresh = false; this.at.x = x; this.at.z = z;
    const { m, c, near, far } = this, R2 = this.R ** 2, L2 = this.reach ** 2, A = near.instanceMatrix.array as Float32Array, B = far.instanceMatrix.array as Float32Array, C = near.instanceColor!.array as Float32Array, D = far.instanceColor!.array as Float32Array; let a = 0, b = 0;
    if (q < this.reach) for (let i = 0; i < this.n; i++) { const o = i * 16, d = (m[o + 12] - x) ** 2 + (m[o + 14] - z) ** 2; if (d > L2) continue; const on = d < R2, M = on ? A : B, K = on ? C : D, k = on ? a++ : b++; for (let e = 0; e < 16; e++) M[k * 16 + e] = m[o + e]; K[k * 3] = c[i * 3]; K[k * 3 + 1] = c[i * 3 + 1]; K[k * 3 + 2] = c[i * 3 + 2]; }
    for (const [o, n] of [[near, a], [far, b]] as [THREE.InstancedMesh, number][]) { o.count = n; o.visible = n > 0; if (n) for (const [t, w] of [[o.instanceMatrix, 16], [o.instanceColor!, 3]] as [THREE.InstancedBufferAttribute, number][]) { t.clearUpdateRanges(); t.addUpdateRange(0, n * w); t.needsUpdate = true; } }
  }
  hide() { this.near.visible = this.far.visible = false; }
  show() { this.near.visible = this.near.count > 0; this.far.visible = this.far.count > 0; }
}
/** Tomchilatish: bosh quvur, qator shlanglar, ko'k tomizgichlar va ular ostidagi nam yo'laklar */
function hoses(k: number): THREE.Group {
  const d = FIELDS[k], yard = !!d.crop, y = yard ? 0.42 : 0.33, p: Model = [], X = d.x + d.w / 2, z1 = d.z + d.h, HOSE = 0x17191b, BLUE = 0x2b8fe0; let rows = 0;
  for (let z = d.z + (yard ? 0.5 : 1); z < z1; z += 2) { rows++; p.push(box(d.w + 0.5, 0.07, 0.07, HOSE, X, y, z)); for (let x = d.x + 1 + (rows % 2); x < d.x + d.w; x += 2) p.push(box(0.13, 0.11, 0.11, BLUE, x, y, z)); }
  const hx = d.x - 0.28; p.push(solid(new THREE.CylinderGeometry(0.075, 0.075, d.h + 0.4, 8).rotateX(Math.PI / 2), BLUE, hx, y, d.z + d.h / 2), solid(new THREE.CylinderGeometry(0.24, 0.24, 0.8, 14), 0x2b72b8, hx - 0.5, 0.45, z1 - 0.8), solid(new THREE.CylinderGeometry(0.12, 0.24, 0.16, 14), 0x1f5a93, hx - 0.5, 0.93, z1 - 0.8), box(0.5, 0.09, 0.09, BLUE, hx - 0.25, 0.3, z1 - 0.8), solid(new THREE.TorusGeometry(0.13, 0.03, 6, 14).rotateX(Math.PI / 2), 0xe23d2c, hx, y + 0.28, z1 - 0.8), box(0.03, 0.26, 0.03, 0x9aa5ab, hx, y + 0.13, z1 - 0.8));
  return group(joined(p), false);
}
let HEAP: THREE.BufferGeometry | undefined, BUG: THREE.BufferGeometry | undefined; const STRAW = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), SHELL = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x777777, shininess: 60 }), SICK = new THREE.Color(0x9a6a1e);
const swell = (g: number) => { const t = Math.min(1, g / 0.27); return (0.3 + 0.9 * t * t * (3 - 2 * t)) * Math.max(0, Math.min(1, (0.36 - g) / 0.09)); };
export class FieldView {
  /** «Bo'sh yer» lavhasining to'sig'i: yer olingach lavha bilan birga yo'qoladi */ private post?: Wall; private soil?: SoilMap; private seen: number[] = []; private mesh: THREE.Mesh; private flat: THREE.BufferGeometry; private fine?: THREE.BufferGeometry; private damp = 0; private ready = false; private sign0 = ''; private plants = new Map<CropId, Layer>(); private fruit?: Layer; private babies = new Map<boolean, Layer>(); private eye = { x: 0, z: 0 }; private apples?: THREE.InstancedMesh; private pool?: THREE.Mesh; private hose?: THREE.Group; private heap?: THREE.InstancedMesh; private bugs?: THREE.InstancedMesh; private dist = 0; sign = new THREE.Group();
  constructor(private scene: THREE.Scene, private k: number, private kit: Kit) {
    const d = FIELDS[k], ridge = !!d.crop && d.crop !== 'olma', cx = d.x + d.w / 2, cz = d.z + d.h / 2;
    this.flat = new THREE.PlaneGeometry(d.w, d.h).rotateX(-Math.PI / 2); this.mesh = new THREE.Mesh(this.flat, wild ??= wildMaterial()); this.mesh.position.set(cx, 0.06, cz); this.mesh.receiveShadow = true; scene.add(this.mesh);
    if (ridge) { this.pool = new THREE.Mesh(new THREE.PlaneGeometry(d.w - 0.6, d.h - 0.4).rotateX(-Math.PI / 2), POOL.clone()); this.pool.position.set(cx, 0.13, cz); this.pool.renderOrder = 1; scene.add(this.pool); }
    if (d.crop) { // yerlar orasi ochiq: panjara yo'q, faqat yo'lakdan uzoq burchagida jihozlar turadi
      const left = laneEast(d), b = yardCorner(d.crop); b.position.set(left ? d.x - 0.9 : d.x + d.w + 0.9, 0, d.z - 1.35); b.rotation.y = Math.PI; b.scale.setScalar(0.75); scene.add(b); addWall(b.position.x + 0.15, b.position.z + 0.2, 1.75, 0.45, 0, true); this.sign.visible = false;
    } else { this.sign.add(plotSign()); this.sign.position.set(cx, 0, d.z < 0 ? d.z + d.h + 1.6 : d.z - 1.6); this.sign.rotation.y = d.z < 0 ? 0 : Math.PI; if (roadGap(cx, d.z + d.h + 1.6) > 30 && d.lone) { this.sign.position.set(d.jet === 'w' ? d.x + d.w + 1.6 : d.x - 1.6, 0, cz); this.sign.rotation.y = d.jet === 'w' ? Math.PI / 2 : -Math.PI / 2; } scene.add(this.sign); const t = !!this.sign.rotation.y && Math.abs(Math.abs(this.sign.rotation.y) - Math.PI / 2) < 0.1; this.post = addWall(this.sign.position.x, this.sign.position.z, t ? 0.15 : 1.9, t ? 1.9 : 0.15, 0, true); }
  }
  /** Ekinlar faqat yer olinganda yaratiladi va ekranda ko'rinmasa chizilmaydi */
  private sow() {
    if (this.ready) return; this.ready = true; const k = this.k, d = FIELDS[k], n = Math.round(d.w * d.h / cw(k) / ch(k)), ball = new THREE.Sphere(new THREE.Vector3(d.x + d.w / 2, 1, d.z + d.h / 2), Math.hypot(d.w, d.h) / 2 + 3);
    const add = this.add = (g: THREE.BufferGeometry, m: THREE.Material, max: number, cast: boolean) => { const o = new THREE.InstancedMesh(g, m, max); o.setColorAt(0, new THREE.Color()); o.count = 0; o.boundingSphere = ball; o.receiveShadow = true; o.castShadow = cast; this.scene.add(o); return o; };
    if (d.crop === 'olma') this.apples = add(new THREE.IcosahedronGeometry(0.15, 1), new THREE.MeshPhongMaterial({ specular: 0x666666, shininess: 40 }), n * APPLES.length, false);
    else if (d.crop) this.bed(d.crop);
    if (!d.crop) { this.heap = add(HEAP ??= heapModel(), STRAW, n, true); }
  }
  private add!: (g: THREE.BufferGeometry, m: THREE.Material, max: number, cast: boolean) => THREE.InstancedMesh;
  /** Shu ekinning o'simliklari: birinchi marta kerak bo'lganda yaratiladi */
  private bed(c: CropId) { const q = this.kit[c as Exclude<CropId, 'olma' | Produce>], d = FIELDS[this.k], n = Math.round(d.w * d.h / cw(this.k) / ch(this.k)) * (q.single ? 4 : 1), o = new Layer(this.add, q.geo, q.lite, q.mat, n, q.single ? 19 : 26, 1e9, q.single); this.plants.set(c, o); if (q.fruit) this.fruit = new Layer(this.add, q.fruit.geo, q.fruit.lite ?? q.fruit.geo, q.fruit.mat, n, q.single ? c === 'gul' ? 19 : 11 : 24, q.single ? c === 'gul' ? 1e9 : 36 : 150, q.single); return o; }
  private sprout(grain: boolean) { let o = this.babies.get(grain); if (!o) { const d = FIELDS[this.k]; o = new Layer(this.add, seedlings(grain, false), seedlings(grain, true), seedling(), Math.round(d.w * d.h / cw(this.k) / ch(this.k)), 20, 95); this.babies.set(grain, o); } return o; }
  private deal() { const { x, z } = this.eye, q = this.dist; for (const o of [...this.plants.values(), ...this.babies.values(), ...(this.fruit ? [this.fruit] : [])]) if (o.n && q < 330) { o.deal(x, z, q); o.show(); } else o.hide(); }
  /** Yaqin dalada to'r zich bo'ladi: pushta va shudgor haqiqiy relyef. Uzoqda tekis taxta yetadi */
  near(x: number, z: number): number {
    const d = FIELDS[this.k], q = Math.hypot(Math.max(d.x - x, 0, x - d.x - d.w), Math.max(d.z - z, 0, z - d.z - d.h)), on = !!this.soil && d.crop !== 'olma' && q < (d.crop ? 20 : 30);
    if (on) this.fine ??= new THREE.PlaneGeometry(d.w, d.h, d.crop ? 64 : Math.round(d.w * 3.4), d.crop ? 200 : Math.round(d.h * 3.4)).rotateX(-Math.PI / 2); const g = on ? this.fine! : this.flat; if (this.mesh.geometry !== g) this.mesh.geometry = g;
    if (this.apples) this.apples.visible = q < 130; if (this.pool) this.pool.visible = this.damp > 0.75 && q < 90;
    if (this.hose) this.hose.visible = this.dripping && q < 190; if (this.heap) this.heap.visible = this.heap.count > 0 && q < 260; if (this.bugs) this.bugs.visible = this.bugs.count > 0 && q < 45; this.dist = q; this.eye.x = x; this.eye.z = z; this.deal(); return q;
  }
  flush(dt: number, now = false) { this.soil?.flush(dt, now); this.drop(dt); }
  /* O'rilgan poya yo'qolib qolmaydi: tagidan kesilib, jatkaga — orqaga yiqiladi */
  private felled?: THREE.InstancedMesh; private down: { x: number; z: number; t: number; a: number; h: number; q: THREE.Quaternion }[] = [];
  fell(list: number[], c: CropId, a: number) {
    const o = this.plants.get(c); if (!o || this.dist > 60) return; this.felled ??= this.add(o.near.geometry, o.mat, 60, false); this.felled.geometry = o.near.geometry; this.felled.material = o.mat;
    for (const i of list) { if (this.down.length > 59) break; const [x, z] = cellPos(this.k, i); this.down.push({ x, z, t: -((i * 37) % 7) * 0.012, a, h: 0.92 + (i * 37 % 17) / 100, q: new THREE.Quaternion().setFromAxisAngle(UP, i % 2 ? Math.PI : 0) }); } this.tone = c;
  }
  private tone: CropId = 'bugdoy';
  private drop(dt: number) {
    const o = this.felled; if (!o) return; let n = 0; const S = new THREE.Vector3(), lean = new THREE.Matrix4(), col = new THREE.Color().copy(this.tone === 'makka' ? DRY : this.tone === 'bugdoy' ? GOLD : RIPE); this.down = this.down.filter(d => (d.t += dt) < 0.5);
    for (const d of this.down) { const u = Math.max(0, d.t) / 0.5, k = u * u * 1.45, cy = Math.cos(k), s = Math.sin(k) * 0.9; M.compose(V.set(d.x, 0.1 + u * 0.35, d.z), d.q, S.set(1, d.h, 1)); lean.set(1, -Math.sin(d.a) * s, 0, 0, 0, cy, 0, 0, 0, -Math.cos(d.a) * s, 1, 0, 0, 0, 0, 1); lean.multiply(new THREE.Matrix4().makeTranslation(-d.x, 0, -d.z)); lean.premultiply(new THREE.Matrix4().makeTranslation(d.x - Math.sin(d.a) * u * 0.4, 0, d.z - Math.cos(d.a) * u * 0.4)); M.premultiply(lean); if (u > 0.75) M.scale(S.setScalar(Math.max(0.01, 1 - (u - 0.75) * 3.2))); o.setMatrixAt(n, M); o.setColorAt(n++, col); }
    o.count = n; o.visible = n > 0; if (n) { o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; }
  }
  private dripping = false;
  /** v — namlik: quruq yer och, nam yer to'q rangda. Suv faqat ko'p quyilganda egatda turib qoladi */
  wet(v: number, drip = 0) {
    const tone = (q: number) => 1.1 - 0.52 * Math.min(1, q * 1.05), pond = Math.max(0, (v - 0.74) * 3), on = drip > 0; if (this.pool && !this.flood) { const m = this.pool.material as THREE.MeshPhongMaterial, o = Math.min(0.78, Math.max(pond, this.shine)); m.opacity = o; this.pool.visible = o > 0.01 && this.dist < 90; }
    if (on !== this.dripping) { this.dripping = on; this.base = tone(this.ready ? Math.min(v, this.damp || v) : Math.min(v, 0.25)); if (on && !this.hose) { this.hose = hoses(this.k); this.scene.add(this.hose); } if (this.hose) this.hose.visible = on && this.dist < 190; }
    this.damp = v; const s = this.soil; if (!s) return;
    if (this.flood) { s.mat.color.setScalar(this.flood.from); s.flow(this.flood.dir, this.flood.t * 1.12 - 0.06, tone(this.flood.to) / this.flood.from); }
    // Tomchilatilganda faqat ildiz atrofi namlanadi, namlik shlangdan ikki tomonga asta yoyiladi
    else if (on) { s.mat.color.setScalar(this.base); s.flow(5, 0.16 + Math.sqrt(1 - drip / RULES.dripTime) * 1.1, Math.min(1, tone(v) / this.base), FIELDS[this.k].crop ? 0.5 : 1); }
    else { s.mat.color.setScalar(tone(v)); s.flow(0); }
  }
  private base = 1; private shine = 0; private flood: { dir: number; sec: number; t: number; from: number; to: number } | null = null;
  /** Oddiy sug'orish: suv bir chetdan kirib, sec soniyada narigi chetga yetadi. Yer shu iz bo'ylab qorayadi, tomorqada egatlar suvga to'ladi */
  pour(dir: number, sec: number, to: number) { this.flood = { dir, sec, t: 0, from: 1.1 - 0.52 * Math.min(1, this.damp * 1.05), to }; }
  stream(dt: number) {
    const f = this.flood, d = FIELDS[this.k], o = this.pool; if (!f) { if (this.shine > 0) { this.shine = Math.max(0, this.shine - dt * 0.05); this.wet(this.damp); } return; }
    f.t = Math.min(1, f.t + dt / f.sec); if (o) { const w = d.w - 0.6; o.scale.x = Math.max(0.01, f.t); o.position.x = d.x + 0.3 + (f.dir === 1 ? w * f.t / 2 : w - w * f.t / 2); (o.material as THREE.MeshPhongMaterial).opacity = 0.62 * Math.min(1, f.t * 8); o.visible = this.dist < 130; }
    this.wet(this.damp); if (f.t >= 1) { this.flood = null; if (o) { o.scale.x = 1; o.position.x = d.x + d.w / 2; this.shine = 0.62; } this.wet(f.to); }
  }
  private rect(i: number): Rect { const d = FIELDS[this.k], n = Math.round(d.w / cw(this.k)); return { x: d.x + i % n * cw(this.k), z: d.z + Math.floor(i / n) * ch(this.k), w: cw(this.k), h: ch(this.k) }; }
  /** Holati o'zgargan, lekin hali chizilmagan kataklar */
  ground(fm: Farm) {
    const f = fm.fields[this.k]; if (!FIELDS[this.k].crop) { this.sign.visible = !f.own; if (f.own && this.post) this.post.x = 1e5; } if (!f.own) return;
    if (!this.soil) { const yard = !!FIELDS[this.k].crop; this.soil = new SoilMap(FIELDS[this.k], FIELDS[this.k].crop === 'olma' ? 10 : yard ? 18 : FIELDS[this.k].w * FIELDS[this.k].h > 1300 ? 17 : 24, yard ? 15 : FIELDS[this.k].w * FIELDS[this.k].h > 1300 ? 13 : 16); this.mesh.material = this.soil.mat; this.wet(this.damp); }
    for (let i = 0; i < f.s.length; i++) { const t = f.look[i]; if (this.seen[i] === t) continue; this.seen[i] = t; this.soil.cell(this.rect(i), LOOKS[t], f.dir[i] / 20); }
  }
  /** Vosita p dan q gacha yurdi: aynan shu yo'l bo'ylab uning izi chiziladi. done — hozir ishlangan kataklar */
  trace(fm: Farm, p: Spot3, q: Spot3, s: number, done: number[]): boolean {
    const f = fm.fields[this.k], t = fm.tool, half = halfOf(fm, t), cells = light(t) ? [] : under(fm, this.k, q.x, q.z, t === 'plow' ? half + 2 : half, t); for (const i of done) this.seen[i] = f.look[i]; if (!this.soil) return false; if (light(t)) return done.length > 0; const scratch = !cells.length; if (scratch && t !== 'leveler' && t !== 'planter') return false; if (scratch) cells.push(...bare(fm, this.k, q.x, q.z, half)); if (!cells.length) return false;   // tartibi kelmagan bo'lsa ham vosita yerni yengil tirnaydi
    const look = LOOKS[lookOf(this.k, t, f.c[cellAt(this.k, q.x, q.z)])], at = (o: Spot3, x: number, z: number): Spot3 => { const C = Math.cos(o.a), S = Math.sin(o.a); return { x: o.x + C * x + S * z, z: o.z - S * x + C * z, a: o.a }; }, ax = RIGS.plow.axle, want = lookOf(this.k, t, f.c[cellAt(this.k, q.x, q.z)]), full = t !== 'plow' && !scratch, on = full ? cells.filter(i => f.look[i] === want) : cells;   // ishlangan katak chetigacha bo'yaladi, orada eski yer yo'li qolmaydi
    const lead = full && done.length ? 1.2 : 0;   // vosita bir metr oldidagi katakni ham oladi: o'sha katak chetigacha bo'yaladi, dala boshida va to'xtagan joyda eski yer qolib ketmaydi
    this.soil.strip(look, t === 'plow' ? bodies(isBig(fm, t)).map(b => ({ p: at(p, b.x, b.z + ax), q: at(q, b.x, b.z + ax), half: 0.262 })) : [{ p: at(p, 0, -lead), q: at(q, 0, lead), half: half + (full ? 0.95 : 0) }], s + lead, on.map(i => this.rect(i)), scratch ? 0.03 : 1); return !scratch;
  }
  /** Traktor g'ildiraklari izi */
  tyres(fm: Farm, p: Spot3, q: Spot3, s: number, dual: boolean) {
    const f = fm.fields[this.k], cells = under(fm, this.k, q.x, q.z, 2, 'tyre'); if (!cells.length || !this.soil) return; const at = (o: Spot3, x: number): Spot3 => ({ x: o.x + Math.cos(o.a) * x, z: o.z - Math.sin(o.a) * x, a: o.a }), runs = (dual ? [-1.65, -1, 1, 1.65] : [-1, 1]).map(x => ({ p: at(p, x), q: at(q, x), half: 0.32 }));
    // Yumshoq tuproqda iz chuqur, qattiq poyada yengil
    for (const hard of [true, false]) this.soil.strip('tyre', runs, s, cells.filter(i => (f.look[i] === 0) === hard).map(i => this.rect(i)), hard ? 0.3 : 1);
  }
  /** Ekin holati sezilarli o'zgargandagina qayta joylanadi */
  tick(fm: Farm) { const f = fm.fields[this.k]; if (!f.own) return; this.wet(fm.wet[this.k], f.drip); let a = 0, b = 0, c = 0; for (let i = 0; i < f.s.length; i++) { a += f.s[i] * (i % 97 + 1); b += f.g[i]; c += Math.max(0, f.bug[i]); } const key = `${a}|${Math.round(b / f.s.length * 90)}|${Math.round(c / 6)}`; if (key !== this.sign0) { this.crops(fm); this.sign0 = key; } }
  crops(fm: Farm) {
    if (!fm.fields[this.k].own) return; this.sow(); this.wet(fm.wet[this.k], fm.fields[this.k].drip);
    const f = fm.fields[this.k], col = new THREE.Color(), S = new THREE.Vector3(), sick = (i: number) => col.lerp(SICK, Math.max(0, f.bug[i]) / 9 * 0.85); let nh = 0; for (const o of [...this.plants.values(), ...this.babies.values(), ...(this.fruit ? [this.fruit] : [])]) o.reset();
    { let nq = 0; if (f.bug.some(v => v > 0)) { const o = this.bugs ??= this.add(BUG ??= beetles(), SHELL, 260, false); for (let i = 0; i < f.s.length && nq < 260; i++) if (f.bug[i] > 0 && f.s[i] === 2) { const [x, z] = cellPos(this.k, i), tall = FIELDS[this.k].crop === 'olma' ? 2.2 : FIELDS[this.k].crop ? 0.5 : 0.25 + f.g[i] * 0.55; o.setMatrixAt(nq++, M.compose(V.set(x, tall, z), Q.setFromAxisAngle(UP, i * 2.3), S.setScalar(0.52 + f.bug[i] * 0.035))); } o.instanceMatrix.needsUpdate = true; } if (this.bugs) { for (let i = 0; i < nq; i++) this.bugs.setColorAt(i, col.set(0xffffff)); this.bugs.count = nq; this.bugs.visible = nq > 0 && this.dist < 45; this.bugs.instanceColor!.needsUpdate = true; } }
    if (this.heap) { for (let i = 0; i < f.s.length; i++) if (f.s[i] === 5 && f.g[i]) { const [x, z] = cellPos(this.k, i); this.heap.setMatrixAt(nh, M.compose(V.set(x, 0.08, z), Q.setFromAxisAngle(UP, f.dir[i] / 20 + (i % 2) * Math.PI), S.set(1, 0.9 + (i % 5) * 0.06, 1))); this.heap.setColorAt(nh++, HAYTINT[f.c[i]] ?? RIPE); } this.heap.count = nh; this.heap.visible = nh > 0 && this.dist < 260; this.heap.instanceMatrix.needsUpdate = true; this.heap.instanceColor!.needsUpdate = true; }
    if (this.apples) {
      const o = this.apples; let j = 0; f.g.forEach((g, i) => { const [x, z] = appleTree(this.k, i), y = groundY(x, z), k = Math.max(0, (g - 0.3) / 0.7); APPLES.forEach(([a, b, c], q) => { S.setScalar(k * (0.8 + (q % 5) * 0.09)); o.setMatrixAt(j, M.compose(V.set(x + a, y + b * 1.12, z + c), Q.identity(), S)); o.setColorAt(j, col.set(0x9cc23c).lerp(TINT.olma, Math.max(0, k * 1.6 - 0.6))); j++; }); });
      o.count = j; o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; return;
    }
    for (let i = 0; i < f.s.length; i++) {
      if (f.s[i] !== 2 || (f.g[i] < 0.03 && f.look[i] !== 6)) continue; // yangi sepilgan don avval tuproqda ko'rinib turadi, keyin unadi
      const c = f.c[i], g = f.g[i], [x, z] = cellPos(this.k, i);
      if (!FIELDS[this.k].crop && f.look[i] !== 6 && g < 0.36) { const h = i * 37 % 17 / 17, v = swell(g); this.sprout(c === 'bugdoy' || c === 'makka').put(M.compose(V.set(x, 0.1, z), Q.setFromAxisAngle(UP, f.dir[i] / 20 + (i % 2) * Math.PI), S.set(1, v * (0.9 + h * 0.3), 1)), col.set(0xffffff).multiplyScalar(0.92 + h * 0.2)); if (g < 0.24) continue; }
      if (g < 0.07 && f.look[i] !== 6) continue;
      const o = this.plants.get(c) ?? this.bed(c);
      if (this.kit[c as Exclude<CropId, 'olma' | Produce>].single) for (let q = 0; q < 4; q++) { // har pushtada metriga bittadan o'simlik
        const h = Math.abs(Math.sin(i * 12.9 + q * 78.2) * 43758.5) % 1, v = (0.2 + 0.8 * Math.pow(g, 0.75)) * (0.88 + h * 0.24), px = x + (q % 2 ? 0.5 : -0.5) + (h - 0.5) * 0.24, pz = z + (q > 1 ? 0.5 : -0.5) + (h * 7 % 1 - 0.5) * 0.08;
        Q.setFromAxisAngle(UP, h * 6.28); col.copy(YOUNG).lerp(RIPE, Math.min(1, g * 1.3)).multiplyScalar(1.04 + h * 0.18); if (c === 'sabzi') col.multiplyScalar(0.8); else if (c === 'piyoz') { col.r *= 0.82; col.b *= 0.62; } o.put(M.compose(V.set(px, 0.27, pz), Q, S.setScalar(v)), sick(i));
        if (this.fruit && !((c === 'tarvuz' || c === 'qovun') && (i * 7 + q * 3) % 5 > 2)) { const u = Math.max(0, (g - 0.45) / 0.55); if (u > 0.02) { const tulip = c === 'gul'; M.compose(V.set(px, 0.27, pz), Q, S.setScalar(tulip ? v : v * (0.3 + u * 0.7))); this.fruit.put(M, tulip ? col.copy(BUD).lerp(TULIP[Math.floor((pz - FIELDS[this.k].z) / 5) % 6], Math.min(1, 0.55 + u * 1.2)).multiplyScalar(0.96 + h * 0.18) : col.set(0x9fcf5a).lerp(RIPE, Math.max(0, u * 1.8 - 0.8))); } }
      } else {
        const v = 0.94 + (i * 37 % 17) / 140, tall = (0.14 + g * 0.86) * (0.975 + (i * 37 % 17) / 340); M.compose(V.set(x, 0.1, z), Q.setFromAxisAngle(UP, c !== 'kungaboqar' && i % 2 ? Math.PI : 0), S.set(1, tall, 1));
        if (c === 'bugdoy') col.copy(GREEN).lerp(GOLD, Math.max(0, g * 1.7 - 0.7)).multiplyScalar(v); else if (c === 'makka') col.copy(YOUNG).lerp(RIPE, Math.min(1, g * 1.6)).lerp(DRY, Math.max(0, g * 4 - 3) * 0.5).multiplyScalar(v); else { col.copy(YOUNG).lerp(RIPE, g).multiplyScalar(c === 'beda' ? v * 1.3 : v * 1.1); if (c === 'paxta') col.lerp(TAN, Math.max(0, g * 3 - 2) * 0.5); } o.put(M, sick(i));
        if (c === 'paxta' && this.fruit) { const u = Math.max(0, (g - 0.55) / 0.45); if (u > 0.02) this.fruit.put(M.compose(V.set(x, 0.1, z), Q, S.set(1, tall, 1)), col.set(0xb8cf8a).lerp(RIPE, Math.min(1, u * 1.6))); }
      }
    }
    this.deal();
  }
}

/* ---------- Axlat ---------- */
const PLASTIC = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 46, specular: 0x4a4e52, side: THREE.DoubleSide });
/** Aylana shakl: [radius, balandlik, rang] qatorlari. wrinkle — burma va g'ijim */
function turned(rows: [number, number, number][], seg: number, wrinkle?: (a: number, k: number) => number): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color();
  rows.forEach(([r, y, h], k) => { for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, w = wrinkle ? wrinkle(i === seg ? 0 : a, k) : 0; pos.push(Math.cos(a) * r * (1 + w), y + (wrinkle && k > 0 ? w * r * 0.35 : 0), Math.sin(a) * r * (1 + w)); c.set(h).multiplyScalar(1 + w * 1.6); col.push(c.r, c.g, c.b); } });
  for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < seg; i++) { const a = k * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let k = 0; k < rows.length; k++) { const a = k * (seg + 1), b = a + seg, v = [n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)], l = Math.hypot(v[0], v[1], v[2]) || 1; for (const q of [a, b]) n.setXYZ(q, v[0] / l, v[1] / l, v[2] / l); } return g.toNonIndexed();
}
/** Yo'l bo'yidagi axlat: og'zi bog'langan qoplar, shishalar, quti, banka va g'ijim qog'oz */
export function litterModel(): Model {
  const p: THREE.BufferGeometry[] = [], put = (g: THREE.BufferGeometry, x: number, y: number, z: number, rot = 0, s = 1) => { p.push(g.scale(s, s, s).rotateY(rot).translate(x, y, z)); };
  const bag = (c: number, e: number) => turned([[0.02, 0, c], [0.4, 0.01, c], [0.53, 0.12, c], [0.57, 0.3, c], [0.52, 0.48, c], [0.38, 0.64, c], [0.2, 0.75, c], [0.075, 0.82, c], [0.07, 0.86, c], [0.15, 0.94, c], [0.21, 1.02, c]], 22, (a, k) => { const top = k > 8 ? 0.3 : k > 4 ? 0.13 : 0.045; return Math.sin(a * 9 + e + k * 0.35) * top * (k === 7 || k === 8 ? 0.4 : 1) + Math.sin(a * 3 + e * 2 + k) * 0.06 + Math.sin(a * 2 - k * 1.3 + e) * 0.045; });
  put(bag(0x2c3136, 0.4), 0, 0, 0, 0.5, 1.02); put(bag(0x2f62a8, 2.1), 0.8, 0, 0.26, 1.7, 0.74);
  const bottle = (x: number, z: number, c: number, cap: number, label: number, r: number) => put(turned([[0.02, -0.24, c], [0.082, -0.235, c], [0.09, -0.2, c], [0.09, -0.07, c], [0.093, -0.068, label], [0.093, 0.05, label], [0.09, 0.052, c], [0.088, 0.1, c], [0.05, 0.19, c], [0.03, 0.215, c], [0.034, 0.217, cap], [0.034, 0.255, cap], [0.01, 0.256, cap]], 9).rotateZ(Math.PI / 2), x, 0.092, z, r);
  bottle(-0.72, 0.42, 0xa9dfe8, 0x2f6fd0, 0xe8eef2, 0.4); bottle(0.2, 0.88, 0x4fae5e, 0xf2f2ee, 0xd8433a, 1.6); bottle(-0.5, -0.66, 0xc9e6ee, 0xe06a2a, 0xf0a02e, 2.4);
  put(turned([[0.01, -0.08, 0xc9ccd0], [0.055, -0.08, 0xc9ccd0], [0.064, -0.066, 0xc23a32], [0.064, 0.062, 0xc23a32], [0.052, 0.08, 0xd6d9dc], [0.045, 0.072, 0x9da1a6], [0.01, 0.072, 0x9da1a6]], 9).rotateZ(Math.PI / 2), 0.66, 0.066, 0.86, 0.9);
  // Karton quti: qopqoqlari ochilgan
  const card = (w: number, h: number, d: number, x: number, y: number, z: number, c: number, rx = 0, rz = 0) => solid(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz), c, x, y, z).geo; const cb: THREE.BufferGeometry[] = [card(0.4, 0.02, 0.32, 0, 0.01, 0, 0x8f6b3c)]; for (const s of [-1, 1]) cb.push(card(0.4, 0.26, 0.014, 0, 0.13, s * 0.16, 0xc4975a), card(0.014, 0.26, 0.32, s * 0.2, 0.13, 0, 0xb68a50), card(0.4, 0.014, 0.14, 0, 0.245, s * 0.225, 0xd0a466, s * 0.35), card(0.13, 0.014, 0.32, s * 0.255, 0.235, 0, 0xc99c5e, 0, s * -0.4));
  for (const g of cb) { g.deleteAttribute('uv'); put(g, 0, 0, 0); } for (const g of cb) g.rotateY(0.5).translate(-0.98, 0, -0.12);
  // G'ijimlangan qog'oz varaqlar
  for (const [x, z, c, r] of [[0.66, -0.58, 0xf1efe6, 0.3], [0.3, -0.86, 0xe3dcc4, 1.5], [-0.15, 0.98, 0xf6f4ee, 2.3]]) { const g = new THREE.PlaneGeometry(0.3, 0.4, 4, 5).rotateX(-Math.PI / 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i), v = a.getZ(i); a.setY(i, 0.03 + Math.abs(Math.sin(u * 17 + x * 5) * Math.sin(v * 13 + z * 7)) * 0.075 + Math.abs(u) * 0.14); } g.computeVertexNormals(); const h = solid(g, c).geo; h.computeVertexNormals(); h.deleteAttribute('uv'); put(h, x, 0, z, r); }
  return [{ geo: mergeGeometries(p), mat: PLASTIC, name: 'axlat' }];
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

/** Sug'orish suvi: purkagich va suv to'plaridan yoy bo'lib otiladi */
/** Suv tomchisi: chetlari yumshoq dumaloq dog' */
const blob = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d')!, g = c.createRadialGradient(16, 16, 1, 16, 16, 15); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#ffffffb0'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv); };
/** Suv oqimi: to'pdan otilib chiqib, yoy chizib tushadi. Uzunligi 1 — kattaligi otish masofasiga ko'paytiriladi */
function arc(th: number): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], col: number[] = [], ix: number[] = [], n = 16; for (const side of [0, 1]) { const b = pos.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, y = Math.tan(th) * t * (1 - t), w = 0.0035 + 0.034 * t * t; for (const s of [-1, 1]) { pos.push(side ? 0 : s * w, y + (side ? s * w : 0), t); uv.push(s * 0.5 + 0.5, t * 5); col.push(1, 1, 1, Math.min(1, t * 12) * (1 - t) ** 0.8 * 0.95); } if (i) { const k = b + i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(ix); return g;
}
function streaks(): THREE.Texture { const c = document.createElement('canvas'); c.width = 32; c.height = 128; const x = c.getContext('2d')!; let s = 5; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; const g = x.createLinearGradient(0, 0, 32, 0); g.addColorStop(0, '#fff0'); g.addColorStop(0.5, '#ffffff8c'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 32, 128); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.6})`; const q = 4 + r() * 24, y = r() * 128, h = 4 + r() * 16; x.fillRect(q, y, 1 + r() * 1.6, h); x.fillRect(q, y - 128, 1.4, h); } const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; return t; }
export class Rain {
  private arcs: THREE.Mesh[] = []; private tex = streaks(); private jetMat = new THREE.MeshBasicMaterial({ map: this.tex, color: 0xeaf7ff, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }); private shapes = [arc(0.6), arc(0.85)]; /** 0 — kunduz, 1 — tun */ night = 0;
  private p: THREE.Points; private v: Float32Array; private at = 0; private live = 0; private jobs: { jets: Jet[]; t: number; rate?: number }[] = []; private n = 2800;
  constructor(scene: THREE.Scene) { const n = this.n, g = new THREE.BufferGeometry(); this.v = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-99), 3)); this.p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe6f6ff, map: blob(), size: 0.42, transparent: true, opacity: 0.62, depthWrite: false })); this.p.visible = false; this.p.frustumCulled = false; scene.add(this.p); }
  start(jets: Jet[], t: number, rate?: number) { if (jets.length) this.jobs.push({ jets, t, rate }); }
  private drop(x: number, y: number, z: number, vx: number, vy: number, vz: number) { const i = this.at = (this.at + 1) % this.n; this.p.geometry.attributes.position.setXYZ(i, x, y, z); this.v.set([vx, vy, vz], i * 3); this.live = 4; }
  /** Mashina qanoti ostidan tushadigan mayda yomg'ir */
  curtain = (x: number, z0: number, z1: number, dt: number) => { for (let k = dt * 760; k > Math.random(); k--) this.drop(x + (Math.random() - 0.5) * 1.6, 2.3, z0 + Math.random() * (z1 - z0), (Math.random() - 0.5) * 2, 0, (Math.random() - 0.5)); };
  step(dt: number) {
    const turned = (e: Jet, t: number, i: number) => (e.mid ?? 0) + Math.sin(e.far > 12 ? t * 1.1 + e.x : t * 2.6 + e.x + i * 2.1) * e.wide * 0.5; let na = 0; this.tex.offset.y -= dt * 2.4; const lit = 1 - this.night * 0.62; this.jetMat.color.setRGB(0.92 * lit, 0.97 * lit, lit); (this.p.material as THREE.PointsMaterial).color.setRGB(0.8 * lit, 0.92 * lit, lit);
    // Oqimning o'zi: katta to'pda bitta kuchli, tomorqa purkagichida ikkita ingichka
    for (const j of this.jobs) if (j.jets[0].far > 5) for (const e of j.jets) for (let i = 0; i < (e.far > 12 ? 1 : 2); i++) {
      const big = e.far > 12, o = this.arcs[na] ??= (() => { const m = new THREE.Mesh(this.shapes[0], this.jetMat); m.renderOrder = 3; m.frustumCulled = false; this.p.parent!.add(m); return m; })(); na++; o.geometry = this.shapes[big ? 0 : 1]; o.visible = true;
      const a = e.a + turned(e, j.t, i), R = e.far * (big ? 0.96 : 0.9) * Math.min(1, Math.min(j.t, 1.2) / 0.9 + 0.1); o.position.set(e.x + Math.sin(a) * (big ? 0.9 : 0), e.y + (big ? 0.5 : 0), e.z + Math.cos(a) * (big ? 0.9 : 0)); o.rotation.y = a; o.scale.set(R * (big ? 1 : 1.6), R, R);
    }
    for (; na < this.arcs.length; na++) this.arcs[na].visible = false;
    for (const j of this.jobs) { j.t -= dt; const big = j.jets[0].far > 12, rate = j.rate ?? (big ? 420 : 110) * j.jets.length; for (let k = dt * rate; k > Math.random(); k--) { const e = j.jets[Math.floor(Math.random() * j.jets.length)], sweep = big ? turned(e, j.t, 0) + (Math.random() - 0.5) * 0.16 : (e.mid ?? 0) + (Math.random() - 0.5) * e.wide, a = e.a + sweep, R = e.far * (big ? 0.45 + Math.sqrt(Math.random()) * 0.55 : Math.sqrt(Math.random())), th = big ? 0.6 : 0.85, v = Math.sqrt(R * 9.8 / Math.sin(2 * th)); this.drop(e.x + Math.sin(a) * 0.9 * (big ? 1 : 0), e.y + (big ? 0.5 : 0), e.z + Math.cos(a) * 0.9 * (big ? 1 : 0), Math.sin(a) * v * Math.cos(th), v * Math.sin(th), Math.cos(a) * v * Math.cos(th)); } }
    this.jobs = this.jobs.filter(j => j.t > 0); if (this.live <= 0) { this.p.visible = false; return; } this.live -= dt; this.p.visible = true; const b = this.p.geometry.attributes.position, a = b.array as Float32Array;
    for (let i = 0; i < this.n; i++) { const o = i * 3; if (a[o + 1] < 0.1) { a[o + 1] = -99; continue; } this.v[o + 1] -= 9.8 * dt; for (let q = 0; q < 3; q++) a[o + q] += this.v[o + q] * dt; } b.needsUpdate = true;
  }
}

/** Vositadan sachraydigan mayda bo'laklar: don, kesak, somon, hosil */
export class Bits {
  private p: THREE.Points; private v: Float32Array; private floor: Float32Array; private at = 0; private live = 0; private col = new THREE.Color();
  constructor(scene: THREE.Scene, private n = 900) { const g = new THREE.BufferGeometry(); this.v = new Float32Array(n * 3); this.floor = new Float32Array(n); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-99), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.1, vertexColors: true })); this.p.frustumCulled = false; scene.add(this.p); }
  throw(x: number, y: number, z: number, vx: number, vy: number, vz: number, color: number, floor: number) { const i = this.at = (this.at + 1) % this.n, g = this.p.geometry; g.attributes.position.setXYZ(i, x, y, z); this.col.set(color).multiplyScalar(0.75 + Math.random() * 0.45); g.attributes.color.setXYZ(i, this.col.r, this.col.g, this.col.b); g.attributes.color.needsUpdate = true; this.v.set([vx, vy, vz], i * 3); this.floor[i] = floor; this.live = 2.5; }
  step(dt: number) { if (this.live <= 0) { this.p.visible = false; return; } this.live -= dt; this.p.visible = true; const b = this.p.geometry.attributes.position, a = b.array as Float32Array; for (let i = 0; i < this.n; i++) { const o = i * 3; if (a[o + 1] < -50) continue; if (a[o + 1] <= this.floor[i]) { if (Math.random() < dt * 1.2) a[o + 1] = -99; continue; } this.v[o + 1] -= 9.8 * dt; for (let q = 0; q < 3; q++) a[o + q] += this.v[o + q] * dt; if (a[o + 1] < this.floor[i]) a[o + 1] = this.floor[i]; } b.needsUpdate = true; }
}
