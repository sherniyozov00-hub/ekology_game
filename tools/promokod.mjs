// Promokodlar: node tools/promokod.mjs
// Kodlarning o'zi faqat android/kalit/promokod.txt da (git'ga tushmaydi). O'yinga ularning teskari ochilmaydigan izi (hash) qo'yiladi,
// shuning uchun ochiq repozitoriydan yoki o'yin faylidan kodlarni o'qib bo'lmaydi. Server kerak emas: istalgan telefonda, internetsiz ham ishlaydi.
import { pbkdf2Sync, randomInt } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const FILE = 'android/kalit/promokod.txt', ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', SUMS = [1, 10, 20, 30, 40, 50, 60, 70, 80, 100].map(n => n * 200e6)   /* so'm: 200 mln dan 20 mlrd gacha */, SALT = 'toza-ferma-promo-1', STEPS = 250000;
const rnd = () => Array.from({ length: 8 }, () => ABC[randomInt(ABC.length)]).join('');
if (!existsSync(FILE)) writeFileSync(FILE, SUMS.map(n => { const c = rnd(); return `FERMA-${c.slice(0, 4)}-${c.slice(4)} ${n}`; }).join('\n') + '\n', { mode: 0o600 });
const list = readFileSync(FILE, 'utf8').trim().split('\n').map(l => l.split(' '));
writeFileSync('src/promo.json', JSON.stringify({ salt: SALT, steps: STEPS, list: list.map(([c, n]) => [pbkdf2Sync(c.replace('FERMA', '').replaceAll('-', ''), SALT, STEPS, 16, 'sha256').toString('hex'), Number(n)]) }) + '\n');
console.log(list.length, 'ta kod');
