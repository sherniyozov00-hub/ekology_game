// Dala tuprog'i: rang va balandlik kartasi. Har bir vosita yurgan yo'li bo'ylab o'z izini shu kartaga chizadi,
// shuning uchun shudgor haqiqatan ko'tarilib-tushgan, borona izi mayda, g'ildirak izi botgan bo'ladi.
import { hash, tiled } from './noise';
import * as THREE from 'three';
import { ANI, gritty, wire } from './look';
import type { FieldDef } from './config';

export type Look = 'stubble' | 'till' | 'ridge' | 'plow' | 'grass' | 'dug' | 'mown' | 'seed' | 'tyre' | 'wild' | 'flat';
/** farm.ts dagi look raqamlari shu tartibda */
export const LOOKS: Look[] = ['stubble', 'till', 'ridge', 'plow', 'grass', 'dug', 'mown', 'seed', 'flat'];
export const TALL = 0.42;   // balandlik kartasidagi oq rang necha metr
export interface Spot3 { x: number; z: number; a: number }
export interface Rect { x: number; z: number; w: number; h: number }

const PX = 32, M = 8, N = PX * M;
/** Chetlari ulanadigan shovqin: f — 8 metrdagi kataklar soni */
const noise = (u: number, v: number, f: number, s = 0): number => tiled(u / M * f, v / M * f, f, s);
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, fr = (x: number) => x - Math.floor(x);
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

interface Brush { color: HTMLCanvasElement; tall: HTMLCanvasElement; px: number; w: number }
type Dot = (c: CanvasRenderingContext2D, t: CanvasRenderingContext2D, r: () => number) => void;
/** f(u, v): u — vosita eni bo'ylab, v — yo'l bo'ylab metr; qaytaradi [balandlik, 0…1 och-to'qlik] */
function make(dark: string, light: string, f: (u: number, v: number) => [number, number], more?: Dot): Brush {
  const cv = () => { const o = document.createElement('canvas'); o.width = o.height = N; return o; }, color = cv(), tall = cv(), c = color.getContext('2d')!, t = tall.getContext('2d')!, A = c.createImageData(N, N), B = t.createImageData(N, N), lo = rgb(dark), hi = rgb(light);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [h, k] = f(i / PX, j / PX), o = (j * N + i) * 4, q = Math.max(0, Math.min(1, k)); for (let e = 0; e < 3; e++) { A.data[o + e] = lo[e] + (hi[e] - lo[e]) * q; B.data[o + e] = Math.max(0, Math.min(255, h / TALL * 255)); } A.data[o + 3] = B.data[o + 3] = 255; }
  c.putImageData(A, 0, 0); t.putImageData(B, 0, 0); let s = 7; more?.(c, t, () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }); return { color, tall, px: PX, w: M };
}
const crumb = (u: number, v: number) => noise(u, v, 64, 1) * 0.55 + noise(u, v, 128, 2) * 0.45;
const grain = (step: number, at: number, every: number, R: number, color: string, wide: number): Dot => (c, _t, r) => { for (let u = at; u < M; u += step) for (let v = 0; v < M; v += every) { const x = (u + (r() - 0.5) * wide) * PX, y = (v + (r() - 0.5) * every * 0.7) * PX; c.fillStyle = '#2a190c90'; c.beginPath(); c.ellipse(x + 1, y + 1, R * PX * 1.15, R * PX * 0.9, 0, 0, 7); c.fill(); c.fillStyle = color; c.beginPath(); c.ellipse(x, y, R * PX, R * PX * 0.72, r() * 3, 0, 7); c.fill(); } };
const straws = (n: number, colors: string[], L: number): Dot => (c, _t, r) => { for (let i = 0; i < n; i++) { c.strokeStyle = colors[Math.floor(r() * colors.length)]; c.lineWidth = 0.9 + r(); const x = r() * N, y = r() * N, a = r() * 6.3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L * PX, y + Math.sin(a) * L * PX); c.stroke(); } };
let kit: Partial<Record<Look, Brush>> = {};
const MAKE: Record<Exclude<Look, 'tyre'>, () => Brush> = {
  // Shudgor: ag'darilgan qatlamlar, bir yoni tik, ustida kesaklar
  plow: () => make('#25160b', '#7a5232', (u, v) => { const s = fr(u / 0.5 + (noise(u, v, 12, 3) - 0.5) * 0.34), p = s < 0.7 ? Math.pow(s / 0.7, 1.25) : 1 - sm(0.7, 1, s), k = crumb(u, v), L = noise(u, v, 36, 4), l = L * L; return [0.015 + 0.2 * p + 0.11 * l * (0.35 + p) + 0.05 * (k - 0.5), 0.1 + 0.42 * p + 0.3 * l + 0.55 * (k - 0.5) + (s > 0.86 ? -0.12 : 0)]; }, straws(150, ['#b99a5c', '#8f7340'], 0.09)),
  // Borona: tuproq maydalangan, tishlar izi mayda parallel chiziqlar
  till: () => make('#4d301b', '#a17a52', (u, v) => { const w = Math.sin((u + (noise(u, v, 14, 5) - 0.5) * 0.09) * Math.PI * 2 / 0.25), k = crumb(u, v), l = Math.pow(noise(u, v, 90, 6), 3); return [0.085 + 0.022 * w + 0.045 * (k - 0.5) + 0.05 * l, 0.42 + 0.2 * w + 0.75 * (k - 0.5) + 0.35 * l]; }),
  // Dlinnabaza: yer silliq va tekis, pichoqdan ingichka uzun chiziqlar qoladi
  flat: () => make('#7d5a3a', '#c39c70', (u, v) => { const k = crumb(u, v), m = 0.5 + 0.5 * Math.cos(v / M * Math.PI * 2), w = noise(u, 1.7, 40, 13) * m + noise(u, 5.1, 40, 13) * (1 - m), l = Math.pow(noise(u, 2.3, 96, 14) * m + noise(u, 6.2, 96, 14) * (1 - m), 4); return [0.05 + 0.008 * (k - 0.5) + 0.012 * l, 0.44 + 0.2 * (w - 0.5) + 0.26 * (k - 0.5) + 0.3 * l]; }),
  // Selka: har yarim metrda ariqcha, ichida va atrofida sepilgan don
  seed: () => make('#472b17', '#966e47', (u, v) => { const d = Math.abs(fr(u / 0.5) - 0.5) * 0.5, k = crumb(u, v), g = 1 - sm(0.02, 0.085, d), e = sm(0.06, 0.1, d) * (1 - sm(0.12, 0.17, d)); return [0.09 - 0.05 * g + 0.028 * e + 0.022 * (k - 0.5), 0.46 - 0.3 * g + 0.16 * e + 0.5 * (k - 0.5)]; }, (c, t, r) => { grain(0.5, 0.25, 0.085, 0.036, '#f6d685', 0.05)(c, t, r); grain(0.5, 0.25, 0.4, 0.03, '#e8bf62', 0.34)(c, t, r); }),
  // Tomorqa pushtasi: har metrda bittadan, tepasida urug'
  ridge: () => make('#2c190c', '#80563a', (u, v) => { const p = Math.pow(0.5 - 0.5 * Math.cos(u * Math.PI * 2), 0.8), k = crumb(u, v), l = noise(u, v, 40, 8) ** 2; return [0.015 + 0.24 * p + 0.05 * (k - 0.5) + 0.03 * l * p, 0.08 + 0.5 * p + 0.5 * (k - 0.5) + 0.15 * l]; }, grain(1, 0.5, 0.25, 0.05, '#f3d795', 0.08)),
  dug: () => make('#452b17', '#a88254', (u, v) => { const k = crumb(u, v), l = noise(u, v, 26, 9), q = noise(u, v, 52, 10) ** 2; return [0.03 + 0.13 * l ** 1.5 + 0.06 * q + 0.04 * (k - 0.5), 0.2 + 0.4 * l + 0.25 * q + 0.5 * (k - 0.5)]; }, straws(420, ['#7f9a44', '#a9a557', '#c9ad62'], 0.16)),
  // O'rilgan g'alla: poya qoldiqlari qator-qator
  stubble: () => make('#755332', '#b08c5a', (u, v) => { const d = Math.abs(fr(u / 0.25) - 0.5) * 0.25, k = crumb(u, v), row = 1 - sm(0.02, 0.06, d); return [0.03 + 0.024 * row + 0.026 * (k - 0.5), 0.42 + 0.12 * row + 0.7 * (k - 0.5) + 0.2 * (noise(u, v, 10, 15) - 0.5)]; }, (c, t, r) => {
    straws(1500, ['#d9bd78', '#c5a35c', '#b08d4c', '#e6d096'], 0.13)(c, t, r);   // yerda yotgan somon
    for (let u = 0.125; u < M; u += 0.25) for (let v = 0; v < M; v += 0.055) { const x = (u + (r() - 0.5) * 0.05) * PX, y = (v + (r() - 0.5) * 0.04) * PX, R = 0.7 + r() * 0.9; c.fillStyle = '#3a2714a0'; c.beginPath(); c.ellipse(x + 1.3, y + 1.1, R * 1.25, R, 0, 0, 7); c.fill(); c.fillStyle = ['#f3dfa3', '#e2c67f', '#cfae67'][Math.floor(r() * 3)]; c.beginPath(); c.ellipse(x, y, R, R * 0.85, 0, 0, 7); c.fill(); t.fillStyle = '#404040'; t.fillRect(x - 1, y - 1, 2, 2); } }),   // qator-qator poya
  mown: () => make('#5f7a34', '#a5bf62', (u, v) => { const k = crumb(u, v), w = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 / 4); return [0.045 + 0.02 * (k - 0.5), 0.3 + 0.22 * w + 0.6 * (k - 0.5)]; }, straws(700, ['#b7cf74', '#86a548', '#cfd98c'], 0.12)),
  grass: () => make('#5f8638', '#95ba62', (u, v) => { const k = crumb(u, v); return [0.03, 0.45 + 0.8 * (k - 0.5)]; }, straws(700, ['#8cb058', '#6b913f'], 0.12)),
  wild: () => make('#7f8a45', '#b3ba70', (u, v) => { const k = crumb(u, v); return [0.02, 0.45 + 0.7 * (k - 0.5) + 0.3 * (noise(u, v, 9, 12) - 0.5)]; }, straws(900, ['#c3c37c', '#8b964b'], 0.15)),
};
/** Orqa g'ildirak izi: archasimon tish o'rni, chetlari yarim shaffof */
function tyre(): Brush {
  const px = 64, w = 0.64, L = 1.28, W = Math.round(w * px), H = Math.round(L * px), cv = () => { const o = document.createElement('canvas'); o.width = W; o.height = H; return o; }, color = cv(), tall = cv(), c = color.getContext('2d')!, t = tall.getContext('2d')!, A = c.createImageData(W, H), B = t.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = (i + 0.5) / W * 2 - 1, v = j / px, lug = fr((v - Math.abs(u) * 0.19 + (u > 0 ? 0.08 : 0)) / 0.16) < 0.44 && Math.abs(u) > 0.05 ? 1 : 0, e = 1 - sm(0.82, 1, Math.abs(u)), o = (j * W + i) * 4, n = hash(i, j, 3) * 16; A.data[o] = (lug ? 40 : 88) + n; A.data[o + 1] = (lug ? 25 : 60) + n; A.data[o + 2] = (lug ? 14 : 38) + n; A.data[o + 3] = (lug ? 215 : 150) * e; const h = (lug ? 0.025 : 0.075) / TALL * 255; B.data[o] = B.data[o + 1] = B.data[o + 2] = h; B.data[o + 3] = 225 * e; }
  c.putImageData(A, 0, 0); t.putImageData(B, 0, 0); return { color, tall, px, w };
}
const brush = (l: Look): Brush => (kit[l] ??= l === 'tyre' ? tyre() : MAKE[l]());

/** Yaqindan qaralganda ko'rinadigan mayda kesakchalar: hamma dalaga bitta, 1,4 metrda takrorlanadi */
let fineTex: THREE.CanvasTexture | undefined;
function fine(): THREE.CanvasTexture {
  if (fineTex) return fineTex; const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n * 3; const c = cv.getContext('2d')!; c.scale(3, 3); c.fillStyle = 'rgb(122,122,122)'; c.fillRect(0, 0, n, n); let q = 11; const r = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
  for (let i = 0; i < 3200; i++) { const x = r() * n, y = r() * n, R = 0.6 + r() * r() * 6.5, v = 100 + r() * 62; for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { if (x + dx < -9 || x + dx > n + 9 || y + dy < -9 || y + dy > n + 9) continue; c.fillStyle = 'rgba(52,52,52,.55)'; c.beginPath(); c.ellipse(x + dx + R * 0.3, y + dy + R * 0.35, R, R * 0.8, 0, 0, 7); c.fill(); c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.ellipse(x + dx, y + dy, R * 0.9, R * 0.7, r() * 3, 0, 7); c.fill(); } }
  fineTex = new THREE.CanvasTexture(cv); fineTex.wrapS = fineTex.wrapT = THREE.RepeatWrapping; fineTex.anisotropy = ANI; return fineTex;
}
/** Hali olinmagan yer: begona o't bosgan */
export function wildMaterial(): THREE.Material { fine(); const t = new THREE.CanvasTexture(brush('wild').color); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 3.75); t.anisotropy = ANI; const m = gritty(new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 'dirt', 0.5);
  m.onBeforeCompile = (s, r) => { wire(s as never, r); s.uniforms.fineMap = { value: fine() }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D fineMap;').replace('#include <map_fragment>', `#include <map_fragment>
    { vec2 e = min(vMapUv, vec2(5., 3.75) - vMapUv) * 8., p = vMapUv * 8.; float n = texture2D(fineMap, p / 3.1).r * .55 + texture2D(fineMap, p / 11.3 + .4).r * 1.3, b = min(e.x, e.y) - .9 * n; if (b < 0.) discard; diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.7, .84, .6), diffuseColor.rgb, smoothstep(0., 1.4, b)); }`); }; return m; }
type Ctx = CanvasRenderingContext2D;
export class SoilMap {
  private c: Ctx; private t: Ctx; private map: THREE.CanvasTexture; private tall: THREE.CanvasTexture; private pat = new Map<string, CanvasPattern>(); private dirty = false; private wait = 0; mat: THREE.MeshLambertMaterial; private wetP = { value: new THREE.Vector4(0, 0, 1, 0) };
  /** S — rang kartasida bir metrga nechta nuqta, H — balandlikda */
  constructor(private d: FieldDef, S = 24, H = 16) {
    const ctx = (s: number) => { const v = document.createElement('canvas'); v.width = d.w * s; v.height = d.h * s; const k = v.getContext('2d')!; k.setTransform(s, 0, 0, s, -d.x * s, -d.z * s); return k; }; this.c = ctx(S); this.t = ctx(H);
    this.map = new THREE.CanvasTexture(this.c.canvas); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = ANI; this.tall = new THREE.CanvasTexture(this.t.canvas); this.tall.anisotropy = 4;
    const m = this.mat = new THREE.MeshLambertMaterial({ map: this.map, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), u = { tallMap: { value: this.tall }, tallK: { value: new THREE.Vector4(d.w, d.h, TALL, 1 / H) }, fineMap: { value: fine() }, wetP: this.wetP };
    m.onBeforeCompile = (s, r) => { wire(s as never, r); Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D tallMap; uniform vec4 tallK; varying vec2 vTall;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTall = uv; { vec2 e = min(uv, 1. - uv) * tallK.xy; transformed.y += texture2D(tallMap, uv).r * tallK.z * smoothstep(0., .3, min(e.x, e.y)); }');
      // Normal balandlik kartasining o'zidan olinadi: yaqin va uzoqdan bir xil relyef
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tallMap, fineMap; uniform vec4 tallK, wetP; varying vec2 vTall;').replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 e = min(vTall, 1. - vTall) * tallK.xy, p = vTall * tallK.xy; float n = texture2D(fineMap, p / 3.1).r * .55 + texture2D(fineMap, p / 9.7 + .4).r * .9; float b = min(e.x, e.y) - .8 * n - .3 - .3 * sin(p.x * .83 + sin(p.y * .37) * 2.) * sin(p.y * .71 + sin(p.x * .29) * 2.); if (b < 0.) discard; diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.62, .78, .5), diffuseColor.rgb, smoothstep(0., .3, b)); }
        diffuseColor.rgb *= mix(1., texture2D(fineMap, vTall * tallK.xy / 1.4).r * 2.1, .75);
        if (wetP.x > .5) { vec2 q = vec2(vTall.x, 1. - vTall.y), m = q * tallK.xy; float n = texture2D(fineMap, m / 23.).r - .48, w;
          if (wetP.x > 4.5) w = 1. - smoothstep(wetP.y * .72, wetP.y + .02, abs(mod(m.y - wetP.w + 1., 2.) - 1.) + n * .3);
          else { float t = wetP.x < 1.5 ? q.x : wetP.x < 2.5 ? 1. - q.x : wetP.x < 3.5 ? q.y : 1. - q.y; w = 1. - smoothstep(wetP.y - .05, wetP.y + .02, t + n * .12); }
          diffuseColor.rgb *= mix(1., wetP.z, w); }`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec2 q = tallK.w / tallK.xy; float hx = texture2D(tallMap, vTall + vec2(q.x, 0.)).r - texture2D(tallMap, vTall - vec2(q.x, 0.)).r, hz = texture2D(tallMap, vTall - vec2(0., q.y)).r - texture2D(tallMap, vTall + vec2(0., q.y)).r; vec3 g = normalize(vec3(-hx * tallK.z, tallK.w * 1.25, -hz * tallK.z)); normal = normalize((viewMatrix * vec4(g, 0.)).xyz); }');
    };
  }
  /** Namlangan joy: how 1…4 — suv shu tomonga oqib boryapti (at: 0…1 yo'l), 5 — shlang tagidagi yo'laklar (at: yarim eni, metr). k — nam yer necha marta to'q */
  flow(how: number, at = 0, k = 1, from = 0) { this.wetP.value.set(how, at, k, from); }
  private ink(look: Look, tall: boolean, m: DOMMatrix2DInit): CanvasPattern { const key = look + tall, b = brush(look); let p = this.pat.get(key); if (!p) { p = this.c.createPattern(tall ? b.tall : b.color, 'repeat')!; this.pat.set(key, p); } const k = 1 / b.px; p.setTransform({ a: m.a! * k, b: m.b! * k, c: m.c! * k, d: m.d! * k, e: m.e!, f: m.f! }); return p; }
  /** Vosita yo'nalishi bo'yicha burilgan naqsh: u — o'ngga, v — oldinga */
  private turn(a: number, x: number, z: number): DOMMatrix2DInit { const C = Math.cos(a), S = Math.sin(a); return { a: C, b: -S, c: S, d: C, e: x, f: z }; }
  /** Bitta katakni to'liq bo'yaydi (saqlangan o'yin ochilganda) */
  cell(r: Rect, look: Look, a: number) { const m = look === 'ridge' ? this.turn(Math.PI / 2, this.d.x, this.d.z) : this.turn(a, this.d.x, this.d.z); for (const [c, t] of [[this.c, false], [this.t, true]] as [Ctx, boolean][]) { c.fillStyle = this.ink(look, t, m); c.fillRect(r.x, r.z, r.w, r.h); } this.dirty = true; }
  /** p dan q gacha yurilgan bo'lak. half — yarim eni, s — bosib o'tilgan masofa, allow — chizsa bo'ladigan kataklar */
  strip(look: Look, runs: { p: Spot3; q: Spot3; half: number }[], s: number, allow: Rect[], alpha = 1) {
    if (!allow.length) return; const w = brush(look).w;
    for (const [c, t] of [[this.c, false], [this.t, true]] as [Ctx, boolean][]) {
      c.save(); c.globalAlpha = alpha; c.beginPath(); for (const r of allow) c.rect(r.x - 0.01, r.z - 0.01, r.w + 0.02, r.h + 0.02); c.clip();
      for (const { p, q, half } of runs) {
        const C = Math.cos(q.a), S = Math.sin(q.a), o = s % (look === 'tyre' ? 1.28 : M), left = look === 'tyre' ? half * (w / (half * 2)) : look === 'plow' ? 0.25 : 0; c.fillStyle = this.ink(look, t, look === 'ridge' ? this.turn(Math.PI / 2, this.d.x, this.d.z) : this.turn(q.a, q.x - S * o - C * left, q.z - C * o + S * left));
        const pc = Math.cos(p.a), ps = Math.sin(p.a), bx = p.x - ps * 0.07, bz = p.z - pc * 0.07; c.beginPath(); c.moveTo(bx - pc * half, bz + ps * half); c.lineTo(bx + pc * half, bz - ps * half); c.lineTo(q.x + C * half, q.z - S * half); c.lineTo(q.x - C * half, q.z + S * half); c.closePath(); c.fill();
      }
      c.restore();
    }
    this.dirty = true;
  }
  /** Kartani videokartaga har kadrda emas, soniyasiga 14 martagacha yuboradi */
  flush(dt: number, now = false) { this.wait -= dt; if (this.dirty && (now || this.wait < 0)) { this.dirty = false; this.wait = 0.07; this.map.needsUpdate = this.tall.needsUpdate = true; } }
}

/* ---------- Daladan tashqaridagi yer: plug, borona va dlinnabaza o'tloqni ham ag'daradi ---------- */
/** Vosita eni bo'ylab kesim: [u, balandlik]. Plugda har korpus bitta jo'yak ochadi, qolganida metrli yo'laklar */
const CUT: Partial<Record<Look, [number, number][]>> = { plow: [[0, 0.05], [0.33, 0.21], [0.5, 0.05]] };
const STEP = 0.55, CELL = 0.5, KEY = (x: number, z: number) => (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096;
interface Band { mesh: THREE.Mesh; pos: THREE.BufferAttribute; nor: THREE.BufferAttribute; uv: THREE.BufferAttribute; n: number; at: number; keys: number[]; age: number[]; id: number }
/** Yer relyefi ustiga yopishgan yo'lak. Joyi cheklangan: to'lganda eng eski iz yo'qoladi, u yerda yana o't chiqadi */
export class Furrow {
  private bands: Partial<Record<Look, Band>> = {}; private map = new Map<number, number[]>(); private last: { p: Spot3; q: Spot3; half: number }[] | null = null; private look: Look = 'plow'; private s = 0; private turn = 0;
  constructor(private scene: THREE.Scene, private height: (x: number, z: number) => number, private soft: (x: number, z: number) => boolean) {}
  has(x: number, z: number): boolean { for (const a of [-0.4, 0, 0.4]) for (const b of [-0.4, 0, 0.4]) if (this.map.has(KEY(x + a, z + b))) return true; return false; }
  /** Vosita ko'tarildi: keyingi iz yangi joydan boshlanadi */
  lift() { this.last = null; }
  private band(l: Look): Band {
    return this.bands[l] ??= (() => {
      const n = l === 'plow' ? 16000 : 5000, at = (k: number) => { const a = new THREE.BufferAttribute(new Float32Array(n * 4 * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; }, pos = at(3), nor = at(3), uv = at(2), g = new THREE.BufferGeometry(), ix = new Uint32Array(n * 6);
      for (let i = 0; i < n; i++) ix.set([0, 1, 2, 0, 2, 3].map(v => i * 4 + v), i * 6); g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setAttribute('uv', uv); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setDrawRange(0, 0);
      const b = brush(l), t = new THREE.CanvasTexture(b.color), h = new THREE.CanvasTexture(b.tall); t.colorSpace = THREE.SRGBColorSpace; for (const o of [t, h]) { o.wrapS = o.wrapT = THREE.RepeatWrapping; o.anisotropy = ANI; }
      const mesh = new THREE.Mesh(g, gritty(new THREE.MeshLambertMaterial({ map: t, bumpMap: h, bumpScale: 5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 'dirt', 0.6)); mesh.receiveShadow = true; mesh.frustumCulled = false; this.scene.add(mesh);
      return { mesh, pos, nor, uv, n, at: 0, keys: new Array(n).fill(0), age: new Array(n).fill(0), id: LOOKS.indexOf(l) * 1e6 };
    })();
  }
  private drop(b: Band, i: number) { const k = b.keys[i]; if (!k) return; b.keys[i] = 0; const l = this.map.get(k); if (l) { const j = l.indexOf(b.id + i); if (j >= 0) l.splice(j, 1); if (!l.length) this.map.delete(k); } for (let v = 0; v < 12; v++) b.pos.array[i * 12 + v] = 0; b.pos.addUpdateRange(i * 12, 12); b.pos.needsUpdate = true; }
  /** Shu nuqtadagi eski izni o'chiradi: ustidan boshqa vosita yurdi. Shu yurishdagi qo'shni jo'yaklarga tegmaydi */
  private wipe(x: number, z: number, now: Band) { const l = this.map.get(KEY(x, z)); if (l) for (const id of l.slice()) { const b = Object.values(this.bands).find(o => o!.id === Math.floor(id / 1e6) * 1e6); if (b && (b !== now || this.turn - b.age[id - b.id] > 24)) this.drop(b, id - b.id); } }
  /** Yangi bo'lak chizilgan bo'lsa, true */
  step(look: Look, runs: { q: Spot3; half: number }[]): boolean {
    if (!this.last || look !== this.look || this.last.length !== runs.length) { this.look = look; this.last = runs.map(r => ({ p: r.q, q: r.q, half: r.half })); return false; }
    const go = Math.hypot(runs[0].q.x - this.last[0].q.x, runs[0].q.z - this.last[0].q.z); if (go < STEP) return false; if (go > 3) { this.last = null; return false; }
    this.turn++; const b = this.band(look), s0 = this.s, s1 = this.s += go, first = b.at, V = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e1 = new THREE.Vector3(), e2 = new THREE.Vector3(); let made = 0;
    runs.forEach(({ q, half }, r) => {
      const p = this.last![r].q, cut = CUT[look], lanes = cut ? Math.round(half * 2 / 0.5) : Math.round(half * 2), w = half * 2 / lanes, prof: [number, number][] = cut ?? [[0, 0.07], [w, 0.07]];
      for (let l = 0; l < lanes; l++) for (let j = 0; j + 1 < prof.length; j++) {
        const u0 = l * w + prof[j][0], u1 = l * w + prof[j + 1][0], put = (v: THREE.Vector3, o: Spot3, u: number, h: number) => { const a = half - u, x = o.x + Math.cos(o.a) * a, z = o.z - Math.sin(o.a) * a; v.set(x, this.height(x, z) + h, z); };
        put(V[0], p, u0, prof[j][1]); put(V[1], p, u1, prof[j + 1][1]); put(V[2], q, u1, prof[j + 1][1]); put(V[3], q, u0, prof[j][1]); const cx = (V[0].x + V[2].x) / 2, cz = (V[0].z + V[2].z) / 2; if (!this.soft(cx, cz)) continue;
        const i = b.at; this.drop(b, i); b.at = (b.at + 1) % b.n; b.age[i] = this.turn; made++; e1.subVectors(V[1], V[0]); e2.subVectors(V[3], V[0]); e1.cross(e2).normalize(); if (e1.y < 0) e1.negate();
        const U = [u0, u1, u1, u0], T = [s0, s0, s1, s1]; for (let v = 0; v < 4; v++) { b.pos.setXYZ(i * 4 + v, V[v].x, V[v].y, V[v].z); b.nor.setXYZ(i * 4 + v, e1.x, e1.y, e1.z); b.uv.setXY(i * 4 + v, ((cut ? r * 0.5 : 0) + U[v]) / M, T[v] / M); }
        const len = Math.max(1, Math.ceil(w / CELL)); for (let c = 0; c < len; c++) for (let d = 0; d < 2; d++) { const t = (c + 0.5) / len, f = d * 0.5 + 0.25; this.wipe(V[0].x + (V[1].x - V[0].x) * t + (V[3].x - V[0].x) * f, V[0].z + (V[1].z - V[0].z) * t + (V[3].z - V[0].z) * f, b); }
        const k = KEY(cx, cz); b.keys[i] = k; const o = this.map.get(k); if (o) o.push(b.id + i); else this.map.set(k, [b.id + i]);
      }
    });
    this.last = runs.map(r => ({ p: r.q, q: r.q, half: r.half })); if (!made) return false;
    const end = first + made; for (const [a, k] of [[b.pos, 12], [b.nor, 12], [b.uv, 8]] as [THREE.BufferAttribute, number][]) { a.addUpdateRange(first * k, Math.min(made, b.n - first) * k); if (end > b.n) a.addUpdateRange(0, (end - b.n) * k); a.needsUpdate = true; }
    const g = b.mesh.geometry; g.setDrawRange(0, Math.max(g.drawRange.count, Math.min(b.n, end) * 6)); return true;
  }
}
