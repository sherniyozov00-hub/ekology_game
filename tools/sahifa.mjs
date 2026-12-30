// iPhone va boshqa telefonlar uchun ochiq sahifa: npx vite build && node tools/sahifa.mjs → build/sahifa
// Bosh ekranga qo'shilsa ilovadek ochiladi, bir marta ochilgach internetsiz ham ishlaydi. Shu papka gh-pages shoxiga qo'yiladi.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const out = 'build/sahifa'; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
let html = readFileSync('dist/index.html', 'utf8'); const glb = readFileSync('dist/models.glb');
const put = (a, b) => { if (html.split(a).length !== 2) throw new Error(`topilmadi: ${a}`); html = html.replace(a, () => b); };
put('content="width=device-width,initial-scale=1,user-scalable=no"', 'content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"');
put('</head>', `<link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./belgi-180.png"><link rel="icon" href="./belgi-192.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Toza ferma"><meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta property="og:title" content="Toza ferma"><meta property="og:description" content="Traktor haydang, yer eking, tabiatni asrang"><meta property="og:image" content="https://sherniyozov00-hub.github.io/ekology_game/belgi-512.png">
<style>#stick,#pedals,#tools,#rack,#speed{margin-bottom:calc(var(--past)*.6)}
#uyga{position:absolute;z-index:6;left:max(16px,var(--chap));top:62px;display:none;align-items:center;gap:10px;max-width:min(330px,calc(100% - 32px));background:#1f1710f2;border:2px solid #ffc42e;border-radius:14px;padding:9px 8px 9px 12px;color:#fff6df;font:600 14px/1.35 Rubik,system-ui,sans-serif}
@media (max-aspect-ratio:1/1){:root:not(.yon) #uyga{top:auto;bottom:290px}}.shopping #uyga{display:flex}#uyga svg{flex:none;width:28px;height:28px;color:#5db7ff}#uyga b{color:#ffd77a}#uyga button{flex:none;width:40px;height:40px;font-size:24px;color:#d9c9ae}</style>
</head>`);
put('</body>', `<script>
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(function () {});
// iPhone'da brauzerda ochilgan bo'lsa, bosh ekranga qanday qo'shish bir marta ko'rsatiladi
(function () {
  var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), done = false; try { done = localStorage.getItem('toza-ferma-uyga') === '1'; } catch (e) {}
  if (!ios || navigator.standalone || matchMedia('(display-mode: standalone)').matches || done) return;
  var safari = /Version\\/[\\d.]+.*Safari\\//.test(ua), o = document.createElement('div'); o.id = 'uyga';
  o.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2"/></svg><span>' + (safari ? "Ilovadek o'ynash uchun <b>Ulashish</b>, keyin <b>Bosh ekranga qo'shish</b>ni bosing" : "Ilovadek o'ynash uchun bu sahifani <b>Safari</b>'da oching") + '</span><button aria-label="Yopish">×</button>';
  o.querySelector('button').onclick = function () { o.remove(); try { localStorage.setItem('toza-ferma-uyga', '1'); } catch (e) {} };
  document.getElementById('app').appendChild(o);
})();
</script>
</body>`);
cpSync('tools/maxfiylik.html', `${out}/maxfiylik.html`); writeFileSync(`${out}/index.html`, html); cpSync('dist/models.glb', `${out}/models.glb`); if (existsSync('dist/music')) cpSync('dist/music', `${out}/music`, { recursive: true }); for (const n of [180, 192, 512]) cpSync(`ios/belgi-${n}.png`, `${out}/belgi-${n}.png`); writeFileSync(`${out}/.nojekyll`, '');
writeFileSync(`${out}/manifest.webmanifest`, JSON.stringify({ name: 'Toza ferma', short_name: 'Toza ferma', lang: 'uz', start_url: './', scope: './', display: 'fullscreen', orientation: 'any', background_color: '#5f9e3f', theme_color: '#5f9e3f', icons: [192, 512].map(n => ({ src: `./belgi-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));
const v = createHash('sha256').update(html).update(glb).digest('hex').slice(0, 12);
// Sahifa avval internetdan olinadi (yangi versiya darrov keladi), internet bo'lmasa saqlangani ochiladi
writeFileSync(`${out}/sw.js`, `const V = 'toza-ferma-${v}', FILES = ['./', './models.glb', './manifest.webmanifest', './belgi-180.png', './belgi-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('toza-ferma-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match('./')));
  else e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
`);
console.log('build/sahifa', v);
