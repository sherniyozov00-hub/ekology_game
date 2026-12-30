// Orqa ko'rinish: orqaga qaragan kamera kichik rasm chizadi, kabina oynasi, yon oynalar va tashqi ko'rinishdagi kichik oyna shu rasmni ko'rsatadi.
// Rasm ekranning burchagiga chizilib, darrov nusxalanadi: shunda yangi shaderlar kerak bo'lmaydi va telefonda qotish bo'lmaydi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { solid } from './models';
import { SEAT, WHEELS, gear } from './tractorModel';
import { SPOTS } from './tuning';

const W = 512, H = 160, RATE = 1 / 15;
/** part — rasmning qaysi qismi ko'rinadi (chapdan, pastdan, o'ngdan, tepadan). Oynada chap-o'ng almashadi */
const face = (map: THREE.Texture, part: number[], w: number, h: number, edge: number, front = false) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map }, part: { value: new THREE.Vector4(...part) }, size: { value: new THREE.Vector2(w, h) }, edge: { value: edge } }, transparent: front, depthTest: !front, depthWrite: !front, fog: false,
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D map; uniform vec4 part; uniform vec2 size; uniform float edge; varying vec2 v;
void main(){ float r = min(size.x, size.y) * .22; vec2 p = (v - .5) * size; float d = length(max(abs(p) - (size * .5 - r), 0.)) - r; if (d > 0.) discard;
  vec3 c = texture2D(map, vec2(mix(part.z, part.x, v.x), mix(part.y, part.w, v.y))).rgb; c = c * .95 + .02 * smoothstep(.2, 1., v.y); c = mix(c, vec3(.055, .06, .065), smoothstep(-edge, -edge * .55, d)); gl_FragColor = vec4(c, 1.); }`,
});
export class Mirror {
  cam = new THREE.PerspectiveCamera(34, W / H, 0.4, 1200); private map: THREE.FramebufferTexture; private w = 0; private h = 0; private wait = 0; private inner = new THREE.Group(); private outer: THREE.Mesh; private sides: THREE.Mesh[] = []; private all: THREE.ShaderMaterial[] = []; on = false; private kind = -1; calls = 0; private fresh = false;
  constructor(private root: THREE.Object3D, private eye: THREE.PerspectiveCamera) {
    this.map = new THREE.FramebufferTexture(W, H); this.map.minFilter = this.map.magFilter = THREE.LinearFilter; this.map.generateMipmaps = false;
    const mat = (p: number[], w: number, h: number, e: number, f = false) => { const m = face(this.map, p, w, h, e, f); this.all.push(m); return m; };
    // Kabina ichidagi oyna laboyning tepasida turadi
    const back = new THREE.Mesh(mergeGeometries([solid(new THREE.BoxGeometry(0.56, 0.19, 0.03), 0x15181b, 0, 0, 0.022), solid(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 8).rotateX(0.5), 0x15181b, 0, 0.13, 0.06)].map(p => p.geo)), gear); this.inner.add(back, new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.169).rotateY(Math.PI), mat([0, 0, 1, 1], 0.54, 0.169, 0.012))); this.inner.rotation.x = 0.06; root.add(this.inner);
    for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI), mat(s > 0 ? [0.62, 0, 1, 1] : [0, 0, 0.38, 1], 0.22, 0.38, 0.008)); o.userData.s = s; this.sides.push(o); root.add(o); }
    this.outer = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat([0, 0, 1, 1], 200, 62, 5, true)); this.outer.renderOrder = 999; this.outer.frustumCulled = false; eye.add(this.outer); this.show(false, false);
  }
  private fit(kind: number) { if (kind === this.kind) return; this.kind = kind; const S = SPOTS[kind], up = SEAT[kind] ?? 0, tail = WHEELS[kind].tail; this.inner.position.set(0, 2.67 + up, 0.8 + up); this.inner.scale.setScalar(WHEELS[kind].moto ? 0.001 : 1); for (const o of this.sides) { const [x, y, z, w, h] = S.side; o.position.set(o.userData.s * x, y, z); o.scale.set(w, h, 1); ((o.material as THREE.ShaderMaterial).uniforms.size.value as THREE.Vector2).set(w, h); } this.cam.userData.y = tail ? 2.9 : up < 0 ? 2.1 : up ? 3.7 : 2.75; this.cam.userData.z = tail ? -5.4 : up < 0 ? -1.5 : -0.75; }
  private show(cab: boolean, out: boolean) { this.on = cab || out; this.inner.visible = cab; for (const o of this.sides) o.visible = this.on && this.fresh; this.outer.visible = out && this.fresh; if (!this.on) this.fresh = false; }
  /** Asosiy kadrdan oldin chaqiriladi. Soniyasiga 15 marta yangilanadi, boshqa kadrlarda eski rasm turadi */
  step(dt: number, r: THREE.WebGLRenderer, scene: THREE.Scene, kind: number, cab: boolean, out: boolean, frame: (c: THREE.Camera) => void, hide: THREE.Object3D[], w: number, h: number, top: number) {
    this.fit(kind); this.show(cab, out); if (!this.on) { this.wait = 0; return; }
    if (this.outer.visible) { const d = 1.2, u = 2 * d * Math.tan(this.eye.fov * Math.PI / 360) / h, mw = Math.min(210, w * 0.42), mh = mw * H / W; this.outer.position.set(0, (h / 2 - top - mh / 2) * u, -d); this.outer.scale.set(mw * u, mh * u, 1); (this.all[3].uniforms.size.value as THREE.Vector2).set(mw, mh); }
    if ((this.wait -= dt) > 0) return; this.wait = RATE;
    const q = r.getPixelRatio(), bw = Math.min(W, Math.floor(w * q)), bh = Math.round(bw * H / W); if (bw !== this.w || bh !== this.h) { this.w = bw; this.h = bh; this.map.dispose(); this.map = new THREE.FramebufferTexture(bw, bh); this.map.minFilter = this.map.magFilter = THREE.LinearFilter; for (const m of this.all) m.uniforms.map.value = this.map; }
    const c = this.cam; c.far = this.eye.far; c.position.set(0, c.userData.y as number, c.userData.z as number).applyMatrix4(this.root.matrixWorld); c.quaternion.copy(this.root.quaternion).multiply(TILT); c.updateProjectionMatrix(); frame(c);
    const was = hide.map(o => o.visible), own = [this.inner, ...this.sides, this.outer], seen = own.map(o => o.visible); hide.forEach(o => { o.visible = false; }); own.forEach(o => { o.visible = false; });
    const shade = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; r.setViewport(0, 0, bw / q, bh / q); r.setScissor(0, 0, bw / q, bh / q); r.setScissorTest(true); r.render(scene, c); this.calls = r.info.render.calls;
    r.copyFramebufferToTexture(this.map, new THREE.Vector2(0, 0)); r.setScissorTest(false); r.setViewport(0, 0, w, h); r.shadowMap.needsUpdate = shade; hide.forEach((o, i) => { o.visible = was[i]; }); own.forEach((o, i) => { o.visible = seen[i]; }); this.fresh = true; this.show(cab, out);
  }
}
const TILT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.13, 0, 0));   // kamera −z ga qaraydi: traktorning orqa tomoni, biroz pastga

/** Laboy: yomg'irda tomchilar tushadi, dvornik ularni artib turadi */
export class Shield {
  root = new THREE.Group(); private glass: THREE.Mesh; private arm: THREE.Mesh; private kind = -1; private t = 0; private wet = 0; private u = { t: { value: 0 }, wet: { value: 0 }, size: { value: new THREE.Vector2(1.4, 1.4) }, light: { value: 1 }, run: { value: 0 } };
  constructor(root: THREE.Object3D) {
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float t, wet, light, run; uniform vec2 size; varying vec2 v;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
/* Dvornik shu nuqtadan o'tganiga necha soniya bo'ldi */
float since(vec2 m){ m.y = size.y - m.y; float R = length(m); if (run < .5 || R < .14 || R > size.x * .475) return 9.; float A = 1.45, f = atan(m.x, m.y) / A; if (abs(f) > 1.) return 9.; float s = acos(f), w = 4.2, a = mod(t * w - s, 6.28318), b = mod(t * w + s, 6.28318); return min(a, b) / w; }
void main(){ vec2 m = vec2((v.x - .5) * size.x, v.y * size.y); float dry = clamp(since(m) / 1.5, 0., 1.); vec4 sum = vec4(0.);
  for (int k = 0; k < 2; k++) { float s = k == 0 ? 21. : 12.; vec2 g = m * s + float(k) * 7.3; vec2 id = floor(g); float a = h1(id), b = h1(id + 17.), life = fract(b + t * (.10 + a * .12)); g.y += 0.; vec2 c = vec2(.5) + (vec2(a, b) - .5) * .5; vec2 d = fract(g) - c; d.y += life * life * .16 * step(.6, a); float r = (.13 + .2 * h1(id + 5.)) * smoothstep(0., .12, life) * smoothstep(1., .8, life);
    float on = step(h1(id + 31. + floor(b + t * (.10 + a * .12))), wet * dry * .8); float e = length(d * vec2(1., .82)); float in1 = smoothstep(r, r * .72, e) * on; float up = clamp(d.y / max(r, .01) * .5 + .5, 0., 1.); vec3 q = mix(vec3(.93, .97, 1.), vec3(.25, .32, .36), up) + .5 * smoothstep(r * .35, 0., length(d - vec2(-r * .3, -r * .35))); sum = mix(sum, vec4(q, .62), in1); }
  float haze = wet * dry * .07; sum = mix(vec4(vec3(.85, .9, .95), haze), sum, step(.01, sum.a)); if (sum.a < .01) discard; gl_FragColor = vec4(sum.rgb * light, sum.a);
#include <colorspace_fragment>
}` });
    this.glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m); this.glass.renderOrder = 3; this.arm = new THREE.Mesh(mergeGeometries([solid(new THREE.BoxGeometry(0.022, 1, 0.02).translate(0, 0.5, 0), 0x101214), solid(new THREE.BoxGeometry(0.034, 0.8, 0.012).translate(0, 0.58, -0.014), 0x1c1f22), solid(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 12).rotateX(Math.PI / 2), 0x101214)].map(p => p.geo)), gear); this.root.add(this.glass, this.arm); root.add(this.root);
  }
  step(dt: number, kind: number, rain: number, light: number) {
    if (kind !== this.kind) { this.kind = kind; const [x, y0, y1, z0, z1] = SPOTS[kind].shield, a = Math.atan2(z0 - z1, y1 - y0), len = Math.hypot(y1 - y0, z0 - z1); this.root.position.set(0, y0, z0 + 0.012); this.root.rotation.x = -a; this.glass.scale.set(x * 2, len, 1); this.u.size.value.set(x * 2, len); this.arm.scale.y = x * 0.95; this.arm.position.set(0, len, 0.03); }
    this.wet += ((rain > 0.12 ? Math.min(1, rain * 1.2) : 0) - this.wet) * Math.min(1, dt * (rain > 0.12 ? 0.9 : 0.25)); this.glass.visible = this.wet > 0.01; const go = this.wet > 0.12, end = this.t * 4.2 % (Math.PI * 2);
    if (go || Math.abs(end) > 0.12) this.t += dt; this.u.run.value = go ? 1 : 0; this.u.t.value = this.t; this.u.wet.value = this.wet; this.u.light.value = light; this.arm.rotation.z = Math.PI + Math.cos(this.t * 4.2) * 1.45;
  }
}
