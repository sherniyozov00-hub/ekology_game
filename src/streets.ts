// Ko'chalar: asfalt, chorraha, yo'laklar, belgilar, chiroqlar, simlar, to'siqlar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FIELDS, POLES_EW, POLES_NS, riverX } from './config';
import { ANI, gritty, shiny } from './look';
import { BAY, BAYS, CROSSES, DRIVE, EAST, END, LANES, LINE, NODE, ROAD, WIDER, ROADS, TURN, VILLAGES, WALK, WEST, fromBay, inBay, onStop, type Cross } from './map';
import { box, solid, still, type Part } from './models';
import { seeThrough } from './trees';

/** Simyog'ochlar qatori: yo'l o'qidan masofa */
export const SIDE = 7.5 + WIDER;
const rng = (s: number) => { let a = s * 997 + 3; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
type C2 = CanvasRenderingContext2D;
function tex(w: number, h: number, draw: (c: C2) => void, repeat = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!); const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANI; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const OFF = (n: number) => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n });

/** Nuqtalar bo'ylab tasma: from…to — o'qdan yon masofa */
function ribbon(pts: [number, number][], from: number, to: number, y: number, len: number): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], ix: number[] = []; let L = 0;
  pts.forEach(([x, z], i) => {
    const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(bx - ax, bz - az), nx = (bz - az) / d, nz = -(bx - ax) / d; if (i) L += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
    pos.push(x + nx * to, y, z + nz * to, x + nx * from, y, z + nz * from); uv.push(0, L / len, 1, L / len); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const put = (scene: THREE.Scene, g: THREE.BufferGeometry | THREE.BufferGeometry[], m: THREE.Material, order = 0) => { const o = new THREE.Mesh(Array.isArray(g) ? mergeGeometries(g) : g, m); o.receiveShadow = true; o.renderOrder = order; scene.add(o); return o; };
const span = (a: number, b: number, n = 24) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const flat = (w: number, d: number, x: number, y: number, z: number, rot = 0) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(rot).translate(x, y, z);

/** Yo'ldan binoga kiradigan yo'laklar uchun shu asfaltning o'zi */
export const tarmac: THREE.MeshLambertMaterial[] = [];
/** Tungi chiroq doiralari va yomg'irda qorayadigan asfalt: weather.ts boshqaradi */
/** Quyosh paneli yuzasi: main.ts yaltirash beradi */
export const solar = seeThrough(shiny(new THREE.MeshStandardMaterial({ roughness: 0.18, metalness: 0.1 })));
export const pools = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), wetable: THREE.MeshLambertMaterial[] = [];
/** Chorraha shakli markazdan qaraganda: tarmoqlar orasida yumaloq burchak, tarmoq yo'q tomonda to'g'ri chet */
function crossShape(c: Cross): [number, number][] {
  const p: [number, number][] = [], arc = (cx: number, cz: number, R: number, a: number, b: number) => { for (let i = 0; i <= 12; i++) { const t = a + (b - a) * i / 12; p.push([cx + Math.cos(t) * R, cz + Math.sin(t) * R]); } };
  const corner = +c.e + +c.w === 1 && +c.n + +c.s === 1;
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const X = sx > 0 ? c.e : c.w, Z = sz > 0 ? c.s : c.n, q = Math.atan2(-sz, -sx);
    if (X && Z) arc(sx * NODE, sz * NODE, TURN, q - Math.PI / 4, q + Math.PI / 4);
    else if (!X && !Z && corner) arc(-sx * NODE, -sz * NODE, TURN + ROAD * 2, q + Math.PI - Math.PI / 4, q + Math.PI + Math.PI / 4);
    else if (!corner) { if (X) p.push([sx * NODE, sz * ROAD], [0, sz * ROAD]); if (Z) p.push([sx * ROAD, 0], [sx * ROAD, sz * NODE]); }
  }
  return p.sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
}
/** wall/post — to'qnashuv uchun */
export function buildStreets(scene: THREE.Scene, wall: (x: number, z: number, w: number, d: number, rot?: number, guard?: 'rail') => void, post: (x: number, z: number, r: number) => void, height: (x: number, z: number) => number) {
  const lanes = LANES;
  /* ---------- Asfalt ---------- */
  /** Tekis rang ustida har nuqtada ozgina farq: katta rasm ham bir zumda chiziladi */
  const tone = (c: C2, w: number, h: number, base: [number, number, number], amp: number) => { 
    // Donadorlik: 256 xil tayyor rang, har nuqtaga tasodifiy bittasi tushadi
    const m = c.createImageData(w, h), d = new Uint32Array(m.data.buffer), r = rng(w + h), hue = Uint32Array.from({ length: 256 }, () => { const v = (r() + r() - 1) * amp, q = (k: number) => Math.max(0, Math.min(255, Math.round(base[k] + v))); return (255 << 24 | q(2) << 16 | q(1) << 8 | q(0)) >>> 0; });
    for (let i = 0, k = (w * 7919 + h) | 1; i < d.length; i++) { k ^= k << 13; k ^= k >>> 17; k ^= k << 5; d[i] = hue[k & 255]; } c.putImageData(m, 0, 0); };
  const TAR: [number, number, number] = [80, 84, 89], blot = (c: C2, w: number, h: number, n: number, seed: number) => { const r = rng(seed); for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, R = 30 + r() * 120, g = c.createRadialGradient(x, y, 0, x, y, R), k = r() < 0.5 ? '20,22,25' : '150,152,150'; g.addColorStop(0, `rgba(${k},.1)`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); } };
  const main = tex(1024, 2048, c => {
    tone(c, 1024, 2048, TAR, 15); blot(c, 1024, 2048, 46, 31); c.scale(4, 4);
    const M = 256 / (ROAD * 2), C = 128, side = (ROAD - LINE) * M; for (const x of [C - (DRIVE + 1) * M, C - (DRIVE - 1) * M, C + (DRIVE - 1) * M, C + (DRIVE + 1) * M]) { const g = c.createLinearGradient(x - 15, 0, x + 15, 0); g.addColorStop(0, '#24282b00'); g.addColorStop(0.5, '#24282b4a'); g.addColorStop(1, '#24282b00'); c.fillStyle = g; c.fillRect(x - 15, 0, 30, 512); } // g'ildirak izi
    const r = rng(8); c.lineCap = c.lineJoin = 'round';
    // Yoriqlar: mayda-mayda burilib, goh yo'g'onlashib, goh ingichkalashib ketadi va shoxlanadi. Ba'zisi qatron bilan yamalgan
    const crack = (x: number, y: number, a: number, L: number, w: number, k: number) => { let d = a, q = 0; for (let i = 0; i < L; i++) { q = q * 0.55 + (r() - 0.5) * 1.1; d += q * 0.55 + (a - d) * 0.09; const e = 0.45 + r() * 0.75, X = x + Math.cos(d) * e, Y = y + Math.sin(d) * e, t = Math.min(1, i / 8, (L - i) / 14); c.strokeStyle = `rgba(26,28,30,${k * (0.55 + r() * 0.45) * t})`; c.lineWidth = w * (0.45 + r() * 0.8); for (const o of [0, -512, 512]) { c.beginPath(); c.moveTo(x, y + o); c.lineTo(X, Y + o); c.stroke(); } x = X; y = Y; if (L > 30 && r() < 0.035) crack(x, y, d + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.8), 8 + r() * L * 0.3, w * 0.7, k * 0.8); } };
    for (let i = 0; i < 5; i++) crack(26 + r() * 204, r() * 512, r() < 0.6 ? 1.57 + (r() - 0.5) * 0.7 : (r() - 0.5) * 0.8, 40 + r() * 90, 0.3, 0.6);
    for (let i = 0; i < 2; i++) { let x = 50 + r() * 156, y = r() * 512, d = 1.57 + (r() - 0.5) * 0.5; c.strokeStyle = 'rgba(38,41,44,.42)'; const pts: [number, number][] = [[x, y]]; for (let k = 0; k < 34; k++) { d += (r() - 0.5) * 0.36 + (1.57 - d) * 0.12; x += Math.cos(d) * 2.6; y += Math.sin(d) * 2.6; pts.push([x, y]); } for (const o of [0, -512]) { c.lineWidth = 1.5; c.beginPath(); c.moveTo(pts[0][0], pts[0][1] + o); for (let k = 1; k < pts.length - 1; k++) c.quadraticCurveTo(pts[k][0], pts[k][1] + o, (pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2 + o); c.stroke(); } }
    c.fillStyle = '#f1efe6'; const lw = 0.2 * M; c.fillRect(C - side - lw / 2, 0, lw, 512); c.fillRect(C + side - lw / 2, 0, lw, 512); for (const y of [40, 296]) c.fillRect(C - lw / 2, y, lw, 150);
    for (let i = 0; i < 2600; i++) { const e = r(), x = (e < 0.4 ? C - side : e < 0.8 ? C + side : C) + (r() - 0.5) * lw; c.fillStyle = `rgba(84,88,92,${r() * 0.6})`; c.fillRect(x, r() * 512, 0.3 + r() * 0.8, 0.3 + r() * 1.3); } // bo'yoq yeyilgan joylar
  });
  const asphalt = tex(1024, 1024, c => { tone(c, 1024, 1024, TAR, 15); blot(c, 1024, 1024, 22, 32); }), mMain = gritty(new THREE.MeshLambertMaterial({ map: main, ...OFF(3) }), 'asphalt'), mPlain = gritty(new THREE.MeshLambertMaterial({ map: asphalt, ...OFF(3) }), 'asphalt');
  // Shag'al yelka: cheti o'tga asta singib ketadi
  const edge = tex(256, 1024, c => { const r = rng(6); for (let y = 0; y < 1024; y += 3) { const w = 172 + Math.sin(y / 1024 * 6.283 * 3) * 18 + Math.sin(y / 1024 * 6.283 * 11) * 9 + r() * 26; for (let x = 0; x < w; x += 3) { const a = Math.min(1, (w - x) / 62); if (r() > a * 1.3) continue; const v = 128 + r() * 84, k = 1.1 + r() * r() * 2.6, X = 255 - x + r() * 3, Y = y + r() * 3; c.fillStyle = `rgba(52,44,34,${a * 0.5})`; c.beginPath(); c.ellipse(X + 0.9, Y + 0.9, k * 1.1, k, 0, 0, 7); c.fill(); c.fillStyle = `rgba(${v + 14},${v},${v - 30},${0.6 + a * 0.4})`; c.beginPath(); c.ellipse(X, Y, k, k * 0.8, r() * 3, 0, 7); c.fill(); } } });
  const mEdge = gritty(new THREE.MeshLambertMaterial({ map: (edge.wrapS = THREE.ClampToEdgeWrapping, edge), transparent: true, depthWrite: false, ...OFF(2) }), 'dirt', 0.9);
  tarmac.push(mPlain); const roads: THREE.BufferGeometry[] = [], sides: THREE.BufferGeometry[] = [];
  for (const r of ROADS) {
    const stops = CROSSES.filter(c => (r.ew ? c.z : c.x) === r.at).map(c => (r.ew ? c.x : c.z)).filter(v => v >= r.a && v <= r.b).sort((a, b) => a - b), cuts: [number, number][] = []; let from = r.a; for (const v of stops) { if (v - NODE > from + 1) cuts.push([from, v - NODE]); from = v + NODE; } if (r.b > from + 1) cuts.push([from, r.b]);
    for (const [a, b] of cuts) { const pts = span(a, b, Math.max(4, Math.round((b - a) / 7))).map((v): [number, number] => (r.ew ? [v, r.at] : [r.at, v])); roads.push(ribbon(pts, -ROAD, ROAD, 0.07, 16)); sides.push(ribbon(pts, ROAD - 0.1, ROAD + 1.9, 0.055, 8), ribbon([...pts].reverse(), ROAD - 0.1, ROAD + 1.9, 0.055, 8)); }
  }
  put(scene, sides, mEdge, 1); put(scene, roads, mMain, 2);
  /* ---------- Chorraha: burchaklari yumaloq ---------- */
  const nodes: THREE.BufferGeometry[] = [], arcs: THREE.BufferGeometry[] = [], lines: THREE.BufferGeometry[] = [], move = (g: THREE.BufferGeometry, c: Cross) => g.translate(c.x, 0, c.z);
  for (const c of CROSSES) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(crossShape(c).map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, 0.07, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 7, u.getY(i) / 7); nodes.push(move(g, c));
    const bend = (cx: number, cz: number, R: number, q: number) => span(q - Math.PI / 4, q + Math.PI / 4, 12).map((t): [number, number] => [cx + Math.cos(t) * R, cz + Math.sin(t) * R]);
    /** Chet chizig'i va shag'al: nuqtalar shunday buriladiki, tashqi tomoni markazdan narida bo'ladi */
    const rim = (p: [number, number][], ox = 0, oz = 0) => { const m = p[p.length >> 1], o = p[(p.length >> 1) - 1], out = (m[1] - o[1]) * (m[0] - ox) - (m[0] - o[0]) * (m[1] - oz) > 0, Q = out ? p : [...p].reverse(); lines.push(move(ribbon(Q, -LINE - 0.1, -LINE + 0.1, 0.078, 1), c)); arcs.push(move(ribbon(Q, -0.1, 1.9, 0.055, 8), c)); };
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) if ((sx > 0 ? c.e : c.w) && (sz > 0 ? c.s : c.n)) rim(bend(sx * NODE, sz * NODE, TURN, Math.atan2(-sz, -sx)));
    const arms = +c.e + +c.w + +c.n + +c.s; // tarmoq yo'q tomonning cheti
    if (arms === 2) { const sx = c.e ? 1 : -1, sz = c.s ? 1 : -1; rim(bend(sx * NODE, sz * NODE, TURN + ROAD * 2, Math.atan2(-sz, -sx)), sx * NODE, sz * NODE); }
    if (arms === 3) { const e = !c.e ? 1 : !c.w ? -1 : 0, n = !c.s ? 1 : !c.n ? -1 : 0; rim(e ? [[e * ROAD, -NODE], [e * ROAD, 0], [e * ROAD, NODE]] : [[-NODE, n * ROAD], [0, n * ROAD], [NODE, n * ROAD]]); }
  }
  put(scene, nodes, mPlain, 2); put(scene, arcs, mEdge, 1);
  const white = new THREE.MeshLambertMaterial({ color: 0xeceae0, ...OFF(5) });
  /* Zebra, to'xtash chizig'i, yo'nalish o'qlari */
  const zebra = tex(1024, 384, c => { c.scale(4, 4); c.fillStyle = '#efede4'; for (let i = 0; i < 14; i++) c.fillRect(6 + i * 17.7, 4, 11, 88); c.globalCompositeOperation = 'destination-out'; const r = rng(12); for (let i = 0; i < 5200; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.55})`; c.fillRect(r() * 256, r() * 96, 0.3 + r() * 1.1, 0.3 + r() * 1.1); } }, false);
  const arrows = tex(512, 512, c => { c.scale(2, 2); c.strokeStyle = c.fillStyle = '#efede4'; c.lineWidth = 17; c.beginPath(); c.moveTo(128, 246); c.lineTo(128, 66); c.stroke(); c.beginPath(); c.moveTo(128, 6); c.lineTo(162, 76); c.lineTo(94, 76); c.fill(); for (const k of [-1, 1]) { c.beginPath(); c.moveTo(128, 190); c.quadraticCurveTo(128, 138, 128 + k * 58, 134); c.stroke(); c.beginPath(); c.moveTo(128 + k * 112, 134); c.lineTo(128 + k * 54, 104); c.lineTo(128 + k * 54, 164); c.fill(); } }, false);
  const mz = new THREE.MeshLambertMaterial({ map: zebra, transparent: true, depthWrite: false, ...OFF(5) }), ma = new THREE.MeshLambertMaterial({ map: arrows, transparent: true, depthWrite: false, ...OFF(5) }), zs: THREE.BufferGeometry[] = [], as: THREE.BufferGeometry[] = [];
  for (const c of CROSSES) { const arms = [c.s, c.e, c.n, c.w], n = arms.filter(Boolean).length; if (n > 2) for (let i = 0; i < 4; i++) if (arms[i]) { const r = i * Math.PI / 2, at = (g: THREE.BufferGeometry) => move(g.rotateY(r), c); zs.push(at(flat(ROAD * 2 - 1.2, 3.2, 0, 0.08, NODE + 2.4))); lines.push(at(flat(ROAD - LINE - 0.3, 0.45, (ROAD - LINE) / 2, 0.08, NODE + 5.1))); if (n === 4) as.push(at(flat(1.9, 4.6, DRIVE, 0.08, NODE + 10.5))); } }
  for (const v of VILLAGES) zs.push(flat(ROAD * 2 - 1.2, 3.2, v.x, 0.08, (v.a + v.b) / 2)); put(scene, zs, mz, 3); put(scene, as, ma, 3); put(scene, lines, white, 3);

  /* ---------- Tuproq yo'llarning asfaltga tutashuvi ---------- */
  const gravel = tex(512, 512, c => { tone(c, 512, 512, [163, 141, 107], 26); blot(c, 512, 512, 14, 33); }), mg = gritty(new THREE.MeshLambertMaterial({ map: gravel, ...OFF(3) }), 'dirt', 0.55), ap: THREE.BufferGeometry[] = [];
  for (const l of lanes) { const h = l.half, R = 3.4, p = new THREE.Shape(); p.moveTo(-h - R, 0); p.lineTo(h + R, 0); p.absarc(h + R, R, R, -Math.PI / 2, -Math.PI, true); p.lineTo(-h, R); p.absarc(-h - R, R, R, 0, -Math.PI / 2, true); const g = new THREE.ShapeGeometry(p, 10).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 6, u.getY(i) / 6); if (l.dir === 's') g.rotateY(Math.PI); if (l.dir === 'w') g.rotateY(Math.PI / 2); if (l.dir === 'e') g.rotateY(-Math.PI / 2); ap.push(g.translate(l.x, 0.064, l.z)); }
  if (ap.length) put(scene, ap, mg, 1);

  /* ---------- Qishloq yo'lagi: bordyur va plitka ---------- */
  const tiles = tex(1024, 1024, c => { c.fillStyle = '#8b8578'; c.fillRect(0, 0, 1024, 1024); const r = rng(16); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const v = 168 + r() * 40, X = x * 128 + (y % 2) * 64, Y = y * 64, g = c.createLinearGradient(X, Y, X + 30, Y + 60); g.addColorStop(0, `rgb(${v + 16},${v + 9},${v - 5})`); g.addColorStop(1, `rgb(${v - 2},${v - 8},${v - 21})`); for (const o of x < 0 || (x === 7 && y % 2) ? [0, 1024, -1024] : [0]) { c.fillStyle = g; c.save(); c.translate(o, 0); c.beginPath(); c.roundRect(X + 3, Y + 3, 122, 58, 5); c.fill(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X + 6, Y + 58); c.lineTo(X + 6, Y + 5); c.lineTo(X + 122, Y + 5); c.stroke(); c.restore(); } } });
  const mTile = gritty(new THREE.MeshLambertMaterial({ map: tiles }), 'asphalt', 0.7);
  const walk: THREE.BufferGeometry[] = [], kerb: Part[] = [];
  for (const { x: X, a, b } of VILLAGES) for (const k of [-1, 1]) { const g = flat(WALK[1] - WALK[0], b - a, X + k * (WALK[0] + WALK[1]) / 2, 0.17, (a + b) / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), u.getY(i) * (b - a) / 2); walk.push(g); for (const [x, w] of [[WALK[0] - 0.1, 0.22], [WALK[1] + 0.06, 0.14]]) kerb.push(box(w, 0.22, b - a, 0xd6d1c6, X + k * x, 0.08, (a + b) / 2)); for (const z of [a, b]) kerb.push(box(WALK[1] - WALK[0], 0.2, 0.16, 0xd6d1c6, X + k * (WALK[0] + WALK[1]) / 2, 0.08, z)); }
  /* ---------- Bekat cho'ntagi: asfalt, uzuq chiziq, "BEKAT" yozuvi, baland maydoncha ---------- */
  const pockets: THREE.BufferGeometry[] = [], cover: THREE.BufferGeometry[] = [], dash: THREE.BufferGeometry[] = [], words: THREE.BufferGeometry[] = [], paths: THREE.BufferGeometry[] = [];
  const quad = (p: [number, number][], y: number, per: number) => { const n = p.map(([x, z]) => new THREE.Vector2(x, -z)); if (THREE.ShapeUtils.area(n) < 0) n.reverse(); const g = new THREE.ShapeGeometry(new THREE.Shape(n)).rotateX(-Math.PI / 2).translate(0, y, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / per, u.getY(i) / per); return g; };
  for (const b of BAYS) {
    const P = (u: number, v: number) => fromBay(b, u, v), H = BAY.half, L = H + BAY.taper, D = ROAD + BAY.deep, rect = (u0: number, u1: number, v0: number, v1: number): [number, number][] => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
    pockets.push(quad([P(-L, ROAD - 0.05), P(L, ROAD - 0.05), P(H, D), P(-H, D)], 0.071, 7)); cover.push(quad(rect(-L + 1.4, L - 1.4, ROAD - LINE - 0.14, ROAD + 0.1), 0.074, 7)); for (let u = -L + 1.6; u < L - 1.9; u += 2) dash.push(quad(rect(u, u + 1, ROAD - LINE - 0.1, ROAD - LINE + 0.1), 0.08, 1));
    for (const k of [-1, 1]) dash.push(quad([P(k * L, ROAD - LINE - 0.1), P(k * (L + 0.02), ROAD - LINE + 0.1), P(k * H, D - 0.14), P(k * H, D - 0.28)], 0.079, 1)); dash.push(quad(rect(-H, H, D - 0.28, D - 0.14), 0.079, 1));
    { const g = new THREE.PlaneGeometry(2.5, 4.2).rotateX(-Math.PI / 2).rotateY(b.ew ? (b.side > 0 ? -Math.PI / 2 : Math.PI / 2) : b.side > 0 ? 0 : Math.PI), [x, z] = P(0, ROAD + 1.4); words.push(g.translate(x, 0.08, z)); }
    { const w = BAY.far - BAY.near, g = flat(b.ew ? BAY.plat * 2 : w, b.ew ? w : BAY.plat * 2, 0, 0.17, 0), u = g.attributes.uv, q = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, q.getX(i) / 2, q.getZ(i) / 2); const [x, z] = P(0, (BAY.near + BAY.far) / 2); walk.push(g.translate(x, 0, z)); }
    const kb = (u: number, v: number, lu: number, lv: number, h = 0.24) => { const [x, z] = P(u, v); kerb.push(box(b.ew ? lu : lv, h, b.ew ? lv : lu, 0xd9d5ca, x, 0.075, z)); }; kb(0, BAY.near - 0.08, BAY.plat * 2, 0.18); kb(0, BAY.far + 0.06, BAY.plat * 2, 0.14, 0.2); for (const k of [-1, 1]) kb(k * (BAY.plat - 0.08), (BAY.near + BAY.far) / 2, 0.16, BAY.far - BAY.near + 0.26, 0.236);
    // Yaqindagi qishloq yo'lagiga yo'lakcha
    if (!b.ew) for (const v of VILLAGES) if (v.x === b.at) for (const e of [v.a, v.b]) { const d = e - b.u, k = Math.sign(d); if (Math.abs(d) < 24 && Math.abs(d) > BAY.plat) paths.push(quad([P(k * BAY.plat, BAY.near + 0.2), P(k * BAY.plat, BAY.near + 1.9), P(d, WALK[1]), P(d, WALK[0] + 0.25)], 0.06, 2)); }
  }
  put(scene, pockets, mPlain, 2); put(scene, cover, gritty(new THREE.MeshLambertMaterial({ map: asphalt, ...OFF(4) }), 'asphalt'), 3); put(scene, dash, white, 4); if (paths.length) put(scene, paths, gritty(new THREE.MeshLambertMaterial({ map: tiles, ...OFF(2) }), 'asphalt', 0.7), 2);
  put(scene, words, new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, ...OFF(6), map: tex(600, 1024, c => { c.fillStyle = '#f2bd2c'; c.textAlign = 'center'; c.font = '700 200px Rubik,sans-serif'; c.save(); c.scale(1, 2.9); c.fillText('BEKAT', 300, 254, 580); c.restore(); c.lineWidth = 34; c.strokeStyle = '#f2bd2c'; c.beginPath(); for (let i = 0; i < 9; i++) c.lineTo(i % 2 ? 580 : 20, 20 + i * 32); c.stroke(); c.globalCompositeOperation = 'destination-out'; const r = rng(3); for (let i = 0; i < 3600; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.5})`; c.fillRect(r() * 600, r() * 1024, 1 + r() * 4, 1 + r() * 4); } }, false) }), 4);
  put(scene, walk, mTile);

  /* ---------- Simyog'och simlari ---------- */
  const wires: number[] = [], sag = (a: THREE.Vector3, b: THREE.Vector3) => { const n = 9, d = a.distanceTo(b) * 0.028; let p = a.clone(); for (let i = 1; i <= n; i++) { const t = i / n, q = a.clone().lerp(b, t); q.y -= Math.sin(t * Math.PI) * d; wires.push(p.x, p.y, p.z, q.x, q.y, q.z); p = q; } };
  const run = (list: number[], ew: boolean) => { for (let i = 1; i < list.length; i++) { const a = list[i - 1], b = list[i]; if (b - a > 70) continue; for (const o of [-0.75, 0, 0.75]) { const P = (v: number) => (ew ? new THREE.Vector3(v, height(v, SIDE) + 8, SIDE + o) : new THREE.Vector3(-SIDE + o, height(-SIDE, v) + 8, v)); sag(P(a), P(b)); } } };
  run(POLES_EW, true); run(POLES_NS, false);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x23272a })));

  /* ---------- Chiroqlar, o'rindiq, bekat, to'siqlar ---------- */
  const lampAt: [number, number][] = [], st: Part[] = [], glow: Part[] = [], cells: THREE.BufferGeometry[] = [], cyl = (r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0) => solid(new THREE.CylinderGeometry(r, r, h, 12).rotateX(rx).rotateZ(rz), c, x, y, z);
  const STEEL = 0x59646c, IRON = 0x353d43, WOOD = 0xb07a45;
  /** Quyosh paneli: w × d, qiyaligi t (janubga). Ramkasi, orqasi va ko'k yacheykalari */
  const panel = (w: number, d: number, x: number, y: number, z: number, t: number, turn = 0) => { const e = new THREE.Euler(t, turn, 0, 'YXZ'), at = (g: THREE.BufferGeometry, up: number) => g.translate(0, up, 0).applyQuaternion(new THREE.Quaternion().setFromEuler(e)).translate(x, y, z), f = box(w + 0.08, 0.05, d + 0.08, 0xc9d0d4); at(f.geo, 0); st.push(f); const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(1, Math.round(w / 1)), u.getY(i) * Math.max(1, Math.round(d / 1))); cells.push(at(g, 0.028)); };
  /** Bo'laklarni bitta joyga burib qo'yadi */
  const place = (p: Part[], x: number, y: number, z: number, a: number) => { for (const q of p) { q.geo.rotateY(a).translate(x, y, z); st.push(q); } };
  const lamp = (x: number, z: number, dx: number, dz: number) => { const y = height(x, z); st.push(cyl(0.16, 0.5, IRON, x, y + 0.25, z), cyl(0.075, 6.4, STEEL, x, y + 3.4, z)); const a = box(Math.abs(dx) * 1.9 + 0.09, 0.09, Math.abs(dz) * 1.9 + 0.09, STEEL); a.geo.translate(x + dx * 0.9, y + 6.6, z + dz * 0.9); st.push(a, box(0.3 + Math.abs(dx) * 0.5, 0.13, 0.3 + Math.abs(dz) * 0.5, IRON, x + dx * 1.9, y + 6.58, z + dz * 1.9)); lampAt.push([x + dx * 1.9, z + dz * 1.9]); glow.push(box(0.2 + Math.abs(dx) * 0.42, 0.03, 0.2 + Math.abs(dz) * 0.42, 0xfff1c8, x + dx * 1.9, y + 6.5, z + dz * 1.9)); post(x, z, 0.16); st.push(cyl(0.04, 0.5, STEEL, x, y + 6.85, z)); panel(0.95, 0.6, x, y + 7.12, z, 0.45); };
  for (const v of VILLAGES) for (let z = v.a + 6; z < v.b; z += 21) lamp(v.x + 7.35 + WIDER, z, -1, 0); for (const [x, z] of [[NODE + 1.2, NODE + 1.2], [-NODE - 1.2, -NODE - 1.2]]) lamp(x, z, -Math.sign(x) * 0.72, -Math.sign(z) * 0.72);
  /* Quyosh panelli skameyka: tepasidagi panel soya beradi, tunda chirog'i yonadi. k — yo'l o'qidan qaysi tomonda */
  const bench = (x: number, z: number, k: number) => {
    const y = height(x, z), p: Part[] = []; for (const q of [-0.92, 0.92]) p.push(box(0.09, 0.44, 0.07, IRON, 0.14, 0.22, q), box(0.09, 2.32, 0.07, IRON, -0.3, 1.16, q), box(0.5, 0.06, 0.07, IRON, -0.08, 0.44, q), box(0.95, 0.06, 0.07, IRON, 0.1, 2.3, q));
    for (let i = 0; i < 4; i++) p.push(box(0.105, 0.045, 2, WOOD, -0.18 + i * 0.125, 0.49, 0)); for (let i = 0; i < 3; i++) p.push(box(0.04, 0.105, 2, WOOD, -0.245, 0.68 + i * 0.13, 0)); p.push(box(0.05, 0.16, 0.24, 0x1f7f86, -0.24, 1.35, 0.5));
    place(p, x, y, z, k > 0 ? Math.PI : 0); panel(1.15, 1.95, x - k * 0.1, y + 2.37, z, 0.12); glow.push(box(0.05, 0.03, 1.5, 0xfff1c8, x - k * 0.1, y + 2.3, z)); wall(x, z, 0.42, 1);
  };
  for (const [x, z] of [[7.85 + WIDER, -102.5], [7.85 + WIDER, -61], [-7.95 - WIDER, -92], [7.85 + WIDER, 64.5], [7.85 + WIDER, 88], [-7.95 - WIDER, 72], [WEST + 7.85 + WIDER, -115.5], [WEST + 7.85 + WIDER, -73.5], [WEST - 7.85 - WIDER, -96], [WEST - 7.85 - WIDER, -52], [EAST + 7.85 + WIDER, 34.5], [EAST + 7.85 + WIDER, 76], [EAST - 7.85 - WIDER, 32]]) bench(x, z, x > WEST + 100 && x < EAST - 100 ? Math.sign(x) : Math.sign(x < 0 ? x - WEST : x - EAST));
  /* Bekat: quyosh panelli tom, shisha devor, skameyka, jadval, chiroq, uch xil chiqindi qutisi, belgi. x — yo'ldan tashqariga, −z — harakat tomonga */
  const panes: THREE.BufferGeometry[] = [], faces: { m: THREE.Texture; g: THREE.BufferGeometry }[] = [];
  for (const b of BAYS) {
    const a = b.ew ? (b.side > 0 ? -Math.PI / 2 : Math.PI / 2) : b.side > 0 ? 0 : Math.PI, [X, Z] = fromBay(b, 0, ROAD + 4.75), Y = 0.17, p: Part[] = [], W = 5.2, spin = (g: THREE.BufferGeometry) => g.rotateY(a).translate(X, Y, Z);
    for (const q of [-2.45, 0, 2.45]) p.push(box(0.1, 2.62, 0.1, IRON, 0.78, 1.31, q)); for (const q of [-2.45, 2.45]) p.push(box(0.1, 2.46, 0.1, IRON, -0.72, 1.23, q), box(1.5, 0.08, 0.08, IRON, 0.03, 2.5, q)); p.push(box(0.08, 0.08, W - 0.2, IRON, 0.78, 0.32, 0), box(0.08, 0.08, W - 0.2, IRON, 0.78, 2.3, 0));
    p.push(box(2.15, 0.14, W + 0.3, 0xeef1f0, -0.05, 2.62, 0), box(0.09, 0.3, W + 0.3, 0x138a90, -1.14, 2.6, 0)); // tom va yozuvli peshtaxta
    for (let i = 0; i < 4; i++) p.push(box(0.11, 0.05, 3.3, WOOD, 0.24 + i * 0.13, 0.5, -0.5)); for (const q of [-1.9, -0.5, 0.9]) p.push(box(0.44, 0.06, 0.08, IRON, 0.44, 0.45, q), box(0.08, 0.45, 0.08, IRON, 0.44, 0.23, q)); for (let i = 0; i < 2; i++) p.push(box(0.04, 0.12, 3.3, WOOD, 0.7, 0.8 + i * 0.16, -0.5));
    p.push(box(0.06, 1.3, 0.9, IRON, 0.7, 1.45, 1.75)); for (const [i, col] of [0x2f8f3d, 0x2b72b8, 0xe0a21c].entries()) p.push(box(0.46, 0.84, 0.44, col, 0.62, 0.42, 3.3 + i * 0.56), box(0.5, 0.07, 0.48, IRON, 0.62, 0.87, 3.3 + i * 0.56), box(0.02, 0.09, 0.26, 0x14181b, 0.38, 0.7, 3.3 + i * 0.56));
    p.push(cyl(0.05, 3, STEEL, -1.35, 1.5, -5.1)); place(p, X, Y, Z, a);
    for (const q of [-1.72, 0, 1.72]) { const c = Math.cos(a), n = Math.sin(a), lx = -0.02, x = X + lx * c + q * n, z = Z - lx * n + q * c; panel(b.ew ? 1.6 : 1.9, b.ew ? 1.9 : 1.6, x, Y + 2.86, z, 0.1); }
    for (const q of [-1.22, 1.22]) panes.push(spin(new THREE.PlaneGeometry(2.3, 1.85).rotateY(-Math.PI / 2).translate(0.78, 1.32, q))); for (const q of [-2.45, 2.45]) panes.push(spin(new THREE.PlaneGeometry(1.4, 1.85).translate(0.03, 1.32, q)));
    glow.push({ ...box(0.12, 0.04, W - 0.6, 0xfff4d6), geo: spin(box(0.12, 0.04, W - 0.6, 0xfff4d6, -0.3, 2.53, 0).geo) }); { const [lx, lz] = fromBay(b, 0, ROAD + 3.9); lampAt.push([lx, lz]); }
    const nameTex = tex(1024, 60, c => { c.fillStyle = '#138a90'; c.fillRect(0, 0, 1024, 60); c.fillStyle = '#fff'; c.font = '700 42px Rubik,sans-serif'; c.textAlign = 'center'; c.fillText(b.name, 512, 45); c.fillStyle = '#ffd95a'; for (const x of [40, 984]) { c.beginPath(); c.arc(x, 30, 13, 0, 7); c.fill(); } }, false); faces.push({ m: nameTex, g: spin(new THREE.PlaneGeometry(W + 0.3, 0.3).rotateY(-Math.PI / 2).translate(-1.19, 2.6, 0)) });
    const [wx, wz] = fromBay(b, 0, ROAD + 5.53), lu = W / 2, cr = (u: number, v: number, du: number, dv: number) => { const [x, z] = fromBay(b, u, v); wall(x, z, b.ew ? du : dv, b.ew ? dv : du); }; wall(wx, wz, b.ew ? lu : 0.1, b.ew ? 0.1 : lu); cr(-2.45, ROAD + 4.78, 0.08, 0.75); cr(2.45, ROAD + 4.78, 0.08, 0.75);
    for (const q of [3.3, 3.86, 4.42]) { const c = Math.cos(a), n = Math.sin(a); post(X + 0.62 * c + q * n, Z - 0.62 * n + q * c, 0.3); }
  }
  const time = tex(384, 560, c => { c.fillStyle = '#f7f8f6'; c.fillRect(0, 0, 384, 560); c.fillStyle = '#138a90'; c.fillRect(0, 0, 384, 92); c.fillStyle = '#fff'; c.font = '700 46px Rubik,sans-serif'; c.textAlign = 'center'; c.fillText('Jadval', 192, 62); c.fillStyle = '#23282c'; c.font = '700 38px Rubik,sans-serif'; ['07:00', '09:30', '12:00', '15:30', '18:00', '20:30'].forEach((t, i) => { c.fillText(t, 250, 156 + i * 66); c.fillStyle = '#2f9e44'; c.beginPath(); c.arc(110, 143 + i * 66, 15, 0, 7); c.fill(); c.fillStyle = '#23282c'; }); }, false);
  const stopSign = tex(512, 512, c => { c.fillStyle = '#1c62b3'; c.beginPath(); c.roundRect(0, 0, 512, 512, 46); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(60, 60, 392, 392, 22); c.fill(); c.fillStyle = '#16181a'; c.beginPath(); c.roundRect(128, 120, 256, 236, 30); c.fill(); c.fillStyle = '#fff'; c.fillRect(152, 158, 208, 96); c.fillStyle = '#16181a'; c.fillRect(252, 150, 8, 110); c.fillRect(152, 350, 44, 44); c.fillRect(316, 350, 44, 44); c.fillStyle = '#ffd95a'; for (const x of [170, 342]) { c.beginPath(); c.arc(x, 306, 17, 0, 7); c.fill(); } }, false);
  { const times: THREE.BufferGeometry[] = [], signs: THREE.BufferGeometry[] = []; for (const b of BAYS) { const a = b.ew ? (b.side > 0 ? -Math.PI / 2 : Math.PI / 2) : b.side > 0 ? 0 : Math.PI, [X, Z] = fromBay(b, 0, ROAD + 4.75), spin = (g: THREE.BufferGeometry) => g.rotateY(a).translate(X, 0.17, Z); times.push(spin(new THREE.PlaneGeometry(0.82, 1.2).rotateY(-Math.PI / 2).translate(0.66, 1.45, 1.75))); for (const k of [0, Math.PI]) signs.push(spin(new THREE.PlaneGeometry(0.8, 0.8).rotateY(k).translate(-1.35, 2.72, -5.1 + (k ? -0.06 : 0.06)))); }
    faces.push({ m: time, g: mergeGeometries(times) }, { m: stopSign, g: mergeGeometries(signs) }); for (const { m, g } of faces) { const o = new THREE.Mesh(g, seeThrough(new THREE.MeshLambertMaterial({ map: m }))); o.receiveShadow = true; scene.add(o); } }
  scene.add(new THREE.Mesh(mergeGeometries(panes), new THREE.MeshPhongMaterial({ color: 0xa9d6dc, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })));
  /* Temir to'siq: to'lqinsimon tunuka, har 2 metrda ustun, qizil-oq qaytargichlar. pts bo'ylab, side: yo'l qaysi tomonda (1 — o'ngda) */
  const WAVE: [number, number][] = [[0, 0.5], [0.05, 0.55], [0.05, 0.6], [0, 0.65], [0.05, 0.7], [0.05, 0.75], [0, 0.8], [-0.025, 0.8], [0.02, 0.75], [0.02, 0.7], [-0.03, 0.65], [0.02, 0.6], [0.02, 0.55], [-0.025, 0.5], [0, 0.5]];
  const guard = (pts: [number, number][], side: number) => {
    const at = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0], p[1], -(b[1] - a[1]) / L * side, (b[0] - a[0]) / L * side]; }), pos: number[] = [], col: number[] = [], c = new THREE.Color();
    for (let i = 1; i < at.length; i++) { const A = at[i - 1], B = at[i], P = (o: number[], q: [number, number]) => [o[0] + o[2] * q[0], q[1], o[1] + o[3] * q[0]]; for (let k = 1; k < WAVE.length; k++) { c.set(k < 7 ? 0xc9d1d5 : 0x8c979d).multiplyScalar(k === 3 || k === 4 ? 0.86 : 1); const q = side > 0 ? [P(A, WAVE[k - 1]), P(B, WAVE[k - 1]), P(A, WAVE[k]), P(A, WAVE[k]), P(B, WAVE[k - 1]), P(B, WAVE[k])] : [P(A, WAVE[k - 1]), P(A, WAVE[k]), P(B, WAVE[k - 1]), P(A, WAVE[k]), P(B, WAVE[k]), P(B, WAVE[k - 1])]; for (const v of q) { pos.push(...v); col.push(c.r, c.g, c.b); } }
      const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), rot = Math.atan2(dx, dz); wall((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0.12, L / 2 + 0.05, rot, 'rail'); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); st.push({ ...box(1, 1, 1, 0), geo: g });
    let run = 0, n = 0; for (let i = 1; i < at.length; i++) { const A = at[i - 1], B = at[i], L = Math.hypot(B[0] - A[0], B[1] - A[1]), rot = Math.atan2(A[2], A[3]); for (; run < L - 0.01; run += 2, n++) { const t = run / L, x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t, y = height(x, z); place([box(0.09, 0.95, 0.13, 0x87939a, 0, 0.36 + Math.min(0, y) / 2, -0.09), box(0.07, 0.16, 0.06, 0x6f7a80, 0, 0.65, -0.03)], x, 0, z, rot); if (n % 3 === 1) place([box(0.1, 0.075, 0.015, n % 2 ? 0xe8412f : 0xf7f4ea, 0, 0.65, 0.022)], x, 0, z, rot); } run -= L; }
    for (const e of [at[0], at[at.length - 1]]) place([solid(new THREE.CylinderGeometry(0.17, 0.17, 0.36, 12, 1, false), 0xf0b51e, 0, 0.65, -0.02)], e[0], 0, e[1], 0);
  };
  const G = ROAD + 1.4, ew = (z: number, a: number, b: number, side: number) => guard(Array.from({ length: Math.max(1, Math.round((b - a) / 14)) + 1 }, (_, i, l = Math.max(1, Math.round((b - a) / 14))): [number, number] => [a + (b - a) * i / l, z]), side), ns = (x: number, a: number, b: number, side: number) => guard(Array.from({ length: Math.max(1, Math.round((b - a) / 14)) + 1 }, (_, i, l = Math.max(1, Math.round((b - a) / 14))): [number, number] => [x, a + (b - a) * i / l]), side);
  // Ko'prik oldi va tunnel og'zi
  for (const r of ROADS) if (r.ew) { const rx = riverX(r.at); for (const k of [-1, 1]) { ew(r.at + k * G, rx - (r.at || k > 0 ? 32 : 18.4), rx - 16.2, -k); ew(r.at + k * G, rx + 16.2, rx + (r.at ? 26 : 20.2), -k); } }
  for (const k of [-1, 1]) for (const [a, b] of [[12 - END, 40 - END], [END - 40, END - 12]]) { ew(k * G, a, b, -k); ns(k * G, a, b, k); }
  // Aylanma yo'lning tashqi tomoni: bekat, qishloq va dala yo'li og'zi ochiq qoladi, burchaklarda egri to'siq
  const open = (x: number, z: number) => BAYS.some(b => { const [u, w] = inBay(b, x, z); return Math.abs(u) < BAY.half + BAY.taper + 3 && w > 0 && w < ROAD + 8; }) || VILLAGES.some(v => Math.abs(x - v.x) < ROAD + 6 && z > v.a - 6 && z < v.b + 6) || lanes.some(l => Math.abs(x - l.x) < l.half + 9 && Math.abs(z - l.z) < l.half + 9) || CROSSES.some(c => Math.abs(x - c.x) < NODE + 9 && Math.abs(z - c.z) < NODE + 9);
  const fenced: [boolean, number, number, number][] = [];
  for (const r of ROADS) { if (!r.at) continue; const out = Math.sign(r.at), o = r.at + out * G; let from = NaN; for (let v = r.a; v <= r.b + 0.1; v += 2) { const [x, z] = r.ew ? [v, o] : [o, v], shut = v > r.b - 1 || open(x, z) || (r.ew && Math.abs(v - riverX(r.at)) < 36); if (!shut && isNaN(from)) from = v; if (shut && !isNaN(from)) { if (v - 2 - from > 18) { fenced.push([r.ew, o, from, v - 2]); if (r.ew) ew(o, from, v - 2, -out); else ns(o, from, v - 2, out); } from = NaN; } } }
  for (const c of CROSSES) if (+c.e + +c.w + +c.n + +c.s === 2) { const sx = c.e ? 1 : -1, sz = c.s ? 1 : -1, cx = c.x + sx * NODE, cz = c.z + sz * NODE, R = TURN + ROAD + G, q = Math.atan2(-sz, -sx), p = Array.from({ length: 13 }, (_, i): [number, number] => { const t = q - Math.PI / 4 + Math.PI / 2 * i / 12; return [cx + Math.cos(t) * R, cz + Math.sin(t) * R]; }); guard(p, 1); }
  const post0 = seeThrough(gritty(new THREE.MeshLambertMaterial({ vertexColors: true }), 'house')); for (const [list, m] of [[st, post0], [kerb, null]] as [Part[], THREE.Material | null][]) for (const q of list) { q.geo.computeBoundingSphere(); const c = q.geo.boundingSphere!.center; still.put(q.geo, m ?? q.mat, c.x, c.z); }
  scene.add(new THREE.Mesh(mergeGeometries(glow.map(q => q.geo)), seeThrough(new THREE.MeshBasicMaterial({ vertexColors: true })))); solar.map = tex(512, 512, c => { const g = c.createLinearGradient(0, 0, 512, 512); g.addColorStop(0, '#1b3f86'); g.addColorStop(1, '#0c1f4c'); c.fillStyle = g; c.fillRect(0, 0, 512, 512); const n = 4, w = 512 / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { c.fillStyle = (x + y) % 2 ? '#ffffff0a' : '#0000000f'; c.fillRect(x * w, y * w, w, w); } c.strokeStyle = '#c9d6e4'; c.lineWidth = 5; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * w, 0); c.lineTo(i * w, 512); c.moveTo(0, i * w); c.lineTo(512, i * w); c.stroke(); } c.strokeStyle = '#8fa6c480'; c.lineWidth = 1.6; for (let i = 0; i < n * 8; i++) { c.beginPath(); c.moveTo(0, i * w / 8); c.lineTo(512, i * w / 8); c.stroke(); } });
  { const o = new THREE.Mesh(mergeGeometries(cells), solar); o.receiveShadow = true; scene.add(o); }
  /* Tunda har bir chiroq ostida yorug' doira */
  const halo = document.createElement('canvas'); halo.width = halo.height = 128; { const c = halo.getContext('2d')!, g = c.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, '#ffe3a0'); g.addColorStop(0.45, '#ffcf7a66'); g.addColorStop(1, '#ffcf7a00'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
  pools.map = new THREE.CanvasTexture(halo); const spots = lampAt.map(([x, z]) => new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2).translate(x, 0.21, z)), po = new THREE.Mesh(mergeGeometries(spots), pools); po.renderOrder = 4; scene.add(po); wetable.push(mMain, mPlain);

  /* ---------- Yo'l belgilari ---------- */
  const soft = new Soft(scene, height), face = (draw: (c: C2) => void, w = 128, h = 128): Face => soft.face(draw, w, h);
  const T: Record<string, [Face, 'oct' | 'dia' | 'tri' | 'circle' | 'rect', number, number]> = {
    stop: [face(c => { c.fillStyle = '#cf2a22'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#fff'; c.font = '700 40px Rubik,sans-serif'; c.textAlign = 'center'; c.fillText('STOP', 64, 78); c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; c.lineTo(64 + 58 * Math.cos(a), 64 + 58 * Math.sin(a)); } c.stroke(); }), 'oct', 0.86, 0.86],
    main: [face(c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#f5b91e'; c.save(); c.translate(64, 64); c.rotate(Math.PI / 4); c.fillRect(-30, -30, 60, 60); c.restore(); }), 'dia', 0.94, 0.94],
    walk: [face(c => { c.fillStyle = '#1c62b3'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(64, 14); c.lineTo(114, 108); c.lineTo(14, 108); c.fill(); c.strokeStyle = c.fillStyle = '#1a1d20'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(66, 44, 7, 0, 7); c.fill(); for (const p of [[64, 54, 60, 76], [60, 76, 48, 98], [60, 76, 76, 98], [64, 58, 80, 70], [64, 58, 48, 70]]) { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.stroke(); } }), 'rect', 0.8, 0.8],
    speed: [face(c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#cf2a22'; c.lineWidth = 15; c.beginPath(); c.arc(64, 64, 54, 0, 7); c.stroke(); c.fillStyle = '#1a1d20'; c.font = '700 56px Rubik,sans-serif'; c.textAlign = 'center'; c.fillText('50', 64, 84); }), 'circle', 0.84, 0.84],
    farm: [face(c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#cf2a22'; c.lineWidth = 12; c.lineJoin = 'round'; c.beginPath(); c.moveTo(64, 14); c.lineTo(120, 112); c.lineTo(8, 112); c.closePath(); c.stroke(); c.fillStyle = '#1a1d20'; c.beginPath(); c.arc(52, 88, 13, 0, 7); c.arc(84, 92, 8, 0, 7); c.fill(); c.fillRect(48, 68, 42, 15); c.fillRect(42, 50, 24, 24); }), 'tri', 0.95, 0.95],
    name0: [face(c => { c.fillStyle = '#f7f6f0'; c.fillRect(0, 0, 384, 96); c.strokeStyle = '#1a1d20'; c.lineWidth = 6; c.strokeRect(6, 6, 372, 84); c.fillStyle = '#1a1d20'; c.font = '700 50px Rubik,sans-serif'; c.textAlign = 'center'; c.fillText('Toza qishloq', 192, 66); }, 384, 96), 'rect', 2.6, 0.65],
  };
  VILLAGES.forEach((v, i) => { if (i) T[`name${i}`] = [face(c => { c.fillStyle = '#f7f6f0'; c.fillRect(0, 0, 384, 96); c.strokeStyle = '#1a1d20'; c.lineWidth = 6; c.strokeRect(6, 6, 372, 84); c.fillStyle = '#1a1d20'; c.font = '700 50px Rubik,sans-serif'; c.textAlign = 'center'; c.fillText(v.name, 192, 66, 350); }, 384, 96), 'rect', 2.6, 0.65]; });
  const guide = (rows: [number, string][]) => face(c => { c.fillStyle = '#1c62b3'; c.fillRect(0, 0, 320, 72 * rows.length + 16); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(6, 6, 308, 72 * rows.length + 4); rows.forEach(([a, t], i) => { const y = 44 + i * 72; c.save(); c.translate(48, y); c.rotate(a); c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 22); c.lineTo(0, -8); c.stroke(); c.beginPath(); c.moveTo(0, -26); c.lineTo(17, -2); c.lineTo(-17, -2); c.fill(); c.restore(); c.fillStyle = '#fff'; c.font = '700 40px Rubik,sans-serif'; c.fillText(t, 92, y + 14); }); }, 320, 72 * rows.length + 16);
  /** a — belgi yuzi qaragan burchak: 0 — janubga */
  const sign = (k: keyof typeof T, x: number, z: number, a: number, y = 2.35) => soft.sign(T[k][0], T[k][1], T[k][2], T[k][3], x, z, a, y);
  const S = 0, N = Math.PI, E = Math.PI / 2, W = -Math.PI / 2, P = Math.PI / 2;
  /* Har bir belgi: harakat tomonning o'ng chetida, shag'al yelkadan tashqarida. Kichigi yo'l chetidan 2.9 metr, keng taxtalarning ichki cheti 3 metr narida */
  const A = 6.9 + WIDER, Z0 = NODE + 5.6; sign('stop', A, Z0, S); sign('stop', -A, -Z0, N); sign('main', -Z0 - 1.4, A, W); sign('main', Z0 + 1.4, -A, E);
  for (const { x, a, b } of VILLAGES) { const m = (a + b) / 2; sign('walk', x + 7.5 + WIDER, m + 2.4, S); sign('walk', x - 7.5 - WIDER, m - 2.4, N); }
  // Qishloq nomi va tezlik chegarasi: [qishloq, x, z, qaragan tomoni]
  for (const [i, x, z, a] of [[0, 8.5 + WIDER, -53.5, S], [0, -8.5 - WIDER, -126, N], [1, 8.5 + WIDER, 121, S], [1, -10.4 - WIDER, 45.6, N], [2, WEST + 8.5 + WIDER, -33, S], [2, WEST - 8.5 - WIDER, -138, N], [3, EAST + 8.5 + WIDER, 107, S], [3, EAST - 8.5 - WIDER, 13.6, N]] as [number, number, number, number][]) sign(`name${i}`, x, z, a, 1.9);
  for (const [x, z, a] of [[A, -50.5, S], [-A, -138.5, N], [A, 126.5, S], [-A, 18.6, N], [WEST + A, -26, S], [WEST - A, -164, N], [EAST + A, 114, S], [EAST - A, -14, N]]) sign('speed', x, z, a);
  sign('farm', -106, A, W); sign('farm', -78, -A, E); sign('farm', 78, -A, E); sign('farm', 44, A, W);
  const far = (rows: [number, string][], x: number, z: number, a: number) => soft.sign(guide(rows), 'rect', 2.5, 0.12 + 0.56 * rows.length, x, z, a, 1.75 + rows.length * 0.12);
  far([[-P, 'Garaj'], [P, 'Bozor'], [0, 'Qishloq']], 8.4 + WIDER, 58, S); far([[P, 'Garaj'], [-P, 'Bozor']], -8.4 - WIDER, -38.5, N); far([[0, 'Tomorqa'], [P, 'Garaj']], 71, -8.3 - WIDER, E); far([[0, 'Bozor'], [-P, 'Garaj']], -40, 8.9 + WIDER, W); far([[P, 'Tomorqa']], -123, 8.9 + WIDER, W); far([[0, 'Tomorqa']], -69, -8.3 - WIDER, E);
  far([[P, 'Janubiy baza']], 8.4 + WIDER, 134, S); far([[-P, 'Janubiy baza']], -8.5 - WIDER, 98.5, N); far([[P, 'Bosh garaj'], [0, 'Janubiy yo\'l']], WEST + 8.4 + WIDER, 25, S); far([[-P, 'Quyosh stansiyasi']], EAST + 8.4 + WIDER, -44, S); far([[-P, 'Daryo ko\'prigi']], EAST + 8.4 + WIDER, 150, S);
  /* Dala boshida ustuncha qo'yilmaydi: traktor yo'lga chiqib burilib oladi */ const NEAR = (x: number, z: number) => FIELDS.some(f => x > f.x - 14 && x < f.x + f.w + 14 && z > f.z - 14 && z < f.z + f.h + 14);
  // Yo'l cheti ustunchalari
  for (const r of ROADS) for (let v = Math.max(r.a, -END) + 14; v < r.b - 12; v += 14) for (const s of [-1, 1]) {
    const x = r.ew ? v : r.at + s * (ROAD + 1.75), z = r.ew ? r.at + s * (ROAD + 1.75) : v; if (BAYS.some(b => { const [u, w] = inBay(b, x, z); return Math.abs(u) < BAY.half + BAY.taper + 2 && w > 0 && w < ROAD + 8; }) || onStop(x, z, 1)) continue; if (Math.abs(v) > END - 40 || CROSSES.some(c => Math.abs(x - c.x) < NODE + 14 && Math.abs(z - c.z) < NODE + 14) || (r.ew && Math.abs(v - riverX(r.at)) < 34) || (!r.ew && VILLAGES.some(q => q.x === r.at && v > q.a - 4 && v < q.b + 4))) continue;
    if (lanes.some(l => Math.abs(x - l.x) < l.half + 6 && Math.abs(z - l.z) < l.half + 6) || NEAR(x, z) || fenced.some(([e, o, a, b]) => e === r.ew && Math.abs((e ? z : x) - o) < 1 && (e ? x : z) > a - 3 && (e ? x : z) < b + 3)) continue; soft.stake(x, z, r.ew);
  }
  soft.done(); return soft;
}

/** Belgi yuzi: umumiy rasmdagi joyi [chap, past, eni, bo'yi], 0…1 */
type Face = [number, number, number, number];
/** Yiqiladigan belgilar: traktor urilsa ag'dariladi, birozdan keyin o'zi turadi */
export class Soft {
  private items: { o: THREE.Object3D | null; i: number; x: number; y: number; z: number; r: number; a: number; fall: number; ax: THREE.Vector3; t: number }[] = [];
  private stakes!: THREE.InstancedMesh; private parts: { x: number; z: number; ew: boolean }[] = []; 
  /* Hamma belgining yuzi, ustuni va orqasi bitta rasmda: har belgi bitta chaqiruvda chiziladi */
  private sheet = document.createElement('canvas'); private pen: C2; private mat: THREE.MeshLambertMaterial; private col = [0, 0, 0].map((_, i) => ({ x: 8 + i * 680, y: 400 })); private row = 8;
  private static SIDE = 2048;
  constructor(private scene: THREE.Scene, private height: (x: number, z: number) => number) {
    const S = Soft.SIDE; this.sheet.width = this.sheet.height = S; this.pen = this.sheet.getContext('2d')!; this.pen.fillStyle = '#9aa4aa'; this.pen.fillRect(S - 40, S - 40, 40, 40); this.pen.fillStyle = '#8d979d'; this.pen.fillRect(S - 80, S - 40, 40, 40);
    const t = new THREE.CanvasTexture(this.sheet); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANI; this.mat = new THREE.MeshLambertMaterial({ map: t });
  }
  face(draw: (c: C2) => void, w: number, h: number): Face {
    const S = Soft.SIDE, k = w === 128 ? 2.9 : 666 / w, W = Math.round(w * k), H = Math.round(h * k), c = this.pen; let x = this.row, y = 8;
    if (w === 128) this.row += W + 12; else { const q = this.col.reduce((a, b) => (b.y < a.y ? b : a)); x = q.x; y = q.y; q.y += H + 12; } if (x + W > S || y + H > S - 40) throw new Error('belgi sigmadi');
    c.save(); c.beginPath(); c.rect(x - 3, y - 3, W + 6, H + 6); c.clip(); c.translate(x, y); c.scale(k, k); draw(c); c.restore(); return [x / S, 1 - (y + H) / S, W / S, H / S];
  }
  sign(at: Face, kind: 'oct' | 'dia' | 'tri' | 'circle' | 'rect', w: number, h: number, x: number, z: number, a: number, y: number) {
    const wide = w > 2, H = y + (wide ? h * 0.4 : 0.25), posts = wide ? [-w * 0.36, w * 0.36] : [0];
    const dot = (q: THREE.BufferGeometry, px: number) => { const u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 1 - px / Soft.SIDE, 20 / Soft.SIDE); return q; }, pole = dot(mergeGeometries(posts.map(p => new THREE.CylinderGeometry(0.045, 0.045, H, 7).translate(p, H / 2, 0))), 20);
    const s: THREE.BufferGeometry = kind === 'oct' ? new THREE.CircleGeometry(w / 2, 8, Math.PI / 8) : kind === 'dia' ? new THREE.CircleGeometry(w / 2, 4) : kind === 'circle' ? new THREE.CircleGeometry(w / 2, 24) : new THREE.PlaneGeometry(w, h);
    if (kind === 'tri') { s.setAttribute('position', new THREE.Float32BufferAttribute([0, h * 0.5, 0, -w * 0.5, -h * 0.42, 0, w * 0.5, -h * 0.42, 0], 3)); s.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute([0.5, 0.96, 0, 0.06, 1, 0.06], 2)); s.setIndex([0, 1, 2]); }
    const rear = dot(s.clone(), 60), n = rear.attributes.normal, ix = rear.index!; for (let i = 0; i < n.count; i++) n.setZ(i, -1); for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } const u = s.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, at[0] + u.getX(i) * at[2], at[1] + u.getY(i) * at[3]);
    const g = new THREE.Mesh(mergeGeometries([pole, s.translate(0, y, 0.06), rear.translate(0, y, 0.045)]), this.mat);
    g.castShadow = true; g.position.set(x, this.height(x, z), z); g.rotation.y = a; this.scene.add(g); this.items.push({ o: g, i: -1, x, y: g.position.y, z, r: wide ? w / 2 : 0.2, a, fall: 0, ax: new THREE.Vector3(1, 0, 0), t: 0 });
  }
  stake(x: number, z: number, ew: boolean) { this.parts.push({ x, z, ew }); }
  done() {
    const p = [box(0.13, 0.95, 0.09, 0xf4f4ee, 0, 0.47, 0), box(0.135, 0.16, 0.095, 0x1d2023, 0, 0.76, 0), box(0.07, 0.11, 0.105, 0xe8412f, 0, 0.76, 0)], g = mergeGeometries(p.map(q => q.geo)); this.stakes = new THREE.InstancedMesh(g, p[0].mat, this.parts.length); this.stakes.castShadow = true; this.stakes.frustumCulled = false; this.scene.add(this.stakes);
    this.parts.forEach((q, i) => { const e = { o: null, i, x: q.x, y: this.height(q.x, q.z), z: q.z, r: 0.12, a: q.ew ? Math.PI / 2 : 0, fall: 0, ax: new THREE.Vector3(1, 0, 0), t: 0 }; this.items.push(e); this.apply(e); });
  }
  private turn = 0;
  private apply(e: Soft['items'][number]) {
    const q = new THREE.Quaternion().setFromAxisAngle(e.ax, e.fall * 1.5).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), e.a));
    if (e.o) e.o.quaternion.copy(q); else { this.stakes.setMatrixAt(e.i, new THREE.Matrix4().compose(new THREE.Vector3(e.x, e.y, e.z), q, new THREE.Vector3(1, 1, 1))); this.stakes.instanceMatrix.needsUpdate = true; }
  }
  /** hits — traktor va arava doiralari; true — biror narsa yiqildi */
  step(dt: number, hits: { x: number; z: number; r: number }[], v: number): boolean {
    let bang = false; const L = this.items.length; for (let i = 0; i < 6; i++) { const e = this.items[this.turn = (this.turn + 1) % L]; if (e.o) e.o.visible = Math.abs(e.x - hits[0].x) < 170 && Math.abs(e.z - hits[0].z) < 170; }   // uzoqdagi belgilar chizilmaydi
    for (const e of this.items) {
      if (!e.t && Math.abs(v) > 0.3 && Math.abs(e.x - hits[0].x) < 14 && Math.abs(e.z - hits[0].z) < 14) for (const h of hits) { const dx = e.x - h.x, dz = e.z - h.z, d = Math.hypot(dx, dz); if (d < h.r + e.r) { e.t = 14; e.ax.set(dz / (d || 1), 0, -dx / (d || 1)); bang = true; break; } }
      if (e.t) { e.t = Math.max(0, e.t - dt); const to = e.t > 1 ? 1 : 0; const f = e.fall + (to ? dt * (2 + e.fall * 6) : -dt * 1.4); const n = Math.max(0, Math.min(1, f)); if (!to && n > 0) e.t = Math.max(e.t, 0.01); if (n !== e.fall) { e.fall = n; this.apply(e); } }
    }
    return bang;
  }
}
