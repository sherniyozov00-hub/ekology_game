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
    wire(s as never, r); Object.assign(s.uniforms, meadowU()); s.vertexShader = 'varying vec3 vW, vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz; vN = normal;');
    s.fragmentShader = MEADOW + 'varying vec3 vW, vN; vec3 r1, r2, r3; float up, turfH = 0., snowK = 0.;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      up = smoothstep(4., 15., vW.y); r1 = r2 = r3 = vec3(.5);
      if (up < 1.) { // o'tloq: quruq va sershira joylar, yalang'och tuproq, suv bo'yida qum. vColor.r — suvga yaqinlik, vColor.b — oyoq osti bo'lgan joy
        float D = length(vViewPosition); vec3 md = meadow(vW.xz), g = blades(vW.xz, D), e = clods(vW.xz); float lum = dot(g, vec3(.33)), el = dot(e, vec3(.33)); md.x *= 1. - vColor.r * .8; md.y = max(md.y, vColor.r * .9);
        float hill = smoothstep(1.2, 5., vW.y), bare = smoothstep(.42, .72, md.z * .62 + vColor.b * .75 + hill * .1 + (1. - lum) * .34 + (el - 1.) * .12), sand = smoothstep(-.35, -1.05, vW.y + (el - 1.) * .4); turfH = mix(lum, el, max(bare, sand)) * .02;
        vec3 c = sod(md) * mix(g, vec3(1.), .3 * smoothstep(50., 220., D)); c *= .84 + .3 * texture2D(rk, vW.zx / 67. + .4).z; c = mix(c, LOAM * e * mix(1., .82, md.y), bare * .8); c = mix(c, vec3(.40, .315, .205) * e, sand);
        diffuseColor.rgb = mix(c, vec3(.12, .17, .05), up); }
      if (up > 0.) { // qoya: uch tomondan yopishtirilgan rasm, cho'zilib ketmaydi
        vec3 an = pow(abs(normalize(vN)), vec3(3.)); an /= an.x + an.y + an.z; vec2 yz = vW.zy * vec2(1., 1.3), xy = vW.xy * vec2(1., 1.3);
        r1 = texture2D(rk, vW.xz / 118.).xyz; float ax = an.x / max(an.x + an.z, .001); r2 = mix(texture2D(rk, xy / 63.).xyz, texture2D(rk, yz / 63.).xyz, ax); r3 = mix(texture2D(rk, xy / 17.).xyz, texture2D(rk, yz / 17.).xyz, ax);
        float h = vW.y, st = 1. - normalize(vN).y, q = r1.z * .55 + r3.z * .45, layer = sin(h * .55 + r1.z * 9. + r2.z * 3.) * .5 + .5, chink = smoothstep(.34, .1, r2.z) * .6 + smoothstep(.3, .08, r3.z) * .5; vec3 rock = mix(vec3(.098, .088, .082), vec3(.36, .33, .295), clamp(r2.z * .8 + r3.z * .55 - .2 + layer * .12, 0., 1.)) * (1. - chink * .62), moss = mix(vec3(.05, .115, .032), vec3(.15, .195, .062), q);
        vec3 c = mix(moss, rock, clamp(smoothstep(.1, .3, st + (q - .5) * .3) + smoothstep(24., 52., h + (q - .5) * 44.), 0., 1.)); float snow = smoothstep(51., 58., h + (q - .5) * 46. - st * 46. + (r2.z - .5) * 22. + (r3.z - .5) * 9.); snowK = snow; c = mix(c, mix(vec3(.46, .60, .82), vec3(.90, .92, .95), smoothstep(.12, .95, r3.z * .62 + r2.z * .5)), snow); diffuseColor.rgb = mix(diffuseColor.rgb, c, up); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (up > 0.) { vec2 e = ((r1.xy - .5) * 1.5 + (r2.xy - .5) * 1.5 + (r3.xy - .5) * 1.25) * mix(1.2, 1., snowK); normal = normalize(normal + (viewMatrix * vec4(e.x, 0., e.y, 0.)).xyz * up); }\nif (up < 1.) normal = emboss(normal, vViewPosition, turfH, (1. - up) * (1. - smoothstep(10., 45., length(vViewPosition))));');
  };
  return m;
}
