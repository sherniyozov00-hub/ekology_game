// Ko'chalar: asfalt, chorraha, yo'laklar, belgilar, chiroqlar, simlar, to'siqlar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { POLES_EW, POLES_NS, riverX } from './config';
import { CROSSES, EAST, END, LANES, NODE, ROAD, ROADS, TURN, VILLAGES, WALK, WEST, type Cross } from './map';
import { box, group, solid, type Model, type Part } from './models';

const rng = (s: number) => { let a = s * 997 + 3; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
type C2 = CanvasRenderingContext2D;
function tex(w: number, h: number, draw: (c: C2) => void, repeat = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!); const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const grain = (c: C2, w: number, h: number, n: number, seed: number, lo: number, hi: number, size = 2.4) => { const r = rng(seed); for (let i = 0; i < n; i++) { const v = lo + r() * (hi - lo); c.fillStyle = `rgba(${v},${v},${v + 4},.55)`; c.fillRect(r() * w, r() * h, 0.8 + r() * size, 0.8 + r() * size); } };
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

/** Tungi chiroq doiralari va yomg'irda qorayadigan asfalt: weather.ts boshqaradi */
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
export function buildStreets(scene: THREE.Scene, wall: (x: number, z: number, w: number, d: number) => void, post: (x: number, z: number, r: number) => void, height: (x: number, z: number) => number) {
  const lanes = LANES;
  /* ---------- Asfalt ---------- */
  const tone = (c: C2, w: number, h: number) => { c.fillStyle = '#54595e'; c.fillRect(0, 0, w, h); grain(c, w, h, 5200, 2, 64, 122); };
  const main = tex(256, 512, c => {
    tone(c, 256, 512);
    for (const x of [38, 92, 164, 218]) { const g = c.createLinearGradient(x - 17, 0, x + 17, 0); g.addColorStop(0, '#2b2f3300'); g.addColorStop(0.5, '#2b2f3352'); g.addColorStop(1, '#2b2f3300'); c.fillStyle = g; c.fillRect(x - 17, 0, 34, 512); } // g'ildirak izi
    const r = rng(8); c.strokeStyle = '#34383c'; for (let i = 0; i < 4; i++) { c.lineWidth = 1.4; c.beginPath(); let x = r() * 256, y = r() * 440; c.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (r() - 0.5) * 26; y += 5 + r() * 10; c.lineTo(x, y); } c.stroke(); }
    c.fillStyle = '#4a4f54'; c.fillRect(150, 330, 58, 86); c.strokeStyle = '#3b3f43'; c.lineWidth = 2; c.strokeRect(150, 330, 58, 86);
    c.fillStyle = '#eceae0'; c.fillRect(10, 0, 5, 512); c.fillRect(241, 0, 5, 512); for (const y of [40, 296]) c.fillRect(125, y, 6, 150);
    c.globalCompositeOperation = 'source-atop'; grain(c, 256, 512, 1500, 4, 84, 140, 2);
  });
  const asphalt = tex(256, 256, c => { tone(c, 256, 256); grain(c, 256, 256, 2400, 5, 60, 118); }), mMain = new THREE.MeshLambertMaterial({ map: main, ...OFF(3) }), mPlain = new THREE.MeshLambertMaterial({ map: asphalt, ...OFF(3) });
  // Shag'al yelka: cheti o'tga asta singib ketadi
  const edge = tex(128, 256, c => { const r = rng(6); for (let y = 0; y < 256; y += 2) { const w = 88 + Math.sin(y / 256 * 6.283 * 3) * 9 + r() * 22; for (let x = 0; x < w; x += 2) { const a = Math.min(1, (w - x) / 34); if (r() > a * 1.25) continue; const v = 150 + r() * 62; c.fillStyle = `rgba(${v + 12},${v - 2},${v - 34},${0.55 + a * 0.45})`; c.fillRect(127 - x, y, 2.6, 2.6); } } });
  const mEdge = new THREE.MeshLambertMaterial({ map: edge, transparent: true, depthWrite: false, ...OFF(2) });
  const roads: THREE.BufferGeometry[] = [], sides: THREE.BufferGeometry[] = [];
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
    const rim = (p: [number, number][], ox = 0, oz = 0) => { const m = p[p.length >> 1], o = p[(p.length >> 1) - 1], out = (m[1] - o[1]) * (m[0] - ox) - (m[0] - o[0]) * (m[1] - oz) > 0, Q = out ? p : [...p].reverse(); lines.push(move(ribbon(Q, -0.45, -0.3, 0.078, 1), c)); arcs.push(move(ribbon(Q, -0.1, 1.9, 0.055, 8), c)); };
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) if ((sx > 0 ? c.e : c.w) && (sz > 0 ? c.s : c.n)) rim(bend(sx * NODE, sz * NODE, TURN, Math.atan2(-sz, -sx)));
    const arms = +c.e + +c.w + +c.n + +c.s; // tarmoq yo'q tomonning cheti
    if (arms === 2) { const sx = c.e ? 1 : -1, sz = c.s ? 1 : -1; rim(bend(sx * NODE, sz * NODE, TURN + ROAD * 2, Math.atan2(-sz, -sx)), sx * NODE, sz * NODE); }
    if (arms === 3) { const e = !c.e ? 1 : !c.w ? -1 : 0, n = !c.s ? 1 : !c.n ? -1 : 0; rim(e ? [[e * ROAD, -NODE], [e * ROAD, 0], [e * ROAD, NODE]] : [[-NODE, n * ROAD], [0, n * ROAD], [NODE, n * ROAD]]); }
  }
  put(scene, nodes, mPlain, 2); put(scene, arcs, mEdge, 1);
  const white = new THREE.MeshLambertMaterial({ color: 0xeceae0, ...OFF(5) });
  /* Zebra, to'xtash chizig'i, yo'nalish o'qlari */
  const zebra = tex(256, 96, c => { c.fillStyle = '#efede4'; for (let i = 0; i < 9; i++) c.fillRect(8 + i * 27.6, 4, 17, 88); c.globalCompositeOperation = 'destination-out'; const r = rng(12); for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.6})`; c.fillRect(r() * 256, r() * 96, 1 + r() * 3, 1 + r() * 3); } }, false);
  const arrows = tex(256, 256, c => { c.strokeStyle = c.fillStyle = '#efede4'; c.lineWidth = 17; c.beginPath(); c.moveTo(128, 246); c.lineTo(128, 66); c.stroke(); c.beginPath(); c.moveTo(128, 6); c.lineTo(162, 76); c.lineTo(94, 76); c.fill(); for (const k of [-1, 1]) { c.beginPath(); c.moveTo(128, 190); c.quadraticCurveTo(128, 138, 128 + k * 58, 134); c.stroke(); c.beginPath(); c.moveTo(128 + k * 112, 134); c.lineTo(128 + k * 54, 104); c.lineTo(128 + k * 54, 164); c.fill(); } }, false);
  const mz = new THREE.MeshLambertMaterial({ map: zebra, transparent: true, depthWrite: false, ...OFF(5) }), ma = new THREE.MeshLambertMaterial({ map: arrows, transparent: true, depthWrite: false, ...OFF(5) }), zs: THREE.BufferGeometry[] = [], as: THREE.BufferGeometry[] = [];
  for (const c of CROSSES) { const arms = [c.s, c.e, c.n, c.w], n = arms.filter(Boolean).length; if (n > 2) for (let i = 0; i < 4; i++) if (arms[i]) { const r = i * Math.PI / 2, at = (g: THREE.BufferGeometry) => move(g.rotateY(r), c); zs.push(at(flat(7.4, 2.9, 0, 0.08, 12.4))); lines.push(at(flat(3.5, 0.42, 1.95, 0.08, 14.9))); if (n === 4) as.push(at(flat(1.7, 4.2, 1.95, 0.08, 20))); } }
  for (const v of VILLAGES) zs.push(flat(7.4, 2.9, v.x, 0.08, (v.a + v.b) / 2)); put(scene, zs, mz, 3); put(scene, as, ma, 3); put(scene, lines, white, 3);

  /* ---------- Tuproq yo'llarning asfaltga tutashuvi ---------- */
  const gravel = tex(256, 256, c => { c.fillStyle = '#bda274'; c.fillRect(0, 0, 256, 256); const r = rng(14); for (let i = 0; i < 2600; i++) { const v = r(); c.fillStyle = v < 0.4 ? '#a88d5f' : v < 0.8 ? '#cdb58a' : '#8f7850'; c.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3); } }), mg = new THREE.MeshLambertMaterial({ map: gravel, ...OFF(3) }), ap: THREE.BufferGeometry[] = [];
  for (const l of lanes) { const h = l.half, R = 3.4, p = new THREE.Shape(); p.moveTo(-h - R, 0); p.lineTo(h + R, 0); p.absarc(h + R, R, R, -Math.PI / 2, -Math.PI, true); p.lineTo(-h, R); p.absarc(-h - R, R, R, 0, -Math.PI / 2, true); const g = new THREE.ShapeGeometry(p, 10).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 6, u.getY(i) / 6); if (l.dir === 's') g.rotateY(Math.PI); if (l.dir === 'w') g.rotateY(Math.PI / 2); if (l.dir === 'e') g.rotateY(-Math.PI / 2); ap.push(g.translate(l.x, 0.064, l.z)); }
  if (ap.length) put(scene, ap, mg, 1);

  /* ---------- Qishloq yo'lagi: bordyur va plitka ---------- */
  const tiles = tex(128, 128, c => { c.fillStyle = '#b9b2a4'; c.fillRect(0, 0, 128, 128); const r = rng(16); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 178 + r() * 30; c.fillStyle = `rgb(${v + 6},${v},${v - 12})`; c.fillRect(x * 32 + 1.5 + (y % 2) * 16 - 16, y * 32 + 1.5, 29, 29); if (x === 3 && y % 2) c.fillRect(-14.5 + 128, y * 32 + 1.5, 29, 29); } grain(c, 128, 128, 700, 17, 130, 210, 1.6); });
  const walk: THREE.BufferGeometry[] = [], kerb: Part[] = [];
  for (const { x: X, a, b } of VILLAGES) for (const k of [-1, 1]) { const g = flat(WALK[1] - WALK[0], b - a, X + k * (WALK[0] + WALK[1]) / 2, 0.17, (a + b) / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), u.getY(i) * (b - a) / 2); walk.push(g); for (const [x, w] of [[WALK[0] - 0.1, 0.22], [WALK[1] + 0.06, 0.14]]) kerb.push(box(w, 0.22, b - a, 0xd6d1c6, X + k * x, 0.08, (a + b) / 2)); for (const z of [a, b]) kerb.push(box(WALK[1] - WALK[0], 0.2, 0.16, 0xd6d1c6, X + k * (WALK[0] + WALK[1]) / 2, 0.08, z)); }
  put(scene, walk, new THREE.MeshLambertMaterial({ map: tiles }));

  /* ---------- Simyog'och simlari ---------- */
  const wires: number[] = [], sag = (a: THREE.Vector3, b: THREE.Vector3) => { const n = 9, d = a.distanceTo(b) * 0.028; let p = a.clone(); for (let i = 1; i <= n; i++) { const t = i / n, q = a.clone().lerp(b, t); q.y -= Math.sin(t * Math.PI) * d; wires.push(p.x, p.y, p.z, q.x, q.y, q.z); p = q; } };
  const run = (list: number[], ew: boolean) => { for (let i = 1; i < list.length; i++) { const a = list[i - 1], b = list[i]; if (b - a > 70) continue; for (const o of [-0.75, 0, 0.75]) { const P = (v: number) => (ew ? new THREE.Vector3(v, height(v, 7.5) + 8, 7.5 + o) : new THREE.Vector3(-7.5 + o, height(-7.5, v) + 8, v)); sag(P(a), P(b)); } } };
  run(POLES_EW, true); run(POLES_NS, false);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x23272a })));

  /* ---------- Chiroqlar, o'rindiq, bekat, to'siqlar ---------- */
  const lampAt: [number, number][] = [], st: Part[] = [], glow: Part[] = [], cyl = (r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0) => solid(new THREE.CylinderGeometry(r, r, h, 9).rotateX(rx).rotateZ(rz), c, x, y, z);
  const lamp = (x: number, z: number, dx: number, dz: number) => { const y = height(x, z); st.push(cyl(0.16, 0.5, 0x3a434a, x, y + 0.25, z), cyl(0.075, 6.4, 0x59646c, x, y + 3.4, z)); const a = box(Math.abs(dx) * 1.9 + 0.09, 0.09, Math.abs(dz) * 1.9 + 0.09, 0x59646c); a.geo.translate(x + dx * 0.9, y + 6.6, z + dz * 0.9); st.push(a, box(0.3 + Math.abs(dx) * 0.5, 0.13, 0.3 + Math.abs(dz) * 0.5, 0x3a434a, x + dx * 1.9, y + 6.58, z + dz * 1.9)); lampAt.push([x + dx * 1.9, z + dz * 1.9]); glow.push(box(0.2 + Math.abs(dx) * 0.4, 0.04, 0.2 + Math.abs(dz) * 0.4, 0xfff6cf, x + dx * 1.9, y + 6.5, z + dz * 1.9)); post(x, z, 0.14); };
  for (const v of VILLAGES) for (let z = v.a + 6; z < v.b; z += 21) lamp(v.x + 7.35, z, -1, 0); for (const [x, z] of [[11.2, 11.2], [-11.2, -11.2]]) lamp(x, z, -Math.sign(x) * 0.72, -Math.sign(z) * 0.72);
  for (const [x, z] of [[7.6, -72], [7.6, 71], [-7.7, -101]]) { const y = height(x, z), k = Math.sign(x); st.push(box(0.5, 0.07, 1.9, 0xb98650, x, y + 0.5, z), box(0.07, 0.5, 1.9, 0xb98650, x + k * 0.27, y + 0.82, z)); for (const q of [-0.75, 0.75]) st.push(box(0.46, 0.48, 0.08, 0x3a434a, x, y + 0.25, z + q)); wall(x, z, 0.3, 0.95); }
  { const x = -9.6, z = 49, y = height(x, z); for (const q of [-2.3, 2.3]) for (const w of [-0.9, 0.9]) st.push(box(0.1, 2.5, 0.1, 0x3a434a, x + w, y + 1.25, z + q)); st.push(box(2.6, 0.12, 5.4, 0x1f7f86, x + 0.1, y + 2.56, z), box(0.05, 1.7, 4.6, 0x9cc7cf, x - 0.9, y + 1.35, z), box(0.5, 0.07, 3.6, 0xb98650, x - 0.5, y + 0.52, z), box(0.4, 0.5, 0.1, 0x3a434a, x - 0.5, y + 0.25, z - 1.5), box(0.4, 0.5, 0.1, 0x3a434a, x - 0.5, y + 0.25, z + 1.5)); wall(x - 0.4, z, 0.8, 2.5); }
  const rail = (a: number, b: number, z: number, side: number) => { st.push(box(b - a, 0.3, 0.05, 0xc4ccd0, (a + b) / 2, 0.68, z), box(b - a, 0.05, 0.09, 0x9aa5ab, (a + b) / 2, 0.68, z)); for (let x = a + 0.5; x < b; x += 2) st.push(box(0.1, 0.85, 0.12, 0x8a959c, x, 0.4, z + side * 0.09)); for (let x = a + 1.5; x < b; x += 6) st.push(box(0.12, 0.08, 0.02, 0xe8412f, x, 0.68, z - side * 0.06)); wall((a + b) / 2, z, (b - a) / 2, 0.1); };
  for (const r of ROADS) if (r.ew) { const rx = riverX(r.at); for (const k of [-1, 1]) { rail(rx - 32, rx - 16.2, r.at + k * 5.4, k); rail(rx + 16.2, rx + 26, r.at + k * 5.4, k); } }
  for (const k of [-1, 1]) for (const q of [-1, 1]) { const e = [END - 36, END - 12].map(v => v * q).sort((m, n) => m - n); rail(e[0], e[1], k * 5.4, k); }
  const railZ = (a: number, b: number, x: number) => { st.push(box(0.05, 0.3, b - a, 0xc4ccd0, x, 0.68, (a + b) / 2)); for (let z = a + 0.5; z < b; z += 2) st.push(box(0.12, 0.85, 0.1, 0x8a959c, x + Math.sign(x) * 0.09, 0.4, z)); wall(x, (a + b) / 2, 0.1, (b - a) / 2); };
  for (const k of [-1, 1]) for (const [a, b] of [[12 - END, 36 - END], [END - 36, END - 12]].map(e => [Math.min(...e), Math.max(...e)])) railZ(a, b, k * 5.4);
  const merge = (p: Part[]): Model => [{ geo: mergeGeometries(p.map(q => q.geo)), mat: p[0].mat, name: 'plain' }]; scene.add(group(merge([...st, ...kerb])));
  scene.add(new THREE.Mesh(merge(glow)[0].geo, new THREE.MeshBasicMaterial({ vertexColors: true })));
  /* Tunda har bir chiroq ostida yorug' doira */
  const halo = document.createElement('canvas'); halo.width = halo.height = 128; { const c = halo.getContext('2d')!, g = c.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, '#ffe3a0'); g.addColorStop(0.45, '#ffcf7a66'); g.addColorStop(1, '#ffcf7a00'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
  pools.map = new THREE.CanvasTexture(halo); const spots = lampAt.map(([x, z]) => new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2).translate(x, 0.21, z)), po = new THREE.Mesh(mergeGeometries(spots), pools); po.renderOrder = 4; scene.add(po); wetable.push(mMain, mPlain);

  /* ---------- Yo'l belgilari ---------- */
  const soft = new Soft(scene, height), face = (draw: (c: C2) => void, w = 128, h = 128) => tex(w, h, draw, false);
  const T: Record<string, [THREE.Texture, 'oct' | 'dia' | 'tri' | 'circle' | 'rect', number, number]> = {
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
  sign('stop', 6.1, 15.6, S); sign('stop', -6.1, -15.6, N); sign('main', -16, 6.1, W); sign('main', 16, -6.1, E);
  VILLAGES.forEach(({ x, a, b }, i) => { const m = (a + b) / 2, k = `name${i}`; sign('walk', x + 7.25, m + 2.4, S); sign('walk', x - 7.25, m - 2.4, N); sign(k, x + 7.4, b + 7, S, 1.9); sign(k, x - 7.4, a - 7, N, 1.9); sign('speed', x + 6.2, b + 14, S); sign('speed', x - 6.2, a - 14, N); });
  sign('farm', -112, 6.1, W); sign('farm', -74, -6.1, E); sign('farm', 74, -6.1, E); sign('farm', 44, 6.1, W);
  const far = (rows: [number, string][], x: number, z: number, a: number) => soft.sign(guide(rows), 'rect', 2.5, 0.12 + 0.56 * rows.length, x, z, a, 1.75 + rows.length * 0.12);
  far([[-P, 'Garaj'], [P, 'Bozor'], [0, 'Qishloq']], 6.7, 33, S); far([[P, 'Garaj'], [-P, 'Bozor']], -9.3, -41.5, N); far([[0, 'Tomorqa'], [P, 'Garaj']], 36, -6.7, E); far([[0, 'Bozor'], [-P, 'Garaj']], -40, 6.7, W); far([[P, 'Tomorqa']], -112, 9.2, W); far([[0, 'Tomorqa']], -76.5, 7.2, E);
  far([[P, 'Janubiy baza']], 6.9, 128, S); far([[-P, 'Janubiy baza']], -7, 97, N); far([[P, 'Bosh garaj'], [0, 'Janubiy yo\'l']], WEST + 6.9, 26, S); far([[-P, 'Quyosh stansiyasi']], EAST + 6.9, -44, S); far([[-P, 'Daryo ko\'prigi']], EAST + 7, 124, S);
  // Yo'l cheti ustunchalari
  for (const r of ROADS) for (let v = Math.max(r.a, -END) + 14; v < r.b - 12; v += 14) for (const s of [-1, 1]) {
    const x = r.ew ? v : r.at + s * 5.6, z = r.ew ? r.at + s * 5.6 : v; if (Math.abs(v) > END - 40 || CROSSES.some(c => Math.abs(x - c.x) < 24 && Math.abs(z - c.z) < 24) || (r.ew && Math.abs(v - riverX(r.at)) < 34) || (!r.ew && VILLAGES.some(q => q.x === r.at && v > q.a - 4 && v < q.b + 4))) continue;
    if (lanes.some(l => Math.abs(x - l.x) < l.half + 6 && Math.abs(z - l.z) < l.half + 6)) continue; soft.stake(x, z, r.ew);
  }
  soft.done(); return soft;
}

/** Yiqiladigan belgilar: traktor urilsa ag'dariladi, birozdan keyin o'zi turadi */
export class Soft {
  private items: { o: THREE.Object3D | null; i: number; x: number; y: number; z: number; r: number; a: number; fall: number; ax: THREE.Vector3; t: number }[] = [];
  private stakes!: THREE.InstancedMesh; private parts: { x: number; z: number; ew: boolean }[] = []; private back = new THREE.MeshLambertMaterial({ color: 0x8d979d }); private pole = new THREE.MeshLambertMaterial({ color: 0x9aa4aa });
  constructor(private scene: THREE.Scene, private height: (x: number, z: number) => number) {}
  sign(map: THREE.Texture, kind: 'oct' | 'dia' | 'tri' | 'circle' | 'rect', w: number, h: number, x: number, z: number, a: number, y: number) {
    const g = new THREE.Group(), wide = w > 2, H = y + (wide ? h * 0.4 : 0.25), posts = wide ? [-w * 0.36, w * 0.36] : [0];
    g.add(new THREE.Mesh(mergeGeometries(posts.map(p => new THREE.CylinderGeometry(0.045, 0.045, H, 7).translate(p, H / 2, 0))), this.pole));
    const s: THREE.BufferGeometry = kind === 'oct' ? new THREE.CircleGeometry(w / 2, 8, Math.PI / 8) : kind === 'dia' ? new THREE.CircleGeometry(w / 2, 4) : kind === 'circle' ? new THREE.CircleGeometry(w / 2, 24) : new THREE.PlaneGeometry(w, h);
    if (kind === 'tri') { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([0, h * 0.5, 0, -w * 0.5, -h * 0.42, 0, w * 0.5, -h * 0.42, 0], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0.5, 0.96, 0, 0.06, 1, 0.06], 2)); q.computeVertexNormals(); s.copy(q); }
    const front = new THREE.Mesh(s, new THREE.MeshLambertMaterial({ map })), rear = new THREE.Mesh(s.clone().rotateY(Math.PI), this.back); if (kind === 'tri') rear.geometry = s.clone().scale(-1, 1, 1).rotateY(0) as never; front.position.set(0, y, 0.06); rear.position.set(0, y, 0.045); if (kind === 'tri') (rear.material as THREE.Material).side = THREE.DoubleSide; g.add(front, rear);
    g.traverse(o => { o.castShadow = true; }); g.position.set(x, this.height(x, z), z); g.rotation.y = a; this.scene.add(g); this.items.push({ o: g, i: -1, x, y: g.position.y, z, r: wide ? w / 2 : 0.2, a, fall: 0, ax: new THREE.Vector3(1, 0, 0), t: 0 });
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
