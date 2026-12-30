// Tasvir sifati: uzoq soyalar, burchaklardagi mayin qorong'ilik, mayda donadorlik, tom cherepitsasi, rang to'yinganligi, osmon va bulutlar.
// Hammasi three.js ning tayyor materiallariga bitta joydan qo'shiladi, shuning uchun boshqa fayllar oddiy materiallar bilan ishlayveradi.
import { hash, tiled } from './noise';
import * as THREE from 'three';

/** Qiya qaralgan yo'l va yer rasmining tiniqligi */
export const ANI = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 6 : 16;
const REACH = 240, TOP = 330;   // uzoq soya va "tepadan to'silish" kartasi qamrovi (yarim eni, metr)
const U = {
  farMap: { value: null as THREE.Texture | null }, farM: { value: new THREE.Matrix4() }, farK: { value: new THREE.Vector4(0, 0.0014, 1 / 2048, 0) }, camW: { value: new THREE.Matrix4() },
  skyMap: { value: null as THREE.Texture | null }, gritMap: { value: null as THREE.Texture | null }, under: { value: new THREE.Vector4(0, 0, 0, 1) },
  wetK: { value: new THREE.Vector4(0, 0, 0, 0) }, wetLow: { value: new THREE.Color() }, wetTop: { value: new THREE.Color() }, wetSun: { value: new THREE.Vector3(0, 1, 0) }, wetGlow: { value: new THREE.Color() },
};
/** Yomg'ir hamma yuzani ho'l qiladi. wetK: x — yuza ho'lligi, y — ko'lmaklar, z — hozir yog'yaptimi, w — vaqt. Osmon ranglari ko'lmakda aks etadi */
export const rainy = U;
let main: THREE.WebGLRenderer | null = null;
/** Quyuqroq va tiniqroq rang: ozgina kontrast, to'yinganlik, eng yorug' joylar kuyib ketmaydi */
export const GRADE = `vec3 grade(vec3 c){ c = max(c, 0.) * (1. + .16 * smoothstep(0., .45, c)); float l = dot(c, vec3(.2126, .7152, .0722)); c = max(vec3(0.), mix(vec3(l), c, .97)); c *= mix(vec3(.95, .985, 1.07), vec3(1.025, 1.005, .965), smoothstep(.03, .5, l)); c = mix(c, c * c * (3. - 2. * min(c, 1.)), .16); vec3 h = max(c - .7, 0.); return min(c, .7) + h / (1. + h * 1.9); }`;
/** h — balandlik metrda: qo'shni nuqtalar bilan farqidan nishab chiqadi, qo'shimcha rasm kerak emas */
export const EMBOSS = `vec3 emboss(vec3 n, vec3 p, float h, float k){ vec3 a = dFdx(p), b = dFdy(p); float hx = dFdx(h), hy = dFdy(h); vec3 r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); return normalize(abs(d) * n + sign(d) * k * (hx * r1 + hy * r2) + n * 1e-9); }`;
/** Yoritiladigan har bir materialga umumiy qiymatlarni ulaydi. O'z shaderi bor materiallar buni o'zi chaqiradi */
export function wire(s: { uniforms: Record<string, THREE.IUniform>; fragmentShader: string }, r: THREE.WebGLRenderer) {
  if (r !== main || !s.fragmentShader.includes('#include <lights_pars_begin>')) return; Object.assign(s.uniforms, U); s.fragmentShader = '#define CRISP\n' + s.fragmentShader;
}
const swap = (k: keyof typeof THREE.ShaderChunk, a: string, b: string) => { const t = THREE.ShaderChunk[k]; if (!t.includes(a)) throw new Error(`shader: ${k}`); (THREE.ShaderChunk as Record<string, string>)[k] = t.replace(a, b); };
export function sharpen(r: THREE.WebGLRenderer) {
  main = r; THREE.Material.prototype.onBeforeCompile = function (s, q) { wire(s as never, q); };
  THREE.ShaderChunk.lights_pars_begin += `
#ifdef CRISP
uniform highp sampler2DShadow farMap; uniform sampler2D skyMap; uniform highp mat4 farM, camW; uniform vec4 farK, under, wetK; uniform vec3 wetLow, wetTop, wetSun, wetGlow;
#if !defined(GRIT) && !defined(HOUSE)
uniform sampler2D gritMap;
#endif
// Tomchi tushganda tarqaladigan halqalar
vec2 rings(vec2 p, float t) { vec2 n = vec2(0.); for (int i = 0; i < 2; i++) { float I = float(i); vec2 g = p * (1.7 + I * 1.1) + I * 7.3, c = floor(g), h = fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5); float f = fract(t * (.8 + h.y * .5) + h.x); vec2 d = fract(g) - .5 - (h - .5) * .45; float r = length(d), e = r - f * .46; n += d / max(r, .01) * sin(e * 60.) * smoothstep(.09, 0., abs(e)) * (1. - f); } return n; }
float farSun(vec3 p, vec2 near) {
  vec2 o = abs(near - .5); float k = smoothstep(.34, .47, max(o.x, o.y)) * farK.x; if (k < .01) return 1.;
  vec3 c = (farM * vec4(p, 1.)).xyz; vec2 e = abs(c.xy - .5); float m = max(e.x, e.y); if (m > .497 || c.z > 1.) return 1.; c.z -= farK.y; float t = farK.z * .6;
  float s = (texture(farMap, c + vec3(-t, t, 0.)) + texture(farMap, c + vec3(t, -t, 0.))) * .5;
  return mix(1., s, k * (1. - smoothstep(.42, .495, m)));
}
${GRADE}
${EMBOSS}
#endif`;
  swap('lights_fragment_begin', 'vDirectionalShadowCoord[ i ] ) : 1.0;', 'vDirectionalShadowCoord[ i ] ) : 1.0;\n#ifdef CRISP\ndirectLight.color *= receiveShadow ? farSun( geometryPosition, vDirectionalShadowCoord[ i ].xy ) : 1.0;\n#endif');
  // Daraxt tagi, devor yoni va traktor osti osmon nurini kamroq oladi
  THREE.ShaderChunk.aomap_fragment += `
#ifdef CRISP
{ vec3 w = (camW * vec4(-vViewPosition, 1.)).xyz; float ny = dot(vec3(camW[0].y, camW[1].y, camW[2].y), normal), ao = 1.;
  if (ny > .55 && w.y < 4.) { vec2 q = w.xz / ${(TOP * 2).toFixed(1)} + .5; if (all(greaterThan(q, vec2(0.))) && all(lessThan(q, vec2(1.)))) ao -= .56 * smoothstep(0., 1., texture2D(skyMap, q, 2.).r);
    if (w.y < .75) { vec2 d = w.xz - under.xy; d = abs(vec2(d.x * under.w - d.y * under.z, d.x * under.z + d.y * under.w) - vec2(0., 1.4)) - vec2(.75, 1.9); ao *= 1. - .62 * (1. - smoothstep(-.2, .85, length(max(d, 0.)) + min(max(d.x, d.y), 0.))); } }
  else if (ny < .4) ao = mix(.62, 1., smoothstep(-.1, 1.5, w.y));
  reflectedLight.indirectDiffuse *= ao; reflectedLight.directDiffuse *= mix(1., ao, .22); }
#endif`;
  THREE.ShaderChunk.lights_pars_begin += '\n#ifdef GRIT\n#define WETSH .34\n#define WETDIM .42\n#else\n#define WETSH .11\n#define WETDIM .27\n#endif\n';
  /* Yomg'ir: hamma yuza qorayadi, tekis joylar osmonni aks ettiradi, asfalt va tuproqda ko'lmak to'planadi */
  THREE.ShaderChunk.aomap_fragment += `
#ifdef CRISP
if (wetK.x > .01) { vec3 w = (camW * vec4(-vViewPosition, 1.)).xyz, wn = normalize((camW * vec4(normal, 0.)).xyz), v = normalize((camW * vec4(-vViewPosition, 0.)).xyz); float fl = smoothstep(.35, .95, wn.y), cov = 0., pd = 0.;
  if (w.y < 2.6) { vec2 q = w.xz / ${(TOP * 2).toFixed(1)} + .5; if (all(greaterThan(q, vec2(0.))) && all(lessThan(q, vec2(1.)))) cov = smoothstep(.3, .85, texture2D(skyMap, q, 1.).r); }
  float wt = wetK.x * (1. - cov * .85) * (1. - smoothstep(14., 45., w.y));
#if defined(GRIT) || defined(PUDDLE)
  if (wetK.y > .01) { float D = length(vViewPosition), a = textureLod(gritMap, w.xz * .0113, 3.8).b * .6 + textureLod(gritMap, w.zx * .0277 + .3, 3.6).b * .4 + (textureLod(gritMap, w.xz * .083, 3.).b - .5) * .06;
#ifdef GRIT
    float th = mix(.575, mix(.523, .512, GRIT.y), wetK.y);
#else
    float th = mix(.60, .545, wetK.y);
#endif
    pd = smoothstep(th, th + .006, a) * smoothstep(.93, .985, normalize((camW * vec4(vNormal, 0.)).xyz).y) * step(cov, .5); vec2 rp = D < 32. ? rings(w.xz, wetK.w) * wetK.z * (1. - D / 32.) : vec2(0.); wn = normalize(mix(wn, vec3(rp.x * .3, 1., rp.y * .3), pd)); }
#endif
  vec3 rr = reflect(v, wn); float fr = pow(1. - max(dot(-v, wn), 0.), 4.), sh = wt * mix(fl * mix(.012, WETSH, fr), mix(.16, .92, fr), pd); vec3 sky = mix(wetLow, wetTop, smoothstep(.05, .6, rr.y)); sky = mix(wetLow * vec3(.26, .34, .22), sky, smoothstep(.03, .15, rr.y + sin(w.x * .31) * .02));
  float dim = (1. - WETDIM * wt * mix(.7, 1., fl)) * (1. - .5 * pd * wt); reflectedLight.directDiffuse *= dim; reflectedLight.indirectDiffuse *= dim;
  totalEmissiveRadiance += sky * sh + wetGlow * pow(max(dot(rr, wetSun), 0.), mix(30., 420., pd)) * mix(.12, 2.4, pd) * wt * fl; }
#endif`;
  THREE.ShaderChunk.tonemapping_fragment += '\n#ifdef CRISP\ngl_FragColor.rgb = grade(gl_FragColor.rgb);\n#endif\n';
  /* Mayda donadorlik. GRIT — qaysi rasm (r asfalt, g tuproq, b suvoq) va bir metrga nechta takror; HOUSE — qurilish: devor, tom, beton */
  THREE.ShaderChunk.color_fragment += `
#if defined(CRISP) && (defined(GRIT) || defined(HOUSE))
{ vec3 gw = (camW * vec4(-vViewPosition, 1.)).xyz; float gd = length(vViewPosition);
#ifdef GRIT
  float g1 = dot(texture2D(gritMap, gw.xz * GRIT.w).rgb, GRIT.xyz), g0 = dot(texture2D(gritMap, gw.xz * GRIT.w * 2.7 + .19).rgb, GRIT.xyz), g2 = dot(texture2D(gritMap, gw.zx * GRIT.w * .23 + .37).rgb, GRIT.xyz);
  diffuseColor.rgb *= mix(1., g1 * 2., .85 * (1. - smoothstep(14., 60., gd))) * mix(1., g0 * 2., .5 * (1. - smoothstep(4., 14., gd))) * mix(1., g2 * 2., .5); gritH = (g1 * .7 + g0 * .22 + g2 * .5) * mix(.007, .02, GRIT.y);
#else
  vec3 gn = normalize((camW * vec4(vNormal, 0.)).xyz), ga = abs(gn); vec2 gu = ga.y > .6 ? gw.xz : ga.x > ga.z ? gw.zy : gw.xy; float gf = 1. - smoothstep(30., 95., gd), hue = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
  float gb = texture2D(gritMap, gu * .9).b * .65 + texture2D(gritMap, gu * .19 + .3).b * .35; diffuseColor.rgb *= mix(1., gb * 2., .55 * gf + .12); gritH = gb * .012;
  if (ga.y > .3 && gw.y < 3. && diffuseColor.g > diffuseColor.r * 1.25 && diffuseColor.g > diffuseColor.b * 1.8) diffuseColor.rgb *= mix(1., texture2D(gritMap, gw.xz * .42).a * 2., .75 * gf + .15); // ko'tarma o'ti
  if (ga.y < .3 && gw.y < 7.) { // devor: pastiga loy sachragan, tomidan oqqan suvdan bilinar-bilinmas iz
    float s0 = texture2D(gritMap, vec2(gu.x * .11, gu.y * .05 + .2)).b, s1 = texture2D(gritMap, vec2(gu.x * .7, gu.y * .03)).b, mud = 1. - smoothstep(.02, .34 + s0 * 1.1, gw.y); vec3 soiled = diffuseColor.rgb * vec3(.62, .54, .44);
    diffuseColor.rgb = mix(diffuseColor.rgb, soiled, clamp(mud * .62 + (s1 - .47) * .8 * smoothstep(.4, 3., gw.y), 0., .6)); }
  if (gn.y > .3 && gn.y < .985 && gw.y > 2. && hue > .1) { // tom: bo'yalgan tunuka (profnastil). Qovurg'asi nishab bo'ylab tushadi, varaqlari ustma-ust, rangi quyosh va yomg'irda har xil o'chgan
    vec2 dir = normalize(gn.xz); float run = dot(gw.xz, vec2(-dir.y, dir.x)), along = gw.y / max(.25, sqrt(1. - gn.y * gn.y)), fr = fwidth(run), fa = fwidth(along), k = 1. - smoothstep(.05, .13, fr);
    float rp = abs(fract(run / .25) - .5) * 2., rise = smoothstep(.40, .70, rp), foot = smoothstep(.26, .42, rp) * (1. - rise); vec2 id = vec2(floor(run / 1.25), floor(along / 2.6 + mod(floor(run / 1.25), 2.) * .5)); float tone = fract(sin(dot(id, vec2(12.98, 78.2))) * 43758.5);
    float lap = fract(along / 2.6 + mod(id.x, 2.) * .5) * 2.6, side = fract(run / 1.25) * 1.25, line = (1. - smoothstep(.02, .05 + fa, lap)) * (1. - smoothstep(.2, .7, fa)) + (1. - smoothstep(.015, .035 + fr, side)) * .8 * (1. - smoothstep(.2, .6, fr));
    float drip = texture2D(gritMap, vec2(run * .55, along * .035)).b, dust = texture2D(gritMap, vec2(run, along) * .07 + .4).b;
    diffuseColor.rgb *= (.95 + .08 * tone) * mix(1., .80 + .34 * rise - .30 * foot, k) * (1. - .30 * line); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))) * vec3(1.16, 1., .86), clamp((drip - .42) * 1.5 + (dust - .5) * .7, 0., .5)); gritH = (rise * .05 + line * .012) * k; }
#endif
}
#endif`;
  swap('color_pars_fragment', THREE.ShaderChunk.color_pars_fragment, THREE.ShaderChunk.color_pars_fragment + '\n#if defined(CRISP) && (defined(GRIT) || defined(HOUSE))\nuniform sampler2D gritMap; uniform highp mat4 camW; float gritH = 0.;\n#endif');
  // Shu donadorlikning o'zi yuzaga bo'rtma ham beradi: toshcha va cherepitsaning quyosh tomoni yorug', narigi yoni soya
  THREE.ShaderChunk.normal_fragment_maps += `
#if defined(CRISP) && (defined(GRIT) || defined(HOUSE))
normal = emboss(normal, vViewPosition, gritH, 1. - smoothstep(12., 42., length(vViewPosition)));
#endif`;
  swap('lights_pars_begin', 'uniform highp mat4 farM, camW;', 'uniform highp mat4 farM;\n#if !defined(GRIT) && !defined(HOUSE)\nuniform highp mat4 camW;\n#endif\n');
  U.gritMap.value = grit();
}
/** Tugma rasmini olayotganda dunyoning uzoq soyasi rasmga tushmasin */
export function alone(cam: THREE.Camera, f: () => void) { const k = U.farK.value.x; U.farK.value.x = 0; U.camW.value.copy(cam.matrixWorld); f(); U.farK.value.x = k; }
/** Material yuzasiga yaqindan ko'rinadigan donadorlik beradi */
export function gritty<T extends THREE.Material>(m: T, kind: 'asphalt' | 'dirt' | 'house', per = 0.8): T { m.defines = { ...(m.defines ?? {}), ...(kind === 'house' ? { HOUSE: 1 } : { GRIT: `vec4(${kind === 'asphalt' ? '1.,0.,0.' : '0.,1.,0.'},${per.toFixed(3)})` }) }; return m; }

/* ---------- Donadorlik rasmi ---------- */
/** Chetlari ulanadigan shovqin: f — rasmdagi kataklar soni */
export const ripple = (u: number, v: number, f: number, s = 0): number => tiled(u * f, v * f, f, s + f);
function finish(t: THREE.DataTexture): THREE.DataTexture { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }
function grit(): THREE.DataTexture {
  const N = 512, ch = [0, 1, 2, 3].map(() => new Float32Array(N * N)); let q = 5; const r = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
  /** Yumaloq toshcha: bir yoni yorug', bir yoni soya */
  const stone = (a: Float32Array, x: number, y: number, R: number, v: number, k: number) => { const e = Math.ceil(R + 1); for (let j = -e; j <= e; j++) for (let i = -e; i <= e; i++) { const d = Math.hypot(i, j * 1.15) / R; if (d > 1.25) continue; const o = ((y + j + N) % N) * N + (x + i + N) % N; if (d > 1) a[o] += (0.32 - a[o]) * k * 0.5; else a[o] += (v + (-i - j) / R * 0.11 - a[o]) * k * Math.min(1, (1.15 - d) * 3); } };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = y * N + x, u = x / N, v = y / N, h = hash(x, y, 9); ch[0][o] = 0.47 + (h - 0.5) * 0.2; ch[1][o] = 0.48 + (h - 0.5) * 0.13 + (ripple(u, v, 24, 3) - 0.5) * 0.16; ch[3][o] = 0.36 + ripple(u, v, 16, 8) * 0.1; ch[2][o] = 0.5 + (h - 0.5) * 0.09 + (ripple(u, v, 40, 5) - 0.5) * 0.16 + (ripple(u, v, 12, 6) - 0.5) * 0.14; }
  for (let i = 0; i < 9000; i++) stone(ch[0], Math.floor(r() * N), Math.floor(r() * N), 1.4 + r() * r() * 3.4, 0.4 + r() * 0.3, 0.75);
  for (let i = 0; i < 5200; i++) stone(ch[1], Math.floor(r() * N), Math.floor(r() * N), 0.9 + r() * r() * 2.6, 0.38 + r() * 0.3, 0.8);
  for (let i = 0; i < 620; i++) stone(ch[1], Math.floor(r() * N), Math.floor(r() * N), 2.2 + r() * r() * 7.5, 0.44 + r() * 0.3, 0.9);
  for (let i = 0; i < 15000; i++) { let x = r() * N, y = r() * N; const a = r() * 6.283, L = 7 + r() * 15, v = 0.32 + i / 15000 * 0.3 + r() * 0.22; for (let t = 0; t < L; t++) { ch[3][((Math.floor(y) + N) % N) * N + (Math.floor(x) + N) % N] = v; x += Math.cos(a); y += Math.sin(a); } }
  const px = new Uint8Array(N * N * 4); for (let k = 0; k < 4; k++) { let m = 0; for (const v of ch[k]) m += v; m /= N * N; for (let o = 0; o < N * N; o++) px[o * 4 + k] = Math.max(0, Math.min(255, ch[k][o] / m * 127.5)); }
  return finish(new THREE.DataTexture(px, N, N));
}

/* ---------- Uzoq soyalar ---------- */
/** Traktor atrofidagi soya aniq xaritada, undan naridagi hamma daraxt va uyning soyasi shu katta xaritada. U bir necha soniyada bir yangilanadi */
export class FarShade {
  private rt: THREE.WebGLRenderTarget; private cam = new THREE.OrthographicCamera(-REACH, REACH, REACH, -REACH, 10, 760); private scene = new THREE.Scene(); private wait = 0; private at = new THREE.Vector2(1e9, 0); private dir = new THREE.Vector3(); sun = { value: new THREE.Vector3(0, 1, 0) };
  constructor(private r: THREE.WebGLRenderer, solid: THREE.Mesh[], trees: (sun: { value: THREE.Vector3 }) => THREE.Object3D[], tops: () => THREE.Object3D[], size: number) {
    this.rt = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }); const d = this.rt.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.magFilter = d.minFilter = THREE.LinearFilter; U.farMap.value = d; U.farK.value.set(1, 1.1 / 750, 1 / size, 0);
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); for (const o of solid) { const m = new THREE.Mesh(o.geometry, mat); m.matrixAutoUpdate = false; this.scene.add(m); }
    // Tepadan qaralganda nima osmonni to'sadi: bir marta chiziladi
    const N = 1024, up = new THREE.WebGLRenderTarget(N, N, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), eye = new THREE.OrthographicCamera(-TOP, TOP, TOP, -TOP, 1, 400), over = tops(); this.scene.add(...over);
    eye.position.set(0, 300, 0); eye.up.set(0, 0, 1); eye.lookAt(0, 0, 0); eye.updateMatrixWorld(); eye.projectionMatrix.elements[0] *= -1; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert(); r.setRenderTarget(up); r.setClearColor(0, 1); r.clear(); r.render(this.scene, eye); r.setRenderTarget(null); U.skyMap.value = up.texture; this.scene.remove(...over);
    this.scene.add(...trees(this.sun));
  }
  /** x, z — traktor joyi, dir — quyosh tomonga yo'nalish */
  step(dt: number, x: number, z: number, dir: THREE.Vector3) {
    this.wait -= dt; const moved = Math.hypot(this.at.x - x, this.at.y - z); if (moved < 45 && (this.wait > 0 || this.dir.dot(dir) > 0.99995)) return;
    this.wait = 2.6; this.at.set(x, z); this.dir.copy(dir); this.sun.value.copy(dir); const c = this.cam; c.position.set(x + dir.x * 380, dir.y * 380, z + dir.z * 380); c.lookAt(x, 0, z); c.updateMatrixWorld();
    const r = this.r, old = r.getRenderTarget(); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, c); r.setRenderTarget(old);
    this.m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  }
  /** Keyingi kadrda majburan yangilanadi */
  reset() { this.at.x = 1e9; }
  private m = new THREE.Matrix4();
  /** Har kadr chizishdan oldin: kamera va traktor joyi */
  frame(cam: THREE.Camera, x: number, z: number, a: number) { cam.updateMatrixWorld(); U.camW.value.copy(cam.matrixWorld); U.farM.value.multiplyMatrices(this.m, cam.matrixWorld); U.under.value.set(x, z, Math.sin(a), Math.cos(a)); }
}
const hold = new THREE.Vector3(0, 1, 0); let due = 0;
/** d — quyosh tomonga yo'nalish. Yaqin soya qutisini nuqtalar to'riga "yopishtiradi": traktor yurganda soya chetlari titramaydi */
export function steady(sun: THREE.DirectionalLight, half: number, d: THREE.Vector3, dt: number) {
  const T = sun.target.position; if ((due -= dt) < 0 || hold.dot(d) < 0.995) { due = 0.4; hold.copy(d); }
  const R = new THREE.Vector3(0, 1, 0).cross(hold).normalize(), V = new THREE.Vector3().crossVectors(hold, R), px = half * 2 / sun.shadow.mapSize.x, u = T.dot(R), v = T.dot(V); T.addScaledVector(R, Math.round(u / px) * px - u).addScaledVector(V, Math.round(v / px) * px - v); sun.position.copy(T).addScaledVector(hold, 130);
}

/* ---------- Osmon ---------- */
function puffs(): THREE.DataTexture {
  const N = 256, px = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, o = (y * N + x) * 4; let a = 0, b = 0, w = 0.5; for (const f of [4, 8, 16, 32, 64]) { a += w * ripple(u, v, f, 2); b += w * (1 - Math.abs(ripple(u, v, f * 2, 7) * 2 - 1)); w *= 0.5; } px[o] = a * 255; px[o + 1] = b * 255; px[o + 3] = 255; } return finish(new THREE.DataTexture(px, N, N));
}
export function skyDome(): THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> {
  const o = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, glow: { value: new THREE.Color() }, k: { value: new THREE.Vector4(0, 0, 0, 1) }, puff: { value: puffs() } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    // k: vaqt, bulutlik, tun, bulut yorug'ligi
    fragmentShader: `uniform vec3 top, low, sun, glow; uniform vec4 k; uniform sampler2D puff; varying vec3 p;
      float dens(vec2 q){ vec2 a = texture2D(puff, q).rg, b = texture2D(puff, q * 3.1 + vec2(k.x * .0011, .3)).rg; return a.r * .72 + b.r * .2 + a.g * .13 + b.g * .1; }
      void main(){ vec3 d = normalize(p); float y = max(d.y, 0.); vec3 c = mix(low, top, smoothstep(0., .5, y)); c = mix(c, top * .8, smoothstep(.35, 1., y));
        float s = max(dot(d, sun), 0.); c += glow * (pow(s, 900.) * 6. + pow(s, 60.) * .34 + pow(s, 7.) * .12) * (1. - k.y * .85);
        if (y > .015) { vec2 q = d.xz / (y + .16) * .17 + vec2(k.x * .00042, k.x * .00016); float cut = mix(.555, .36, k.y), n = dens(q), a = smoothstep(cut, cut + .11, n) * smoothstep(.02, .16, y);
          float lit = clamp(.62 + (n - dens(q + sun.xz * .018)) * 5.2, 0., 1.); vec3 w = mix(mix(top, low, .55) * .82, vec3(1.) + glow * .12, lit) * k.w; c = mix(c, w, a * .94); }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  })); o.renderOrder = -1; o.frustumCulled = false; return o;
}

/* ---------- Yaltiroq bo'yoq va oyna uchun aks ---------- */
/** Kichkina "atrof": osmon, tog' chizig'i, yer va quyosh dog'i. Traktor bo'yog'ida shu aks etadi */
export function reflection(r: THREE.WebGLRenderer): THREE.Texture {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const c = cv.getContext('2d')!, g = c.createLinearGradient(0, 0, 0, 256); for (const [at, col] of [[0, '#2f6fb5'], [0.3, '#7fb8e6'], [0.45, '#d8eaf4'], [0.5, '#eef4f4'], [0.505, '#5d7a45'], [0.56, '#6f8f4a'], [0.75, '#55703a'], [1, '#3a4a2a']] as [number, string][]) g.addColorStop(at, col); c.fillStyle = g; c.fillRect(0, 0, 512, 256);
  c.fillStyle = '#7f8a8c'; c.beginPath(); c.moveTo(0, 130); for (let x = 0; x <= 512; x += 8) c.lineTo(x, 116 - 13 * ripple(x / 512, 0.3, 9, 4) - 6 * ripple(x / 512, 0.7, 26, 5)); c.lineTo(512, 130); c.fill(); c.fillStyle = '#40602f'; for (let x = 0; x < 512; x += 7) c.fillRect(x, 121 - 6 * hash(x, 1, 2), 6, 9);
  c.fillStyle = '#ffffff'; for (const [x, y, R] of [[150, 58, 26], [186, 66, 20], [330, 44, 30], [372, 56, 22], [20, 40, 20]]) { c.globalAlpha = 0.75; c.beginPath(); c.ellipse(x, y, R * 1.7, R * 0.55, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(r), out = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); return out;
}
/** Texnikaga o'tirgan chang: 0 — yuvilgan, 1 — dalada kun bo'yi ishlagan. Yomg'ir yuvadi, garajda tozalanadi */
export const grime = { value: 0 };
const DUSTV = (s: string) => s.replace('#include <common>', '#include <common>\nvarying vec3 vO, vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vON = normal;');
/** Taxta rangidagi qismlarda yog'och tolasi: uzunasiga cho'zilgan chiziqlar */
const TIMBER = `#ifdef USE_COLOR
{ vec2 w = vColor.gb / max(vColor.r, .01); if (w.x > .36 && w.x < .53 && w.y > .07 && w.y < .24 && vColor.r < .52) { vec2 u = e.y > .6 ? vec2(vO.x, vO.z) : vec2(vO.y, vO.x + vO.z); float f = texture2D(dustMap, vec2(u.x * 2.6 + sin(u.y * 1.3) * .012, u.y * .11)).g, h = texture2D(dustMap, vec2(u.x * .9 + .4, u.y * .035)).b; diffuseColor.rgb *= vec3(.52) + vec3(.62, .60, .56) * f + .34 * h; } }
#endif`;
const DUSTF = (s: string, tyre: boolean) => s.replace('#include <common>', '#include <common>\nuniform sampler2D dustMap; uniform float grime; varying vec3 vO, vON; float dusty = 0.;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 e = abs(normalize(vON + 1e-5)); vec2 q = e.y > .6 ? vO.xz : e.x > e.z ? vO.zy : vO.xy; vec4 a = texture2D(dustMap, q * .37), b = texture2D(dustMap, q * 1.9 + .3); float n = clamp((a.b * .7 + b.g * .3 - .5) * 3.2 + .5, 0., 1.); diffuseColor.rgb *= ${tyre ? '.86 + .28 * b.r' : '.965 + .07 * b.b'};
${tyre ? '' : TIMBER}
${tyre ? 'dusty = clamp((.08 + grime * .85) * (.35 + n * .9) * smoothstep(.0, .5, length(vO.yz) - .3), 0., .85);' : 'dusty = clamp(grime * (smoothstep(1.75, .35, vO.y) * (.3 + n) + smoothstep(.55, .95, vON.y) * .32 * n + .05) + smoothstep(.95, .3, vO.y) * .1 * n, 0., .88);'}
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .245, .15) * (.75 + .5 * b.g), dusty); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .95, dusty);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1. - dusty;\n#endif');
const dusted = (s: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }, tyre: boolean) => { s.uniforms.dustMap = U.gritMap; s.uniforms.grime = grime; s.vertexShader = DUSTV(s.vertexShader); s.fragmentShader = DUSTF(s.fragmentShader, tyre); };
/** Yaltiramaydigan texnika qismlari (rama, shina) uchun chang */
export function earthy<T extends THREE.Material>(m: T, tyre = false): T { m.onBeforeCompile = (s, r) => { wire(s as never, r); dusted(s as never, tyre); }; m.customProgramCacheKey = () => (tyre ? 'shina' : 'chang'); return m; }
/** Bo'yalgan metall, xrom, plastmassa: rangi avvalgidek, ustida haqiqiy yaltirash */
/** Kulrang qismlar (disk, val, pichoq) po'latdek yaltiraydi, qora rezina va rangli bo'yoq o'zgarmaydi */
const STEEL = `#include <metalnessmap_fragment>
float steelK = 0.;
#ifdef USE_COLOR
{ float mx = max(vColor.r, max(vColor.g, vColor.b)), mn = min(vColor.r, min(vColor.g, vColor.b)); steelK = (1. - smoothstep(.10, .24, (mx - mn) / max(mx, .01))) * smoothstep(.14, .26, mx) * (1. - smoothstep(.62, .78, mx)) * (1. - dusty); metalnessFactor = mix(metalnessFactor, .7, steelK); roughnessFactor = mix(roughnessFactor, .34, steelK); }
#endif`;
export function shiny(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  m.onBeforeCompile = (s, r) => { wire(s as never, r); if (m.userData.grime) dusted(s as never, false); if (m.userData.steel) s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', STEEL).replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(.97, 1., 1.03) * dot(outgoingLight, vec3(.32, .5, .18)) * .82, steelK);\n#include <opaque_fragment>'); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('irradiance += getIBLIrradiance( geometryNormal );', '')); }; m.customProgramCacheKey = () => 'yaltiroq' + (r188(m) ? 'c' : '') + (m.userData.grime ? 'g' : '') + (m.userData.steel ? 's' : ''); return m;
}
const r188 = (m: THREE.Material) => (m as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial === true;
