// iPhone ilovasi loyihasi: npx vite build && node tools/ios.mjs [papka] → o'yin fayllari qo'yilgan tayyor Xcode loyihasi
// Mac'da TozaFerma.xcodeproj ochiladi, Signing bo'limida Team tanlanadi, keyin Product → Archive.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const out = process.argv[2] ?? 'build/ios', v = JSON.parse(readFileSync('package.json', 'utf8')).version.replace(/\.0$/, '');
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const n of ['TozaFerma', 'TozaFerma.xcodeproj']) cpSync(`ios/${n}`, `${out}/${n}`, { recursive: true });
let html = readFileSync('dist/index.html', 'utf8');
const put = (a, b) => { if (html.split(a).length !== 2) throw new Error(`topilmadi: ${a}`); html = html.replace(a, () => b); };
put('content="width=device-width,initial-scale=1,user-scalable=no"', 'content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"');
put('</head>', '<style>#stick,#pedals,#tools,#rack,#speed{margin-bottom:calc(var(--past)*.6)}</style></head>');
mkdirSync(`${out}/TozaFerma/oyin`); writeFileSync(`${out}/TozaFerma/oyin/index.html`, html); cpSync('dist/models.glb', `${out}/TozaFerma/oyin/models.glb`);
const p = `${out}/TozaFerma.xcodeproj/project.pbxproj`, [a, b = 0] = v.split('.').map(Number);
writeFileSync(p, readFileSync(p, 'utf8').replaceAll('MARKETING_VERSION = 1.0;', `MARKETING_VERSION = ${v};`).replaceAll('CURRENT_PROJECT_VERSION = 1;', `CURRENT_PROJECT_VERSION = ${a * 100 + b};`));
cpSync('ios/OQING.txt', `${out}/OQING.txt`);
console.log(out, v);
