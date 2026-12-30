// Yomg'ir tomchisi yerga urilganda sachraydi: kichik toj va tarqaladigan halqa. Mashina tomi va kapotida ham ko'rinadi.
import * as THREE from 'three';

const N = 190, LIFE = 0.34;
export class Splashes {
  private p = new Float32Array(N * 3); private born = new Float32Array(N * 2).fill(-9); private geo = new THREE.BufferGeometry(); private i = 0; private due = 0; private t = 0; private o: THREE.Points; private mat: THREE.ShaderMaterial; private v = new THREE.Vector3();
  constructor(scene: THREE.Scene, private height: (x: number, z: number) => number, private covered: (x: number, z: number) => boolean) {
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); this.geo.setAttribute('born', new THREE.BufferAttribute(this.born, 2));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, h: { value: 500 }, light: { value: 1 } },
      vertexShader: 'attribute vec2 born; uniform float t, h; varying float k, s; void main(){ k = (t - born.x) / .34; s = born.y; vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = k > 1. || k < 0. ? 0. : clamp(.25 * s * h / max(.5, -m.z), 2., 46.); }',
      // Pastki yarmida halqa, tepasida otilgan mayda tomchilar
      fragmentShader: `varying float k, s; uniform float light; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = length(q * vec2(1., 2.6) - vec2(0., .55)), a = smoothstep(.13, 0., abs(r - k * .85)) * .55 * (1. - k);
        for (int i = 0; i < 4; i++) { float f = (float(i) + fract(s * 91.7) * .6) / 3.6 * 2. - 1.; vec2 c = vec2(f * (.18 + k * .6), .22 - (1.3 - abs(f) * .5 - fract(s * 37.3 + f * 5.1) * .5) * 4. * k * (1. - k) * .62); a = max(a, smoothstep(.10, .03, length(q - c)) * (1. - k * .7)); }
        if (a < .02) discard; gl_FragColor = vec4(vec3(.86, .93, 1.) * light, a * .55);
        #include <colorspace_fragment>
      }` });
    this.o = new THREE.Points(this.geo, this.mat); this.o.frustumCulled = false; this.o.visible = false; scene.add(this.o);
  }
  /** x, z — kamera qarab turgan joy, car — mashina matritsasi, tops — tomi va kapoti: [yarim eni, balandligi, orqasi, oldi] */
  step(dt: number, rain: number, x: number, z: number, light: number, h: number, car: THREE.Matrix4 | null, tops: [number, number, number, number][]) {
    this.t += dt; this.o.visible = rain > 0.05; if (!this.o.visible) return; const u = this.mat.uniforms; u.t.value = this.t; u.light.value = light; u.h.value = h; this.due += dt * rain * N / LIFE * 0.92; let n = Math.min(40, Math.floor(this.due)); this.due -= Math.floor(this.due); if (!n) return;
    for (; n > 0; n--) { const i = this.i = (this.i + 1) % N, top = car && tops.length && Math.random() < 0.16 ? tops[Math.floor(Math.random() * tops.length)] : null;
      if (top) { this.v.set((Math.random() * 2 - 1) * top[0], top[1], top[2] + Math.random() * (top[3] - top[2])).applyMatrix4(car!); this.p.set([this.v.x, this.v.y + 0.04, this.v.z], i * 3); this.born.set([this.t, 0.55], i * 2); continue; }
      const a = Math.random() * 6.283, r = 1 + Math.sqrt(Math.random()) * 17, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (this.covered(X, Z)) { this.born[i * 2] = -9; continue; } this.p.set([X, this.height(X, Z) + 0.12, Z], i * 3); this.born.set([this.t, 0.7 + Math.random() * 0.6], i * 2); }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.born.needsUpdate = true;
  }
}
