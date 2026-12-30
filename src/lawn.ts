// Zich maysa: kamera atrofidagi butun o'tloq haqiqiy o't tuplari bilan qoplanadi. Rangi tagidagi yer rangidan olinadi, ildizi qorong'i, uchi yorug'.
// Yorug'lik, soya, shamol va g'ildirak bosgan joy tupning o'zida (nuqta emas, uch) hisoblanadi: ekran nuqtasiga atigi bitta rasm o'qiladi, shuning uchun zichligi telefonda ham og'irlik qilmaydi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GRADE, rainy } from './look';
import { NAT } from './nature';
import { MEADOW, meadowU } from './relief';
import { canvas, leafTexture } from './trees';
import { rng } from './world';

/** Hamma maysaga umumiy: quyosh, osmon, tuman, shamol. Har kadr main.ts yangilaydi */
const L = {
  sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3(0, 1, 0) }, skyC: { value: new THREE.Color() }, gndC: { value: new THREE.Color() }, fogC: { value: new THREE.Color() }, fogR: { value: new THREE.Vector2(100, 900) },
  nearMap: { value: null as THREE.Texture | null }, nearM: { value: new THREE.Matrix4() }, nearOn: { value: 0 }, breeze: { value: new THREE.Vector4(1, 0, 0.3, 0) }, lampP: { value: new THREE.Vector4() }, lampD: { value: new THREE.Vector4() }, now: { value: 0 },
};
/** wind — shamol kuchi m/s, dir — yo'nalishi, lamp — fara */
export function lawnLight(sun: THREE.DirectionalLight, dir: THREE.Vector3, hemi: THREE.HemisphereLight, fog: THREE.Fog, wind: number, turn: number, dt: number, lamp?: THREE.SpotLight) {
  L.sunC.value.copy(sun.color).multiplyScalar(sun.intensity); L.sunD.value.copy(dir); L.skyC.value.copy(hemi.color).multiplyScalar(hemi.intensity); L.gndC.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity); L.fogC.value.copy(fog.color); L.fogR.value.set(fog.near, fog.far); L.now.value += dt;
  const q = Math.min(1, 0.16 + wind * 0.07); L.breeze.value.set(Math.sin(turn), Math.cos(turn), q, L.breeze.value.w + dt * (0.5 + wind * 0.16));
  const m = sun.shadow.map; L.nearOn.value = sun.castShadow && m?.depthTexture ? 1 : 0; if (m?.depthTexture) L.nearMap.value = m.depthTexture; L.nearM.value.copy(sun.shadow.matrix);
  if (lamp && lamp.intensity > 1) { const p = lamp.getWorldPosition(P1), t = lamp.target.getWorldPosition(P2).sub(p).normalize(); L.lampP.value.set(p.x, p.y, p.z, lamp.intensity); L.lampD.value.set(t.x, t.y, t.z, Math.cos(lamp.angle)); } else L.lampP.value.w = 0;
}
const P1 = new THREE.Vector3(), P2 = new THREE.Vector3();
let tex: THREE.Texture | undefined;
const blade = () => { if (!tex) { const im = NAT.ot, cv = canvas(im.width, im.height); cv.getContext('2d', { willReadFrequently: true })!.drawImage(im, 0, 0); tex = leafTexture(cv, [128, 128, 128]); } return tex; };

const VERT = `#include <common>
${MEADOW}
attribute vec4 at; attribute vec2 mark; uniform highp mat4 farM, nearM; uniform highp sampler2DShadow farMap, nearMap; uniform vec4 farK, breeze, lampP, lampD, wetK, under; uniform vec3 sunC, sunD, skyC, gndC; uniform float nearOn, now, uR, tall; uniform vec2 mid; varying vec2 vU; varying vec3 vRoot, vTip; varying float vD;
void main() {
  vec2 w = at.xz; float h = fract(sin(dot(floor(w * 16.), vec2(12.9898, 78.233))) * 43758.5453), h2 = fract(h * 57.31), D = distance(w, mid), a = h * 6.2832, C = cos(a), S = sin(a);
  vec3 md = meadow(w), base = mix(sod(md), vec3(.30, .27, .12), step(.72, h2) * .12 * (1. + md.x));
  float k = at.w * (1. - smoothstep(uR * .68, uR, D)) * (1. - md.z * .8) * (.74 + md.y * .42 - md.x * .16), gust = texture2D(rk, w / 71. - breeze.xy * breeze.w * .035).z * .65 + texture2D(rk, w.yx / 23. - breeze.yx * breeze.w * .09).z * .35;
  // G'ildirak bosgan o't yotib qoladi va asta ko'tariladi; mashina ostida esa butunlay yotadi
  float old = now - mark.x, flatK = mark.x > .5 ? 1. - smoothstep(6., 70., old) : 0.; vec2 d = w - under.xy; d = vec2(d.x * under.w - d.y * under.z, d.x * under.z + d.y * under.w); flatK = max(flatK, (1. - smoothstep(1.05, 1.5, abs(d.x))) * (1. - smoothstep(2.4, 3.1, abs(d.y - 1.3))) * .75);
  vec3 p = position; p.y *= mix(1., .26, flatK); p.xz *= 1. + flatK * .35; p = vec3(p.x * C + p.z * S, p.y, p.z * C - p.x * S) * k; float up = uv.y * uv.y, bend = up * k * breeze.z * (smoothstep(.36, .68, gust) * .85 + .12 * sin(now * (2.6 + h * 2.) + h2 * 6.3 + w.x * .7)) * (1. - flatK);
  p.xz += breeze.xy * bend * .62 * tall; p.y -= bend * .2 * tall; p.xz += mark.y * flatK * k * up * .3 * vec2(S, C);
  vec4 wp = vec4(at.xyz + p, 1.), mv = viewMatrix * wp; gl_Position = projectionMatrix * mv; vU = vec2((uv.x + floor(h2 * 2.99)) / 3., uv.y); vD = -mv.z;
  // Soya tup ildizida bir marta o'lchanadi
  vec4 r = viewMatrix * vec4(at.x, at.y + .12, at.z, 1.); vec3 f = (farM * r).xyz; float s = 1.; if (all(greaterThan(f.xy, vec2(.004))) && all(lessThan(f.xy, vec2(.996))) && f.z < 1.) s = mix(1., textureLod(farMap, vec3(f.xy, f.z - farK.y), 0.), farK.x);
  if (nearOn > .5) { vec4 q = nearM * vec4(at.x, at.y + .2, at.z, 1.); vec3 n = q.xyz / q.w; if (all(greaterThan(n, vec3(0.))) && all(lessThan(n, vec3(1.)))) s = min(s, textureLod(nearMap, vec3(n.xy, n.z - .0012), 0.)); }
  vec3 eye = normalize(cameraPosition - wp.xyz); float back = pow(max(dot(-eye, sunD), 0.), 3.), wave = smoothstep(.45, .72, gust) * breeze.z;
  vec3 sun = sunC * s * max(sunD.y, .1), sky = skyC * .92 + gndC * .08, lit = (sun * (1. + wave * .3) + sky) * RECIPROCAL_PI, glow = sunC * s * back * RECIPROCAL_PI;
  if (lampP.w > 1.) { vec3 q = wp.xyz - lampP.xyz; float l = length(q), c = dot(q / l, lampD.xyz); lit += vec3(1., .95, .86) * lampP.w * RECIPROCAL_PI * smoothstep(lampD.w, mix(lampD.w, 1., .85), c) * pow(clamp(1. - pow(l / 90., 4.), 0., 1.), 2.) / max(l, 1.) * .55; }
  float wet = wetK.x; vec3 tint = base * mix(.90, 1.14, h) * (1. - .24 * wet); float far = smoothstep(18., 60., D + 10.); vRoot = tint * vec3(.84, .93, .86) * mix(sun * mix(.44, .74, md.x) + sky * mix(.60, .8, md.x), sun * .88 + sky * .92, far) * RECIPROCAL_PI; vTip = tint * vec3(1.13, 1.08, .92) * lit * mix(1.30, 1.12, far) + tint * vec3(1.5, 1.45, .5) * glow * 1.1 + vec3(.5, .55, .6) * wet * .035 * sky;
}`;
const FRAG = `#include <common>
uniform sampler2D map; uniform vec3 fogC; uniform vec2 fogR; varying vec2 vU; varying vec3 vRoot, vTip; varying float vD;
#define CRISP
${GRADE}
#include <tonemapping_pars_fragment>
void main() { vec4 t = texture2D(map, vU); vec2 q = fwidth(vU * vec2(768., 256.)); float x = abs(fract(vU.x * 3.) - .5) * 2., al = t.a * (1. + clamp(log2(max(q.x, q.y)), 0., 5.) * .09) * smoothstep(-.05, .07, vU.y - max(0., x - .22 - .10 * t.g) * .46); al = clamp((al - .42) / max(fwidth(al), .0001) + .5, 0., 1.); if (al < .02) discard; float y = vU.y;
  gl_FragColor = vec4(mix(vRoot, vTip, smoothstep(.10, .62, y)) * (.55 + t.g * 1.9), al);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogC, smoothstep(fogR.x, fogR.y, vD));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

interface Seat { x: number; z: number; ix: number; iz: number; s: number }
export class Lawn {
  mesh: THREE.Mesh; private seat: Seat[] = []; private at: Float32Array; private mark: Float32Array; private a1: THREE.InstancedBufferAttribute; private a2: THREE.InstancedBufferAttribute; private g: THREE.InstancedBufferGeometry; private live: number; private mid = { value: new THREE.Vector2() }; private was = [1e9, 1e9];
  /** span — kvadrat tomoni (metr), n — tuplar soni, size — tup kattaligi */
  constructor(scene: THREE.Scene, private height: (x: number, z: number) => number, private ok: (x: number, z: number) => number, private span: number, n: number, size: number, tall = 1, private ahead = 8) {
    const r = rng(17 + n), W = 0.84, H = 0.66, q = mergeGeometries([0, 1, 2].map(i => new THREE.PlaneGeometry(W, H, 1, 1).translate(0, H / 2 - 0.075, 0).rotateX(0.3).translate(0, 0, 0.05).rotateY(i * 2.094)))!; this.live = n;
    const g = this.g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); this.at = new Float32Array(n * 4); this.mark = new Float32Array(n * 2);
    this.a1 = new THREE.InstancedBufferAttribute(this.at, 4); this.a2 = new THREE.InstancedBufferAttribute(this.mark, 2); this.a1.setUsage(THREE.DynamicDrawUsage); this.a2.setUsage(THREE.DynamicDrawUsage); g.setAttribute('at', this.a1); g.setAttribute('mark', this.a2); g.instanceCount = n;
    // To'r bo'yicha, ozgina surilgan holda: bo'sh joy ham, to'dalanib qolgan joy ham bo'lmaydi
    const k = Math.ceil(Math.sqrt(n)), c = span / k, cells = Array.from({ length: k * k }, (_, i) => i); for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    for (let i = 0; i < n; i++) this.seat.push({ x: (cells[i] % k + 0.08 + r() * 0.84) * c, z: (Math.floor(cells[i] / k) + 0.08 + r() * 0.84) * c, ix: 1e9, iz: 1e9, s: size * (0.72 + r() ** 1.4 * 0.7) });
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, alphaToCoverage: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { ...L, ...meadowU(), map: { value: blade() }, farMap: rainy.farMap, farM: rainy.farM, farK: rainy.farK, under: rainy.under, wetK: rainy.wetK, uR: { value: span / 2 }, tall: { value: tall }, mid: this.mid } });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  fresh() { for (const e of this.seat) e.ix = 1e9; this.was[0] = 1e9; }
  thin() { this.live = Math.floor(this.live / 2); this.g.instanceCount = this.live; }
  /** Vosita o'tgan joyda o't qolmaydi */
  mow(x: number, z: number, r: number) { const S = this.span; let any = false; this.seat.forEach((e, i) => { const X = e.x + e.ix * S, Z = e.z + e.iz * S; if (this.at[i * 4 + 3] && Math.hypot(X - x, Z - z) < r && !this.ok(X, Z)) { this.at[i * 4 + 3] = 0; any = true; } }); if (any) this.a1.needsUpdate = true; }
  /** G'ildirak izi: markazdan ikki yonda yarim eni w bo'lgan yo'lak yotadi */
  press(x: number, z: number, a: number, half: number, w: number) { const C = Math.cos(a), S = Math.sin(a); let any = false; for (let i = 0; i < this.live; i++) { const o = i * 4, dx = this.at[o] - x, dz = this.at[o + 2] - z; if (dx * dx + dz * dz > 6) continue; const u = dx * C - dz * S, v = dx * S + dz * C; if (Math.abs(v) < 0.8 && Math.abs(Math.abs(u) - half) < w) { this.mark[i * 2] = L.now.value + 1; this.mark[i * 2 + 1] = u > 0 ? 1 : -1; any = true; } } if (any) this.a2.needsUpdate = true; }
  /** x, z — mashina, dx, dz — kamera qarab turgan tomon */
  update(x: number, z: number, dx = 0, dz = 0) {
    x += dx * this.ahead; z += dz * this.ahead; this.mid.value.set(x, z);
    // Chetdagi tuplar baribir ko'rinmas darajada kichik: yarim metr yurmaguncha qayta terilmaydi
    const S = this.span, A = this.at; if (Math.hypot(x - this.was[0], z - this.was[1]) < S * 0.0125) return; this.was[0] = x; this.was[1] = z; let any = false, k = 0;
    for (const e of this.seat) { const i = k++, ix = Math.round((x - e.x) / S), iz = Math.round((z - e.z) / S); if (ix === e.ix && iz === e.iz) continue; e.ix = ix; e.iz = iz; any = true; const X = e.x + ix * S, Z = e.z + iz * S, on = this.ok(X, Z); A[i * 4] = X; A[i * 4 + 2] = Z; A[i * 4 + 1] = on ? this.height(X, Z) : 0; A[i * 4 + 3] = on * e.s; if (this.mark[i * 2]) { this.mark[i * 2] = 0; this.a2.needsUpdate = true; } }
    if (any) this.a1.needsUpdate = true;
  }
}
