// Barcha rasmlar SVG. Kataklar 48×48, yorug'lik chap tepadan.
import type { Bale, CardId, CropId, FoeId, ToolId } from './config';

export const svg = (body: string, box = '0 0 48 48', cls = '') => `<svg class="${cls}" viewBox="${box}" aria-hidden="true">${body}</svg>`;
const shade = (cx: number, cy: number, rx: number) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.28}" fill="#0003"/>`;

/* ---------- Yer ---------- */
export const SOIL = '<rect x="1" y="1" width="46" height="46" rx="7" fill="#7a4a26"/><rect x="1" y="1" width="46" height="42" rx="7" fill="#a4683a"/><path d="M6 11H42M6 21H42M6 31H42" stroke="#8a5430" stroke-width="4" stroke-linecap="round"/><path d="M7 8.5H41M7 18.5H41M7 28.5H41" stroke="#bd8150" stroke-width="1.6" stroke-linecap="round"/>';
export const GRASS = '<rect x="1" y="1" width="46" height="46" rx="7" fill="#5d9a3c"/><rect x="1" y="1" width="46" height="43" rx="7" fill="#83c255"/><path d="M12 18q-1-4-3-5m3 5q0-5 2-7M34 33q-1-4-3-5m3 5q0-5 2-7M33 14q0-3 2-5M13 36q0-3-2-5" stroke="#5d9a3c" stroke-width="2" fill="none" stroke-linecap="round"/>';

/* ---------- Ekinlar ---------- */
const sprout = shade(24, 37, 7) + '<path d="M24 37V27" stroke="#3f8a35" stroke-width="3" stroke-linecap="round"/><path d="M24 29q-9 0-10-8 9 0 10 8Z" fill="#6cc04a"/><path d="M24 29q9 0 10-8-9 0-10 8Z" fill="#4fa53c"/>';
const vine = shade(24, 38, 13) + '<path d="M10 37q4-14 14-14t15 13" stroke="#3f8a35" stroke-width="3" fill="none"/><path d="M12 31q-7-3-5-11 9 1 9 8ZM24 24q-6-6-1-13 8 4 5 12ZM35 29q0-9 8-9 1 9-5 12Z" fill="#5bb245"/><circle cx="19" cy="34" r="3" fill="#ffe26a"/><circle cx="31" cy="35" r="2.5" fill="#ffe26a"/>';
const petals = (x: number, y: number, c: string, r = 5) => [0, 72, 144, 216, 288].map(a => `<circle cx="${(x + Math.sin(a * Math.PI / 180) * r).toFixed(1)}" cy="${(y - Math.cos(a * Math.PI / 180) * r).toFixed(1)}" r="${r * 0.72}" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="#ffd23f"/>`;
const clover = (x: number, y: number) => `<path d="M${x} 41Q${x - 2} 30 ${x} ${y + 5}" stroke="#3f8a35" stroke-width="2.5" fill="none"/><circle cx="${x - 4}" cy="${y + 13}" r="4.5" fill="#5bb245"/><circle cx="${x + 4}" cy="${y + 11}" r="4.5" fill="#4fa53c"/><circle cx="${x}" cy="${y + 4}" r="4.5" fill="#a06be0"/><circle cx="${x - 1}" cy="${y + 2}" r="2" fill="#d2b3fa"/>`;
const ear = (x: number, y: number, r: number) => `<g transform="rotate(${r} ${x} 42)"><path d="M${x} 42V${y + 10}" stroke="#c9922a" stroke-width="2.2"/><path d="M${x} ${y}q4 3 3 8t-3 7q-3-2-3-7t3-8Z" fill="#ffd04a"/><path d="M${x} ${y}q4 3 3 8t-3 7Z" fill="#e8a928"/><path d="M${x} ${y}v-5M${x - 2} ${y + 2}l-2-5M${x + 2} ${y + 2}l2-5" stroke="#e8a928" stroke-width="1.2"/></g>`;
const FRUIT: Record<CropId, string> = {
  hay: shade(24, 42, 17) + clover(10, 14) + clover(38, 13) + clover(18, 8) + clover(31, 7) + clover(24, 15),
  wheat: shade(24, 42, 15) + ear(24, 10, -26) + ear(24, 10, 26) + ear(24, 8, -13) + ear(24, 8, 13) + ear(24, 6, 0),
  flower: shade(24, 41, 12) + '<path d="M24 41V22M14 41q1-9 0-13M35 41q-1-8 0-11" stroke="#3f8a35" stroke-width="2.5" fill="none"/><path d="M24 36q7 0 8-6-7 0-8 6Z" fill="#5bb245"/>' + petals(14, 24, '#ff7eb0') + petals(35, 27, '#fff') + petals(24, 15, '#ff4f6d', 6.5),
  tomato: shade(24, 41, 13) + '<path d="M24 41V8" stroke="#9c7444" stroke-width="2.5"/><path d="M24 12q-14 0-14 14t8 14h12q9-3 8-14T24 12Z" fill="#4fa53c"/><path d="M24 12q-10 1-11 12 8 1 11-12Z" fill="#6cc04a"/><circle cx="16" cy="28" r="6" fill="#e8402f"/><circle cx="31" cy="23" r="6" fill="#e8402f"/><circle cx="27" cy="35" r="6.5" fill="#f04e38"/><circle cx="14.5" cy="26" r="1.7" fill="#ffb3a3"/><circle cx="29.5" cy="21" r="1.7" fill="#ffb3a3"/><circle cx="25" cy="33" r="1.8" fill="#ffb3a3"/>',
  melon: shade(24, 40, 17) + '<path d="M8 20q3-9 11-8 0 8-11 8Z" fill="#5bb245"/><ellipse cx="25" cy="28" rx="18" ry="12.5" fill="#e9a92a"/><ellipse cx="24" cy="26.5" rx="16.5" ry="11" fill="#ffcf4a"/><path d="M12 20q12 6 25 0M8 27q17 7 33 0M12 34q12 5 26-1M18 16q-5 10 0 22M31 16q5 10 0 22" stroke="#fff0b8" stroke-width="1.4" fill="none"/><path d="M10 22q-4-4-2-8" stroke="#3f8a35" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
  watermelon: shade(24, 41, 18) + '<path d="M33 13q3-8 11-6 0 8-11 6Z" fill="#5bb245"/><circle cx="24" cy="25" r="16.5" fill="#1f6b34"/><path d="M24 8.5a16.5 16.5 0 0 1 0 33" fill="#195a2b"/><path d="M24 9q-3 8 0 16t0 16M15 12q-6 8-3 14t-1 10M33 12q6 8 3 14t1 10" stroke="#8fd46a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M12 19q2-5 6-7" stroke="#ffffff90" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M24 9q-1-5 4-6" stroke="#3f8a35" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
};
const blades = (c: string) => shade(24, 41, 14) + [9, 17, 24, 31, 39].map((x, i) => `<path d="M${x} 41q-1-9-5-${12 + i % 2 * 4}m5 ${12 + i % 2 * 4}q0-10 1-${16 + i % 3 * 2}m-1 ${16 + i % 3 * 2}q2-8 6-11" stroke="${c}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`).join('');
export const crop = (t: CropId, g: number) => (g < 0.4 ? sprout : g < 1 ? (t === 'hay' ? blades('#5bb245') : t === 'wheat' ? blades('#a8bf3f') : vine) : FRUIT[t]);

/* ---------- Axlat ---------- */
export const WASTE_COLOR = ['#f5b921', '#2f86d6', '#2fa36b', '#8d5a34'];
const ITEM = [
  '<path d="M20 5h8v5l4 5v25a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4V15l4-5Z" fill="#bfe8f7" stroke="#5aa9c9" stroke-width="2"/><rect x="19" y="3" width="10" height="5" rx="1.5" fill="#2f86d6"/><path d="M16 21h16v10H16Z" fill="#ff7a4a"/>',
  '<path d="M10 9 31 5l8 32-21 6Z" fill="#fff" stroke="#9fb0ba" stroke-width="2" stroke-linejoin="round"/><path d="M16 15l14-3M18 22l14-3M20 29l10-2" stroke="#9fb0ba" stroke-width="2.5" stroke-linecap="round"/>',
  '<path d="M21 4h6v11q6 4 6 11v14a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4V26q0-7 6-11Z" fill="#46b57c" stroke="#23724b" stroke-width="2"/><path d="M20 26v12" stroke="#c4f3d9" stroke-width="3" stroke-linecap="round"/>',
  '<path d="M15 9q9 6 18 0-5 15 0 30-9 6-18 0 5-15 0-30Z" fill="#fff3cf" stroke="#d9b56a" stroke-width="1.5"/><path d="M14 9q10-7 20 0-10 6-20 0ZM14 39q10 7 20 0-10-6-20 0Z" fill="#e8402f"/><path d="M24 7q0-5 4-6" stroke="#6b4526" stroke-width="2.5" fill="none"/><path d="M24 21v5" stroke="#6b4526" stroke-width="3" stroke-linecap="round"/>',
];
export const waste = (i: number, cls = '') => svg(ITEM[i], '0 0 48 48', cls);
export const litter = (item: number) => `<path d="M5 34q2-11 11-9 5-9 14-4 12-1 13 11 0 9-19 9T5 34Z" fill="#5c4a3a66"/><g transform="translate(2 13) rotate(-28 12 12) scale(.55)">${ITEM[(item + 1) % 4]}</g><g transform="translate(26 16) rotate(30 12 12) scale(.55)">${ITEM[(item + 2) % 4]}</g><g transform="translate(11 8) scale(.68)">${ITEM[item]}</g>`;
export const chem = '<path d="M4 29q1-11 12-10 4-9 14-5 13-1 14 13 1 14-19 15T4 29Z" fill="#7b2fa0"/><path d="M8 28q2-7 11-6 5-7 12-3 9 0 9 9 0 9-15 10T8 28Z" fill="#a94bd6"/><circle cx="17" cy="27" r="4" fill="#d99bf2"/><circle cx="30" cy="24" r="3" fill="#d99bf2"/><circle cx="28" cy="33" r="4.5" fill="#d99bf2"/><circle cx="16" cy="26" r="1.3" fill="#fff"/><circle cx="27" cy="31.5" r="1.5" fill="#fff"/>';
export const binIcon = (i: number) => svg(`<path d="M9 16H39L36 44H12Z" fill="${WASTE_COLOR[i]}"/><path d="M29 16h10l-3 28h-7Z" fill="#0002"/><rect x="6" y="10" width="36" height="7" rx="3" fill="${WASTE_COLOR[i]}"/><rect x="6" y="14" width="36" height="3" fill="#0003"/><g transform="translate(14.5 19.5) scale(.4)">${ITEM[i]}</g>`);

/* ---------- Himoya ---------- */
const SAPLING = shade(24, 42, 8) + '<path d="M24 42V20" stroke="#7a4a26" stroke-width="3" stroke-linecap="round"/><path d="M32 42V18" stroke="#c98e4e" stroke-width="2.5"/><path d="M24 28h8" stroke="#e8402f" stroke-width="2"/><path d="M24 30q-10 0-11-9 10 0 11 9Z" fill="#6cc04a"/><path d="M24 24q9-1 9-10-9 1-9 10Z" fill="#4fa53c"/><path d="M24 21q-7-3-5-11 7 3 5 11Z" fill="#8ad862"/>';
const TOOL: Record<ToolId, string> = {
  fence: shade(24, 42, 20) + '<path d="M3 19H45v6H3zM3 32H45v6H3z" fill="#c98e4e"/><path d="M3 24H45v1.5H3zM3 36.5H45V38H3z" fill="#8f5d2b"/>' + [5, 15.5, 26, 36.5].map(x => `<path d="M${x} 13l3.5-5 3.5 5v29h-7Z" fill="#f0c081"/><path d="M${x + 4} 9l3 4v29h-3Z" fill="#cf995a"/>`).join(''),
  camera: shade(24, 43, 9) + '<path d="M21.5 20h5v23h-5z" fill="#6d7a85"/><path d="M24 20h2.5v23H24z" fill="#4d5862"/><g class="look"><path d="M8 9 36 5l3 13-28 6Z" fill="#f4f7f9"/><path d="M10 18l28-5 1 5-28 6Z" fill="#c2ccd4"/><circle cx="12" cy="17" r="6.5" fill="#27323b"/><circle cx="12" cy="17" r="3.5" fill="#3fa9f5"/><circle cx="10.5" cy="15.5" r="1.3" fill="#fff"/><circle class="led" cx="33" cy="9.5" r="2" fill="#ff3b30"/></g>',
  tree: shade(24, 43, 13) + '<path d="M21 28h6l1.5 15h-9Z" fill="#7a4a26"/><circle cx="14" cy="23" r="10" fill="#3b8f3f"/><circle cx="34" cy="23" r="10" fill="#2f7a37"/><circle cx="24" cy="14" r="12" fill="#4fa94a"/><circle cx="20" cy="11" r="6" fill="#74c65f"/><circle cx="12" cy="20" r="4" fill="#5bb551"/>',
  bin: shade(24, 43, 14) + '<path d="M10 17H38L35 43H13Z" fill="#2fa36b"/><path d="M29 17h9l-3 26h-7Z" fill="#23835a"/><rect x="7" y="11" width="34" height="7" rx="3" fill="#43c486"/><rect x="19" y="7" width="10" height="5" rx="2" fill="#23835a"/><path d="M24 23q8 0 8 8-8 0-8-8Zm0 0q-8 2-7 10 8-1 7-10Z" fill="#eafbe0"/>',
  dog: shade(25, 43, 14) + '<path class="tail" d="M37 34q8-2 6-11" stroke="#c98336" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M16 26h16q7 3 7 17H14Z" fill="#dd9a48"/><path d="M19 31h9l-1 12h-8Z" fill="#fff1d8"/><path d="M8 7q-5 3-3 14l6 1ZM33 7q5 3 3 14l-6 1Z" fill="#8f5a26"/><path d="M9 14Q9 4 20.5 4T32 14q1 14-11.5 14T9 14Z" fill="#dd9a48"/><path d="M20.5 13q9 2 7 9-2 6-7 6t-7-6q-2-7 7-9Z" fill="#fff1d8"/><circle cx="15" cy="13" r="2.2" fill="#2b2320"/><circle cx="26" cy="13" r="2.2" fill="#2b2320"/><ellipse cx="20.5" cy="18.5" rx="3" ry="2.2" fill="#2b2320"/><path d="M17 23q3.5 3 7 0" stroke="#2b2320" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M12 28q9 4 18 0v4q-9 4-18 0Z" fill="#e8402f"/>',
};
export const tool = (t: ToolId, n = 0) => (t === 'tree' && n < 1 ? SAPLING : TOOL[t]) + (t === 'bin' && n ? `<path d="M10 37h${28 * Math.min(1, n / 4)}" stroke="#ffd23f" stroke-width="4"/>` : '') + (t === 'fence' && n && n < 3 ? '<path d="M17 12l5 9-5 6 6 9" stroke="#5c3817" stroke-width="2.5" fill="none"/>' : '') + (t === 'dog' && n ? '<path d="M35 5h7l-7 8h7" stroke="#fff" stroke-width="2.5" fill="none"/>' : '');
export const card = (id: CardId) => svg(id === 'tree' ? SAPLING : id in FRUIT ? FRUIT[id as CropId] : TOOL[id as ToolId]);
export const bigTree = svg(TOOL.tree);

/* ---------- Odamlar va tutun ---------- */
const person = (shirt: string, dark: string, face: string, extra: string) =>
  shade(24, 45, 11) + `<g class="legs"><path d="M18 34h5v11h-6ZM25 34h5l1 11h-6Z" fill="#3b4a63"/></g><path d="M14 23q10-5 20 0l1 14H13Z" fill="${shirt}"/><path d="M25 21q6 0 9 2l1 14H26Z" fill="${dark}"/><circle cx="24" cy="13" r="9.5" fill="#f3bd8c"/>${face}${extra}`;
const FACE = {
  bad: '<path d="M18 9.5l4 2M30 9.5l-4 2" stroke="#3a2418" stroke-width="1.8" stroke-linecap="round"/><circle cx="20.5" cy="13.5" r="1.5" fill="#2b2320"/><circle cx="27.5" cy="13.5" r="1.5" fill="#2b2320"/><path d="M20.5 19q3.5-3 7 0" stroke="#3a2418" stroke-width="1.7" fill="none" stroke-linecap="round"/>',
  good: '<path d="M18.5 13q2-3 4 0M25.5 13q2-3 4 0" stroke="#2b2320" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M19 16.5q5 6 10 0Z" fill="#8a2a1d"/><circle cx="17.5" cy="16.5" r="1.8" fill="#ff9a86"/><circle cx="30.5" cy="16.5" r="1.8" fill="#ff9a86"/>',
};
export const FOE: Record<FoeId | 'helper', string> = {
  litter: person('#7d6b8f', '#64547a', FACE.bad, '<path d="M14 10q1-9 10-9t10 9q-10-4-20 0Z" fill="#4b3d5e"/><path d="M34 26q10-3 12 7 1 9-7 9t-8-8Z" fill="#30363d"/><path d="M36 25l3-5 3 5Z" fill="#30363d"/><path d="M36 30q3-2 6 1" stroke="#69747e" stroke-width="2" fill="none"/>'),
  helper: person('#46b04a', '#359239', FACE.good, '<path d="M14 9q1-8 10-8t10 8Z" fill="#f5b921"/><path d="M12 9q12-3 27 0v2H12Z" fill="#dc9c0c"/><path d="M38 12V35" stroke="#a4683a" stroke-width="2.5"/><path d="M34 34h9l2 10H32Z" fill="#f5c95a"/>'),
  chem: person('#f2c91d', '#cfa50b', '', '<path d="M13 13Q13 2 24 2t11 11q0 11-11 11T13 13Z" fill="#f2c91d"/><path d="M16.5 9h15v7h-15z" rx="3" fill="#27323b"/><path d="M18 10.5l4 0" stroke="#8fc6e8" stroke-width="2"/><circle cx="24" cy="19" r="3.5" fill="#5d6a74"/><rect x="32" y="24" width="14" height="18" rx="3" fill="#7b2fa0"/><path d="M32 29h14M32 37h14" stroke="#5a1f78" stroke-width="2"/><path d="M39 30l3.5 6h-7Z" fill="#ffd23f"/>'),
  smoke: '<g class="puff"><circle cx="13" cy="28" r="10" fill="#6a6472"/><circle cx="35" cy="28" r="10" fill="#5a5463"/><circle cx="24" cy="19" r="13" fill="#7b7584"/><circle cx="24" cy="31" r="11" fill="#6f6978"/><circle cx="19" cy="14" r="5" fill="#958f9e"/></g><path d="M15 17l6 3M33 17l-6 3" stroke="#26222c" stroke-width="2.2" stroke-linecap="round"/><circle cx="19" cy="23" r="2.3" fill="#fff"/><circle cx="29" cy="23" r="2.3" fill="#fff"/><circle cx="19.5" cy="23.5" r="1.1" fill="#26222c"/><circle cx="28.5" cy="23.5" r="1.1" fill="#26222c"/><path d="M19 31q5-4 10 0" stroke="#26222c" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
};

/* ---------- Uy ---------- */
/** Press: arqon bilan bog'langan to'rtburchak g'aram */
const BALE_COLOR: Record<Bale, [string, string, string]> = { beda: ['#8cc152', '#6b9e38', '#b4e07c'], somon: ['#f0c14b', '#cf9a28', '#ffe08a'] };
export const bale = (t: Bale, x: number, y: number, w = 16, h = 10) => {
  const [a, b, c] = BALE_COLOR[t];
  return `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="1.8" fill="${a}"/><rect y="${h * 0.68}" width="${w}" height="${h * 0.32}" rx="1.5" fill="${b}"/><path d="M1.5 2.2H${w - 1.5}" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/><path d="M${w * 0.28} 0V${h}M${w * 0.72} 0V${h}" stroke="#a03e22" stroke-width="1.1"/></g>`;
};
export const baleIcon = (t: Bale) => svg(shade(24, 38, 19) + bale(t, 4, 12, 40, 25));

/** G'aramxona: ochiq shiypon, ichida presslar terilib boradi */
export const storage = (list: Bale[]) => svg(`<ellipse cx="48" cy="88" rx="46" ry="6" fill="#0002"/><path d="M6 40H90V87H6Z" fill="#8a5430"/><path d="M10 40H86V84H10Z" fill="#5c3817"/><path d="M6 84H90v5H6Z" fill="#c9a769"/>${list.map((b, i) => bale(b, 11.5 + (i % 4) * 18.5, 72.5 - Math.floor(i / 4) * 12.5, 17.5, 12)).join('')}<path d="M4 38h6v50H4zM86 38h6v50h-6z" fill="#c98e4e"/><path d="M48 8 98 36v7H-2v-7Z" fill="#3c8fb8"/><path d="M48 8 98 36v7H48Z" fill="#2d7499"/><path d="M-2 37H98v6H-2Z" fill="#e4f3f9"/><g transform="translate(37 17)">${bale('somon', 0, 0, 22, 14)}</g>`, '0 0 96 96');

const wheel = (x: number, y: number, r: number) => `<g class="wheel" style="transform-origin:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="${r}" fill="#2b2f33"/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#ffc933"/><path d="M${x - r * 0.5} ${y}h${r}M${x} ${y - r * 0.5}v${r}" stroke="#c98a0a" stroke-width="1.6"/></g>`;
/** O'ngga qaragan traktor, orqasida press aravasi */
export const tractor = (load: Bale[]) => svg(`<ellipse cx="42" cy="45" rx="42" ry="3.5" fill="#0003"/>${load.map((b, i) => bale(b, 3 + (i % 2) * 15, 22 - Math.floor(i / 2) * 10.5, 14.5, 10)).join('')}<path d="M0 32H34v5H0Z" fill="#a4683a"/><path d="M34 34h10" stroke="#4d5862" stroke-width="3"/>${wheel(9, 39, 5.5)}${wheel(25, 39, 5.5)}<path d="M57 20h22q4 0 4 5v11H52Z" fill="#e23d2c"/><path d="M57 29h26v7H54Z" fill="#b82a1c"/><path d="M42 8h19l3 14v14H42Z" fill="#e23d2c"/><path d="M45 11h13l3 11H45Z" fill="#bfe8f7"/><path d="M40 5h23v4H40Z" fill="#fff1d8"/><circle cx="51" cy="17" r="4" fill="#f3bd8c"/><path d="M46.5 15q0-5 4.5-5t4.5 5Z" fill="#3f8a35"/><path d="M73 20V9h3v11Z" fill="#4d5862"/><circle cx="82" cy="26" r="2" fill="#ffe08a"/>${wheel(49, 35, 10)}${wheel(76, 39, 6)}`, '0 0 86 48');
/** Chapga qaragan yuk mashinasi */
export const truck = (load: Bale[]) => svg(`<ellipse cx="46" cy="45" rx="44" ry="3.5" fill="#0003"/>${load.map((b, i) => bale(b, 29 + (i % 4) * 15, 23 - Math.floor(i / 4) * 10.5, 14.5, 10)).join('')}<path d="M26 33H92v5H26Z" fill="#23598f"/><path d="M27 25v9M91 25v9" stroke="#23598f" stroke-width="2.5"/><path d="M4 20 10 8h15v29H3V24Z" fill="#2f86d6"/><path d="M8 20l4-9h9v9Z" fill="#d6f1fb"/><path d="M3 30h22v7H3Z" fill="#23598f"/><circle cx="5" cy="27" r="2" fill="#ffe08a"/>${wheel(14, 39, 6)}${wheel(66, 39, 6)}${wheel(81, 39, 6)}`, '0 0 94 48');

/** Yo'llar: chorraha, piyodalar yo'lagi va uzuq chiziqlar */
export const STREETS = svg(`<rect width="336" height="432" fill="#74b548"/><path d="M144 0h48v432h-48zM0 192h336v48H0z" fill="#d9ceb6"/><path d="M149 0h38v432h-38zM0 197h336v38H0z" fill="#5b626b"/><path d="M168 4V186M168 246V432M4 216H138M198 216H336" stroke="#ffe9a8" stroke-width="2.5" stroke-dasharray="11 9"/>${[152, 160, 168, 176, 184].map(v => `<path d="M${v} 187v8M${v} 237v8" stroke="#fff" stroke-width="4"/>`).join('')}${[200, 208, 216, 224, 232].map(v => `<path d="M139 ${v}h8M189 ${v}h8" stroke="#fff" stroke-width="4"/>`).join('')}`, '0 0 336 432');
/** Hali sotib olinmagan, qarovsiz yer */
export const wild = (seed: number) => svg(`<rect x="1" y="1" width="46" height="46" rx="5" fill="#8f9a5b"/><path d="M${8 + seed % 9} 40q-1-10-6-14m6 14q0-11 3-16m-3 16q4-8 8-9M${30 + seed % 7} 26q-1-9-5-12m5 12q1-10 4-13" stroke="#6c7740" stroke-width="2.5" fill="none" stroke-linecap="round"/>${seed % 4 === 0 ? `<g transform="translate(24 24) scale(.42) rotate(20)">${ITEM[seed % 3]}</g>` : ''}`);
export const HOUSE = svg('<ellipse cx="50" cy="86" rx="44" ry="7" fill="#0002"/><path d="M62 42h26v42H62Z" fill="#c23b2a"/><path d="M75 26 92 44H58Z" fill="#7d3020"/><path d="M67 56h16v28H67Z" fill="#fff1d8"/><path d="M67 56l16 28M83 56 67 84" stroke="#c23b2a" stroke-width="2.5"/><path d="M10 44h46v41H10Z" fill="#fff4dc"/><path d="M40 44h16v41H40Z" fill="#ecd9b4"/><path d="M33 14 62 46H4Z" fill="#e2572f"/><path d="M33 14 62 46H42Z" fill="#b94122"/><path d="M44 14h8v17l-8-8Z" fill="#9c7a5c"/><path d="M26 60h13v25H26Z" fill="#8a5430"/><circle cx="36" cy="73" r="1.5" fill="#ffd23f"/><path d="M13 54h9v10h-9ZM44 54h9v10h-9Z" fill="#7ecbe8" stroke="#fff" stroke-width="2"/><circle cx="33" cy="37" r="5" fill="#ffd98a"/><path d="M12 80q4-6 8 0v5h-8ZM44 80q4-6 9 0v5h-9Z" fill="#5bb245"/><circle cx="15" cy="79" r="2" fill="#ff7eb0"/><circle cx="49" cy="79" r="2" fill="#ffd23f"/>', '0 0 96 96');

/* ---------- Belgilar ---------- */
export const ICON = {
  coin: svg('<circle cx="24" cy="24" r="21" fill="#d9920f"/><circle cx="24" cy="22.5" r="19.5" fill="#ffc933"/><circle cx="24" cy="22.5" r="13" fill="none" stroke="#e0a012" stroke-width="3"/><path d="M24 15q7 5 0 15-7-10 0-15Z" fill="#c9830a"/>'),
  basket: svg('<path d="M10 22Q12 4 24 4t14 18" stroke="#8f5d2b" stroke-width="4" fill="none"/><circle cx="17" cy="20" r="7" fill="#e8402f"/><circle cx="30" cy="19" r="8" fill="#ffcf4a"/><path d="M4 21H44L39 43H9Z" fill="#d99a50"/><path d="M4 21H44v5H4Z" fill="#b87632"/><path d="M12 32h24M14 38h20" stroke="#b87632" stroke-width="2.5"/>'),
  leaf: svg('<path d="M7 41Q3 9 42 6q3 37-27 34" fill="#4fa94a"/><path d="M42 6q3 37-27 34Z" fill="#3b8f3f"/><path d="M6 44Q16 26 33 16" stroke="#e4f7cf" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  heart: svg('<path d="M24 42C8 30 4 23 4 15a10 10 0 0 1 20-4 10 10 0 0 1 20 4c0 8-4 15-20 27Z" fill="#ff4f6d"/><path d="M11 14q1-5 6-5" stroke="#ffc2cd" stroke-width="3.5" fill="none" stroke-linecap="round"/>'),
  ok: svg('<path d="M24 3l5 15 15 5-15 5-5 17-5-17-15-5 15-5Z" fill="#fff6a8" stroke="#f5b921" stroke-width="2"/>'),
  no: svg('<circle cx="24" cy="24" r="20" fill="#e8402f"/><path d="M16 16l16 16M32 16 16 32" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'),
  spark: svg('<path d="M24 3l5 15 15 5-15 5-5 17-5-17-15-5 15-5Z" fill="#fff"/>'),
  star: svg('<path d="M24 3l6.5 14 15 2-11 10.5L37.5 45 24 37.5 10.5 45l3-15.5L2.5 19l15-2Z" fill="currentColor"/>'),
  play: svg('<path d="M14 7 40 24 14 41Z" fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>'),
  pause: svg('<path d="M15 9v30M33 9v30" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>'),
  again: svg('<path d="M39 24a15 15 0 1 1-5-11M36 3v12H24" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  arrow: svg('<path d="M6 24H38M27 11 40 24 27 37" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'),
  sound: svg('<path d="M6 18h9L26 8v32L15 30H6Z" fill="currentColor"/><path d="M33 17q5 7 0 14M39 11q9 13 0 26" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  mute: svg('<path d="M6 18h9L26 8v32L15 30H6Z" fill="currentColor"/><path d="M33 18 44 30M44 18 33 30" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>'),
  hand: svg('<path d="M17 25V8a4 4 0 0 1 8 0v12l12 3q6 2 5 8l-2 9q-1 5-7 5H22q-4 0-7-4L6 30q-2-4 2-5 3-1 5 1Z" fill="#fff" stroke="#3a2418" stroke-width="2.5" stroke-linejoin="round"/>'),
};
