// O'yinda ishlatilmaydigan modellarni public/models.glb dan olib tashlaydi (boshqalariga tegmaydi): node tools/trim.mjs nom nom …
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, unpartition } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read('public/models.glb'), drop = new Set(process.argv.slice(2));
for (const n of doc.getRoot().listScenes()[0].listChildren()) if (drop.has(n.getName())) { n.traverse(c => { const m = c.getMesh(); if (m) m.dispose(); }); n.dispose(); }
await doc.transform(prune({ keepAttributes: true, keepLeaves: true }), unpartition()); await io.write('public/models.glb', doc);
console.log(doc.getRoot().listScenes()[0].listChildren().length, 'model');
