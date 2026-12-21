import '@fontsource/rubik/latin-500.css';
import '@fontsource/rubik/latin-700.css';
import './style.css';
import { CFG, REGIONS, type Region } from './config';
import {
  canPlace, droughtOf, emptyBoard, evaluate, fillDesert, finish, fitsAnywhere, isWater, makeDeck, makeRng, place, rotate,
  runDrought, runSmog, runStorm, startTrial, at, type Board, type Piece, type Trial,
} from './engine';
import { ICON, tileSvg } from './tiles';

const N = CFG.size;
const app = document.getElementById('app')!;
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

/* ---------- Holat ---------- */

interface Build { board: Board; deck: Piece[]; cur: Piece | null; hold: Piece | null; discards: number }
type Stage = 0 | 1 | 2;
interface State {
  region: string; build: Build; undo: Build | null;
  trial: Trial | null; stage: Stage; report: { text: string; good: boolean } | null;
}
let S: State | null = null;
let wallet = { money: 0, points: 0, eco: 0 };
let rulesSeen = false;

const KEY = 'ecostan-1';
function save() { try { localStorage.setItem(KEY, JSON.stringify({ S, wallet, rulesSeen })); } catch { /* xotira yopiq bo'lishi mumkin */ } }
try {
  const d = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (d) { S = d.S; wallet = d.wallet; rulesSeen = d.rulesSeen; }
} catch { /* saqlangan o'yin yo'q */ }

const regionOf = (id: string): Region => REGIONS.find(r => r.id === id) ?? REGIONS[0];
const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ' ');

function newGame(id: string) {
  const deck = makeDeck(regionOf(id), makeRng((Math.random() * 2 ** 32) >>> 0));
  const cur = deck.shift()!;
  S = { region: id, build: { board: emptyBoard(), deck, cur, hold: null, discards: CFG.discards }, undo: null, trial: null, stage: 0, report: null };
  render();
  if (!rulesSeen) showRules();
}

/* ---------- Chizish ---------- */

const linksOf = (b: Board, x: number, y: number) =>
  [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => isWater(at(b, x + dx, y + dy)));

function pieceHtml(p: Piece, px: number, gap = 0): string {
  const w = Math.max(...p.map(c => c.x)) + 1, h = Math.max(...p.map(c => c.y)) + 1;
  const has = (x: number, y: number) => isWater(p.find(c => c.x === x && c.y === y)?.t);
  return `<div class="piece" style="grid-template:repeat(${h},${px}px)/repeat(${w},${px}px);gap:${gap}px">${p.map(c =>
    `<div style="grid-area:${c.y + 1}/${c.x + 1}">${tileSvg(c.t, [has(c.x, c.y - 1), has(c.x + 1, c.y), has(c.x, c.y + 1), has(c.x - 1, c.y)])}</div>`).join('')}</div>`;
}

const boardHtml = (b: Board, fresh: number[] = [], storm?: number[][], max = 1) =>
  `<div class="board"><div class="grid" style="--n:${N}">${b.map((t, i) => {
    const x = i % N, y = Math.floor(i / N), p = storm?.[y][x] ?? 0;
    return `<div class="cell${fresh.includes(i) ? ' new' : ''}${p > 0 ? ' sand' : ''}"${p > 0 ? ` style="--d:${y * 0.16}s;--p:${Math.min(0.9, 0.35 + p / max * 0.5)}"` : ''}>${t ? tileSvg(t, linksOf(b, x, y)) : ''}</div>`;
  }).join('')}</div></div>`;

function statsHtml(b: Board, next?: Board) {
  const a = evaluate(b), z = next && evaluate(next), r = regionOf(S!.region);
  const box = (icon: string, name: string, v: number, w?: number, lowIsGood = false) => {
    const d = w === undefined ? 0 : Math.round(w) - Math.round(v);
    const cls = d > 0 !== lowIsGood ? 'up' : 'down';
    return `<div class="stat">${icon} ${name}<b>${Math.round(v)}${d ? ` <i class="${cls}">${d > 0 ? '+' : '−'}${Math.abs(d)}</i>` : ''}</b></div>`;
  };
  return box(ICON.water, 'Suv', a.water, z?.water) + box(ICON.shield, 'Qalqon', a.shield, z?.shield)
    + box(ICON.energy, 'Energiya', a.energy, z?.energy) + box(ICON.drought, 'Quruqlik', droughtOf(a, r), z && droughtOf(z, r), true);
}

function render(fresh: number[] = []) {
  document.body.classList.toggle('trial', !!S?.trial);
  if (!S) home(); else if (S.trial) trialView(); else buildView(fresh);
  save();
}

function home() {
  app.innerHTML = `<main class="home">
    <div class="strip">${(['mountain', 'river', 'forest', 'city', 'wind', 'solar', 'desert'] as const).map(t => tileSvg(t, [false, false, false, false])).join('')}</div>
    <h1>Ecostan</h1>
    <p>Hududni qur, tabiat bilan sanoatni muvozanatda tut va qurg'oqchilik, bo'ron, smogdan omon qol.</p>
    <div class="regions">${REGIONS.map(r => `<button class="region" data-r="${r.id}"><b>${r.name}</b><span>${r.note}</span></button>`).join('')}</div>
    <div class="wallet"><span>${ICON.money} ${fmt(wallet.money)} pul</span><span>${ICON.points} ${fmt(wallet.points)} sanoat ochkosi</span><span>${ICON.eco} ${fmt(wallet.eco)} eko-token</span>
    <button class="btn plain" id="rules">Qoidalar</button></div></main>`;
  app.querySelectorAll<HTMLElement>('[data-r]').forEach(b => (b.onclick = () => newGame(b.dataset.r!)));
  $('#rules').onclick = showRules;
}

const topHtml = (sub: string) => `<header class="top"><h1>${regionOf(S!.region).name}<small>${sub}</small></h1>
  <button class="btn plain" id="rules">Qoidalar</button><button class="btn plain" id="exit">Chiqish</button></header>`;
function bindTop() {
  $('#rules').onclick = showRules;
  $('#exit').onclick = () => ask("O'yindan chiqasizmi?", 'Bu hududdagi qurilish saqlanmaydi.', 'Chiqish', () => { S = null; render(); });
}

/* ---------- 1-faza: qurilish ---------- */

function buildView(fresh: number[]) {
  const g = S!.build, over = !g.cur;
  const fits = g.cur && fitsAnywhere(g.board, g.cur);
  const hint = over ? 'Koloda tugadi. Endi hududni sinaymiz.'
    : fits ? "Bosing — buriladi, torting — maydonga qo'yiladi. Bo'ron yuqoridan keladi."
    : "Bu figuraga joy yo'q: zaxiraga oling, tashlang yoki sinovni boshlang.";
  app.innerHTML = `<main class="game">
    ${topHtml(`1-faza: qurilish · kolodada ${g.deck.length + (g.cur ? 1 : 0)} ta figura`)}
    <div class="stats" id="stats">${statsHtml(g.board)}</div>
    ${boardHtml(g.board, fresh)}
    <div class="slots">
      <button class="slot" id="hold" aria-label="Zaxira bilan almashtirish">${g.hold ? pieceHtml(g.hold, 21) : '<span></span>'}<span>Zaxira</span></button>
      <button class="slot cur" id="cur" aria-label="Joriy figura: bosilsa buriladi">${g.cur ? pieceHtml(g.cur, 29) : '<span></span>'}<span>Joriy</span></button>
      <div class="slot next">${g.deck[0] ? pieceHtml(g.deck[0], 21) : '<span></span>'}<span>Keyingi</span></div>
    </div>
    <div class="tools">
      <button class="btn plain" id="rot" ${over ? 'disabled' : ''}>${ICON.rotate} Burish</button>
      <button class="btn plain" id="undo" ${S!.undo ? '' : 'disabled'}>${ICON.undo} Qaytarish</button>
      <button class="btn plain" id="drop" ${over || !g.discards ? 'disabled' : ''}>${ICON.trash} Tashlash (${g.discards})</button>
    </div>
    <div><p class="hint">${hint}</p><button class="btn wide" id="go" style="margin-top:10px">Sinovni boshlash</button></div>
  </main>`;
  bindTop();
  $('#rot').onclick = turn;
  $('#hold').onclick = swap;
  $('#undo').onclick = () => { S!.build = S!.undo!; S!.undo = null; render(); };
  $('#drop').onclick = () => { remember(); g.discards--; advance(); render(); };
  $('#go').onclick = () => (over ? begin() : confirmTrial());
  bindDrag();
}

const remember = () => { S!.undo = structuredClone(S!.build); };
function advance() {
  const g = S!.build;
  g.cur = g.deck.shift() ?? null;
  if (!g.cur && g.hold) { g.cur = g.hold; g.hold = null; }
}
function turn() { const g = S?.build; if (!g?.cur || S!.trial) return; g.cur = rotate(g.cur); render(); }
function swap() {
  const g = S!.build;
  if (!g.cur || (!g.hold && !g.deck.length)) return;
  remember();
  const old = g.cur;
  if (g.hold) { g.cur = g.hold; g.hold = old; } else { g.cur = g.deck.shift()!; g.hold = old; }
  render();
}

function bindDrag() {
  const slot = $('#cur');
  slot.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); } };
  slot.onpointerdown = e => {
    const g = S!.build, p = g.cur;
    if (!p || e.button) return;
    e.preventDefault();
    const cells = [...app.querySelectorAll<HTMLElement>('.cell')];
    const w = Math.max(...p.map(c => c.x)) + 1, h = Math.max(...p.map(c => c.y)) + 1;
    const lift = e.pointerType === 'touch' ? 1.3 : 0; // barmoq figurani yopib qo'ymasligi uchun
    let ghost: HTMLElement | null = null, target: [number, number] | null = null, last = '';
    try { slot.setPointerCapture(e.pointerId); } catch { /* ba'zi brauzerlarda rad etiladi */ }

    const clear = () => cells.forEach((c, i) => {
      if (c.classList.contains('ok') || c.classList.contains('no')) { c.classList.remove('ok', 'no'); if (!g.board[i]) c.innerHTML = ''; }
    });
    const move = (ev: PointerEvent) => {
      if (!ghost) {
        if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 8) return;
        ghost = document.createElement('div');
        ghost.className = 'drag';
        ghost.innerHTML = pieceHtml(p, cells[0].offsetWidth, 1);
        document.body.append(ghost);
        slot.querySelector<HTMLElement>('.piece')!.style.opacity = '.2';
      }
      const a = cells[0].getBoundingClientRect(), step = cells[1].getBoundingClientRect().left - a.left;
      const left = ev.clientX - w * step / 2, top = ev.clientY - h * step / 2 - (lift ? (lift + h / 2) * step : 0);
      ghost.style.transform = `translate(${left}px,${top}px)`;
      const x = Math.round((left - a.left) / step), y = Math.round((top - a.top) / step);
      const key = `${x},${y}`;
      if (key === last) return;
      last = key; clear();
      const ok = canPlace(g.board, p, x, y);
      target = ok ? [x, y] : null;
      const next = ok ? place(g.board, p, x, y) : undefined;
      for (const c of p) if (at(g.board, c.x + x, c.y + y) !== undefined) {
        const el = cells[(c.y + y) * N + c.x + x];
        el.classList.add(ok ? 'ok' : 'no');
        if (next) el.innerHTML = tileSvg(c.t, linksOf(next, c.x + x, c.y + y));
      }
      $('#stats').innerHTML = statsHtml(g.board, next);
    };
    const end = (ev: PointerEvent) => {
      slot.onpointermove = slot.onpointerup = slot.onpointercancel = null;
      ghost?.remove();
      if (ev.type === 'pointercancel') return render();
      if (!ghost) return turn();
      if (!target) return render();
      remember();
      g.board = place(g.board, p, target[0], target[1]);
      const fresh = p.map(c => (c.y + target![1]) * N + c.x + target![0]);
      advance();
      render(fresh);
    };
    slot.onpointermove = move; slot.onpointerup = end; slot.onpointercancel = end;
  };
}
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'r' && !$('.veil') && !$('.drag')) turn(); });

function confirmTrial() {
  const a = evaluate(S!.build.board), z = evaluate(fillDesert(S!.build.board));
  ask('Sinovni boshlaymizmi?', `Bo'sh ${a.empty} ta katak cho'lga aylanadi: suv ${Math.round(a.water)} dan ${Math.round(z.water)} ga, qalqon ${Math.round(a.shield)} dan ${Math.round(z.shield)} ga, energiya ${Math.round(a.energy)} dan ${Math.round(z.energy)} ga o'zgaradi. Qolgan figuralar ishlatilmaydi.`, 'Boshlash', begin);
}
function begin() { S!.trial = startTrial(S!.build.board, regionOf(S!.region)); S!.stage = 0; S!.report = null; render(); scrollTo(0, 0); }

/* ---------- 2-faza: sinov ---------- */

const STAGES = ["Qurg'oqchilik", "Qum bo'roni", 'Smog'];
let stormShow: { path: number[][]; max: number } | null = null;

function trialView() {
  const t = S!.trial!, s = S!.stage, rep = S!.report;
  const h = Math.max(0, t.happiness), storm = stormShow;
  stormShow = null;
  const slider = (id: string, name: string, max: number) =>
    `<div class="slide"><label for="${id}"><span>${name}</span><b id="${id}-v">0</b></label><input type="range" id="${id}" min="0" max="${max}" value="0" ${max ? '' : 'disabled'}></div>`;
  const vs = (a: [string, string], b: [string, string]) =>
    `<div class="vs"><span>${a[0]} ${a[1]}</span><div class="bar"><i id="va" style="background:#3f9a4a"></i></div><b id="na"></b>
     <span>${b[0]} ${b[1]}</span><div class="bar"><i id="vb" style="background:#d4562f"></i></div><b id="nb"></b></div>`;

  let body = '';
  if (rep) {
    const lost = t.happiness <= 0, end = lost || s === 2;
    body = `<div class="result ${rep.good ? 'good' : 'bad'}">${rep.text}</div>
      <button class="btn wide" id="next">${end ? "Natijani ko'rish" : `Keyingi: ${STAGES[s + 1]}`}</button>`;
  } else if (s === 0) {
    body = `<p>Har bir cho'l katagi suvni quritadi. Nasosga energiya bersangiz, suv ko'payadi. Ortgan suv o'rmon qalqoniga o'tadi.</p>
      ${vs([ICON.water, 'Suv'], [ICON.drought, 'Quruqlik'])}
      ${t.stats.pumpRate ? slider('e1', 'Nasosga energiya', t.energy) : "<p><b>Daryoga ulangan nasos yo'q</b>, shuning uchun energiyani suvga aylantirib bo'lmaydi.</p>"}`;
  } else if (s === 1) {
    body = `<p>Bo'ron yuqoridan pastga yuradi. Tog' uni to'xtatadi, o'rmon qalqon sarflab sekinlashtiradi, qolganini energiya bilan sindirasiz.</p>
      ${vs([ICON.energy, "To'siq"], [ICON.storm, "O'tgan kuch"])}${slider('e1', "Bo'ronga qarshi energiya", t.energy)}`;
  } else {
    body = `<p>Ishlab chiqarish pul va sanoat ochkosi beradi, lekin smogni oshiradi. Tozalash havo qalqonini kuchaytiradi. Bu oxirgi bosqich, energiyani tejash shart emas.</p>
      ${vs([ICON.shield, 'Havo qalqoni'], [ICON.smog, 'Smog'])}
      ${t.stats.buildings ? slider('e1', 'Ishlab chiqarishga energiya', t.energy) : ''}${slider('e2', 'Tozalashga energiya', t.energy)}`;
  }
  app.innerHTML = `<main class="game">
    ${topHtml('2-faza: sinov')}
    <div class="happy">${ICON.heart}<div class="bar"><i style="width:${h}%;background:${h > 50 ? '#7ed957' : h > 20 ? '#f7c52d' : '#ff6b57'}"></i></div><b>Baxt ${h}</b></div>
    ${boardHtml(t.board, [], storm?.path, storm?.max)}
    <section class="panel"><div class="steps">${STAGES.map((n, i) => `<span class="${i < s || (i === s && rep) ? 'done' : i === s ? 'on' : ''}">${n}</span>`).join('')}</div>
      <div class="vs" style="grid-template-columns:1fr 1fr"><span>${ICON.energy} Energiya: <b id="left">${t.energy}</b></span><span>${ICON.shield} O'rmon qalqoni: <b>${Math.round(t.shield)}</b></span></div>
      ${body}${rep ? '' : `<p id="fore" class="result"></p><button class="btn wide" id="run">${['Suvni yuborish', "Bo'ronni qarshilash", 'Yakunlash'][s]}</button>`}
    </section></main>`;
  bindTop();
  if (rep) {
    $('#next').onclick = () => { if (t.happiness <= 0 || s === 2) return showEnd(); S!.stage = (s + 1) as Stage; S!.report = null; render(); };
    return;
  }

  const e1 = $<HTMLInputElement>('#e1'), e2 = $<HTMLInputElement>('#e2');
  const val = (i: HTMLInputElement | null) => (i ? +i.value : 0);
  const show = (a: number, b: number, dmg: number, good: string) => {
    const m = Math.max(a, b, 1);
    $('#va').style.width = `${a / m * 100}%`; $('#vb').style.width = `${b / m * 100}%`;
    $('#na').textContent = `${Math.round(a)}`; $('#nb').textContent = `${Math.round(b)}`;
    $('#fore').className = `result ${dmg ? 'bad' : 'good'}`;
    $('#fore').textContent = dmg ? `Shunday qolsa: Baxt −${dmg}` : good;
    $('#left').textContent = `${t.energy - val(e1) - val(e2)}`;
    for (const i of [e1, e2]) if (i) $(`#${i.id}-v`).textContent = i.value;
  };
  const update = () => {
    if (s === 0) { const d = runDrought(t, val(e1)); show(d.water, d.drought, d.damage, `Suv yetadi, qalqonga +${Math.round(d.surplus)}`); }
    else if (s === 1) { const d = runStorm(t, val(e1)); show(d.blocked, d.passed, d.damage, "Bo'ron to'liq sindiriladi"); }
    else { const d = runSmog(t, val(e1), val(e2)); show(d.air, d.smog, d.damage, `Havo toza qoladi: +${d.next.eco} eko-token, +${fmt(d.next.money)} pul`); }
  };
  // Ikkala slayder bitta energiyani bo'lishadi: biri oshsa, ikkinchisi joy bo'shatadi.
  const share = (a: HTMLInputElement, b: HTMLInputElement | null) => { if (a) a.oninput = () => { if (b && val(a) + val(b) > t.energy) b.value = `${t.energy - val(a)}`; update(); }; };
  share(e1, e2); share(e2, e1);
  update();

  $('#run').onclick = () => {
    const a = val(e1), b = val(e2);
    if (s === 0) {
      const d = runDrought(t, a); S!.trial = d.next;
      S!.report = { good: !d.damage, text: d.damage ? `Suv yetmadi. Baxt −${d.damage}` : `Qurg'oqchilik yengildi. O'rmon qalqoniga +${Math.round(d.surplus)}` };
    } else if (s === 1) {
      const d = runStorm(t, a); S!.trial = d.next; stormShow = { path: d.path, max: d.total / N };
      S!.report = { good: !d.damage, text: d.damage ? `Bo'ron yorib o'tdi. Baxt −${d.damage}` : "Bo'ron maydon oxirigacha yetib bormadi" };
    } else {
      const d = runSmog(t, a, b); S!.trial = d.next;
      S!.report = { good: d.held, text: d.held ? `Havo qalqoni dosh berdi: +${d.next.eco} eko-token` : `Smog qalqonni teshdi. Baxt −${d.damage}` };
    }
    render();
    if (matchMedia('(max-width:859px)').matches) scrollTo({ top: 0, behavior: 'smooth' });
  };
}

/* ---------- Oynalar ---------- */

function sheet(html: string): HTMLElement {
  const v = document.createElement('div');
  v.className = 'veil';
  v.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  document.body.append(v);
  v.querySelector<HTMLElement>('.btn:not(.plain)')?.focus({ preventScroll: true });
  return v;
}
function ask(title: string, text: string, yes: string, fn: () => void) {
  const v = sheet(`<h2>${title}</h2><p>${text}</p><div class="row"><button class="btn plain">Bekor qilish</button><button class="btn">${yes}</button></div>`);
  const [no, ok] = v.querySelectorAll('button');
  no.onclick = () => v.remove();
  ok.onclick = () => { v.remove(); fn(); };
}
function showRules() {
  const rows: [Parameters<typeof tileSvg>[0], string][] = [
    ['river', "<b>Daryo</b> suv beradi. Yonidagi tog' butun daryoni kuchaytiradi, cho'l esa quritadi."],
    ['forest', "<b>O'rmon</b> bo'rondan qalqon beradi. Daryo va boshqa o'rmon yonida kuchliroq, cho'l yonida zaif."],
    ['mountain', "<b>Tog'</b> o'z ustunida bo'ronni to'xtatadi, lekin shamol tegirmonini to'sadi."],
    ['desert', "<b>Cho'l</b> qurg'oqchilikni oshiradi, ammo quyosh va shamol energiyasiga foydali."],
    ['wind', "<b>Shamol tegirmoni</b> dasht va cho'l yonida yaxshi ishlaydi."],
    ['solar', "<b>Quyosh paneli</b> cho'l yonida kuchli, o'rmon soyasida kuchsiz."],
    ['pump', "<b>Nasos</b> daryoga tegib tursa, energiyani suvga aylantiradi. <b>Kanal</b> ajralgan daryolarni ulaydi."],
    ['city', "<b>Shahar</b> daryo va o'rmonni yoqtiradi, pul beradi. <b>Zavod</b> tog' va o'rmonni yoqtiradi, sanoat ochkosi beradi. Ikkalasi ham smog chiqaradi."],
  ];
  const v = sheet(`<h2>Qanday o'ynaladi</h2><p>Figuralarni maydonga joylab ekotizim quring. Bo'sh qolgan kataklar cho'lga aylanadi, keyin uchta ofat keladi. Baxt 0 dan yuqori qolsa, yutasiz.</p>
    <div class="rules">${rows.map(([t, s]) => `<div>${tileSvg(t)}<span>${s}</span></div>`).join('')}</div><button class="btn wide">Tushunarli</button>`);
  v.querySelector('button')!.onclick = () => { rulesSeen = true; save(); v.remove(); };
}
function showEnd() {
  const t = S!.trial!, f = finish(t), id = S!.region;
  const loot = `<div class="loot"><span>${ICON.money}<b>${fmt(f.money)}</b>pul</span><span>${ICON.points}<b>${fmt(f.points)}</b>sanoat ochkosi</span><span>${ICON.eco}<b>${fmt(f.eco)}</b>eko-token</span></div>`;
  const v = sheet(f.win
    ? `<h2>Muvozanat topildi</h2><p>${t.region.name} omon qoldi. Qolgan ${t.happiness} Baxt mukofotni oshirdi.</p>${loot}<div class="row"><button class="btn plain">Hududlar</button><button class="btn">Yana o'ynash</button></div>`
    : `<h2>Hudud dosh bermadi</h2><p>Baxt ${STAGES[S!.stage].toLowerCase()} bosqichida tugadi. ${["Bo'sh katakni kamroq qoldiring va daryoni tog' yoniga qo'ying.", "Har bir ustunda tog' yoki o'rmon bo'lishiga harakat qiling.", 'Smog uchun energiya saqlab qoling.'][S!.stage]}</p><div class="row"><button class="btn plain">Hududlar</button><button class="btn">Qayta urinish</button></div>`);
  const [back, again] = v.querySelectorAll('button');
  const close = () => { v.remove(); wallet.money += f.money; wallet.points += f.points; wallet.eco += f.eco; };
  back.onclick = () => { close(); S = null; render(); };
  again.onclick = () => { close(); newGame(id); };
}

render();
