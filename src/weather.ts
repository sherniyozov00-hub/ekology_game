// Vaqt va ob-havo: kun, oqshom, tun, yomg'ir, momaqaldiroq va kamalak. Quyosh, osmon, tuman ranglarini shu fayl boshqaradi.
import * as THREE from 'three';
import { rainy } from './look';

const DAY = 540, SPLIT = 0.8;   // bitta kun necha soniya, uning qancha qismi yorug'
const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const C = (h: number) => new THREE.Color(h);
const SUN = [C(0xfff0cf), C(0xff9648), C(0x9fb9ec)], HEMI = [C(0xdff1ff), C(0xf3cfb0), C(0x7d9be0)], GROUND = [C(0x8a9a5a), C(0x84795a), C(0x39445a)];
const LOW = [C(0xd8d6c4), C(0xc4e4f4), C(0xf2b486), C(0x24365e), C(0x9fabb2)], TOP = [C(0x8fb2c4), C(0x3f9be0), C(0x6f86b8), C(0x0b1533), C(0x78868f)];
export interface Lights { sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; fog: THREE.Fog; sky: THREE.ShaderMaterial; leaf: THREE.Color; lamp: THREE.SpotLight; wet: THREE.MeshLambertMaterial[]; pools: THREE.Material & { opacity: number } }
export class Weather {
  /** 0 — tong, 0.4 — tush, 0.8 — kun botishi, undan keyin tun */
  /** Fara va tom chiroqlarining kuchi (tuningdan) */
  beam = 1;
  time = 0.15; rain = 0; gloom = 0; night = 0; dusk = 0; cast: 'clear' | 'rain' = 'clear';
  wait = 400; private damp = 0; private pool = 0; private flash = 0; private bolt = 9; private bow = 0; private t = 0;
  private drops: THREE.LineSegments; private arc: THREE.Mesh; private stars: THREE.Points; private uni = { t: { value: 0 }, amt: { value: 0 }, at: { value: new THREE.Vector3() }, light: { value: 1 }, blow: { value: new THREE.Vector2() } };
  constructor(scene: THREE.Scene, private L: Lights, private on: { thunder(): void; dawn(): void }) {
    /* Yomg'ir: kamera atrofidagi qutida tomchi chiziqlari, hammasi videokartada hisoblanadi */
    const N = 3400, p = new Float32Array(N * 6), e = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const a = [Math.random(), Math.random(), Math.random()], far = i % 4 === 3 ? 1 : 0; p.set([...a, ...a], i * 6); e.set([far, i / N, 2 + far, i / N], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 2));
    this.drops = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.uni,
      vertexShader: `attribute vec2 e; uniform float t, amt; uniform vec2 blow; uniform vec3 at; varying float a; void main(){ float tip = step(1.5, e.x), far = e.x - tip * 2., k = fract(e.y * 97.); vec3 s = mix(vec3(38., 17., 38.), vec3(120., 46., 120.), far), q = position; float drop = t * mix(1.25, .62, far) * (.85 + k * .3); q.y = fract(q.y - drop); q.xz += blow * drop * s.y / s.xz; vec3 p = at + (fract(q - at / s) - .5) * s; p += tip * vec3(blow.x, -1., blow.y) * -mix(.55 + k * .5, 2.1, far); vec4 m = viewMatrix * vec4(p, 1.); a = step(e.y, amt) * smoothstep(1.2, 3.2, -m.z) * mix(mix(.46, .2, far), .06, tip) * (.6 + .4 * k); gl_Position = projectionMatrix * m; }`,
      fragmentShader: 'uniform float light; varying float a; void main(){ if (a < .01) discard; gl_FragColor = vec4(vec3(.84, .91, .98) * light, a);\n#include <colorspace_fragment>\n}' }));
    this.drops.frustumCulled = false; this.drops.visible = false; scene.add(this.drops);
    /* Kamalak: quyoshning qarshisida */
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 128; const c = cv.getContext('2d')!, k = c.createLinearGradient(0, 0, 0, 128); [['#ff3b3000', 0], ['#ff3b30', 0.14], ['#ff9500', 0.29], ['#ffe600', 0.44], ['#34c759', 0.58], ['#2f9bff', 0.72], ['#7a4dff', 0.86], ['#7a4dff00', 1]].forEach(([h, v]) => k.addColorStop(v as number, h as string)); c.fillStyle = k; c.fillRect(0, 0, 4, 128);
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; const R = new THREE.RingGeometry(395, 440, 72, 1, 0, Math.PI), uv = R.attributes.uv, pos = R.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, (Math.hypot(pos.getX(i), pos.getY(i)) - 395) / 45);
    this.arc = new THREE.Mesh(R, new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide })); this.arc.visible = false; this.arc.frustumCulled = false; scene.add(this.arc);
    /* Yulduzlar */
    const s = new Float32Array(420 * 3); for (let i = 0; i < 420; i++) { const a = Math.random() * 6.283, h = 0.08 + Math.random() * 0.9, w = Math.sqrt(1 - h * h); s.set([Math.cos(a) * w * 1100, h * 1100, Math.sin(a) * w * 1100], i * 3); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(s, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdfe9ff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false })); this.stars.frustumCulled = false; this.stars.renderOrder = -1; scene.add(this.stars);
  }
  /** Belgi uchun: hozir nima ko'rinadi */
  get sign(): 'sun' | 'moon' | 'rain' { return this.rain > 0.15 ? 'rain' : this.night > 0.5 ? 'moon' : 'sun'; }
  /** Datchiklar o'lchaydigan havo: harorat, shamol, namlik. dir — shamol qayoqqa esyapti */
  air = { temp: 22, wind: 3, hum: 0.45 }; dir = 0.8;
  private feel() {
    const t = this.t, day = this.time < SPLIT ? Math.sin(this.time / SPLIT * Math.PI) : -0.35, gust = 2.6 + 1.7 * Math.sin(t * 0.045) + 1.1 * Math.sin(t * 0.13 + 1) + 0.5 * Math.sin(t * 0.61);
    this.air.temp = 17 + 15 * day - 7 * this.gloom + 1.6 * Math.sin(t * 0.021); this.air.wind = Math.max(0.3, gust + this.gloom * 4.2); this.air.hum = Math.max(0.15, Math.min(0.98, 0.5 - 0.2 * day + 0.42 * this.gloom + 0.05 * Math.sin(t * 0.03))); this.dir = 0.8 + 0.9 * Math.sin(t * 0.017) + 0.25 * Math.sin(t * 0.09);
  }
  /** Yo'l qanchalik ho'l: 0…1 */
  get wet() { return this.damp; }
  /** Sinov va do'kon uchun: ho'llikni darrov o'rnatadi */
  soak(damp: number, pool = damp, rain = 0) { this.damp = damp; this.pool = pool; this.rain = this.gloom = rain; if (rain) { this.cast = 'rain'; this.wait = 60; } }
  /** Tun o'tkazib yuboriladi: tong otadi */
  skipNight() { if (this.time > 0.5) this.on.dawn(); this.time = 0.012; }
  /** Vaqtni yurgizadi. Yomg'ir kuchini qaytaradi */
  tick(dt: number): number {
    this.t += dt; const was = this.time; this.time = (this.time + dt / DAY) % 1; if (this.time < was) this.on.dawn();
    if ((this.wait -= dt) < 0) { this.cast = this.cast === 'clear' ? 'rain' : 'clear'; this.wait = this.cast === 'rain' ? 42 + Math.random() * 16 : 230 + Math.random() * 150; this.bolt = 14; }
    const wet = this.cast === 'rain'; this.gloom += ((wet ? 1 : 0) - this.gloom) * Math.min(1, dt * (wet ? 0.32 : 0.16)); const to = wet && this.gloom > 0.55 ? 1 : 0; this.rain = Math.max(0, Math.min(1, this.rain + Math.sign(to - this.rain) * dt * 0.16));
    this.damp += (Math.min(1, this.rain * 2) - this.damp) * Math.min(1, dt * (this.rain > 0.1 ? 0.3 : 0.05)); this.pool = Math.max(0, Math.min(1, this.pool + (this.rain > 0.1 ? this.rain / 26 : -1 / 75) * dt));
    if (this.rain > 0.7 && (this.bolt -= dt) < 0) { this.bolt = 9 + Math.random() * 13; this.flash = 1; setTimeout(() => this.on.thunder(), 700 + Math.random() * 1300); } this.flash = Math.max(0, this.flash - dt * 3.4);
    this.feel(); return this.rain;
  }
  /** Yorug'lik va ranglar. eco — tabiat holati 0…1, roof — tom ostida */
  apply(eye: THREE.Vector3, x: number, z: number, tx: number, tz: number, eco: number, roof: number, dt: number) {
    const { sun, hemi, fog, sky, leaf, lamp, wet, pools } = this.L, lit = this.time < SPLIT, a = (lit ? this.time / SPLIT : (this.time - SPLIT) / (1 - SPLIT)) * Math.PI, el = Math.sin(a), day = lit ? step(0, 0.3, el) : 0, gl = this.gloom;
    this.night = lit ? 1 - step(-0.02, 0.2, el) : 1; const n = this.night, warm = this.dusk = lit ? 1 - step(0.16, 0.6, el) : step(0.25, 0, el) * 0.5, blitz = this.flash > 0 && (this.flash > 0.72 || this.flash < 0.45) ? this.flash : 0;
    sun.color.copy(SUN[0]).lerp(SUN[1], warm); if (!lit) sun.color.copy(SUN[2]); const rise = step(0, 0.16, el); sun.intensity = (lit ? (2.2 + eco * 0.8) * mix(0.55, 1, day) * (1 - gl * 0.72) : 0.95 * (1 - gl * 0.6)) * rise + blitz * 2;
    hemi.color.copy(HEMI[0]).lerp(HEMI[1], warm * 0.6).lerp(HEMI[2], n); hemi.groundColor.copy(GROUND[0]).lerp(GROUND[1], warm * 0.6).lerp(GROUND[2], n); hemi.intensity = mix(1.42, 1.1, n) * (1 - gl * 0.12) + blitz * 1.5;
    const low = sky.uniforms.low.value as THREE.Color, top = sky.uniforms.top.value as THREE.Color; const clean = 0.45 + eco * 0.55; low.copy(LOW[0]).lerp(LOW[1], clean).lerp(LOW[2], warm * 0.85).lerp(LOW[4], gl * 0.85 * (1 - n)).lerp(LOW[3], n); top.copy(TOP[0]).lerp(TOP[1], clean).lerp(TOP[2], warm * 0.6).lerp(TOP[4], gl * 0.9 * (1 - n)).lerp(TOP[3], n); if (blitz) { low.addScalar(blitz * 0.25); top.addScalar(blitz * 0.3); }
    fog.color.copy(low); fog.near = (210 + eco * 190) * (1 - this.rain * 0.72); fog.far = (1150 + eco * 750) * (1 - this.rain * 0.6) * mix(1, 0.8, n);
    const f = (0.82 + eco * 0.3) * (1 - gl * 0.28); leaf.setRGB(mix(f, 0.2, n) * mix(1, 1.05, warm), mix(f, 0.27, n) * mix(1, 0.86, warm), mix(f, 0.44, n) * mix(1, 0.7, warm)).multiplyScalar(1 + blitz);
    // Quyosh sharqdan chiqib g'arbga botadi. Juda past tushmaydi, aks holda soyalar cheksiz cho'ziladi
    const h = Math.max(0.34, el); this.toSun.set(Math.cos(a) * 94, 82 * h, 60).normalize(); sun.position.set(x, 0, z).addScaledVector(this.toSun, 130); sun.target.position.set(tx, 0, tz);
    { const u = sky.uniforms; u.sun.value.copy(this.toSun); u.glow.value.copy(sun.color).multiplyScalar(lit ? rise * (1 - gl * 0.8) : 0.16); u.k.value.set(this.t, Math.max(gl, 0.12 * (1 - eco)), n, mix(1, 0.13, n) * (1 - gl * 0.34)); } this.shine = mix(1, 0.1, n) * (1 - gl * 0.4);
    lamp.intensity = Math.max(n, this.gloom * 0.3) * 165 * this.beam; pools.opacity = Math.max(n * 0.5, this.gloom * 0.12); void wet; rainy.wetK.value.set(this.damp, this.pool, this.rain, this.t); rainy.wetLow.value.copy(low); rainy.wetTop.value.copy(top).lerp(low, 0.25 + gl * 0.35); rainy.wetSun.value.copy(this.toSun); rainy.wetGlow.value.copy(sun.color).multiplyScalar((lit ? rise * (1 - gl * 0.92) : 0.12 * (1 - gl)) * 1.4);
    this.uni.t.value = this.t; this.uni.at.value.copy(eye); this.uni.amt.value = this.rain; { const q = Math.min(0.34, this.air.wind * 0.034); this.uni.blow.value.set(Math.sin(this.dir) * q, Math.cos(this.dir) * q); } this.uni.light.value = mix(1, 0.4, n); this.drops.visible = this.rain > 0.02 && roof < 0.6;
    const sees = this.damp > 0.12 && this.rain < 0.35 && this.cast === 'clear' && lit && el > 0.12 ? 1 : 0; this.bow += (sees - this.bow) * Math.min(1, dt * 0.5); const am = this.arc.material as THREE.MeshBasicMaterial; am.opacity = this.bow * 0.42; this.arc.visible = this.bow > 0.02;
    if (this.arc.visible) { this.arc.position.set(eye.x - Math.cos(a) * 700, eye.y - 90, eye.z - 350); this.arc.lookAt(eye.x, eye.y - 90, eye.z); }
    const sm = this.stars.material as THREE.PointsMaterial; sm.opacity = n * (1 - gl) * 0.9; this.stars.visible = sm.opacity > 0.02; this.stars.position.copy(eye);
  }
  /** Quyosh tomonga yo'nalish; bo'yoqdagi aks kuchi */
  toSun = new THREE.Vector3(0.6, 0.7, 0.3).normalize(); shine = 1;
  /** Do'kon doim kunduzgi yorug'likda */
  studio(leaf = 1.08) { rainy.wetK.value.set(0, 0, 0, 0); const { sun, hemi, fog, sky, lamp, pools } = this.L; this.shine = 1; this.toSun.set(90, 60, 30).normalize(); { const u = sky.uniforms; u.sun.value.copy(this.toSun); u.glow.value.copy(SUN[0]); u.k.value.set(this.t, 0, 0, 1); } sun.color.copy(SUN[0]); sun.intensity = 2.7; hemi.color.copy(HEMI[0]); hemi.groundColor.copy(GROUND[0]); hemi.intensity = 1.7; fog.color.copy(LOW[1]); fog.near = 260; fog.far = 1400; sky.uniforms.low.value.copy(LOW[1]); sky.uniforms.top.value.copy(TOP[1]); this.L.leaf.setScalar(leaf); lamp.intensity = 0; pools.opacity = 0; this.drops.visible = this.arc.visible = this.stars.visible = false; }
}
