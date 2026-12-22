// Foydalanuvchi bergan Klass traktori, ot va qo'yni public/models.glb ga qo'shadi: node tools/extra.mjs
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, unpartition } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read('public/models.glb'), root = doc.getRoot(), scene = root.listScenes()[0], buf = root.listBuffers()[0];
for (const n of scene.listChildren()) if (/^(klass|horse|sheep)/.test(n.getName())) n.dispose();
const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const mats = {}; const mat = n => mats[n] ??= doc.createMaterial(n).setBaseColorFactor([1, 1, 1, 1]);
/** parts: { material nomi: { p: [], n: [], c: [] } } */
function put(name, parts) {
  const node = doc.createNode(name); scene.addChild(node);
  for (const [m, q] of Object.entries(parts)) { const pr = doc.createPrimitive().setMaterial(mat(m)); for (const [k, a] of [['POSITION', q.p], ['NORMAL', q.n], ['COLOR_0', q.c]]) pr.setAttribute(k, doc.createAccessor().setType('VEC3').setArray(new Float32Array(a)).setBuffer(buf)); node.addChild(doc.createNode(`${name}_${m}`).setMesh(doc.createMesh(`${name}_${m}`).addPrimitive(pr))); }
}
const G = (o, k) => o[k] ??= { p: [], n: [], c: [] };
function tri(q, a, b, c, col) { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (l < 1e-9) return; for (const v of [a, b, c]) { q.p.push(...v); q.n.push(...n.map(x => x / l)); q.c.push(...col); } }

/* ---------- Klass Arion: faylda har bir qism alohida to'r, shuning uchun to'rlar ro'yxatidan olinadi ---------- */
{ const k = await io.read('assets/klass-arion.glb'), S = 2.78 / 2.43, X0 = 1.18, body = {}, rear = {}, front = {}, seen = {};
  for (const m of k.getRoot().listMeshes()) {
    const name = m.getName().replace(/_\d+$/, ''), p = m.listPrimitives()[0], P = p.getAttribute('POSITION'), C = p.getAttribute('COLOR_0'), I = p.getIndices(); if (/brand|model/.test(m.getName())) continue;
    const V = Array.from({ length: P.getCount() }, (_, i) => { const [x, y, z] = P.getElement(i, []); return [-y * S, z * S, (X0 - x) * S]; }), c = C ? C.getElement(0, []).slice(0, 3).map(lin) : [1, 1, 1], mid = [0, 1, 2].map(a => (Math.min(...V.map(v => v[a])) + Math.max(...V.map(v => v[a]))) / 2);
    seen[name] ??= c.map(v => Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, '0')).join('');
    if (/^(steering|driver_seat|seat_|gear|pedal)/.test(name) && /steering/.test(name)) continue;   // rul o'yinniki: u buraladi
    let to = body, key = /glass|window|windscreen/.test(name) ? 'k_glass' : /engine_hood|rear_fender/.test(name) ? 'k_paint' : /lamp|light|beacon|indicator/.test(name) ? 'k_lamp' : 'k_body', d = [0, 0, 0];
    if (/^(tire|tread|red_rim|wheel_)/.test(name)) { if (mid[0] < 0) continue; const f = mid[2] > 1.4; to = f ? front : rear; d = f ? [0.78 * S, 0.61 * S, 2.43 * S] : [0.78 * S, 0.86 * S, 0]; key = 'k_body'; }
    const n = I ? I.getCount() : P.getCount(); for (let i = 0; i < n; i += 3) { const [a, b, e] = [0, 1, 2].map(o => V[I ? I.getScalar(i + o) : i + o].map((v, q) => v - d[q])); tri(G(to, key), a, b, e, key === 'k_paint' ? [1, 1, 1] : c); }
  }
  put('klass', body); put('klass_rear', rear); put('klass_front', front); console.log(seen); for (const [n, o] of Object.entries({ body, rear, front })) for (const [m, q] of Object.entries(o)) console.log(n, m, q.p.length / 9); }

/* ---------- Ot va qo'y: tools/animals.py natijasi soddalashtiriladi, normallar silliqlanadi ---------- */
{ const { readFileSync } = await import('node:fs'), A = JSON.parse(readFileSync('assets/animals.json', 'utf8')); await MeshoptSimplifier.ready;
  const make = (o, tris, S) => { const P = new Float32Array(o.p), n = P.length / 3; let I = new Uint32Array(o.i); const N = new Float32Array(P.length); // normal to'liq to'rdan
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map(k => P[b + k] - P[a + k]), w = [0, 1, 2].map(k => P[c + k] - P[a + k]), f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const v of [a, b, c]) for (let k = 0; k < 3; k++) N[v + k] += f[k]; }
    if (I.length / 3 > tris) [I] = MeshoptSimplifier.simplify(I, P, 3, tris * 3, 0.05, []); const q = { p: [], n: [], c: [] };
    for (const i of I) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) { q.p.push(P[i * 3 + k] * S); q.n.push(N[i * 3 + k] / l); q.c.push(o.c[i * 3 + k]); } } console.log(o.i.length / 3, '->', I.length / 3, n); return q; };
  put('horse', { h_body: make(A.horse, 3600, 0.76), h_hair: make(A.horse_hair, 1e9, 0.76) }); put('sheep', { h_body: make(A.sheep, 2600, 1), h_hair: make(A.sheep_skin, 900, 1) });
  // Uzoqdan ko'rinadigan yengil nusxalari
  put('horse_far', { h_body: make(A.horse, 900, 0.76), h_hair: make(A.horse_hair, 420, 0.76) }); put('sheep_far', { h_body: make(A.sheep, 560, 1), h_hair: make(A.sheep_skin, 240, 1) }); }
// Butun sonli koordinatalar: fayl ikki baravardan ko'proq kichrayadi
await doc.transform(prune(), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8, quantizeTexcoord: 12 }), unpartition()); await io.write('public/models.glb', doc); console.log(scene.listChildren().map(n => n.getName()).join(' '));
