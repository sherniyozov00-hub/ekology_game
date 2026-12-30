// Sigir, tovuq va xo'rozni public/models.glb ga qo'shadi (boshqa modellarga tegmaydi): python3 tools/mol.py && node tools/mol.mjs
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read('public/models.glb'), root = doc.getRoot(), scene = root.listScenes()[0], buf = root.listBuffers()[0], S = JSON.parse(readFileSync('assets/mol.json', 'utf8')); await MeshoptSimplifier.ready;
for (const n of scene.listChildren()) if (/^(cow|hen|cock)(_far)?$/.test(n.getName())) { n.traverse(c => { const m = c.getMesh(); if (m) { for (const p of m.listPrimitives()) { for (const a of p.listAttributes()) a.dispose(); p.getIndices()?.dispose(); p.dispose(); } m.dispose(); } }); n.dispose(); }
const mat = n => root.listMaterials().find(m => m.getName() === n) ?? doc.createMaterial(n);
/** Soddalashtiradi, takror uchlarni birlashtiradi va butun sonli koordinataga o'tkazadi: fayl kichik chiqadi */
function part(o, tris) {
  const P = new Float32Array(o.p), n = P.length / 3; let I = new Uint32Array(o.i); const N = new Float32Array(P.length);
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map(k => P[b + k] - P[a + k]), w = [0, 1, 2].map(k => P[c + k] - P[a + k]), f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const v of [a, b, c]) for (let k = 0; k < 3; k++) N[v + k] += f[k]; }
  if (I.length / 3 > tris) [I] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, new Float32Array(o.c), 3, [0.4, 0.4, 0.4], null, tris * 3, 0.05, []);
  const id = new Map(), p = [], q = [], c = [], J = []; for (const i of I) { let k = id.get(i); if (k === undefined) { id.set(i, k = id.size); const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let a = 0; a < 3; a++) { p.push(P[i * 3 + a]); q.push(Math.round(N[i * 3 + a] / l * 127)); c.push(Math.round(Math.min(1, o.c[i * 3 + a]) * 255)); } } J.push(k); }
  console.log(o.i.length / 3, '->', J.length / 3, 'uch', id.size, 'dan', n); return { p, q, c, J };
}
function put(name, parts) {
  const node = doc.createNode(name); scene.addChild(node); const all = Object.values(parts), hi = Math.max(...all.flatMap(o => o.p.map(Math.abs)));
  for (const [m, o] of Object.entries(parts)) {
    const pr = doc.createPrimitive().setMaterial(mat(m)).setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(o.J)).setBuffer(buf)).setAttribute('POSITION', doc.createAccessor().setType('VEC3').setNormalized(true).setArray(new Int16Array(o.p.map(v => Math.round(v / hi * 32767)))).setBuffer(buf)).setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setNormalized(true).setArray(new Int8Array(o.q)).setBuffer(buf)).setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setNormalized(true).setArray(new Uint8Array(o.c)).setBuffer(buf));
    node.addChild(doc.createNode(`${name}_${m}`).setMesh(doc.createMesh(`${name}_${m}`).addPrimitive(pr)).setScale([hi, hi, hi]));
  }
}
put('cow', { h_body: part(S.cow, 5200), h_hair: part(S.cow_skin, 1500) }); put('cow_far', { h_body: part(S.cow, 900), h_hair: part(S.cow_skin, 300) });
for (const k of ['hen', 'cock']) { put(k, { h_body: part(S[k], 1300), h_hair: part(S[`${k}_skin`], 900) }); put(`${k}_far`, { h_body: part(S[k], 260), h_hair: part(S[`${k}_skin`], 160) }); }
await io.write('public/models.glb', doc); console.log(scene.listChildren().map(n => n.getName()).slice(-10).join(' '));
