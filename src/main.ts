import '@fontsource/rubik/latin-700.css';
import './style.css';
import { CROPS, FOES, LAND_PRICE, LEVELS, RULES, TOOLS, type CardId } from './config';
import { H, W, canUse, dirtyCount, idx, infoOf, isBale, isReady, isStore, newGame, seenByCamera, smokeOver, step, tapCell, tapFoe, xy, type Fx, type Game } from './engine';
import * as art from './art';

const { ICON, svg } = art;
const app = document.getElementById('app')!;
const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const CARDS = [...Object.keys(CROPS), ...Object.keys(TOOLS)] as CardId[];
const costOf = (id: CardId) => infoOf(id).cost;
const cardsOf = (level: number) => CARDS.filter(id => infoOf(id).level <= level);

/* ---------- Holat ---------- */
/** level — o'yinchiga ko'rsatilgan daraja; learned — qaysi harakat necha marta qilingan */
interface Save { g: Game; card: CardId; level: number; learned: Record<string, number>; mute: boolean }
const KEY = 'toza-ferma-2';
const fresh = (): Save => ({ g: newGame(), card: 'hay', level: 1, learned: {}, mute: false });
let S = fresh();
try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d?.g?.cells?.length === W * H) S = d; } catch { /* saqlangan o'yin yo'q */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* xotira yopiq */ } };
let running = false;

/* ---------- Tovush ---------- */
let audio: AudioContext | null = null;
function beep(...notes: number[]) {
  if (S.mute) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    notes.forEach((f, i) => {
      const o = audio!.createOscillator(), v = audio!.createGain(), t = audio!.currentTime + i * 0.08;
      o.type = 'triangle'; o.frequency.value = f;
      v.gain.setValueAtTime(0.12, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(v).connect(audio!.destination); o.start(t); o.stop(t + 0.17);
    });
  } catch { /* tovushsiz ham o'ynaladi */ }
}

/* ---------- Ekran ---------- */
const pos = (x: number, y: number) => `left:${x / W * 100}%;top:${y / H * 100}%`;
let cells: HTMLElement[] = [], drawn: string[] = [];
const foes = new Map<number, HTMLElement>();
let hand: HTMLElement, trayKey = '', hudKey = '', zoneKey = '', carKey = '';

function build() {
  foes.clear(); drawn = []; trayKey = hudKey = zoneKey = carKey = '';
  app.innerHTML = `<main class="game">
    <div class="hud"><div class="pill" id="coins">${ICON.coin}<span></span></div><div class="level" id="level" aria-label="Tabiat darajasi"><i></i><span>${ICON.leaf}<b></b></span></div>
      <button class="round" id="mute" aria-label="Tovush"></button><button class="round" id="pause" aria-label="Pauza">${ICON.pause}</button></div>
    <div class="map" id="map"><div class="streets">${art.STREETS}</div>
      ${S.g.cells.map((c, i) => c.kind === 'road' || c.kind === 'yard' ? '' : `<button class="cell" data-i="${i}" style="${pos(...xy(i))}"></button>`).join('')}
      <div class="big house" style="${pos(0, 0)}">${art.HOUSE}</div><button class="big" id="store" data-i="${idx(0, 2)}" aria-label="G'aramxona: sotish" style="${pos(0, 2)}"></button>
      ${[2, 3].map(q => `<div class="sale" id="sale${q}" style="${pos(q === 2 ? 0 : 4, 6.4)}"><b>${ICON.coin}${LAND_PRICE[q]}</b></div>`).join('')}
      <div id="zones"></div><div class="car tractor" id="tractor"></div><div class="car truck" id="truck" hidden></div><div class="hand" id="hand" hidden>${ICON.hand}</div></div>
    <div class="sort" id="sort" aria-label="Saralangan axlat"></div>
    <div class="tray" id="tray"></div></main>`;
  cells = S.g.cells.map((_, i) => $(`.cell[data-i="${i}"]`));
  hand = $('#hand');
  $('#zones').style.cssText = 'inset:0;pointer-events:none';
  const setMute = () => { $('#mute').innerHTML = S.mute ? ICON.mute : ICON.sound; };
  setMute();
  $('#mute').onclick = () => { S.mute = !S.mute; setMute(); save(); beep(600); };
  $('#pause').onclick = pause;
  const map = $('#map');
  map.onpointerdown = e => {
    if (!running || e.button) return;
    const r = map.getBoundingClientRect(), u = r.width / W;
    const x = (e.clientX - r.left) / u - 0.5, y = (e.clientY - r.top) / u - 0.5; // katak markaziga nisbatan
    const f = S.g.foes.filter(o => !o.happy && o.state !== 'leave').map(o => ({ o, d: Math.hypot(o.x - x, o.y - y) })).sort((a, b) => a.d - b.d)[0];
    if (f && f.d < 0.72) return hitFoe(f.o.id);
    const cx = Math.round(x), cy = Math.round(y);
    if (cx >= 0 && cy >= 0 && cx < W && cy < H) hitCell(idx(cx, cy));
  };
  map.onkeydown = e => {
    const i = (e.target as HTMLElement).dataset?.i;
    if (!i || !running || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    const [x, y] = xy(+i), f = S.g.foes.find(o => !o.happy && o.state !== 'leave' && Math.hypot(o.x - x, o.y - y) < 0.8);
    if (f) hitFoe(f.id); else hitCell(+i);
  };
  draw();
}

const learn = (k: string) => { S.learned[k] = (S.learned[k] ?? 0) + 1; };

function hitFoe(id: number) {
  const f = S.g.foes.find(o => o.id === id)!;
  learn(f.t);
  const el = foes.get(id);
  if (el) { el.classList.add('ouch'); setTimeout(() => el.classList.remove('ouch'), 90); }
  const fx = tapFoe(S.g, id);
  if (fx) show(fx); else beep(220);
  draw();
}
function hitCell(i: number) {
  const g = S.g, c = g.cells[i], coins = g.coins;
  const had = { dirt: !!c.dirt, bale: isBale(c), ready: isReady(c), store: isStore(i) && g.store.length > 0 && !g.truck, land: c.q > 0 && !g.owned[c.q], free: canUse(g, i, S.card) };
  const fx = tapCell(g, i, S.card);
  if (fx?.kind === 'no') { cells[i].classList.remove('shake'); void cells[i].offsetWidth; cells[i].classList.add('shake'); beep(160); draw(); return; }
  if (fx) show(fx);
  if (had.dirt) { learn('clean'); beep(500); }
  else if (had.store) { learn('sell'); beep(230, 230); }
  else if (had.land) { learn('land'); beep(440, 550, 660, 880); }
  else if (had.bale) { learn('bale'); beep(260, 300); }
  else if (had.ready) learn('pick');
  else if (had.free && (g.coins !== coins || c.crop || c.tool)) {
    learn(S.card); beep(330, 420);
    if (S.card in TOOLS && S.card !== 'fence' && S.card !== 'tree') S.card = 'hay'; // kamera, quti va it bittadan qo'yiladi
  }
  draw();
}

function show(f: Fx) {
  if (!document.hidden && $('#map')) {
    const el = document.createElement('div');
    el.className = `fx ${f.kind}`;
    el.style.cssText = pos(f.x, f.y);
    el.innerHTML = f.text ?? (f.kind === 'heart' ? ICON.heart : f.kind === 'ok' ? ICON.ok : f.kind === 'leaf' ? ICON.leaf : ICON.no);
    $('#map').append(el);
    setTimeout(() => el.remove(), 950);
    if (f.item !== undefined) fly(f);
  }
  if (f.kind === 'coin') beep(660, 880); else if (f.kind === 'heart') beep(520, 660, 780); else if (f.kind === 'ok') beep(560, 700); else if (f.kind === 'leaf') beep(620, 820, 980); else if (f.kind === 'no') beep(200, 150);
}
/** Terilgan axlat o'z rangli idishiga uchib tushadi */
function fly(f: Fx) {
  const m = $('#map').getBoundingClientRect(), u = m.width / W, box = $('#sort').children[f.item!], b = box.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'fly'; el.innerHTML = art.waste(f.item!);
  document.body.append(el);
  const x = m.left + (f.x + 0.2) * u, y = m.top + (f.y + 0.2) * u;
  const a = el.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${(x + b.left) / 2}px,${y - 60}px) scale(1.4) rotate(160deg)`, offset: 0.4 }, { transform: `translate(${b.left + 4}px,${b.top + 2}px) scale(.6) rotate(360deg)` }], { duration: 600, easing: 'ease-in' });
  a.onfinish = () => {
    el.remove();
    const now = $('#sort')?.children[f.item!]?.firstElementChild;
    if (!now) return;
    now.classList.add('hit'); setTimeout(() => now.classList.remove('hit'), 350);
    if (f.full) { beep(520, 660, 780, 1040); if (f.item !== 3) $('#coins').animate([{ transform: 'scale(1.25)' }, { transform: 'none' }], 400); }
  };
}

/* ---------- Chizish ---------- */
function draw() {
  const g = S.g;
  const aims = new Set(g.foes.filter(f => f.state === 'walk' || f.state === 'fence').map(f => f.target));
  g.cells.forEach((c, i) => {
    const el = cells[i];
    if (!el) return;
    const own = g.owned[c.q], grown = c.crop ? (c.crop.g < 0.4 ? 0 : c.crop.g < 1 ? 1 : 2) : -1, ready = isReady(c);
    const n = !c.tool ? 0 : c.tool.t === 'tree' ? Math.floor(c.tool.n) : Math.ceil(c.tool.n);
    const key = [own, c.crop?.t, grown, c.dirt?.t, c.dirt?.item, c.tool?.t, n].join();
    if (drawn[i] !== key) {
      drawn[i] = key;
      el.innerHTML = !own ? art.wild(i) : svg(c.kind === 'soil' ? art.SOIL : art.GRASS)
        + (c.crop ? svg(art.crop(c.crop.t, c.crop.g), undefined, 'top') + (grown < 2 ? '<div class="bar"><i></i></div>' : '') : '')
        + (c.tool ? svg(art.tool(c.tool.t, n), undefined, 'top') : '')
        + (c.dirt ? svg(c.dirt.t === 'chem' ? art.chem : art.litter(c.dirt.item)) : '');
      el.setAttribute('aria-label', !own ? 'Sotiladigan yer' : c.dirt ? 'Axlat' : c.crop ? `${CROPS[c.crop.t].name}${ready ? ', tayyor' : ''}` : c.tool ? TOOLS[c.tool.t].name : c.kind === 'soil' ? "Bo'sh yer" : "O't");
      el.classList.toggle('tree', c.tool?.t === 'tree' && n === 1);
    }
    const bar = el.querySelector<HTMLElement>('.bar i');
    if (bar) bar.style.width = `${c.crop!.g * 100}%`;
    el.classList.toggle('ready', ready);
    el.classList.toggle('queued', g.tractor.queue.includes(i));
    el.classList.toggle('sick', !!c.crop && (!!c.dirt || smokeOver(g, i)));
    el.classList.toggle('aim', aims.has(i));
    el.classList.toggle('can', g.coins >= costOf(S.card) && canUse(g, i, S.card));
  });
  drawCars();

  for (const f of g.foes) {
    let el = foes.get(f.id);
    if (!el) { el = document.createElement('div'); $('#map').append(el); foes.set(f.id, el); }
    const look = f.happy ? 'helper' : f.t;
    if (el.dataset.look !== look) { el.dataset.look = look; el.innerHTML = svg(art.FOE[look]) + (f.happy ? '' : '<div class="hp"><i></i></div>'); }
    el.className = `foe ${look}${f.state === 'fence' || f.state === 'dump' ? ' stop' : ''}${!f.happy && f.state !== 'leave' && seenByCamera(g, f) ? ' seen' : ''}${el.classList.contains('ouch') ? ' ouch' : ''}`;
    el.style.cssText = pos(f.x, f.y);
    const hp = el.querySelector<HTMLElement>('.hp');
    if (hp) { hp.style.visibility = f.state === 'leave' || f.hp >= FOES[f.t].taps ? 'hidden' : ''; (hp.firstElementChild as HTMLElement).style.width = `${Math.max(0, f.hp) / FOES[f.t].taps * 100}%`; }
  }
  for (const [id, el] of foes) if (!g.foes.some(f => f.id === id)) { el.remove(); foes.delete(id); }

  const from = LEVELS[g.level - 1], to = LEVELS[g.level] ?? g.xp, dirty = dirtyCount(g), hk = [g.coins, g.xp, dirty, g.sorted, g.owned].join();
  if (hk !== hudKey) {
    hudKey = hk;
    $('#coins span').textContent = `${g.coins}`;
    $('#level b').textContent = `${g.level}`;
    $('#level i').style.width = `${Math.max(12, (to > from ? (g.xp - from) / (to - from) : 1) * 100)}%`;
    // Yer ifloslansa, butun ferma xiralashadi.
    $('#map').style.filter = dirty > 1 ? `saturate(${Math.max(0.35, 1 - dirty * 0.09)})` : '';
    for (const q of [2, 3]) { $(`#sale${q}`).hidden = g.owned[q]; $(`#sale${q}`).style.display = g.owned[q] ? 'none' : ''; $(`#sale${q}`).classList.toggle('yes', g.coins >= LAND_PRICE[q]); }
    $('#sort').innerHTML = g.sorted.map((n, i) => `<div>${art.binIcon(i)}<span class="dots">${Array.from({ length: RULES.recycle }, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</span></div>`).join('');
  }
  drawTray(); drawZones(); drawHand();
}

function drawCars() {
  const { tractor: t, truck: k, store } = S.g, el = $('#tractor'), tk = $('#truck');
  const key = [store, '|', t.load, '|', k?.cargo].join();
  if (key !== carKey) {
    carKey = key;
    $('#store').innerHTML = art.storage(store);
    el.innerHTML = art.tractor(t.load);
    tk.innerHTML = art.truck(k?.cargo ?? []);
  }
  el.style.cssText = pos(t.x, t.y);
  el.classList.toggle('left', t.left);
  el.classList.toggle('go-on', t.path.length > 0);
  tk.style.cssText = k ? pos(k.x, 4) : 'display:none';
  tk.hidden = !k;
  tk.classList.toggle('out', k?.phase === 'out');
  tk.classList.toggle('go-on', !!k && k.phase !== 'load');
}

function drawTray() {
  const g = S.g, open = cardsOf(S.level);
  let hinted = false;
  const key = open.map(id => `${id}${id === S.card}${g.coins >= costOf(id)}${S.learned[id] ? 1 : 0}`).join();
  if (key === trayKey) return;
  trayKey = key;
  $('#tray').innerHTML = open.map(id => {
    const poor = g.coins < costOf(id), hint = !hinted && !S.learned[id] && !poor && id !== S.card;
    if (hint) hinted = true;
    return `<button class="card${id === S.card ? ' on' : ''}${poor ? ' poor' : ''}" data-c="${id}" aria-label="${infoOf(id).name}" aria-pressed="${id === S.card}">${art.card(id)}<span>${ICON.coin}${costOf(id)}</span>${hint ? `<div class="hand">${ICON.hand}</div>` : ''}</button>`;
  }).join('');
  document.querySelectorAll<HTMLElement>('[data-c]').forEach(b => (b.onclick = () => { S.card = b.dataset.c as CardId; beep(440); draw(); }));
}

const RADIUS: Partial<Record<CardId, number>> = { camera: RULES.cameraRadius, tree: RULES.treeRadius, bin: RULES.binRadius, dog: RULES.dogRadius };
function drawZones() {
  const list = S.g.cells.map((c, i) => ({ t: c.tool?.t, i })).filter(o => o.t && (o.t === S.card && RADIUS[o.t]));
  const key = list.map(o => o.i).join() + S.card;
  if (key === zoneKey) return;
  zoneKey = key;
  $('#zones').innerHTML = list.map(o => { const r = RADIUS[o.t!]!, [x, y] = xy(o.i); return `<div class="zone" style="position:absolute;${pos(x + 0.5 - r, y + 0.5 - r)};width:${2 * r / W * 100}%;height:${2 * r / H * 100}%"></div>`; }).join('');
}

/** Matn o'rniga qo'l belgisi: yangi harakatni bir-ikki marta ko'rsatadi */
function drawHand() {
  const g = S.g, few = (k: string, n: number) => (S.learned[k] ?? 0) < n;
  let at: [number, number] | null = null;
  const f = g.foes.find(o => !o.happy && o.state !== 'leave' && few(o.t, 6) && o.x > -0.6 && o.y > -0.6 && o.x < W - 0.4 && o.y < H - 0.4);
  const find = (ok: (i: number) => boolean) => { const i = g.cells.findIndex((_, k) => ok(k)); return i < 0 ? null : (xy(i) as [number, number]); };
  if (f) at = [f.x, f.y];
  if (!at && few('clean', 6)) at = find(i => !!g.cells[i].dirt);
  if (!at && few('sell', 2) && !g.truck && g.store.length >= 3) at = [0.6, 2.6];
  if (!at && few('bale', 5)) at = find(i => isBale(g.cells[i]) && !g.tractor.queue.includes(i));
  if (!at && few('pick', 3)) at = find(i => isReady(g.cells[i]) && !isBale(g.cells[i]));
  const q = few('land', 1) ? [2, 3].find(n => !g.owned[n] && g.coins >= LAND_PRICE[n]) : undefined;
  if (!at && q) at = [q === 2 ? 1 : 5, 6.8];
  if (!at && few(S.card, S.card === 'hay' ? 4 : 1) && g.coins >= costOf(S.card)) at = find(i => canUse(g, i, S.card));
  hand.hidden = !at || !running;
  if (at) hand.style.cssText = pos(...at);
}

/* ---------- Oynalar ---------- */
function sheet(html: string, go: () => void) {
  running = false;
  $('.veil')?.remove();
  const v = document.createElement('div');
  v.className = 'veil';
  v.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  document.body.append(v);
  const b = v.querySelector<HTMLElement>('.go')!;
  b.focus({ preventScroll: true });
  b.onclick = () => { v.remove(); beep(440, 660); go(); };
}
const play = () => { running = true; last = 0; draw(); };

/** Yangi vosita rasmli tenglama bilan tushuntiriladi */
const eq = (a: string, b: string, c: string) => `<div class="eq">${a}<span class="op">${svg('<path d="M24 8V40M8 24H40" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>')}</span>${b}<span class="op">${ICON.arrow}</span>${c}</div>`;
const PIC: Record<CardId, () => string> = {
  hay: () => '', flower: () => eq(art.card('flower'), svg(art.SOIL), ICON.coin),
  wheat: () => eq(art.card('wheat'), art.tractor([]), art.baleIcon('somon')),
  tomato: () => eq(art.card('tomato'), svg(art.SOIL), ICON.coin),
  melon: () => eq(art.card('melon'), svg(art.SOIL), ICON.coin),
  watermelon: () => eq(art.card('watermelon'), svg(art.SOIL), ICON.coin),
  tree: () => eq(art.card('tree'), svg(art.GRASS), art.bigTree),
  fence: () => eq(art.card('fence'), svg(art.FOE.litter), ICON.no),
  camera: () => eq(art.card('camera'), svg(art.FOE.litter), ICON.coin),
  bin: () => eq(art.card('bin'), svg(art.FOE.litter), svg(art.FOE.helper)),
  dog: () => eq(art.card('dog'), svg(art.FOE.chem), ICON.no),
};
function levelUp() {
  const old = S.level;
  S.level = S.g.level;
  save();
  const fresh = cardsOf(S.level).filter(id => infoOf(id).level > old);
  beep(520, 660, 780, 1040);
  if (!fresh.length) { hudKey = ''; return; }
  sheet(`<h1>${S.level}-daraja</h1>${fresh.map(id => `<div class="pic">${PIC[id]()}${infoOf(id).name}</div>`).join('')}
    <button class="go" aria-label="Davom etish">${ICON.play}</button>`, play);
}
function pause() {
  save();
  sheet(`<h1>Toza ferma</h1><button class="go" aria-label="Davom etish">${ICON.play}</button><button class="round" id="again" aria-label="Boshidan boshlash">${ICON.again}</button>`, play);
  const b = $('#again');
  // Tasodifan bosilmasligi uchun ikki marta bosiladi.
  b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = '1'; b.style.background = '#e8402f'; return; } const mute = S.mute; S = { ...fresh(), mute }; save(); $('.veil').remove(); build(); play(); };
}

/* ---------- Vaqt ---------- */
let last = 0, tick = 0;
function frame(t: number) {
  requestAnimationFrame(frame);
  const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
  last = t;
  if (!running || !dt) return;
  for (const f of step(S.g, dt)) show(f);
  draw();
  if ((tick += dt) > 3) { tick = 0; save(); }
  if (S.g.level > S.level) levelUp();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); last = 0; });

build();
play();
requestAnimationFrame(frame);
