// Suv yuzasi: daryo, kanal, lotok va hovuz uchun bitta ko'rinish. To'lqin, osmon aksi, quyosh yaltirashi va qirg'oq ko'pigi videokartada hisoblanadi.
import * as THREE from 'three';

/** Takrorlanadigan to'lqin kartasi: r, g — nishablik, b — balandlik */
function waves(): THREE.DataTexture {
  const N = 256, H = new Float32Array(N * N), px = new Uint8Array(N * N * 4); let seed = 9; const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const W = Array.from({ length: 34 }, (_, i) => { const k = 1 + Math.floor(i / 4), a = r() * 6.283; return [Math.round(Math.cos(a) * (k + 1)), Math.round(Math.sin(a) * (k + 1)), r() * 6.283, 1 / (k + 0.6)]; });
  // To'lqin N nuqtadan keyin takrorlanadi: sinus har to'lqin uchun bir marta jadvalga yoziladi
  for (const [a, b, c, d] of W) { const T = Float32Array.from({ length: N }, (_, k) => d * (1 - Math.abs(Math.sin(k / N * Math.PI + c)) * 1.2) * 0.5 + d * Math.sin(k / N * 6.2832 + c) * 0.5); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] += T[(a * x + b * y) & (N - 1)]; }
  let lo = 1e9, hi = -1e9; for (const h of H) { lo = Math.min(lo, h); hi = Math.max(hi, h); } const at = (x: number, y: number) => (H[((y + N) % N) * N + (x + N) % N] - lo) / (hi - lo);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, g = 9; px[i] = 127.5 + Math.max(-1, Math.min(1, (at(x - 1, y) - at(x + 1, y)) * g)) * 127; px[i + 1] = 127.5 + Math.max(-1, Math.min(1, (at(x, y - 1) - at(x, y + 1)) * g)) * 127; px[i + 2] = at(x, y) * 255; px[i + 3] = 255; }
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const shared = { nm: { value: null as THREE.Texture | null }, t: { value: 0 }, low: { value: new THREE.Color(0xc4e4f4) }, top: { value: new THREE.Color(0x3f9be0) }, light: { value: new THREE.Color(1, 1, 1) }, sunC: { value: new THREE.Color(1, 1, 1) }, sunD: { value: new THREE.Vector3(0.5, 0.7, 0.4) }, fog: { value: new THREE.Color() }, span: { value: new THREE.Vector2(200, 900) }, rough: { value: 1 }, murk: { value: 0 } };
/** width — oqim eni metrda (0 — hovuz, qirg'oq ko'pigi yo'q), speed — oqim tezligi. Geometriya uv si metrda: x — eni, y — bo'yi */
export function waterMaterial(width: number, speed: number, clear = 0.94): THREE.ShaderMaterial {
  shared.nm.value ??= waves();
  return new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...shared, W: { value: width }, speed: { value: speed }, clear: { value: clear } },
    vertexShader: 'varying vec2 u; varying vec3 w; varying float d; void main(){ u = uv; w = (modelMatrix * vec4(position, 1.)).xyz; vec4 m = viewMatrix * vec4(w, 1.); d = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: `uniform sampler2D nm; uniform float t, W, speed, clear, rough, murk; uniform vec3 low, top, light, sunC, sunD, fog; uniform vec2 span; varying vec2 u; varying vec3 w; varying float d;
      void main(){ float s = W > 0. ? clamp(W / 9., .16, 1.) : .7; vec2 p = u / s;
        vec3 a = texture2D(nm, vec2(p.x + sin(p.y * .13) * .7, p.y - t * speed / s) / 7.5).xyz * 2. - 1., b = texture2D(nm, vec2(p.y * .8 - t * speed / s * .55, p.x * 1.1 + t * .16) / 12.).xyz * 2. - 1., c = texture2D(nm, vec2(p.x * 1.2 - t * .22, p.y - t * speed / s * 1.35) / 2.9).xyz * 2. - 1.;
        vec3 e = texture2D(nm, vec2(p.y * 1.3 + t * .1, p.x * 1.2 - t * speed / s) / 1.1).xyz * 2. - 1.; float nearby = 1. - smoothstep(8., 45., d); vec2 r = (a.xy * .42 + b.yx * .36 + c.xy * .3 + e.xy * .26 * nearby) * mix(.2, .34, clamp(W / 14. + speed * .2, 0., 1.)) * rough; vec3 n = normalize(vec3(r.x, 1., r.y)), v = normalize(cameraPosition - w); float F = .035 + .965 * pow(1. - clamp(dot(v, n), 0., 1.), 4.6); vec3 q = reflect(-v, n);
        vec3 sky = mix(low * .93, top, smoothstep(0., .42, abs(q.y))) * .92; { float az = atan(q.x, q.z), hz = .06 * sin(az * 7.) + .035 * sin(az * 17. + 1.) + .03 * sin(az * 41.); // qirg'oqdagi daraxtlar va tog' aksi: suvda tik cho'zilib turadi
          float far1 = smoothstep(.34, .22, q.y + hz * .8 - r.y * .25), near1 = smoothstep(.20, .09, q.y + hz - r.x * .3); sky = mix(sky, vec3(.33, .37, .39) * light, far1 * .62); sky = mix(sky, vec3(.085, .135, .060) * light, near1 * .74); }   // qirg'oq va tog' aksi
        float edge = W > 0. ? min(u.x, W - u.x) : 9., deep = W > 0. ? smoothstep(0., W * .34, edge) : .75;
        vec3 body = mix(vec3(.20, .30, .22), vec3(.026, .110, .125), deep) * (.5 + light * .75) * (1. + (a.z + b.z) * .16), col; body = mix(body, mix(vec3(.27, .235, .13), vec3(.19, .185, .085), deep) * (.5 + light * .75) * (1. + (a.z * .5 + b.z) * .3), murk * .88); col = mix(body, sky, F * (1. - murk * .45));
        col += sunC * (pow(max(dot(q, sunD), 0.), 260.) * 2.2 + pow(max(dot(q, sunD), 0.), 24.) * .07);
        float foam = W > 5. ? smoothstep(.75, .1, edge + (c.x + a.y) * .55) * .55 : 0.; foam += smoothstep(.7, .98, a.z * .5 + c.z * .5 + .42) * .1 * step(5., W) * .6; col = mix(col, mix(vec3(.9, .96, 1.), vec3(.74, .70, .55), murk) * light, foam);
        gl_FragColor = vec4(mix(col, fog, smoothstep(span.x, span.y, d)), mix(clear * .78, clear, max(deep, F)));
        #include <colorspace_fragment>
      }` });
}
/** Yorug'lik va vaqt: har kadrda bir marta */
export function flowWater(dt: number, sky: THREE.ShaderMaterial, sun: THREE.DirectionalLight, leaf: THREE.Color, fog: THREE.Fog, rain: number, murk = 0) {
  const s = shared; s.t.value += dt; s.low.value.copy(sky.uniforms.low.value); s.top.value.copy(sky.uniforms.top.value); s.light.value.copy(leaf); s.sunC.value.copy(sun.color).multiplyScalar(sun.intensity / 2.7); s.sunD.value.copy(sun.position).sub(sun.target.position).normalize(); s.fog.value.copy(fog.color); s.span.value.set(fog.near, fog.far); s.rough.value = 1 + rain * 0.9; s.murk.value = murk;
}
/** uv ni metrga o'tkazadi */
export function metres(g: THREE.BufferGeometry, w: number, len: number): THREE.BufferGeometry { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * len); return g; }
