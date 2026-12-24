import { defineConfig } from 'vite';
import { yonCss } from './tools/yon-css';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Hammasi bitta index.html ga yig'iladi: brauzerda ham, Capacitor ilovasida ham bir xil ishlaydi.
// __YIG__: yig'ilgan vaqt (Toshkent). Garajda nom tagida turadi, qaysi versiya ochilgani bilinadi.
const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
export default defineConfig({ base: './', define: { __YIG__: JSON.stringify(`${p.day}.${p.month}, ${p.hour}:${p.minute}`) }, plugins: [yonCss(), viteSingleFile()] });
