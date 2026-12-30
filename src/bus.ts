// Elektr avtobus: tomida quyosh paneli. Aylanma yo'nalish bo'ylab yuradi, har bir bekat cho'ntagiga kirib to'xtaydi va yo'lida davom etadi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { shiny } from './look';
import { BAY, BAYS, DRIVE, EAST, NODE, ROAD, SOUTH, inBay } from './map';
import { footing, solid, type Part } from './models';
import { solar } from './streets';
import type { Wall } from './world';

/** Yo'nalish: o'ng qatorda, chapga burilib aylanadi. To'rtburchak chetlari va burchak radiusi */
const X0 = -DRIVE, X1 = EAST + DRIVE, Z0 = -DRIVE, Z1 = SOUTH + DRIVE, R = NODE + DRIVE, LONG = 9.6, WIDE = 2.5;
interface Leg { x: number; z: number; dx: number; dz: number; len: number; turn: boolean }
const LEGS: Leg[] = []; { const c: [number, number, number, number, number][] = [[X1 - R, Z0, -1, 0, X1 - X0 - 2 * R], [X0, Z0 + R, 0, 1, Z1 - Z0 - 2 * R], [X0 + R, Z1, 1, 0, X1 - X0 - 2 * R], [X1, Z1 - R, 0, -1, Z1 - Z0 - 2 * R]]; for (const [x, z, dx, dz, len] of c) LEGS.push({ x, z, dx, dz, len, turn: false }, { x: x + dx * len, z: z + dz * len, dx, dz, len: R * Math.PI / 2, turn: true }); }
export const LOOP = LEGS.reduce((s, l) => s + l.len, 0);
const ease = (t: number) => t * t * (3 - 2 * t);
/** Yo'nalishning s metridagi nuqta va yo'nalish burchagi (bekat cho'ntagiga kirish bilan) */
export function route(s: number): { x: number; z: number; a: number } {
  s = ((s % LOOP) + LOOP) % LOOP; let i = 0; while (s > LEGS[i].len) s -= LEGS[i++].len; const l = LEGS[i];
  // Chapga burilish: chap tomon — (dz, −dx)
  const lx = l.dz, lz = -l.dx; if (l.turn) { const t = s / R, C = Math.cos(t), S = Math.sin(t); return { x: l.x + lx * R - lx * R * C + l.dx * R * S, z: l.z + lz * R - lz * R * C + l.dz * R * S, a: Math.atan2(l.dx * C + lx * S, l.dz * C + lz * S) }; }
  let x = l.x + l.dx * s, z = l.z + l.dz * s, a = Math.atan2(l.dx, l.dz); const side = (q: number) => { let o = 0; for (const b of BAYS) { const [u, v] = inBay(b, l.x + l.dx * q, l.z + l.dz * q), d = Math.abs(u); if (v > 0 && v < ROAD && d < BAY.half + BAY.taper + 6) o = Math.max(o, (ROAD + 1.5 - DRIVE) * ease(Math.max(0, Math.min(1, (BAY.half + BAY.taper + 4 - d) / (BAY.taper + 4.5))))); } return o; };
  const o = side(s); if (o > 0) { x -= lx * o; z -= lz * o; a -= Math.atan((side(s + 0.5) - side(s - 0.5)) * 1); } return { x, z, a };
}
/** Bekatlarning yo'nalishdagi o'rni */
export const HALTS: number[] = []; { let at = 0; for (const l of LEGS) { if (!l.turn) for (const b of BAYS) { const u = (b.ew ? b.u - l.x : b.u - l.z) * (b.ew ? l.dx : l.dz), [, v] = inBay(b, l.x + l.dx * u, l.z + l.dz * u); if ((b.ew ? l.dx : l.dz) !== 0 && u > 12 && u < l.len - 12 && v > 0 && v < ROAD) HALTS.push(at + u + 1.6); } at += l.len; } }

const sheet = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const box = (w: number, h: number, d: number, c: number, x: number, y: number, z: number) => solid(new THREE.BoxGeometry(w, h, d), c, x, y, z), one = (p: Part[], m: THREE.Material) => { const o = new THREE.Mesh(mergeGeometries(p.map(q => q.geo)), m); o.castShadow = o.receiveShadow = true; return o; };
const body = shiny(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 })), dark = shiny(new THREE.MeshStandardMaterial({ color: 0x10181d, roughness: 0.08 })), rubber = new THREE.MeshLambertMaterial({ vertexColors: true }), light = new THREE.MeshBasicMaterial({ vertexColors: true });
/** Aks kuchi: tunda kamayadi */
export const busGloss = (env: THREE.Texture | null, k: number) => { for (const [m, v] of [[body, 0.6], [dark, 1.1]] as [THREE.MeshStandardMaterial, number][]) { if (env) m.envMap = env; m.envMapIntensity = v * k; } };

export class Bus {
  root = new THREE.Group(); v = 0; private wheels: THREE.Object3D[] = []; private brake: THREE.Mesh; private blink: THREE.Mesh[] = []; private rest = 0; private next: number; private wall: Wall; private t = 0; private lean = 0;
  constructor(scene: THREE.Scene, public s: number, name: string, wall: (x: number, z: number, w: number, d: number) => Wall, private move: (o: Wall, x: number, z: number, rot: number) => void) {
    const H = LONG / 2, W = WIDE / 2, WHITE = 0xf4f7f6, TEAL = 0x13949a, LEAF = 0x7cc142, r = this.root;
    // Kuzov: yon ko'rinishi yumaloq burchakli, eni bo'ylab cho'zilgan
    const rr = (z0: number, y0: number, z1: number, y1: number, q: number) => { const s = new THREE.Shape(); s.moveTo(z0 + q, y0); s.lineTo(z1 - q, y0); s.quadraticCurveTo(z1, y0, z1, y0 + q); s.lineTo(z1 - 0.12, y1 - q); s.quadraticCurveTo(z1 - 0.16, y1, z1 - 0.16 - q, y1); s.lineTo(z0 + q, y1); s.quadraticCurveTo(z0, y1, z0, y1 - q); s.lineTo(z0, y0 + q); s.quadraticCurveTo(z0, y0, z0 + q, y0); return s; };
    const slab = (s: THREE.Shape, w: number, c: number, bevel = 0.06) => solid(new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, -(w - bevel * 2) / 2).rotateY(-Math.PI / 2), c);
    const p: Part[] = [slab(rr(-H, 0.42, H, 2.96, 0.24), WIDE, WHITE)]; for (const k of [-1, 1]) { p.push(box(0.02, 0.34, LONG - 0.7, TEAL, k * (W + 0.005), 0.86, 0), box(0.02, 0.07, LONG - 0.7, LEAF, k * (W + 0.007), 1.08, 0)); p.push(box(0.16, 0.42, 0.1, 0x22282c, k * (W + 0.2), 2.15, H - 0.25), box(0.3, 0.05, 0.05, 0x22282c, k * (W + 0.1), 2.42, H - 0.25)); }
    p.push(box(WIDE - 0.3, 0.2, LONG - 2, 0xdfe5e4, 0, 3.03, -0.2), box(WIDE + 0.02, 0.16, 0.12, 0x2a3136, 0, 0.5, H - 0.02), box(WIDE + 0.02, 0.16, 0.12, 0x2a3136, 0, 0.5, -H + 0.02)); r.add(one(p, body));
    // Oynalar: yon tomonda bitta uzun tasma, oldida katta oyna. Eshiklar o'ng tomonda (−x)
    const g: Part[] = []; for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { if (k < 0 && (i === 5 || i === 2)) continue; g.push(box(0.03, 0.98, 1.38, 0, k * (W + 0.004), 1.86, -H + 0.95 + i * 1.5)); } g.push(box(WIDE - 0.28, 1.36, 0.05, 0, 0, 1.84, H - 0.035), box(WIDE - 0.5, 0.86, 0.05, 0, 0, 2.0, -H - 0.004)); for (const z of [-H + 0.95 + 7.5, -H + 0.95 + 3]) for (const q of [-0.33, 0.33]) g.push(box(0.04, 2.04, 0.6, 0, -(W + 0.008), 1.6, z + q)); r.add(one(g, dark));
    const wh = (x: number, z: number) => { const q: Part[] = [solid(new THREE.CylinderGeometry(0.47, 0.47, 0.28, 26).rotateZ(Math.PI / 2), 0x1a1d1f), solid(new THREE.CylinderGeometry(0.27, 0.27, 0.3, 20).rotateZ(Math.PI / 2), 0xc7ced2), solid(new THREE.CylinderGeometry(0.09, 0.09, 0.33, 10).rotateZ(Math.PI / 2), 0x5d666b)]; for (let i = 0; i < 6; i++) { const a = i * 1.047; q.push(solid(new THREE.CylinderGeometry(0.026, 0.026, 0.32, 6).rotateZ(Math.PI / 2), 0x5d666b, 0, Math.cos(a) * 0.17, Math.sin(a) * 0.17)); } const o = one(q, rubber); o.position.set(x, 0.47, z); r.add(o); this.wheels.push(o); };
    for (const k of [-1, 1]) for (const z of [H - 2.35, -H + 2.3]) { wh(k * (W - 0.13), z); r.add(one([solid(new THREE.CylinderGeometry(0.58, 0.58, 0.05, 24).rotateZ(Math.PI / 2), 0x15191b, k * (W - 0.01), 0.5, z)], rubber)); }
    const cells = new THREE.PlaneGeometry(WIDE - 0.55, LONG - 2.6).rotateX(-Math.PI / 2), u = cells.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, u.getY(i) * 7); const sp = new THREE.Mesh(cells, solar); sp.position.set(0, 3.142, -0.2); r.add(sp);
    const lamps: Part[] = []; for (const k of [-1, 1]) lamps.push(box(0.46, 0.16, 0.04, 0xfff8e6, k * 0.86, 0.84, H - 0.0)); r.add(new THREE.Mesh(mergeGeometries(lamps.map(q => q.geo)), light)); const red: Part[] = []; for (const k of [-1, 1]) red.push(box(0.2, 0.44, 0.04, 0xff2a1a, k * 1.05, 1.02, -H - 0.004)); this.brake = new THREE.Mesh(mergeGeometries(red.map(q => q.geo)), new THREE.MeshBasicMaterial({ vertexColors: true })); r.add(this.brake);
    { const q = [box(0.16, 0.14, 0.05, 0xffa21a, -1.08, 0.66, H - 0.0), box(0.16, 0.14, 0.05, 0xffa21a, -1.08, 0.7, -H - 0.006)], o = new THREE.Mesh(mergeGeometries(q.map(e => e.geo)), light); this.blink.push(o); r.add(o); }
    const text = new THREE.MeshBasicMaterial({ map: sheet(768, 96, c => { c.fillStyle = '#0b0f12'; c.fillRect(0, 0, 768, 96); c.fillStyle = '#ffb52e'; c.font = '700 62px Rubik,sans-serif'; c.textAlign = 'center'; c.fillText(name, 384, 70, 730); }) }), f = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.24), text); f.position.set(0, 2.72, H - 0.075); f.rotation.x = -0.05; r.add(f);
    const eco = new THREE.MeshLambertMaterial({ transparent: true, map: sheet(1024, 128, c => { c.fillStyle = '#ffffff'; c.font = '700 88px Rubik,sans-serif'; c.textAlign = 'center'; c.fillText('100% QUYOSH ENERGIYASI', 512, 96, 1000); }), polygonOffset: true, polygonOffsetFactor: -2 }); for (const k of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.325), eco); o.position.set(k * (W + 0.02), 0.86, 0); o.rotation.y = k * Math.PI / 2; r.add(o); }
    r.add(footing([-1, 1].flatMap(k => [H - 2.35, -H + 2.3].map(z => [k * (W - 0.13), z, 0.47, 0.3] as [number, number, number, number])), [W - 0.25, -H + 0.3, H - 0.3]));
    scene.add(r); this.wall = wall(0, 0, WIDE / 2, LONG / 2); this.wall.guard = 'bus'; this.next = this.ahead(); this.place(0);
  }
  private ahead() { let b = 1e9; for (const h of HALTS) { const d = (((h - this.s) % LOOP) + LOOP) % LOOP; if (d > 3) b = Math.min(b, d); } return this.s + b; }
  private place(dt: number) {
    // Old va orqa o'q yo'l ustida turadi: burilishda kuzov tabiiy buriladi
    const f = route(this.s + 2.6), b = route(this.s - 2.6), a = Math.atan2(f.x - b.x, f.z - b.z), x = (f.x + b.x) / 2, z = (f.z + b.z) / 2; this.root.position.set(x, 0.07, z); this.root.rotation.set(this.lean, a, 0, 'YXZ'); this.move(this.wall, x, z, a);
    for (const w of this.wheels) w.rotation.x += this.v * dt / 0.47;
  }
  /** near — avtobus oldini to'sadigan narsalar (traktor, arava, boshqa avtobus). true — bekatda hozir to'xtadi */
  step(dt: number, near: { x: number; z: number; r: number }[], eye: THREE.Vector3): boolean {
    this.t += dt; let stop = false; if (this.rest > 0) { this.rest -= dt; if (this.rest <= 0) this.next = this.ahead(); }
    const gap = this.next - this.s; let top = 9.5; if (this.rest > 0) top = 0; else { top = Math.min(top, Math.sqrt(Math.max(0, 2 * 1.5 * (gap - 0.05)))); if (gap < 0.25) { this.rest = 7; top = 0; stop = true; } }
    // Burilishda sekinlashadi
    { const p = route(this.s + 6).a, q = route(this.s + 14).a; if (Math.abs(Math.atan2(Math.sin(p - q), Math.cos(p - q))) > 0.3) top = Math.min(top, 5.2); }
    for (let k = 3; k < 19; k += 2) { const p = route(this.s + LONG / 2 + k - 2); if (near.some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + 1.7)) { top = Math.min(top, Math.max(0, (k - 5) * 0.7)); break; } }
    const was = this.v; this.v += Math.max(-4.2 * dt, Math.min(1.5 * dt, top - this.v)); if (this.v < 0.02 && top === 0) this.v = 0; this.s += this.v * dt; const acc = (this.v - was) / Math.max(dt, 0.001); this.lean += (acc * -0.0035 - this.lean) * Math.min(1, dt * 4);
    this.brake.scale.set(1, 1, 1); (this.brake.material as THREE.MeshBasicMaterial).color.setScalar(acc < -0.4 || this.v < 0.1 ? 1 : 0.32); const sig = this.rest > 0 || gap < 34; for (const b of this.blink) b.visible = sig && this.t % 0.8 < 0.45;
    this.place(dt); const d = Math.hypot(this.root.position.x - eye.x, this.root.position.z - eye.z); this.root.visible = d < 330; return stop && d < 60;
  }
  get at() { return this.root.position; }
}
