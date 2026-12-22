// Tog' yuzasi: takrorlanadigan shovqin kartasi va yerning shader qo'shimchasi. Qoya, qor chegarasi va notekislik har bir nuqtada hisoblanadi.
import * as THREE from 'three';
/** r, g — nishablik, b — balandlik */
export function reliefMap(): THREE.DataTexture {
  const N = 256, H = new Float32Array(N * N), px = new Uint8Array(N * N * 4), hash = (x: number, y: number, s: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const val = (x: number, y: number, f: number) => { const u = x * f / N, v = y * f / N, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), h = (m: number, n: number) => hash((m + f) % f, (n + f) % f, f); return (h(i, j) * (1 - p) + h(i + 1, j) * p) * (1 - q) + (h(i, j + 1) * (1 - p) + h(i + 1, j + 1) * p) * q; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let h = 0, a = 0.5; for (const f of [4, 8, 16, 32, 64]) { h += a * (1 - Math.abs(val(x, y, f) * 2 - 1)); a *= 0.52; } H[y * N + x] = h; }
  let lo = 1e9, hi = -1e9; for (const h of H) { lo = Math.min(lo, h); hi = Math.max(hi, h); } const at = (x: number, y: number) => (H[((y + N) % N) * N + (x + N) % N] - lo) / (hi - lo), c = (v: number) => 127.5 + Math.max(-1, Math.min(1, v * 7)) * 127;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px.set([c(at(x - 1, y) - at(x + 1, y)), c(at(x, y - 1) - at(x, y + 1)), at(x, y) * 255, 255], (y * N + x) * 4);
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export function craggy(m: THREE.MeshLambertMaterial): THREE.MeshLambertMaterial {
  const rk = { value: reliefMap() };
  m.onBeforeCompile = s => {
    s.uniforms.rk = rk; s.vertexShader = 'varying vec3 vW, vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz; vN = normal;');
    s.fragmentShader = 'uniform sampler2D rk; varying vec3 vW, vN; vec3 r1, r2, r3; float up;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      up = smoothstep(4., 15., vW.y); r1 = r2 = r3 = vec3(.5);
      if (up > 0.) { r1 = texture2D(rk, vW.xz / 92.).xyz; r2 = texture2D(rk, vec2(vW.x + vW.z * .7, vW.y * 1.25) / 58.).xyz; r3 = texture2D(rk, vW.zx / 21.).xyz;
        float h = vW.y, st = 1. - normalize(vN).y, q = r1.z * .6 + r3.z * .4; vec3 rock = mix(vec3(.075, .066, .06), vec3(.33, .295, .255), clamp(r2.z * .75 + r3.z * .5 - .12, 0., 1.)), turf = mix(vec3(.05, .145, .03), vec3(.14, .235, .055), q);
        vec3 c = mix(turf, rock, clamp(smoothstep(.1, .3, st + (q - .5) * .3) + smoothstep(24., 52., h + (q - .5) * 44.), 0., 1.)); c = mix(c, vec3(.86, .91, .98), smoothstep(48., 62., h + (q - .5) * 46. - st * 44. + (r2.z - .5) * 18.)); diffuseColor.rgb = mix(diffuseColor.rgb, c, up); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (up > 0.) { vec2 e = (r1.xy - .5) * 1.5 + (r3.xy - .5) * .95; normal = normalize(normal + (viewMatrix * vec4(e.x, 0., e.y, 0.)).xyz * up); }');
  };
  return m;
}
