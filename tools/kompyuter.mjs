// Kompyuter uchun bitta faylli nusxa: node tools/kompyuter.mjs → build/Toza-ferma-kompyuter.html
// Modellar sahifaning ichiga qo'shiladi, shuning uchun ikki marta bosilsa brauzerda internetsiz ham ochiladi.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const html = readFileSync('dist/index.html', 'utf8'), glb = readFileSync('dist/models.glb').toString('base64'), i = html.indexOf('</head>');
if (i < 0) throw new Error('head topilmadi');
mkdirSync('build', { recursive: true }); writeFileSync('build/Toza-ferma-kompyuter.html', `${html.slice(0, i)}<script>window.__GLB="${glb}"</script>${html.slice(i)}`);
