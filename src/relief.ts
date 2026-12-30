// Tog' yuzasi: takrorlanadigan shovqin kartasi va yerning shader qo'shimchasi. Qoya, qor chegarasi va notekislik har bir nuqtada hisoblanadi.
import * as THREE from 'three';
import { ANI, wire } from './look';
import { NAT } from './nature';
import { tiled } from './noise';
/** r, g — nishablik, b — balandlik */
export function reliefMap(): THREE.DataTexture {
  const N = 512, H = new Float32Array(N * N), px = new Uint8Array(N * N * 4), val = (x: number, y: number, f: number) => tiled(x * f / N, y * f / N, f, f);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let h = 0, a = 0.5; for (const f of [4, 8, 16, 32, 64, 128]) { h += a * (1 - Math.abs(val(x, y, f) * 2 - 1)); a *= 0.52; } H[y * N + x] = h; }
  let lo = 1e9, hi = -1e9; for (const h of H) { lo = Math.min(lo, h); hi = Math.max(hi, h); } const at = (x: number, y: number) => (H[((y + N) % N) * N + (x + N) % N] - lo) / (hi - lo), c = (v: number) => 127.5 + Math.max(-1, Math.min(1, v * 11)) * 127;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px.set([c(at(x - 1, y) - at(x + 1, y)), c(at(x, y - 1) - at(x, y + 1)), at(x, y) * 255, 255], (y * N + x) * 4);
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/* ---------- O'tloq rangi: yer, o't tuplari va bo'sh dalalar bir xil hisobdan rang oladi, shuning uchun bir-biriga singib ketadi ---------- */
const detail = (k: string) => { const t = new THREE.Texture(NAT[k]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANI; t.needsUpdate = true; return t; };
let shared: { rk: { value: THREE.Texture }; turf: { value: THREE.Texture }; soilT: { value: THREE.Texture } } | undefined;
/** Tog' qoyasi: r, g — nishablik (o'ngga va pastga), b — balandlik. Rasmni tools/tog.py yasaydi */
let crag: { value: THREE.Texture } | undefined;
function cragMap() {
  if (crag) return crag; const im = NAT.qoya, N = im.width, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d', { willReadFrequently: true })!; c.drawImage(im, 0, 0); const p = c.getImageData(0, 0, N, N).data, o = new Uint8Array(N * N * 4), at = (x: number, y: number) => p[(((y + N) % N) * N + (x + N) % N) * 4], q = (v: number) => Math.max(0, Math.min(255, 127.5 + v * 4.6));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; o[i] = q(at(x - 1, y) - at(x + 1, y)); o[i + 1] = q(at(x, y - 1) - at(x, y + 1)); o[i + 2] = at(x, y); o[i + 3] = 255; }
  const t = new THREE.DataTexture(o, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return crag = { value: t };
}
export const meadowU = () => (shared ??= { rk: { value: reliefMap() }, turf: { value: detail('maysa') }, soilT: { value: detail('tuproq') } });
/** meadow: x — quruqlik, y — sershiralik, z — yalang'och tuproq dog'i (0…1). sod: shu joydagi o't rangi (chiziqli fazoda) */
export const MEADOW = `uniform sampler2D rk, turf, soilT;
vec3 meadow(vec2 p){ float a = texture2D(rk, p / 149.).z, b = texture2D(rk, p.yx / 41. + .21).z, c = texture2D(rk, p / 433. + .53).z, d = texture2D(rk, p / 23. + .7).z, m = (a + b * .7 + c) / 2.7; return vec3(smoothstep(.57, .73, m), smoothstep(.58, .45, m), smoothstep(.71, .85, d * .62 + b * .4)); }
vec3 sod(vec3 m){ vec3 c = mix(vec3(.150, .200, .056), vec3(.285, .275, .108), m.x * .74); return mix(c, vec3(.078, .140, .034), m.y * .75); }
const vec3 LOAM = vec3(.215, .160, .102);
/** Yaqinda tola-tola, uzoqda silliq: ikki xil kattalikdagi mayda naqsh */
vec3 blades(vec2 p, float D){ vec3 a = texture2D(turf, p / 1.7).rgb, b = texture2D(turf, vec2(p.y, -p.x) / 5.9 + .37).rgb, g = mix(a, b, .3 + .5 * smoothstep(7., 30., D)) * 2.; float t = texture2D(rk, p / 6.3).z * .6 + texture2D(rk, p.yx / 2.1).z * .4; return pow(g, vec3(1.35)) * (.62 + .66 * t); }
vec3 clods(vec2 p){ return (texture2D(soilT, p / 2.3).rgb * .6 + texture2D(soilT, p.yx / 7.1 + .3).rgb * .4) * 2.; }
`;
export function craggy(m: THREE.MeshLambertMaterial): THREE.MeshLambertMaterial {
  m.defines = { ...(m.defines ?? {}), PUDDLE: 1 };
  m.onBeforeCompile = (s, r) => {
    wire(s as never, r); Object.assign(s.uniforms, meadowU(), { crag: cragMap() }); s.vertexShader = 'varying vec3 vW, vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz; vN = normal;');
    s.fragmentShader = MEADOW + 'uniform sampler2D crag; varying vec3 vW, vN; vec3 cut; float up, turfH = 0.;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      up = smoothstep(4., 15., vW.y); cut = vec3(0.);
      if (up < 1.) { // o'tloq: quruq va sershira joylar, yalang'och tuproq, suv bo'yida qum. vColor.r — suvga yaqinlik, vColor.b — oyoq osti bo'lgan joy
        float D = length(vViewPosition); vec3 md = meadow(vW.xz), g = blades(vW.xz, D), e = clods(vW.xz); float lum = dot(g, vec3(.33)), el = dot(e, vec3(.33)); md.x *= 1. - vColor.r * .8; md.y = max(md.y, vColor.r * .9);
        float hill = smoothstep(1.2, 5., vW.y), bare = smoothstep(.42, .72, md.z * .62 + vColor.b * .75 + hill * .1 + (1. - lum) * .34 + (el - 1.) * .12), sand = smoothstep(-.35, -1.05, vW.y + (el - 1.) * .4) * smoothstep(.2, .6, vColor.r); turfH = mix(lum, el, max(bare, sand)) * .02;
        vec3 c = sod(md) * mix(g, vec3(1.), .3 * smoothstep(50., 220., D)); c *= .84 + .3 * texture2D(rk, vW.zx / 67. + .4).z; c = mix(c, LOAM * e * mix(1., .82, md.y), bare * .8); c = mix(c, vec3(.40, .315, .205) * e, sand);
        diffuseColor.rgb = mix(c, vec3(.12, .17, .05), up); }
      if (up > 0.) { // qoya: rasm uch tomondan yopishtiriladi. Yonbag'irda jilg'alar tepadan pastga tushadi
        vec3 n0 = normalize(vN), an = pow(abs(n0), vec3(4.)); an /= an.x + an.y + an.z; vec2 ux = vec2(vW.z, -vW.y) / 150., uz = vec2(vW.x + 61., -vW.y) / 150.;
        vec3 x1 = texture2D(crag, ux).xyz, z1 = texture2D(crag, uz).xyz, y1 = texture2D(crag, vW.xz / 150.).xyz, x2 = texture2D(crag, ux * 3.7 + .31).xyz, z2 = texture2D(crag, uz * 3.7 + .31).xyz;
        float big = dot(an, vec3(x1.z, y1.z, z1.z)), ax = an.x / max(an.x + an.z, .001), fin = mix(z2.z, x2.z, ax), h = vW.y, st = 1. - n0.y; vec3 a = x1 * 1.25 + x2 * .75 - 1., b = z1 * 1.25 + z2 * .75 - 1., t = y1 * 1.5 - .75;
        cut = (vec3(0., -a.y, a.x) * an.x + vec3(b.x, -b.y, 0.) * an.z + vec3(t.x, 0., t.y) * an.y) * 1.9;
        float q = big * .6 + fin * .4, seam = sin(h * .5 + big * 7. + sin(vW.x * .02 + vW.z * .017) * 3.) * .5 + .5, cav = smoothstep(.42, .08, big) * .5 + smoothstep(.4, .1, fin) * .35;
        vec3 rock = mix(vec3(.130, .121, .115), vec3(.39, .355, .315), clamp(q * 1.25 - .16 + seam * .1, 0., 1.)); rock = mix(rock, rock * vec3(1.18, .98, .80), smoothstep(.5, .8, seam) * .5) * (1. - cav * .7); vec3 moss = mix(vec3(.045, .100, .030), vec3(.150, .190, .062), q);
        float wide = texture2D(rk, vW.xz / 260.).z, mid = texture2D(rk, vW.zx / 71. + .3).z, drift = (wide - .5) * 46. + (mid - .5) * 26.; moss = mix(moss, vec3(.235, .205, .095) * (.7 + .6 * q), smoothstep(18., 46., h + drift * .5) * .8);
        vec3 c = mix(moss, rock, clamp(smoothstep(.20, .46, st + (q - .5) * .7) + smoothstep(40., 84., h + (q - .5) * 46. + drift * .4), 0., 1.));
        // qor: jilg'alarda pastroqqa tushadi, tik qoyada turmaydi, chegarasi bir tekis emas
        float line = h + drift + (.5 - q) * 52. - max(0., st - .30) * 74., snow = smoothstep(48., 80., line), bare = smoothstep(.48, .80, q * .5 + fin * .12 + st * .62) * (1. - .5 * smoothstep(95., 160., h)); snow = smoothstep(.22, .92, snow * (1. - bare) + (.5 - fin) * .5 * snow * (1. - snow) * 4.);
        c = mix(c, mix(vec3(.40, .52, .74), vec3(.80, .83, .87), smoothstep(.02, .62, q * .7 + fin * .3)), snow); cut *= mix(1., .8, snow); diffuseColor.rgb = mix(diffuseColor.rgb, c, up); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (up > 0.) normal = normalize(normal + (viewMatrix * vec4(cut, 0.)).xyz * up);\nif (up < 1.) normal = emboss(normal, vViewPosition, turfH, (1. - up) * (1. - smoothstep(10., 45., length(vViewPosition))));');
  };
  return m;
}

/** Kanal va hovuz ko'tarmasi: yashil joyi atrofdagi o'tloqdek, sarg'ish joyi tuproqdek, betoni beton bo'lib chiqadi */
export function levee(m: THREE.MeshLambertMaterial): THREE.MeshLambertMaterial {
  m.onBeforeCompile = (s, r) => {
    wire(s as never, r); Object.assign(s.uniforms, meadowU()); s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = MEADOW + 'varying vec3 vW; float turfH = 0.;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float D = length(vViewPosition), warm = vColor.r - vColor.b; vec3 g = blades(vW.xz, D), e = clods(vW.xz); float lum = dot(g, vec3(.33)), el = dot(e, vec3(.33)), grey = smoothstep(.09, .03, warm), n = texture2D(rk, vW.xz / 11.).z;
        float grass = smoothstep(-.02, .10, vColor.g - vColor.r + (n - .5) * .34 + (lum - 1.) * .10); vec3 md = meadow(vW.xz); md.y = max(md.y, .55); md.x *= .4;
        vec3 earth = LOAM * 1.45 * e, turf0 = sod(md) * mix(g, vec3(1.), .3 * smoothstep(50., 220., D)) * 1.05; vec3 c = mix(earth, turf0, grass); turfH = mix(el, lum, grass) * .02 * (1. - grey); diffuseColor.rgb = mix(c, diffuseColor.rgb * (.86 + .28 * n), grey); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = emboss(normal, vViewPosition, turfH, 1. - smoothstep(10., 45., length(vViewPosition)));');
  }; m.customProgramCacheKey = () => 'kotarma'; return m;
}
