// Kompyuter uchun bitta faylli nusxa: node tools/kompyuter.mjs → build/Toza-ferma-kompyuter.html
// Modellar sahifaning ichiga qo'shiladi, shuning uchun ikki marta bosilsa brauzerda internetsiz ham ochiladi.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
const html = readFileSync('dist/index.html', 'utf8'), glb = readFileSync('dist/models.glb').toString('base64'), i = html.indexOf('</head>');
if (i < 0) throw new Error('head topilmadi');
const music = existsSync('dist/music') ? Object.fromEntries(readdirSync('dist/music').map(f => [f, `data:audio/mpeg;base64,${readFileSync(`dist/music/${f}`).toString('base64')}`])) : {};
mkdirSync('build', { recursive: true }); writeFileSync('build/Toza-ferma-kompyuter.html', `${html.slice(0, i)}<script>window.__GLB="${glb}";window.__MUSIC=${JSON.stringify(music)}</script>${html.slice(i)}`);
