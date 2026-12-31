// Jonzotlar: uchib yurgan qushlar, hovuzdagi o'rdaklar, kapalaklar, tungi yaltiroqqo'ng'izlar. Harakat videokartada hisoblanadi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { solid, type Part } from './models';

const rnd = (seed: number) => { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
const tri = (p: number[], w: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('wing', new THREE.Float32BufferAttribute(w, 1)); return g; };
const luckOf = (p: number) => (p * 7.13) % 1;
export class Life {
  private u = { t: { value: 0 }, light: { value: new THREE.Color(1, 1, 1) }, show: { value: 1 }, at: { value: new THREE.Vector3() }, near: { value: 100 }, far: { value: 900 }, fog: { value: new THREE.Color() } };
  private birds: THREE.InstancedMesh; private moths: THREE.InstancedMesh; private sparks: THREE.Points; private ducks: THREE.InstancedMesh; private swim: { x: number; z: number; r: number; w: number; y: number; p: number; s: number }[] = []; private t = 0;
  /** Tabiat qanchalik sog'lom 0…1: qush, kapalak va o'rdaklar shunga qarab ko'payadi */ level = 1; wet = 1;
  /** Garaj ko'rgazmasida kapalaklar polda qotib turmasin */
  indoors(on: boolean) { this.moths.visible = !on; }
  /** ponds: [x, z, suv sathi, radius, nechta] */
  constructor(scene: THREE.Scene, ponds: [number, number, number, number, number][], private fog: THREE.Fog) {
    const mist = 'uniform vec3 light, fog; uniform float show, near, far; varying float d; varying vec3 k; void main(){ if (show < .02) discard; gl_FragColor = vec4(mix(k * light, fog, smoothstep(near, far, d)), 1.);\n#include <colorspace_fragment>\n}';
    /* Qushlar: uchta to'da vodiy ustida aylanadi */
    const b = tri([0, 0, 0.5, -0.09, 0, -0.1, 0.09, 0, -0.1, -0.09, 0, -0.1, 0, 0, -0.55, 0.09, 0, -0.1, -0.05, 0, 0.18, -0.95, 0, -0.12, -0.07, 0, -0.14, 0.05, 0, 0.18, 0.07, 0, -0.14, 0.95, 0, -0.12], [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1]), N = 54, r = rnd(5), seat = new Float32Array(N * 4), ring = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { const f = i % 3, R = [95, 150, 210][f]; seat.set([(r() - 0.5) * 22, (r() - 0.5) * 7, (r() - 0.5) * 22, r() * 6.283], i * 4); ring.set([[-40, 90, 20][f], [40, -60, 70][f], R, [0.052, -0.036, 0.028][f]], i * 4); }
    b.setAttribute('seat', new THREE.InstancedBufferAttribute(seat, 4)); b.setAttribute('ring', new THREE.InstancedBufferAttribute(ring, 4));
    this.birds = new THREE.InstancedMesh(b, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: this.u, fragmentShader: mist, vertexShader: `attribute float wing; attribute vec4 seat, ring; uniform float t; varying float d; varying vec3 k;
      void main(){ float a = t * ring.w * 3. + ring.z, g = sign(ring.w), beat = sin(t * 9. + seat.w * 3.) * step(.25, fract(t * .11 + seat.w)); vec3 p = position * 1.5; p.y += wing * (.5 * beat + .1); p.x *= 1. - wing * abs(beat) * .22;
      vec3 dir = vec3(-sin(a), 0., cos(a)) * g, side = vec3(dir.z, 0., -dir.x);
      vec3 w = vec3(ring.x + cos(a) * ring.z, 46. + sin(t * .13 + ring.z) * 9., ring.y + sin(a) * ring.z) + seat.xyz + vec3(sin(t * .7 + seat.w), sin(t * .9 + seat.w * 2.) * .8, cos(t * .6 + seat.w)); vec4 m = viewMatrix * vec4(w + dir * p.z + side * p.x + vec3(0., p.y, 0.), 1.); d = -m.z; k = vec3(.16, .15, .15); gl_Position = projectionMatrix * m; }` }), N);
    /* Kapalaklar: traktor atrofidagi gullar ustida */
    const m = tri([1, -1].flatMap(s => [[0, 0.09], [s * 0.23, 0.2], [s * 0.17, -0.01], [0, 0.03], [s * 0.17, 0], [s * 0.12, -0.19]].flatMap(([a, b]) => [a, 0, b])), [0, 1, 0.75, 0, 0.75, 1, 0, 1, 0.75, 0, 0.75, 1]), K = 26, ms = new Float32Array(K * 4), mc = new Float32Array(K * 3); for (let i = 0; i < K; i++) { ms.set([r(), r(), r(), r() * 6.283], i * 4); const c = new THREE.Color([0xffffff, 0xffd84a, 0xff9a3c, 0x7fb6ff, 0xffffff][i % 5]); mc.set([c.r, c.g, c.b], i * 3); }
    m.setAttribute('seat', new THREE.InstancedBufferAttribute(ms, 4)); m.setAttribute('tint', new THREE.InstancedBufferAttribute(mc, 3));
    this.moths = new THREE.InstancedMesh(m, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: this.u, fragmentShader: mist, vertexShader: `attribute float wing; attribute vec4 seat; attribute vec3 tint; uniform float t; uniform vec3 at; varying float d; varying vec3 k;
      void main(){ vec3 s = vec3(46., 1., 46.); float q = seat.w; vec2 h = (fract(seat.xz + vec2(sin(t * .21 + q), cos(t * .17 + q * 2.)) * .05 - at.xz / 46.) - .5) * 46.; float a = t * (.5 + seat.y) + q * 4., f = abs(sin(t * 13. + q * 5.)) * 1.25; vec3 p = position * .42; float x = p.x; p.x = x * cos(f); p.y = abs(x) * sin(f);
      vec3 w = vec3(at.x + h.x, at.y + .75 + seat.y * .7 + sin(t * 2.1 + q * 3.) * .25, at.z + h.y) + vec3(p.x * cos(a) + p.z * sin(a), p.y, -p.x * sin(a) + p.z * cos(a)); vec4 m = viewMatrix * vec4(w, 1.); d = -m.z; k = tint * mix(1., .28, wing * wing * wing); gl_Position = projectionMatrix * m; }` }), K);
    /* Yaltiroqqo'ng'izlar: faqat tunda */
    const S = 90, sp = new Float32Array(S * 3); for (let i = 0; i < S * 3; i++) sp[i] = r(); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.sparks = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: this.u.t, at: this.u.at, power: { value: 0 } },
      vertexShader: 'uniform float t; uniform vec3 at; varying float a; void main(){ float q = position.x * 40. + position.z * 17.; vec2 h = (fract(position.xz + vec2(sin(t * .3 + q), cos(t * .23 + q)) * .03 - at.xz / 60.) - .5) * 60.; vec4 m = viewMatrix * vec4(at.x + h.x, at.y + .5 + position.y * 2.4 + sin(t * .8 + q) * .4, at.z + h.y, 1.); a = pow(max(0., sin(t * 1.7 + q * 3.)), 3.); gl_Position = projectionMatrix * m; gl_PointSize = clamp(170. / -m.z, 2., 16.); }',
      fragmentShader: 'uniform float power; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.8, 1., .35), a * power * smoothstep(1., 0., d)); }' }));
    for (const o of [this.birds, this.moths, this.sparks]) { o.frustumCulled = false; scene.add(o); }
    /* O'rdaklar */
    const egg = (x: number, y: number, z: number, rx: number, ry: number, rz: number, c: number) => solid(new THREE.IcosahedronGeometry(1, 1).scale(rx, ry, rz), c, x, y, z), parts: Part[] = [egg(0, 0.1, 0, 0.17, 0.15, 0.3, 0x8a7a66), egg(0, 0.17, -0.24, 0.1, 0.07, 0.14, 0x4a4038), egg(0, 0.27, 0.22, 0.06, 0.14, 0.06, 0xf2efe6), egg(0, 0.42, 0.25, 0.085, 0.08, 0.1, 0x1f6b45), solid(new THREE.ConeGeometry(0.04, 0.14, 5).rotateX(Math.PI / 2), 0xe9a02c, 0, 0.4, 0.39), egg(-0.15, 0.14, -0.03, 0.04, 0.09, 0.22, 0xcfc6b4), egg(0.15, 0.14, -0.03, 0.04, 0.09, 0.22, 0xcfc6b4)];
    for (const [x, z, y, R, n] of ponds) for (let i = 0; i < n; i++) this.swim.push({ x, z, y, r: R * (0.3 + r() * 0.7), w: (r() < 0.5 ? -1 : 1) * (0.05 + r() * 0.07), p: r() * 6.283, s: 1.25 + r() * 0.35 });
    this.ducks = new THREE.InstancedMesh(mergeGeometries(parts.map(q => q.geo)), parts[0].mat, this.swim.length); this.ducks.castShadow = true; this.ducks.frustumCulled = false; scene.add(this.ducks);
  }
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private v = new THREE.Vector3(); private k = new THREE.Vector3();
  step(dt: number, x: number, y: number, z: number, night: number, rain: number, light: THREE.Color) {
    this.t += dt; const u = this.u, day = night < 0.5 && rain < 0.25; u.t.value = this.t; u.at.value.set(x, y, z); u.light.value.copy(light); u.near.value = this.fog.near; u.far.value = this.fog.far; u.fog.value.copy(this.fog.color);
    const k = Math.max(0, Math.min(1, (this.level - 0.15) / 0.6)); this.birds.count = Math.round(6 + 48 * k); this.moths.count = Math.round(26 * k); this.birds.visible = this.moths.visible = day; const s = this.sparks.material as THREE.ShaderMaterial; s.uniforms.power.value = night * (1 - rain); this.sparks.visible = night > 0.1 && rain < 0.9;
    let n = 0; for (const o of this.swim) { if (Math.abs(o.x - x) > 150 || Math.abs(o.z - z) > 150) continue; if (o.y < 0 && luckOf(o.p) > this.wet) continue; const a = o.p + this.t * o.w + Math.sin(this.t * 0.2 + o.p) * 0.4, R = o.r * (1 + Math.sin(this.t * 0.11 + o.p * 3) * 0.12), g = Math.sign(o.w); this.m.compose(this.v.set(o.x + Math.cos(a) * R, o.y + Math.sin(this.t * 1.7 + o.p) * 0.015, o.z + Math.sin(a) * R), this.q.setFromEuler(this.e.set(Math.max(0, Math.sin(this.t * 0.35 + o.p * 5) - 0.93) * 9, Math.atan2(-Math.sin(a) * g, Math.cos(a) * g), Math.sin(this.t * 2 + o.p) * 0.03)), this.k.setScalar(o.s)); this.ducks.setMatrixAt(n++, this.m); }
    this.ducks.count = n; this.ducks.visible = n > 0; if (n) this.ducks.instanceMatrix.needsUpdate = true;
  }
}
