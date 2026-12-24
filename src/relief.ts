// Tog' yuzasi: takrorlanadigan shovqin kartasi va yerning shader qo'shimchasi. Qoya, qor chegarasi va notekislik har bir nuqtada hisoblanadi.
import * as THREE from 'three';
import { ANI, wire } from './look';
import { tiled } from './noise';
/** r, g — nishablik, b — balandlik */
export function reliefMap(): THREE.DataTexture {
  const N = 512, H = new Float32Array(N * N), px = new Uint8Array(N * N * 4), val = (x: number, y: number, f: number) => tiled(x * f / N, y * f / N, f, f);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let h = 0, a = 0.5; for (const f of [4, 8, 16, 32, 64, 128]) { h += a * (1 - Math.abs(val(x, y, f) * 2 - 1)); a *= 0.52; } H[y * N + x] = h; }
  let lo = 1e9, hi = -1e9; for (const h of H) { lo = Math.min(lo, h); hi = Math.max(hi, h); } const at = (x: number, y: number) => (H[((y + N) % N) * N + (x + N) % N] - lo) / (hi - lo), c = (v: number) => 127.5 + Math.max(-1, Math.min(1, v * 11)) * 127;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px.set([c(at(x - 1, y) - at(x + 1, y)), c(at(x, y - 1) - at(x, y + 1)), at(x, y) * 255, 255], (y * N + x) * 4);
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/** O't-o'lan rasmi: minglab tola, orasida quruq xas va barglar. O'rtacha rangi betaraf, asosiy rang yer nuqtalaridan keladi */
function turfMap(): THREE.CanvasTexture {
  const N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d', { willReadFrequently: true })!; let q = 77; const r = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
  c.fillStyle = '#4c5040'; c.fillRect(0, 0, N, N); c.lineCap = 'round';
  for (let i = 0; i < 15000; i++) {
    const t = i / 15000, x = r() * N, y = r() * N, a = -Math.PI / 2 + (r() - 0.5) * 2.6, L = 9 + r() * 24, v = 58 + t * 88 + r() * 46, dry = r() < 0.13, X = x + Math.cos(a) * L, Y = y + Math.sin(a) * L; c.strokeStyle = dry ? `rgb(${v * 1.16},${v * 1.04},${v * 0.66})` : `rgb(${v * 0.93},${v * 1.06},${v * 0.72})`; c.lineWidth = 1 + r() * 1.7;
    for (const ox of X < 0 || x < 40 ? [0, N] : X > N || x > N - 40 ? [0, -N] : [0]) for (const oy of Y < 0 || y < 40 ? [0, N] : y > N - 40 ? [0, -N] : [0]) { c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + Math.cos(a) * L * 0.5 + 2, y + oy + Math.sin(a) * L * 0.6, X + ox, Y + oy); c.stroke(); }
  }
  const im = c.getImageData(0, 0, N, N), d = im.data, m = [0, 0, 0]; for (let i = 0; i < d.length; i += 16) for (let k = 0; k < 3; k++) m[k] += d[i + k]; const n = d.length / 16, lut = m.map(s => Uint8ClampedArray.from({ length: 256 }, (_, v) => 127.5 + (v / (s / n) - 1) * 118)); for (let i = 0; i < d.length; i += 4) { d[i] = lut[0][d[i]]; d[i + 1] = lut[1][d[i + 1]]; d[i + 2] = lut[2][d[i + 2]]; } c.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANI; return t;
}
export function craggy(m: THREE.MeshLambertMaterial): THREE.MeshLambertMaterial {
  const rk = { value: reliefMap() }, turf = { value: turfMap() };
  m.onBeforeCompile = (s, r) => {
    wire(s as never, r); s.uniforms.rk = rk; s.uniforms.turf = turf; s.vertexShader = 'varying vec3 vW, vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz; vN = normal;');
    s.fragmentShader = 'uniform sampler2D rk, turf; varying vec3 vW, vN; vec3 r1, r2, r3; float up, turfH = 0., snowK = 0.;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      up = smoothstep(4., 15., vW.y); r1 = r2 = r3 = vec3(.5);
      if (up < 1.) { // o't: ikki xil kattalikdagi tolalar, dog'-dog' tovlanish
        float D = length(vViewPosition); vec3 a = texture2D(turf, vW.xz / 3.6).rgb, b = texture2D(turf, vW.zx * vec2(1., -1.) / 13.7 + .37).rgb; vec3 mm = texture2D(rk, vW.xz / 131.).xyz; float m1 = mm.z, m2 = clamp(mm.x * .9 + .05, 0., 1.);
        vec3 g = mix(a, b, .3 + .4 * smoothstep(12., 70., D)) * 2.; turfH = dot(a, vec3(.33)) * .017; g = mix(g, vec3(1.), .25 * smoothstep(60., 200., D)); vec3 k3 = texture2D(rk, vW.zx / 37. + .21).xyz; float dry = smoothstep(.5, .86, k3.z * .6 + mm.z * .55), lush = smoothstep(.52, .2, k3.z * .5 + mm.y * .5); // quruq va sershira joylar almashib turadi
        vec3 tone = mix(vec3(1.), vec3(1.28, 1.08, .74), dry * .55) * mix(vec3(1.), vec3(.74, .9, .68), lush * .6);
        diffuseColor.rgb *= mix(g * (.66 + .34 * m1) * tone * mix(vec3(.93, .97, .9), vec3(1.07, 1.03, .98), m2), vec3(1.), up); { vec3 q = diffuseColor.rgb; diffuseColor.rgb = mix(mix(vec3(dot(q, vec3(.34, .5, .16))) * vec3(1.02, 1., .6), q, .78), q, up); } }
      if (up > 0.) { // qoya: uch tomondan yopishtirilgan rasm, cho'zilib ketmaydi
        vec3 an = pow(abs(normalize(vN)), vec3(3.)); an /= an.x + an.y + an.z; vec2 yz = vW.zy * vec2(1., 1.3), xy = vW.xy * vec2(1., 1.3);
        r1 = texture2D(rk, vW.xz / 118.).xyz; float ax = an.x / max(an.x + an.z, .001); r2 = mix(texture2D(rk, xy / 63.).xyz, texture2D(rk, yz / 63.).xyz, ax); r3 = mix(texture2D(rk, xy / 17.).xyz, texture2D(rk, yz / 17.).xyz, ax);
        float h = vW.y, st = 1. - normalize(vN).y, q = r1.z * .55 + r3.z * .45, layer = sin(h * .55 + r1.z * 9. + r2.z * 3.) * .5 + .5, chink = smoothstep(.34, .1, r2.z) * .6 + smoothstep(.3, .08, r3.z) * .5; vec3 rock = mix(vec3(.098, .088, .082), vec3(.36, .33, .295), clamp(r2.z * .8 + r3.z * .55 - .2 + layer * .12, 0., 1.)) * (1. - chink * .62), turf = mix(vec3(.05, .135, .032), vec3(.15, .225, .062), q);
        vec3 c = mix(turf, rock, clamp(smoothstep(.1, .3, st + (q - .5) * .3) + smoothstep(24., 52., h + (q - .5) * 44.), 0., 1.)); float snow = smoothstep(51., 58., h + (q - .5) * 46. - st * 46. + (r2.z - .5) * 22. + (r3.z - .5) * 9.); snowK = snow; c = mix(c, mix(vec3(.46, .60, .82), vec3(.90, .92, .95), smoothstep(.12, .95, r3.z * .62 + r2.z * .5)), snow); diffuseColor.rgb = mix(diffuseColor.rgb, c, up); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (up > 0.) { vec2 e = ((r1.xy - .5) * 1.5 + (r2.xy - .5) * 1.5 + (r3.xy - .5) * 1.25) * mix(1.2, 1., snowK); normal = normalize(normal + (viewMatrix * vec4(e.x, 0., e.y, 0.)).xyz * up); }\nif (up < 1.) normal = emboss(normal, vViewPosition, turfH, (1. - up) * (1. - smoothstep(10., 45., length(vViewPosition))));');
  };
  return m;
}
