// Dala yonidagi datchiklar: parrakli shamol o'lchagich, shamol qopi, namlik va tuproq ustunlari, jonli ekran.
import * as THREE from 'three';
import { wire } from './look';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FIELDS, isYard } from './config';
import { box, group, joined, solid, type Model } from './models';
import type { Air } from './farm';

export interface Reading { wet: number; fert: number; yield: number; air: Air; dir: number; live: boolean }
const WHITE = 0xf2f4f2, STEEL = 0x9aa5ab, DARK = 0x2b3035, BLUE = 0x2b8fe0, GREEN = 0x57b13c, RED = 0xe23d2c;
const cyl = (r: number, h: number, c: number, x: number, y: number, z: number, n = 12, r2 = r) => solid(new THREE.CylinderGeometry(r2, r, h, n), c, x, y, z);
/** Yaxshi, o'rtacha, yomon: rang shu bo'yicha tanlanadi */
export const tone = (v: number) => (v > 0.62 ? '#6fd044' : v > 0.34 ? '#ffc42e' : '#ff6a4d');
/** Namlik me'yorida bo'lsa yashil, quruq bo'lsa qizil, ortiqcha bo'lsa ko'k */
export const wetTone = (m: number) => (m < 0.14 ? '#ff6a4d' : m < 0.3 ? '#ffc42e' : m <= 0.88 ? '#6fd044' : '#4fb4f5');

const mast = (() => { let m: Record<'big' | 'small', Model> | undefined; return () => (m ??= { big: make(4.6), small: make(3.1) }); })();
function make(H: number): Model {
  const p: Model = [cyl(0.075, H, WHITE, 0, H / 2, 0), cyl(0.26, 0.12, 0xb9bab2, 0, 0.06, 0, 16), box(0.62, 0.07, 0.07, WHITE, 0.3, H - 0.7, 0), box(0.62, 0.07, 0.07, WHITE, -0.3, H - 0.95, 0)];
  for (const a of [0.5, 2.6, 4.7]) { const g = new THREE.CylinderGeometry(0.025, 0.025, 1.25, 6).rotateZ(0.62).translate(0.36, 0.52, 0).rotateY(a); p.push(solid(g, STEEL)); }
  // Oq qalpoqchali harorat datchigi
  for (let i = 0; i < 6; i++) p.push(cyl(0.17, 0.035, WHITE, -0.6, Math.max(H - 1.32, 2.14) + i * 0.075, 0, 16, 0.13)); p.push(cyl(0.05, 0.5, STEEL, -0.6, Math.max(H - 1.13, 2.33), 0));
  // Quyosh paneli
  const sy = Math.max(H - 1.55, 2.42), s = box(0.95, 0.05, 0.62, 0x18345e); s.geo.rotateX(0.75).translate(0, sy, 0.36); p.push(s); for (const x of [-0.24, 0, 0.24]) { const k = box(0.015, 0.055, 0.62, 0x7fa6d6); k.geo.rotateX(0.75).translate(x, sy + 0.002, 0.362); p.push(k); } const f = box(1.01, 0.04, 0.68, WHITE); f.geo.rotateX(0.75).translate(0, sy - 0.025, 0.352); p.push(f);
  // Ekran qutisi: ikki tomoni ham ko'rinadi
  p.push(box(1.42, 0.98, 0.16, DARK, 0, 1.52, 0.02), box(1.5, 0.07, 0.26, WHITE, 0, 2.05, 0.02)); return joined(p);
}
/** Shisha naychali ustun: ichidagi suyuqlik ko'rsatkichga qarab ko'tariladi */
const probe = (c: number): Model => joined([box(0.46, 0.1, 0.46, 0xb9bab2, 0, 0.05, 0), cyl(0.03, 1.72, STEEL, 0.17, 0.9, 0, 6), cyl(0.03, 1.72, STEEL, -0.17, 0.9, 0, 6), cyl(0.2, 0.1, c, 0, 1.78, 0, 14), cyl(0.2, 0.08, c, 0, 0.17, 0, 14), cyl(0.012, 0.42, STEEL, 0, 2, 0, 6), solid(new THREE.SphereGeometry(0.06, 8, 6), c, 0, 2.22, 0), ...[0.25, 0.5, 0.75].map(v => box(0.12, 0.018, 0.02, WHITE, 0.15, 0.21 + v * 1.5, 0.13))]);
/** Aeroportdagi kabi: samolyotchaga o'xshash, uchida parrak aylanadi */
const vane = (): Model => { const p: Model = [solid(new THREE.CylinderGeometry(0.05, 0.085, 0.95, 10).rotateX(Math.PI / 2), WHITE, 0, 0, 0), solid(new THREE.SphereGeometry(0.085, 10, 8), RED, 0, 0, 0.48), cyl(0.05, 0.3, STEEL, 0, -0.17, 0.1)]; const t = new THREE.BoxGeometry(0.03, 0.44, 0.36), a = t.attributes.position; for (let i = 0; i < a.count; i++) if (a.getZ(i) > 0) a.setY(i, a.getY(i) * 0.35); t.computeVertexNormals(); p.push(solid(t, RED, 0, 0.12, -0.58)); return joined(p); };
const prop = (): Model => { const p: Model = [solid(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10).rotateX(Math.PI / 2), DARK, 0, 0, 0)]; for (let i = 0; i < 4; i++) p.push(solid(new THREE.BoxGeometry(0.1, 0.36, 0.018).rotateY(0.6).translate(0, 0.22, 0).rotateZ(i * Math.PI / 2), i % 2 ? WHITE : RED)); return joined(p); };
const cups = (): Model => { const p: Model = [cyl(0.035, 0.2, STEEL, 0, 0, 0)]; for (let i = 0; i < 3; i++) { const a = i * 2.094; p.push(solid(new THREE.BoxGeometry(0.02, 0.02, 0.3).translate(0, 0.06, 0.16).rotateY(a), STEEL), solid(new THREE.SphereGeometry(0.095, 10, 6, 0, Math.PI).rotateY(Math.PI / 2).translate(0, 0.06, 0.34).rotateY(a), i ? DARK : RED)); } return joined(p); };
/** Shamol qopi: oq-qizil halqalar, kuchsiz shamolda osilib turadi */
function sock(): THREE.BufferGeometry { const N = 5, g: THREE.BufferGeometry[] = []; for (let i = 0; i < N; i++) { const a = 0.3 - i * 0.034; g.push(solid(new THREE.CylinderGeometry(a, a - 0.034, 0.36, 12, 2, true).rotateX(-Math.PI / 2).translate(0, 0, 0.18 + i * 0.36), i % 2 ? WHITE : RED).geo); } return mergeGeometries(g); }
const wind = { value: new THREE.Vector2(3, 0) };
const sockMat = () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = (s, r) => { wire(s as never, r); s.uniforms.wind = wind; s.vertexShader = 'uniform vec2 wind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { float k = position.z / 1.8, fill = smoothstep(.3, 6.5, wind.x), bend = (1. - fill) * 1.5 * k; float y = position.y * (1. - .35 * (1. - fill) * k); transformed = vec3(position.x + sin(wind.y * 7. + k * 5.) * .1 * k * fill, y * cos(bend) - position.z * sin(bend) + sin(wind.y * 9. - k * 6.) * .07 * k, position.z * cos(bend) + y * sin(bend)); }`); }; return m; };

export class Station {
  root = new THREE.Group(); private c: CanvasRenderingContext2D; private tex: THREE.CanvasTexture; private wet: THREE.Mesh; private fert: THREE.Mesh; private head = new THREE.Group(); private prop: THREE.Object3D; private cup: THREE.Object3D; private sock?: THREE.Mesh; private wait = 0; private yaw = 0; private shownWet = 0; private shownFert = 0; private key = '';
  /** x, z — joyi, a — ekran qaragan tomon */
  constructor(scene: THREE.Scene, k: number, x: number, y: number, z: number, a: number) {
    const small = isYard(k), H = small ? 3.1 : 4.6, r = this.root; r.position.set(x, y, z); r.rotation.y = a; r.add(group(mast()[small ? 'small' : 'big']));
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 176; this.c = cv.getContext('2d')!; this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; const sm = new THREE.MeshBasicMaterial({ map: this.tex });
    for (const s of [1, -1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.9), sm); o.position.set(0, 1.52, 0.02 + s * 0.083); if (s < 0) o.rotation.y = Math.PI; r.add(o); }
    this.head.position.set(0, H + 0.3, 0); this.head.add(group(vane())); this.prop = group(prop()); this.prop.position.z = 0.56; this.head.add(this.prop); r.add(this.head); this.head.scale.setScalar(small ? 0.95 : 1.35);
    this.cup = group(cups()); this.cup.position.set(0.6, H - 0.58, 0); this.cup.scale.setScalar(small ? 1 : 1.25); r.add(this.cup);
    const d = small ? 1.35 : 1.9, tube = new THREE.CylinderGeometry(0.115, 0.115, 1.5, 14).translate(0, 0.75, 0), glass = new THREE.MeshPhongMaterial({ color: 0xdff2fb, transparent: true, opacity: 0.28, shininess: 90, depthWrite: false }), liquid = (c: number) => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 });
    const col = (px: number, c: number, name: string) => { const g = new THREE.Group(); g.position.set(px, 0, 0.1); g.add(group(probe(c))); const f = new THREE.Mesh(tube, liquid(c)); f.position.y = 0.21; f.scale.set(0.86, 0.5, 0.86); g.add(f); const o = new THREE.Mesh(tube, glass); o.position.y = 0.21; o.renderOrder = 2; g.add(o); g.add(tag(name, c)); r.add(g); return f; };
    this.wet = col(d, BLUE, 'NAMLIK'); this.fert = col(-d, GREEN, 'TUPROQ');
    if (!small) { const p = group(joined([cyl(0.05, 4.2, WHITE, 0, 2.1, 0), cyl(0.2, 0.12, 0xb9bab2, 0, 0.06, 0, 14)])); p.position.set(3.6, 0, 0); r.add(p); this.sock = new THREE.Mesh(sock(), sockMat()); this.sock.position.set(3.6, 4.1, 0); this.sock.castShadow = true; this.sock.frustumCulled = false; r.add(this.sock); }
    scene.add(r); void FIELDS;
  }
  step(dt: number, q: Reading, near: number) {
    const far = this.sock ? 150 : 75; this.root.visible = near < far; if (near > far) return; const w = q.air.wind; this.prop.rotation.z += dt * w * 5; this.cup.rotation.y -= dt * w * 2.4;
    const to = q.dir - this.root.rotation.y, d = Math.atan2(Math.sin(to - this.yaw), Math.cos(to - this.yaw)); this.yaw += d * Math.min(1, dt * 1.2) + Math.sin(performance.now() * 0.002 + this.root.position.x) * 0.0016 * w; this.head.rotation.y = this.yaw; if (this.sock) this.sock.rotation.y = this.yaw + Math.PI;
    const ease = Math.min(1, dt * 2.5); this.shownWet += (q.wet - this.shownWet) * ease; this.shownFert += (q.fert - this.shownFert) * ease; this.wet.scale.y = Math.max(0.02, this.shownWet); this.fert.scale.y = Math.max(0.02, this.shownFert);
    if ((this.wait -= dt) > 0 || near > 60) return; this.wait = 0.6; const key = [Math.round(q.wet * 100), Math.round(q.fert * 100), Math.round(q.yield * 100), Math.round(q.air.temp), q.air.wind.toFixed(1), q.live].join(); if (key !== this.key) { this.key = key; this.draw(q); }
  }
  private draw(q: Reading) {
    const c = this.c, row = (y: number, n: string, v: string, f: number, col: string) => { c.fillStyle = '#9fb6bd'; c.font = '700 21px Rubik, sans-serif'; c.textAlign = 'left'; c.fillText(n, 12, y + 18); c.textAlign = 'right'; c.fillStyle = col; c.fillText(v, 245, y + 18); c.fillStyle = '#20343b'; c.fillRect(12, y + 24, 233, 9); c.fillStyle = col; c.fillRect(12, y + 24, 233 * Math.max(0.02, Math.min(1, f)), 9); };
    c.fillStyle = '#0c181c'; c.fillRect(0, 0, 256, 176); c.fillStyle = '#14272d'; c.fillRect(0, 0, 256, 40); c.fillStyle = '#ffd97a'; c.font = '700 26px Rubik, sans-serif'; c.textAlign = 'left'; c.fillText(`${Math.round(q.air.temp)}°`, 12, 30); c.fillStyle = '#bfe6f5'; c.textAlign = 'right'; c.fillText(`${q.air.wind.toFixed(1)} m/s`, 245, 30);
    row(46, 'Namlik', `${Math.round(q.wet * 100)}%`, q.wet, wetTone(q.wet)); row(88, 'Tuproq', `${Math.round(q.fert * 100)}%`, q.fert, tone(q.fert)); row(130, 'Hosil', q.live ? `${Math.round(q.yield * 100)}%` : '--', q.live ? q.yield : 0, tone(q.yield)); this.tex.needsUpdate = true;
  }
  static air(dt: number, a: Air) { wind.value.x = a.wind; wind.value.y += dt; }
}
function tag(t: string, col: number): THREE.Mesh { const cv = document.createElement('canvas'); cv.width = 160; cv.height = 44; const c = cv.getContext('2d')!; c.fillStyle = `#${col.toString(16).padStart(6, '0')}`; c.fillRect(0, 0, 160, 44); c.fillStyle = '#fff'; c.font = '700 30px Rubik, sans-serif'; c.textAlign = 'center'; c.fillText(t, 80, 33); const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.24), new THREE.MeshLambertMaterial({ map: x, side: THREE.DoubleSide })); o.position.set(0, 1.98, 0.16); return o; }
