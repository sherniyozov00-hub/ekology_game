declare const __YIG__: string;
import '@fontsource/rubik/latin-700.css';
import './fast';
import './style.css';
import * as THREE from 'three';
import { laneEast, COMBINE, PTO, STATIONS, isYard, KITS, KIT_AT, SEEDS, type CropId, type FieldCrop, START, HALL, PENS, BEASTS, PRODUCE, STOCK, type Stock, CROPS, FIELDS, GARAGE, MARKET, PAINTS, RULES, STORAGE, TOOLS, TRACTORS, VALLEY, riverX, type Beast, type ToolId, BARN, atStore } from './config';
import { GIFTS, GOALS, WEEK, have, roll, takeGift, takeGoal, takeWeek, today, waiting, weekHave } from './daily';
import { hasPhone, isOn, plan as planNotes, setWish, wish } from './remind';
import { Gate } from './gate';
import { Builds, SITES, buildModel, type BuildId } from './builds';
import { burn, buyBeast, buyFuel, fills, ready, engine, fine, fuelCost, fuelPrice, lasts, litres, mods, neighbour, per100, petrol, room, spec, tank, tankOf, thirst, rides, away as awayFrom, clock as hours, starter, type Away, cellAt, claimLand, fieldAt, grow, flowTime, halfOf, heavy, plowHere, thirsty, info, rainOn, isBig, giveFeed, loadMax, nature, pour, waterCost, waterMax, buyWater, buySeed, enrich, needsWater, yieldOf, prize, claim, newFarm, newLog, nextTask, pack, upgrade, work, worth, type Farm, type Task, type Mode, before, buyDori, pest, sellDon, useful, type Dori , bestKit, fixCost, wearRate } from './farm';
import { canopy, garageBox, inGarage, roofed } from './garage';
import { flowDir, jetsOf } from './irrigation';
import { desktop } from './pc';
import { redeem } from './promo';
import { BARRENS, DUMPS, EKO, FIRES, FIRE_R, FLAMES, RECYCLE, burnStep, clean as tidy, douse, dropWaste, green as healed, health, holes, itemAt, loadWaste, luck, planted, settleSites, sick } from './eko';
import { EkoView } from './ekoview';
import { SPOTS as HAUL_AT, acceptHaul, dropHaul, fillHauls, haulGoal, haulStop, hired, meters, type Haul } from './haul';
import { CLIENTS, UNIT, deliver, fillOrders, loadFor, orderAt, orderPay, priceOf, rate as dayRate } from './orders';
import { Radio } from './radio';
import { LEVELS, board, cleanName, climb, fetchTop, levelOf, live, rivals, score, someName, type Row } from './rating';
import { box, turnScreen, xy } from './yon';
import { Weather } from './weather';
import { Splashes } from './rain';
import { Station, tone, wetTone } from './sensors';
import { Life } from './life';
import { flowWater } from './water';
import { pools, wetable } from './streets';
import { FAB, inFab, ROAD, BASES, CANALS, CROSSES, FLUMES, PADS, POND, ROADS, TRACKS, VILLAGES, nearWater, onBridge, verge } from './map';
import { Herd, portrait } from './farmyard';
import { Sound } from './sound';
import { FRUIT, cropPic, shiny as juicy, stagePic } from './plants';
import { plants } from './ekin';
import { Photo } from './photo';
import { NewYear, festive } from './bayram';
import { Shop } from './shop';
import { Furrow, type Spot3 } from './soil';
import { natureReady } from './nature';
import { choose, follow, type Pass } from './gps';
import { Pouring, stationNight } from './zapravka';
import { nearStand, sight as standSight } from './fabrika';
import { MORE, STANDS } from './winners';
import { som, soms } from './som';
import { INNER, type PartId, type Tune } from './tunes';
import pics from './pics.json';
import { kitModel, kitTable } from './kits';
import { detail, fused, group, loadModels, model, still } from './models';
import { partBales, stepBale, type Env } from './physics';
import { NOZZLES, crossed, around, addWall, moveWall, buildWorld, indoors, addPost, allowedAt, groundY, hitAt, inField, onDirt, onRoad, onWalk, rideY, footprints, soft, surfaceAt, tilth, appleTree, type Wall } from './world';
import { Lawn, lawnLight } from './lawn';
import { Forest, Grass, TRUNK, blow, type Species, type Spot } from './trees';
import { PIPE, WHEELS, gloss, paint } from './tractorModel';
import { settle } from './settle';
import { SPOTS, beam } from './tuning';
import { Mirror, Shield } from './mirror';
import { FarShade, alone, grime, reflection, sharpen, shiny, skyDome, steady } from './look';
import { solar } from './streets';
import { Bus, route, LOOP, busGloss } from './bus';
import { nightWindows, villageGloss } from './village';
import { Bits, Dust, FieldView, Goods, RIGS, Rain, Tractor, bodies, goodsModel, litterModel, storeSlot, Fly } from './actors';

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const svg = (d: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
/** Menyu tugmalari */
const UI = (() => { const s = (d: string) => `<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`; return {
  menu: s('<path d="M4 6.500h16M4 12h16M4 17.500h16"/>'), close: s('<path d="M6 6l12 12M18 6 6 18"/>'), map: s('<path d="M3 6.500 9 4l6 2.500L21 4v13.500L15 20l-6-2.500L3 20zM9 4v13.500M15 6.500V20"/>'), full: s('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
  gps: s('<path d="M12 3 19 20l-7-4-7 4z"/>'), lock: s('<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"/>'), paw: s('<path d="M6.500 8.500C4 8 3 5.500 3.500 4c1.500 1.500 3 1.600 5 1.700h7c2-.1 3.500-.2 5-1.700.5 1.500-.5 4-3 4.500M6.500 8c0 3 1 5 1.700 7.500.6 2.500 1.600 4.500 3.800 4.500s3.200-2 3.800-4.500C16.500 13 17.500 11 17.500 8M9 16.500c1-1 5-1 6 0M9.500 11v.6M14.500 11v.6"/>'), cart: s('<path d="M4 9.500 5.500 4h13L20 9.500M4 9.500a2.700 2.700 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0 2.700 2.700 0 0 0 5.300 0M5.500 12.500V20h13v-7.500"/>'), dawn: s('<path d="M3 18h18M6.500 18a5.500 5.500 0 0 1 11 0M12 4v4M4.500 9.500l2 2M19.500 9.500l-2 2M9.500 21.500h5"/>'), cloud: s('<path d="M7 14.500a4 4 0 0 1 .5-8 5 5 0 0 1 9.300 1.500 3.300 3.300 0 0 1 .4 6.500M8.500 17.500l-1 3M12.500 17.500l-1 3M16.500 17.500l-1 3"/>'),
  bell: s('<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4"/>'), pen: s('<path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19z"/>'), gift: s('<path d="M4 11h16v9.500H4zM3 7.500h18V11H3zM12 7.500v13M12 7.500C9 7.500 7 6.500 7 4.800 7 3 9.500 2.800 12 7.500 14.500 2.800 17 3 17 4.800c0 1.700-2 2.700-5 2.700"/>'),
  cup: s('<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.500c0 3.500 1.500 5 3.800 5M17 6h3.500c0 3.500-1.500 5-3.800 5M12 15v4M8 20h8"/>'), photo: s('<rect x="3" y="4.500" width="18" height="15" rx="2.500"/><circle cx="8.500" cy="9.500" r="1.700"/><path d="M3.500 17l5-4.500 3.500 3 3.500-4 5 5"/>'), caps: s('<rect x="2.500" y="6" width="19" height="12" rx="2.500"/><path d="M6.500 10h.01M10.200 10h.01M13.900 10h.01M17.600 10h.01M8 14h8"/>') }; })();
const ICON = {
  bug: svg('<path d="M14 14 8 8M34 14l6-6M10 25H3M45 25h-7M13 35l-6 6M35 35l6 6" stroke="#2a1a12" stroke-width="4" stroke-linecap="round"/><ellipse cx="24" cy="28" rx="13" ry="16" fill="#e04a1e"/><path d="M24 14v30" stroke="#8f2a10" stroke-width="3"/><circle cx="24" cy="12" r="7" fill="#2a1a12"/><g fill="#5c1a0a"><circle cx="18" cy="24" r="2.800"/><circle cx="30" cy="24" r="2.800"/><circle cx="18" cy="34" r="2.800"/><circle cx="30" cy="34" r="2.800"/></g>'),
  bio: svg('<path d="M18 5h12v7l5 7v22a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3V19l5-7Z" fill="#e9f5dc" stroke="#4c8a2f" stroke-width="2.500"/><path d="M13 25h22v13H13Z" fill="#6cc04a"/><path d="M17 35Q17 26 31 26q0 10-14 9Z" fill="#fff"/><path d="M17 36l8-6" stroke="#4c8a2f" stroke-width="2"/>'),
  chem: svg('<path d="M18 5h12v7l5 7v22a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3V19l5-7Z" fill="#fbe3dc" stroke="#a2301c" stroke-width="2.500"/><path d="M13 25h22v13H13Z" fill="#e0482c"/><path d="M24 26v6" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/><circle cx="24" cy="35.500" r="1.900" fill="#fff"/>'),
  coin: svg('<path d="M9 17h33v20H9z" fill="#1f7a45"/><rect x="5" y="11" width="35" height="22" rx="3" fill="#4fbf6d" stroke="#1c6b3c" stroke-width="2.500"/><circle cx="22.500" cy="22" r="6.500" fill="#d9f5c9"/><path d="M22.500 26.500q-5-4 0-9 5 5 0 9Z" fill="#2f8f4a"/><path d="M10 16v3M35 25v3" stroke="#d9f5c9" stroke-width="3" stroke-linecap="round"/>'),
  fuel: svg('<path d="M9 42V9a4 4 0 0 1 4-4h13a4 4 0 0 1 4 4v33Z" fill="#e8811a"/><rect x="13" y="10" width="13" height="10" rx="2" fill="#fff3dc"/><path d="M6 42h27" stroke="#fff3dc" stroke-width="4" stroke-linecap="round"/><path d="M30 24h4a3 3 0 0 1 3 3v7a3.500 3.500 0 0 0 7 0V17l-7-7" stroke="#fff3dc" stroke-width="3.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  hall: svg('<path d="M5 42V23C5 11 14 6 24 6s19 5 19 17v19Z" fill="#bfe6d6" stroke="#2f7d3a" stroke-width="3" stroke-linejoin="round"/><path d="M5 24h38M14.500 8.500V42M33.500 8.500V42" stroke="#2f7d3a" stroke-width="2.500"/><path d="M18 42V30h12v12Z" fill="#2f7d3a"/><path d="M24 27c-5-4-5-9 0-13 5 4 5 9 0 13Z" fill="#57b13c"/>'),
  warn: svg('<path d="M24 5 45 42H3Z" fill="#ffc42e" stroke="#8a4a08" stroke-width="3" stroke-linejoin="round"/><path d="M24 18v11" stroke="#3a1d04" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="36" r="2.800" fill="#3a1d04"/>'),
  leaf: svg('<path d="M7 41Q3 9 42 6q3 37-27 34" fill="#6cc04a"/><path d="M42 6q3 37-27 34Z" fill="#4fa53c"/><path d="M6 44Q16 26 33 16" stroke="#e4f7cf" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  horn: svg('<path d="M8 19h8L34 9v30L16 29H8Z" fill="currentColor"/><path d="M40 17q4 7 0 14" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  spanner: svg('<path d="M30 6a11 11 0 0 0-9 15L6 36a5 5 0 0 0 7 7l15-15A11 11 0 0 0 43 15l-7 7-7-2-2-7Z" fill="#8b98a1" stroke="#4b565e" stroke-width="2.5" stroke-linejoin="round"/>'),
  view: svg('<path d="M9 15h7l3-5h10l3 5h7a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V18a3 3 0 0 1 3-3Z" fill="#fff"/><circle cx="24" cy="26.5" r="9" fill="#2b2116"/><circle cx="24" cy="26.5" r="5.5" fill="#0f9aa0"/><circle cx="22" cy="24.5" r="1.8" fill="#fff"/>'),
  back: svg('<path d="M24 6v8" stroke="#2b5e66" stroke-width="4" stroke-linecap="round"/><rect x="4" y="14" width="40" height="20" rx="9" fill="#cfe8f2" stroke="#2b5e66" stroke-width="4"/><path d="M20 34 22.500 20h3L28 34z" fill="#596069"/><path d="M9 29c3-5 6-5 9-2M30 27c3-4 6-4 9 1" stroke="#4ea63a" stroke-width="3" fill="none"/>'),
  cab: svg('<circle cx="24" cy="24" r="18" fill="none" stroke="#fff" stroke-width="5"/><circle cx="24" cy="24" r="5" fill="#fff"/><path d="M24 26v14M20 23 7 20M28 23l13-3" stroke="#fff" stroke-width="5"/>'),
  drop: svg('<path d="M24 4Q42 26 38 34a14.500 14.500 0 0 1-28 0Q6 26 24 4Z" fill="#3aa7ea"/><path d="M17 27q-2 9 6 12" stroke="#d3f0ff" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  clock: svg('<circle cx="24" cy="24" r="18" fill="none" stroke="#f0c26a" stroke-width="4.500"/><path d="M24 13v12l8 5" stroke="#f0c26a" stroke-width="4.500" fill="none" stroke-linecap="round"/>'),
  shop: svg('<path d="M5 22 24 7l19 15v20H5Z" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><path d="M14 42V28h20v14M14 35h20" stroke="currentColor" stroke-width="4.500" fill="none"/>'),
  note: svg('<path d="M18 36V11l22-5v25" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><ellipse cx="13" cy="36" rx="7" ry="5.500" fill="currentColor"/><ellipse cx="35" cy="31" rx="7" ry="5.500" fill="currentColor"/>'),
  bot: svg('<rect x="8" y="16" width="32" height="24" rx="7" fill="#8fa3ad"/><path d="M24 16V8" stroke="#8fa3ad" stroke-width="4"/><circle cx="24" cy="7" r="4" fill="#8fa3ad"/><circle cx="17" cy="27" r="4" fill="#1b2226"/><circle cx="31" cy="27" r="4" fill="#1b2226"/>'),
  sound: svg('<path d="M6 18h9L26 8v32L15 30H6Z" fill="currentColor"/><path d="M33 17q5 7 0 14M39 11q9 13 0 26" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  soil: svg('<path d="M4 30h40v12H4z" fill="#8a5a34"/><path d="M4 30h40v5H4z" fill="#5f3b1f"/><path d="M24 30V13" stroke="#6cc04a" stroke-width="4.500" stroke-linecap="round"/><path d="M24 19Q10 19 10 7q14 0 14 12Zm0 4q14 0 14-12-14 0-14 12Z" fill="#7ddb4f"/>'),
  temp: svg('<path d="M18 27V11a6 6 0 0 1 12 0v16a10 10 0 1 1-12 0Z" fill="#f3ead9"/><circle cx="24" cy="35" r="6" fill="#ff6a4d"/><path d="M24 34V15" stroke="#ff6a4d" stroke-width="4.500" stroke-linecap="round"/>'),
  wind: svg('<g fill="#bfe6f5"><path d="M24 22Q19 5 28 4q7 3-1 18Z"/><path d="M24 22Q19 5 28 4q7 3-1 18Z" transform="rotate(120 24 24)"/><path d="M24 22Q19 5 28 4q7 3-1 18Z" transform="rotate(240 24 24)"/></g><circle cx="24" cy="24" r="4.500" fill="#fff"/>'),
  star: svg('<path d="M24 4l6 13 14 1.500-10.500 9.500 3 14L24 35l-12.500 7 3-14L4 18.500 18 17Z" fill="#ffc42e" stroke="#c98a0a" stroke-width="2.500" stroke-linejoin="round"/>'),
  bag: svg('<path d="M15 8h18l-3 6q12 10 10 22-1 7-8 7H16q-7 0-8-7-2-12 10-22Z" fill="#c9a56c" stroke="#8a6a3c" stroke-width="2.500" stroke-linejoin="round"/><path d="M17 14h14" stroke="#8a6a3c" stroke-width="3"/><path d="M24 36V25q-6 0-6-6 6 0 6 6 0-6 6-6 0 6-6 6" fill="#5da63c" stroke="#4a8a2e" stroke-width="1.500"/>'),
  mute: svg('<path d="M6 18h9L26 8v32L15 30H6Z" fill="currentColor"/><path d="M33 18 44 30M44 18 33 30" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>'),
};

/** Rul: barmoq bilan ushlab aylantiriladi */
const WHEEL = `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="84" fill="none" stroke="#14181b" stroke-width="27"/><circle cx="100" cy="100" r="84" fill="none" stroke="#343c43" stroke-width="20"/><circle cx="100" cy="100" r="91" fill="none" stroke="#5b656d" stroke-width="2.5" opacity=".8"/>
  <path d="M27 84Q60 76 74 82L126 82Q140 76 173 84L172 112Q142 108 128 122L112 174 88 174 72 122Q58 108 28 112Z" fill="#2a3137"/><path d="M34 90Q60 83 76 88L124 88Q140 83 166 90" fill="none" stroke="#56616a" stroke-width="3"/>
  <g class="mid"><circle cx="100" cy="102" r="31" fill="#0f9aa0"/><circle cx="100" cy="102" r="31" fill="none" stroke="#0a6167" stroke-width="4"/><g transform="translate(83.5 85.500) scale(.68)" color="#fff">${ICON.horn.replace(/<\/?svg[^>]*>/g, '')}</g></g><path d="M91 5h18v24H91z" fill="#ffc42e"/>
  ${Array.from({ length: 22 }, (_, i) => { const t = (i + 0.5) / 22 * 6.283; return `<circle cx="${(100 + 84 * Math.cos(t)).toFixed(1)}" cy="${(100 + 84 * Math.sin(t)).toFixed(1)}" r="1.8" fill="#5b656d"/>`; }).join('')}</svg>`;
const pedal = (up: boolean) => `<svg viewBox="0 0 80 110" aria-hidden="true"><rect x="3" y="3" width="74" height="104" rx="17" class="pd"/><path d="${up ? 'M40 24 62 52H18Z' : 'M40 86 18 58H62Z'}" class="pa"/>${(up ? [66, 78, 90] : [22, 34, 46]).map(y => `<path d="M18 ${y}H62" class="pl"/>`).join('')}</svg>`;

/** Gidravlika richagi: yuqorida — vosita ko'tarilgan, pastda — yerga tushgan */
const LEVER = `<svg viewBox="0 0 60 84" aria-hidden="true"><rect x="3" y="3" width="54" height="78" rx="14" class="lp"/><rect x="25" y="14" width="10" height="56" rx="5" fill="#0d1012"/><path d="M12 24l6-8 6 8M12 60l6 8 6-8" transform="translate(-5 0)" class="la"/><g class="lk"><rect x="21" y="17" width="18" height="6" rx="3" fill="#8b959c"/><rect x="15" y="12" width="30" height="17" rx="8" fill="#e23d2c"/><rect x="20" y="15" width="20" height="4" rx="2" fill="#ff8f7d"/></g></svg>`;

/* ---------- Saqlash ---------- */
const KEY = 'toza-ferma-3d-1';
let crisp: 'auto' | 'max' | 'fast' = 'auto';
let fm: Farm = newFarm(), mute = false, fresh = true;
try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d?.fm?.fields?.length) { fm = upgrade(d.fm); fresh = false; mute = !!d.mute; if (['auto', 'max', 'fast'].includes(d.crisp)) crisp = d.crisp; } } catch { /* saqlangan o'yin yo'q */ }
if (fresh) starter(fm);
/** O'yin yopiq turgan vaqt: ekinlar shu orada ham o'sgan bo'ladi */
let back: Away | null = null; const testing = location.hash.startsWith('#test'); if (fm.seen && !testing) back = awayFrom(fm, (Date.now() - fm.seen) / 1000); fm.seen = Date.now();
let wiped = false;
const save = () => { if (wiped) return; try { localStorage.setItem(KEY, JSON.stringify({ fm: pack(fm), mute, crisp })); } catch { /* xotira yopiq */ } };

/* ---------- Tovush ---------- */
const snd = new Sound(); let ac: AudioContext | null = null;
function wake() { snd.wake(); snd.setMute(mute); try { ac ??= new AudioContext(); void ac.resume(); } catch { /* tovushsiz */ } }
/** Tugma ohanglari: faqat interfeys uchun, past ovozda */
function beep(...n: number[]) {
  if (mute || !ac) return;
  n.forEach((f, i) => { const o = ac!.createOscillator(), g = ac!.createGain(), t = ac!.currentTime + i * 0.08; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g).connect(ac!.destination); o.start(t); o.stop(t + 0.19); });
}

/** 12500 → 12 500 */
const money = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f');
const thud = (v: number) => { snd.play('clang', { gain: Math.min(0.9, 0.12 + v * 0.1), rate: 0.95 - Math.min(0.4, v * 0.05) }); snd.play('door', { gain: Math.min(0.9, 0.15 + v * 0.09), rate: 0.6 }); };

async function start() {
  turnScreen($('#app'));
  /** Garajdan ko'rinadigan narsalar (near) yoki qolgani: birinchi navbatda faqat keraklisining shaderi tayyorlanadi, qolgani garaj ochilgach orqa fonda. Shunda o'yin tezroq ochiladi */
  const crew = (near: boolean) => {
    const box = new THREE.Object3D(), list: THREE.Object3D[] = [], done = new Set<string>(), sp = new THREE.Sphere(), walk = (o: THREE.Object3D, shown: boolean) => {
      shown &&= o.visible; const m = o as THREE.Mesh; if (m.isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine || (o as THREE.Sprite).isSprite) {
        let close = shown; if (close && m.geometry && !(m as unknown as THREE.InstancedMesh).isInstancedMesh && o.frustumCulled) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); sp.copy(m.geometry.boundingSphere!); o.updateWorldMatrix(true, false); sp.applyMatrix4(o.matrixWorld); close = Math.hypot(sp.center.x - START.x, sp.center.z - START.z) - sp.radius < 150; }
        const mat = m.material as THREE.Material, key = `${Array.isArray(mat) ? o.uuid : mat.uuid}${(m as unknown as THREE.InstancedMesh).isInstancedMesh ? 'i' : ''}${(m as unknown as THREE.InstancedMesh).instanceColor ? 'c' : ''}`; if (close === near && !done.has(key)) { done.add(key); list.push(o); }
      } for (const c of o.children) walk(c, shown); };
    walk(scene, true); box.children = list.map(o => { const c = Object.create(o) as THREE.Object3D; c.children = []; return c; }); return box;
  };
  // Yuklanish chizig'i: har bosqichdan keyin siljiydi. Videokarta shaderlarni shu orada parallel tayyorlab boradi (warm)
  const bar = (n: number) => { $<HTMLElement>('#load i').style.width = `${n}%`; }, stage = async (n: number, warm = true) => { if (warm) renderer.compile(crew(true), camera, scene); bar(n); await new Promise(r => setTimeout(r, 16)); };
  // Tugma va uzoqdagi daraxt rasmlari tayyor turadi (src/pics.json). #bake: qaytadan chizib olish uchun
  const bake = location.hash.includes('bake'), shots: { icon: Record<string, string>; side: Record<string, string> } = bake ? { icon: {}, side: {} } : pics, sides: Record<string, HTMLImageElement> = {};
  const drawn = Promise.all(Object.entries(shots.side).map(async ([k, src]) => { const im = new Image(); im.src = src; try { await im.decode(); sides[k] = im; } catch { /* o'zi chizadi */ } }));
  await loadModels('./models.glb', f => { bar(3 + f * 32); });
  const app = $('#app');
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); sharpen(renderer); renderer.debug.checkShaderErrors = location.hash.startsWith('#test');   // o'yinchida tekshiruv shart emas: ochilishni sekinlashtiradi
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = THREE.PCFShadowMap;
  // Barg chetidagi yarim shaffof nuqtalar sahifa foni bilan aralashib, oqarib ko'rinmasligi uchun qora fon
  renderer.domElement.style.background = '#000'; app.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.5, 1500);
  const hemi = new THREE.HemisphereLight(0xdff1ff, 0x8a9a5a, 1.7), sun = new THREE.DirectionalLight(0xfff0cf, 2.6);
  const phone = matchMedia('(pointer: coarse)').matches;   // telefonda yengilroq sozlama bilan boshlanadi
  /* Tiniqlik: ekran nuqtalari qanchalik zich chiziladi. "Avto" da qurilma ko'targanicha oshadi, qiynalsa pasayadi */
  const dpr = devicePixelRatio || 1, TOPS = { auto: phone ? Math.min(dpr, 2.75) : Math.max(1.5, Math.min(dpr, 2.5)), max: phone ? Math.min(dpr, 3) : Math.max(2, dpr), fast: Math.min(dpr, phone ? 1.5 : 1) }, LOW = phone ? Math.min(dpr, 1.25) : 0.8;
  let ratio = crisp === 'auto' ? (phone ? Math.min(dpr, 2.1) : Math.max(1.25, Math.min(dpr, 2))) : TOPS[crisp], stuckAt = 9, calm = 0;
  // Shu telefon o'tgan safar qanday tiniqlikni ko'targan bo'lsa, o'yin o'sha yerdan boshlanadi: har ochilishda qotib turmaydi. Yengillashtirilgan ko'rinish bir haftadan keyin qayta sinab ko'riladi
  const PACE = KEY + '-tez'; let pace: { r: number; t: number; thin?: boolean; dark?: boolean } | null = null; try { pace = JSON.parse(localStorage.getItem(PACE) || 'null'); } catch { /* yo'q */ } if (!pace || !(pace.r > 0) || Math.abs(Date.now() - pace.t) > 6048e5 || crisp !== 'auto') pace = null; if (pace) ratio = Math.max(LOW, Math.min(TOPS.auto, pace.r));
  let lean = false, dark = false; const learn = () => { if (crisp === 'auto') try { localStorage.setItem(PACE, JSON.stringify({ r: ratio, thin: lean, dark, t: pace?.t ?? Date.now() })); } catch { /* xotira yopiq */ } };
  // O'lcham videokarta hali bo'sh paytda beriladi, keyin kutib turilmaydi
  let sized = [app.clientWidth, app.clientHeight, ratio]; renderer.setDrawingBufferSize(sized[0], sized[1], ratio);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 2048 : 3072); sun.shadow.radius = 1.5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.035;
  const NEAR = 38; Object.assign(sun.shadow.camera, { left: -NEAR, right: NEAR, top: NEAR, bottom: -NEAR, near: 10, far: 260 });   // yaqin soya aniq, naridagisi FarShade da
  scene.add(hemi, sun, sun.target);
  scene.fog = new THREE.Fog(0xbfe0f2, 160, 900);

  settle(scene);

  /* Osmon va bulutlar */
  const sky = skyDome(); scene.add(sky);

  /* Tungi chiroqlar: bitta nur, traktorga biriktiriladi. Doim sahnada turadi, kunduzi kuchi nol. Shaderlar chiroqlar soniga bog'liq, shuning uchun dunyodan oldin qo'shiladi */
  const lamp = new THREE.SpotLight(0xfff6e4, 0, 90, 0.66, 0.85, 1); scene.add(lamp, lamp.target);
  { const env = reflection(renderer); gloss(env, 1); busGloss(env, 1); villageGloss(env, 1); solar.envMap = env; } await stage(40, false);
  await natureReady(); const world = buildWorld(scene); await stage(60);
  const goods = goodsModel(), tractor = new Tractor(scene, goods);
  await document.fonts?.load('700 34px Rubik').catch(() => null);
  const kit = plants(FRUIT, juicy), views = FIELDS.map((_, k) => new FieldView(scene, k, kit)), solids = still.build(scene);
  const loose = new Goods(scene, goods, 200), stack = new Goods(scene, goods, RULES.storage + 4), rain = new Rain(scene), bits = new Bits(scene);
  // Shudgor notekis va yumshoq, boronalangan yer tekis
  tilth.at = (x, z) => { const k = fieldAt(x, z); if (k < 0 || !fm.fields[k].own) return [0.03, 1]; return ([[0.05, 0.9], [0.1, 0.45], [0.16, 0.8], [0.15, 2.1], [0.03, 0.8], [0.11, 1.6], [0.05, 0.6], [0.09, 0.5], [0.02, 0.35]] as [number, number][])[fm.fields[k].look[cellAt(k, x, z)]] ?? [0.05, 0.8]; };
  // Ulanmagan aravalar ayvonda turadi
  const parked = new Map<ToolId, THREE.Object3D>();
  let sunk = false;   // vosita richag bilan yerga tushirilganmi
  /** Ayvondagi joyi: [bo'lma, o'ngga siljish, orqa devordan masofa]. Vosita turgan bo'lma to'siq, u ulangan bo'lsa bo'lma bo'sh: traktor kirib to'xtaydi */
  const BAYS_AT: [ToolId, number, number, number][] = [['plow', 0, 0, 7.6], ['harrow', 1, 0, 5], ['planter', 2, 0, 5.6], ['baler', 3, 0, 5.6], ['digger', 4, 0, 7.4], ['leveler', 5, 0, 9.4], ['mower', 6, 0, 3.4], ['sprayer', 7, -1.5, 3.6], ['picker', 7, 1.55, 7]], blocks = new Map<ToolId, Wall>();
  /** Traktor hali o'sha joyda turgan bo'lsa, vosita uning ustiga qo'yilmaydi: traktor chiqib ketgach joyiga tushadi */
  let bayWait = 0; const onTop = (b: THREE.Box3) => [[0, 1.5], [1.6, 1.3], [3, 1.3], [-3, 1.6], [-5, 1.5]].some(([k, r]) => { const x = fm.x + Math.sin(fm.a) * k, z = fm.z + Math.cos(fm.a) * k; return x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r; });
  const showParked = () => { bayWait = 0; BAYS_AT.forEach(([id, bay, dx, dz]) => {
    let o = parked.get(id); if (!o) { o = new THREE.Group(); o.add(...tractor.tools[id].v.map(v => { const c = v.clone(true); c.visible = true; c.traverse(k => { if (k.name === 'idish') k.visible = true; }); return fused(c); })); const [x, z] = world.garage.slot(bay); o.position.set(x + dx, 0.08, z + dz); scene.add(o); parked.set(id, o); }
    o.children.forEach((c, j) => { c.visible = (j === 1) === isBig(fm, id); }); o.visible = id !== fm.tool; o.updateMatrixWorld(true);
    const w = blocks.get(id) ?? addWall(1e5, 1e5, 1, 1, 0, true), b = new THREE.Box3().setFromObject(o.children[isBig(fm, id) ? 1 : 0]); if (o.visible && onTop(b)) { o.visible = false; bayWait = 0.4; } blocks.set(id, w); setWall(w, o.visible ? b : null);
  }); };
  /** To'siqni quti bo'yicha qo'yadi yoki olib tashlaydi */
  function setWall(w: Wall, b: THREE.Box3 | null) { if (!b) { w.x = 1e5; return; } w.x = (b.min.x + b.max.x) / 2; w.z = (b.min.z + b.max.z) / 2; w.w = (b.max.x - b.min.x) / 2 - 0.1; w.d = (b.max.z - b.min.z) / 2 - 0.1; w.R = Math.hypot(w.w, w.d); }
  const racks = world.yard.racks, herds = Object.fromEntries(BEASTS.map(k => [k, new Herd(scene, k, racks[k])])) as Record<Beast, Herd>, flock = () => { for (const k of ['cow', 'hen'] as Stock[]) herds[k].count(k === 'cow' ? fm.herd.cow : Math.ceil(fm.herd.hen / 2)); }, hayPile = new Goods(scene, goods, world.yard.hay.at.length); world.yard.fill(hayPile);
  /* Zaldagi traktorlar: tanlanganidan boshqasi, qulflanganining oldida narx lavhasi */
  const hall: { o: THREE.Object3D; tag: THREE.Sprite; key: string }[] = [], inside = new THREE.Group(); scene.add(inside);
  function showHall(active: number) {
    // Zalda to'rtta joy bor: avval o'zingizniki, keyin navbatdagi qulflanganlari turadi
    let slot = 0; const rest = TRACTORS.map((_, i) => i).filter(i => i !== active), list = [...rest.filter(i => fm.garage.includes(i)).sort((a, b) => TRACTORS[b].price - TRACTORS[a].price), ...rest.filter(i => !fm.garage.includes(i)).sort((a, b) => TRACTORS[a].price - TRACTORS[b].price)].slice(0, 4); hall.forEach((h, i) => { if (h && !list.includes(i)) h.o.visible = h.tag.visible = false; });
    TRACTORS.forEach((t, i) => { if (i !== active && !list.includes(i)) return;
      const key = JSON.stringify([fm.tune[i], fm.plates[i]]); if (i !== active && hall[i] && hall[i].key !== key) { const o = hall[i].o; o.removeFromParent(); o.traverse(q => (q as THREE.Mesh).geometry?.dispose()); hall[i].tag.removeFromParent(); delete hall[i]; }
      if (i === active) { if (hall[i]) hall[i].o.visible = hall[i].tag.visible = false; return; }
      if (!hall[i]) { tractor.dress(i, fm.tune[i], fm.plates[i], bestKit(fm) + 1);
        const o = fused(tractor.look(i)), m = shiny(paint.clone()); o.traverse(k => { const q = k as THREE.Mesh; if (q.isMesh && q.material === paint) q.material = m; }); o.rotation.y = Math.PI / 2; o.userData.paint = m; tractor.look(i).visible = i === tractor.kind; inside.add(o);
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const c = cv.getContext('2d')!; c.fillStyle = '#221a12ee'; c.beginPath(); c.roundRect(3, 3, 250, 90, 22); c.fill(); c.strokeStyle = '#ffc42e'; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#f3ead9'; c.lineWidth = 8; c.beginPath(); c.arc(52, 40, 15, Math.PI, 0); c.stroke(); c.fillStyle = '#ffc42e'; c.beginPath(); c.roundRect(29, 40, 46, 36, 7); c.fill(); c.fillStyle = '#fff'; c.font = '700 44px Rubik, sans-serif'; c.fillText(som(t.price), 90, 64, 148); const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace;
        const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: x })); tag.scale.set(1.9, 0.71, 1); inside.add(tag); hall[i] = { o, tag, key };
      }
      const h = hall[i], own = fm.garage.includes(i); h.o.visible = i !== active; h.tag.visible = i !== active && !own; (h.o.userData.paint as THREE.MeshPhysicalMaterial).color.set(PAINTS[fm.paints[i]] ?? PAINTS[0]).multiplyScalar(own ? 1 : 0.55);
      if (i !== active) { const z = HALL.z - HALL.h / 2 + (slot + 0.5) * HALL.h / 4; h.o.position.set(HALL.x - 1.2, 0.1, z); h.tag.position.set(HALL.x + 5.6, 2.5, z); slot++; }
    });
  }
  lamp.position.set(0, 2.2, 4.1); lamp.target.position.set(0, -0.2, 18.5); tractor.root.add(lamp, lamp.target); await stage(72);
  await drawn; const forest = new Forest(scene, scene.fog as THREE.Fog, sides); forest.set(world.spots); const archa = festive() ? (() => { const q = forest.sample('archa'); return new NewYear(scene, q.parts, q.h, groundY(-46, -21.5), addPost); })() : null; const farShade = new FarShade(renderer, solids, sun => forest.casters(sun), () => forest.tops(), phone ? 2048 : 3072);
  /** Dalada o't faqat hali olinmagan yerda o'sadi */
  const idle = (x: number, z: number, m = 0.6) => { if (!inField(x, z, m)) return true; const k = fieldAt(x, z, 0.1); return k >= 0 && !fm.fields[k].own && fieldAt(x, z, -1.5) === k; };
  const wild = (x: number, z: number, m = 0.6) => !onRoad(x, z, 1.7) && !onWalk(x, z, 0.4) && !onDirt(x, z, 0.4) && idle(x, z, m) && !roofed(x, z, 0.6) && !(x < -112 && x > -152 && z < -10 && z > -48) && !(x > -112 && x < -88 && z < -36 && z > -49) && groundY(x, z) > -0.5 && groundY(x, z) < 9 && !onBridge(x, z) && !nearWater(x, z, 0.5) && !hitAt(x, z, 0.12) && !(sick(fm, x, z) > luck(x * 3.1 + z * 7.7) * 0.98 + 0.01), patch = (x: number, z: number, o: number) => Math.sin(x / 19 + o) + Math.sin(z / 23 + o * 2) + Math.sin((x + z) / 41) > 0.75;
  const furrow = new Furrow(scene, groundY, (x, z) => surfaceAt(x, z) === 'grass' && !hitAt(x, z, 0.1)), trodden = (x: number, z: number) => (['sheep', 'cow', 'hen'] as Beast[]).some(k => { const p = PENS[k]; return x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1; }), wildest = (x: number, z: number) => wild(x, z) && !trodden(x, z) && !furrow.has(x, z), SOD: Partial<Record<ToolId, 'plow' | 'till' | 'flat' | 'mown'>> = { plow: 'plow', harrow: 'till', leveler: 'flat', mower: 'mown' };
  const lawnAt = (x: number, z: number) => trodden(x, z) ? 0 : wild(x, z, 0.1) && !furrow.has(x, z) ? 1 : !onDirt(x, z, 0.4) || onRoad(x, z, 1.7) || furrow.has(x, z) || !idle(x, z, 0.1) || nearWater(x, z, 0.5) || hitAt(x, z, 0.12) ? 0 : verge(x, z), sodY = (x: number, z: number) => groundY(x, z) + (inField(x, z) ? 0.07 : 0);
  const turfs = [new Lawn(scene, sodY, lawnAt, 40, phone ? 6400 : 11500, 1), new Lawn(scene, sodY, lawnAt, 96, phone ? 5200 : 9000, 1.3, 0.8, 24), new Grass(scene, groundY, (x, z) => wildest(x, z) && (Math.sin(x / 7.3) + Math.sin(z / 9.1 + 2) + Math.sin((x - z) / 17) > 0.2 || inField(x, z)), 'tall'), new Grass(scene, groundY, (x, z) => wildest(x, z) && patch(x, z, 0), ['#d8301f', '#e2452b', '#c9281c']), new Grass(scene, groundY, (x, z) => wildest(x, z) && patch(x, z, 2.4), ['#f4f1e6', '#f2c62e', '#8f6bd1', '#f4f1e6'])], grass = { update: (x: number, z: number, dx = 0, dz = 0) => { for (const g of turfs) { if (g instanceof Lawn) g.update(x, z, dx, dz); else g.update(x + dx * 16, z + dz * 16); } }, thin: () => { for (const g of turfs) g.thin(); }, fresh: () => { for (const g of turfs) g.fresh(); } }, lawns = turfs.slice(0, 2) as Lawn[]; let lands = -1;
  const dust = new Dust(scene), car = tractor.phys;
  const env: Env = { height: rideY, surface: surfaceAt, hit: hitAt, allowed: allowedAt, crossed };

  /* Axlat va nihollar */
  const trash = litterModel()[0], piles = new THREE.InstancedMesh(trash.geo, trash.mat, RULES.litterMax + 4); piles.castShadow = true; piles.frustumCulled = false; scene.add(piles);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const showLitter = () => { piles.count = fm.litter.length; fm.litter.forEach((l, i) => piles.setMatrixAt(i, m4.compose(v3.set(l.x, groundY(l.x, l.z), l.z), q4.setFromAxisAngle(up, l.rot), s3.setScalar(1.15)))); piles.instanceMatrix.needsUpdate = true; };
  const KIND: Species[] = ['chinor', 'terak', 'orik'], FULL = [0.95, 0.95, 1];
  let shown = '';
  const showTrees = () => { const k = fm.trees.map(t => Math.round(t.g * 24)).join(); if (k === shown) return; shown = k; forest.setPlanted(fm.trees.map((t): Spot => ({ t: KIND[t.kind], x: t.x, y: groundY(t.x, t.z) - 0.04, z: t.z, s: FULL[t.kind] * (0.16 + 0.84 * t.g) }))); };
  /* Yuk uchib o'tadi: yerdan aravaga, aravadan somonxonaga. Hisobda u darrov ko'chadi, ko'rinishda esa qo'nganda paydo bo'ladi */
  const fly = new Fly(scene, goods); let loading = 0, landing = 0, dropIn = 0; const piles2 = [addWall(1e5, 1e5, 1, 1), addWall(1e5, 1e5, 1, 1)];
  const round = (c: CropId) => CROPS[c].by === 'baler', slotOf = (list: CropId[], i: number) => { let n = 0; for (let q = 0; q < i; q++) if (round(list[q]) === round(list[i])) n++; return storeSlot(n, round(list[i])); };
  const showBales = () => {
    loose.fill(fm.bales.map(b => b.c), i => { const b = fm.bales[i]; return [b.x, b.y ?? groundY(b.x, b.z), b.z, b.rot, b.turn ?? 0]; }); const kept = fm.store.slice(0, fm.store.length - landing); stack.fill(kept, i => slotOf(kept, i)); tractor.showLoad(fm.cart.slice(0, fm.cart.length - loading));
    for (const k of [0, 1]) { const n = fm.store.filter(c => round(c) === !k).length, d = Math.min(BARN.h - 1, Math.ceil(n / 4) * 1.6 + 0.3), x = BARN.x + (k ? 1 : -1) * 7.55; setWall(piles2[k], n ? new THREE.Box3(new THREE.Vector3(x - 3, 0, BARN.z - BARN.h / 2), new THREE.Vector3(x + 3, 3, BARN.z - BARN.h / 2 + Math.min(d, BARN.h - 1))) : null); }
  };
  /** Yuk aravadan bittalab somonxonadagi joyiga uchadi */
  function unload() {
    const i = fm.cart.length - 1, from = tractor.loadPoint(i), c = fm.cart.pop()!; fm.store.push(c); landing++; const n = fm.store.length - 1, [x, y, z] = slotOf(fm.store, n), to = new THREE.Vector3(x, y + (round(c) ? 0.75 : 0), z); snd.play('hitch', { gain: 0.35, rate: 1.5 });
    fly.toss(c, from, () => to, 0.75, 1.6, () => { landing = Math.max(0, landing - 1); showBales(); snd.play('door', { gain: 0.5, rate: 0.8 }); hud(); }); showBales();
  }
  const free = (x: number, z: number, m: number) => !onRoad(x, z, m) && !onDirt(x, z, 1) && fieldAt(x, z, 2.5) < 0 && !nearWater(x, z, 1) && !hitAt(x, z, 1.8) && groundY(x, z) > -0.8 && Math.hypot(x, z) < VALLEY - 4;
  /** Axlat yo'l, yo'lak, bekat va dala yo'li ustiga tushmaydi: o'sha yerdan chetroqqa suriladi */
  const aside = (x: number, z: number): [number, number] | null => { const h = Math.abs(z) < Math.abs(x); for (let k = 0; k < 9; k++) { const X = h ? x : x + Math.sign(x) * k * 0.8, Z = h ? z + Math.sign(z) * k * 0.8 : z; if (!onRoad(X, Z, 1.8) && !onWalk(X, Z, 0.9) && !onDirt(X, Z, 0.9) && !inField(X, Z, 0.8) && !hitAt(X, Z, 1.2)) return [X, Z]; } return null; };
  fm.litter = fm.litter.flatMap(l => { const q = aside(l.x, l.z); return q ? [{ ...l, x: q[0], z: q[1] }] : []; });
  function addLitter(x: number, z: number) { const q = aside(x, z); if (!q) return; [x, z] = q; if (fm.litter.length < RULES.litterMax && !fm.litter.some(l => Math.hypot(l.x - x, l.z - z) < 4)) { fm.litter.push({ x, z, rot: x * 3 }); showLitter(); } }
  if (!fm.litter.length && !fm.cleaned) for (let i = 0; i < RULES.litterStart; i++) { const s = (ROAD + 3) * (i % 2 ? 1 : -1), d = -100 + i * 25; if (Math.abs(d) < 14) continue; if (i % 3) addLitter(d, s); else addLitter(s, d); }
  // Yerlar joyi o'zgarganda dala yoki yo'l ustida qolgan daraxt niholga aylanib, o'yinchiga qaytadi
  fm.trees = fm.trees.filter(t => { const bad = fieldAt(t.x, t.z, 1.5) >= 0 || onDirt(t.x, t.z, 0.6) || onRoad(t.x, t.z, 1); if (bad) fm.saplings++; return !bad; });
  for (const t of fm.trees) addPost(t.x, t.z, TRUNK[KIND[t.kind]] * 0.7);

  /* Nishon ko'rsatkichi */
  const mark = new THREE.Group(), markMat = new THREE.MeshBasicMaterial({ color: 0xffc42e, fog: false, vertexColors: true });
  const cone = new THREE.Mesh((() => { const g = new THREE.ConeGeometry(0.95, 1.9, 4).rotateX(Math.PI).toNonIndexed(), n = g.attributes.normal, c = new Float32Array(n.count * 3); g.computeVertexNormals(); for (let i = 0; i < n.count; i++) { const v = n.getY(i) > 0.7 ? 1.25 : 0.72 + 0.34 * Math.abs(n.getX(i) * 0.8 + n.getZ(i) * 0.35); c.set([v, v, v], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; })(), markMat);
  // Yerdagi halqa: yumshoq chetli, uzuq-uzuq, sekin aylanadi
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffc42e, fog: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, map: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d')!; c.translate(128, 128); c.strokeStyle = '#ffffff30'; c.lineWidth = 26; c.beginPath(); c.arc(0, 0, 104, 0, 7); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(0, 0, 110, i * Math.PI / 4 + 0.1, (i + 1) * Math.PI / 4 - 0.1); c.stroke(); } c.strokeStyle = '#ffffffb0'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 92, 0, 7); c.stroke(); const x = new THREE.CanvasTexture(cv); x.anisotropy = 8; return x; })() }), ring = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6).rotateX(-Math.PI / 2), ringMat);
  mark.add(cone, ring); scene.add(mark);
  const padMark = (x: number, z: number, r: number) => { const o = new THREE.Mesh(new THREE.RingGeometry(r - 0.5, r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -4 })); o.position.set(x, 0.09, z); scene.add(o); };
  padMark(BARN.x, BARN.z, 3.4); for (const k of BEASTS) padMark(PENS[k].drop.x, PENS[k].drop.z, 2.8); padMark(MARKET.x, MARKET.z, 6);

  await stage(84);
  /* ---------- Tugmalar uchun rasmlar: modelning o'zidan olinadi ---------- */
  const out: Record<string, string> = {}, jobs: [string, () => THREE.Object3D][] = [], studio = new THREE.Scene(), lens = new THREE.PerspectiveCamera(28, 1.2, 0.1, 100), PW = 360, PH = 300;
  { // O'yin ochilishini kuttirmaydi: rasmlar do'kon ko'ringandan keyin birma-bir olinadi, ungacha tugma bo'sh turadi
    studio.add(new THREE.HemisphereLight(0xffffff, 0xb0b090, 2.4)); const l = new THREE.DirectionalLight(0xffffff, 2.4); l.position.set(6, 9, 5); studio.add(l);
    const job = (k: string, f: () => THREE.Object3D) => { out[k] = shots.icon[k] ?? `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' id='${k.replace('+', '2')}' width='6' height='5'/%3E`; jobs.push([k, f]); }, beast = (k: Beast) => job(k, () => portrait(k));
    TRACTORS.forEach((_, i) => { job(`t${i}`, () => { { const now = tractor.kind; tractor.body(i); tractor.body(now); } const o = tractor.look(i).clone(true), m = shiny(paint.clone()); m.color.set(PAINTS[fm.paints[i]] ?? PAINTS[0]); o.visible = true; o.traverse(k => { const q = k as THREE.Mesh; if (q.isMesh && q.material === paint) q.material = m; }); return o; }); });
    for (const id of Object.keys(TOOLS) as ToolId[]) tractor.tools[id].v.forEach((v, i) => job(id + (i ? '+' : ''), () => { const o = v.clone(true); o.visible = true; o.traverse(k => { if (k.name === 'idish') k.visible = true; if (k.scale.x < 1 && k.scale.y === 1) k.scale.x = 1; }); if (id === 'plow') o.rotation.y = -1.25; if (id === 'mower') o.remove(o.children[0]); return o; }));
    job('up-pump', () => group(model('windmill_water_pump'))); job('up-auto', () => group(model('hose_reel_irrigator'))); job('up-solar', () => group(model('rural_solar_power_plant'))); for (const b of ['bees', 'silo', 'wind', 'biogas', 'sexh'] as const) job(`up-${b}`, () => buildModel(b));
    job('up-comb', () => { { const now = tractor.kind; tractor.body(COMBINE); tractor.body(now); } const o = new THREE.Group(), q = tractor.look(COMBINE).clone(true), h = tractor.tools.mower.v[0].clone(true), m = shiny(paint.clone()); m.color.set(PAINTS[0]); q.visible = h.visible = true; h.position.z = -1.2; h.traverse(k => { if (k.name === 'idish') k.visible = false; }); q.traverse(k => { const e = k as THREE.Mesh; if (e.isMesh && e.material === paint) e.material = m; }); o.add(q, h); return o; });
    KITS.forEach((_, k) => job(`kit${k}`, () => group(kitModel(k)))); job('tree', () => forest.icon('chinor')); job('bale', () => group(goods.bale)); job('crate', () => group([...goods.wood, ...goods.heap.map(p => ({ ...p, mat: new THREE.MeshLambertMaterial({ vertexColors: true, color: CROPS.sabzi.tint }) }))])); job('litter', () => group(litterModel())); BEASTS.forEach(beast);
    { const cv = document.createElement('canvas'); cv.width = 360; cv.height = 300; const c = cv.getContext('2d')!; c.scale(2, 2); c.fillStyle = '#6b4527'; c.beginPath(); c.ellipse(90, 128, 82, 18, 0, 0, 7); c.fill(); c.strokeStyle = '#20262a'; c.lineWidth = 13; c.beginPath(); c.moveTo(8, 54); c.quadraticCurveTo(90, 34, 172, 54); c.stroke(); for (const x of [46, 90, 134]) { c.fillStyle = '#2b72b8'; c.fillRect(x - 7, 46, 14, 14); c.fillStyle = '#5fc0ee'; c.beginPath(); c.moveTo(x, 68); c.quadraticCurveTo(x + 13, 92, x, 98); c.quadraticCurveTo(x - 13, 92, x, 68); c.fill(); c.fillStyle = '#5da63c'; c.beginPath(); c.ellipse(x - 9, 116, 13, 6, 0.5, 0, 7); c.ellipse(x + 9, 116, 13, 6, -0.5, 0, 7); c.fill(); } out['up-drip'] = cv.toDataURL(); }
    { const cv = document.createElement('canvas'); cv.width = 360; cv.height = 300; const c = cv.getContext('2d')!; c.scale(2, 2); c.fillStyle = '#5a3c22'; c.beginPath(); c.moveTo(52, 40); c.lineTo(128, 40); c.lineTo(176, 140); c.lineTo(4, 140); c.fill(); for (let i = 0; i < 6; i++) { c.strokeStyle = i === 3 ? '#35a8ff' : '#8a6238'; c.lineWidth = i === 3 ? 6 : 3; c.beginPath(); c.moveTo(58 + i * 13, 40); c.lineTo(18 + i * 29, 140); c.stroke(); } c.fillStyle = '#35a8ff'; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(97, 52); c.lineTo(116, 104); c.lineTo(100, 94); c.lineTo(84, 104); c.closePath(); c.stroke(); c.fill(); c.fillStyle = '#e9eef0'; c.beginPath(); c.roundRect(74, 8, 32, 16, 4); c.fill(); for (const s of [-1, 1]) { c.fillStyle = '#2b5fa8'; c.fillRect(90 + s * 34 - 14, 6, 28, 20); c.strokeStyle = '#9fc4ee'; c.lineWidth = 1.5; c.strokeRect(90 + s * 34 - 14, 6, 28, 20); } out['up-gps'] = cv.toDataURL(); }
    { const cv = document.createElement('canvas'); cv.width = 360; cv.height = 300; const c = cv.getContext('2d')!; c.scale(2, 2); c.fillStyle = '#6b4527'; c.beginPath(); c.ellipse(90, 130, 82, 16, 0, 0, 7); c.fill(); c.lineCap = 'round'; for (let i = -3; i <= 3; i++) { c.strokeStyle = i % 2 ? '#8fd6f7' : '#4fb4f5'; c.lineWidth = 6; c.setLineDash([12, 11]); c.beginPath(); c.moveTo(90, 48); c.quadraticCurveTo(90 + i * 17, 6 + Math.abs(i) * 4, 90 + i * 25, 112); c.stroke(); } c.setLineDash([]); c.fillStyle = '#3a6f9c'; c.fillRect(82, 52, 16, 74); c.fillStyle = '#c93326'; c.fillRect(74, 40, 32, 15); out.jet = cv.toDataURL(); c.clearRect(0, 0, 180, 150); const g = c.createLinearGradient(0, 10, 0, 140); g.addColorStop(0, '#8fdcff'); g.addColorStop(1, '#2789d8'); c.fillStyle = g; c.beginPath(); c.moveTo(90, 8); c.bezierCurveTo(150, 80, 140, 142, 90, 142); c.bezierCurveTo(40, 142, 30, 80, 90, 8); c.fill(); c.strokeStyle = '#ffffffc0'; c.lineWidth = 9; c.beginPath(); c.arc(88, 98, 28, 1.7, 3); c.stroke(); out.drop = cv.toDataURL(); }
  }
  /** Modelni o'yin chizg'ichining o'zi bilan alohida varaqqa chizib, tugma rasmini yangilaydi */
  async function snap(k: string) {
    const o = jobs.find(j => j[0] === k)![1](), b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), d = b.getSize(new THREE.Vector3()).length(), sheet = new THREE.WebGLRenderTarget(PW, PH, { type: THREE.HalfFloatType, samples: 4 }), px = new Uint16Array(PW * PH * 4);
    studio.add(o); lens.position.set(c.x + d * 1.25, c.y + d * 0.8, c.z + d * 1.1); lens.lookAt(c); lens.updateMatrixWorld(); const A = renderer.getClearAlpha(), was = renderer.shadowMap.needsUpdate, K = new THREE.Color(); renderer.getClearColor(K);
    alone(lens, () => { renderer.shadowMap.needsUpdate = false; renderer.setRenderTarget(sheet); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(studio, lens); renderer.setRenderTarget(null); renderer.setClearColor(K, A); renderer.shadowMap.needsUpdate = was; }); studio.remove(o); await renderer.readRenderTargetPixelsAsync(sheet, 0, 0, PW, PH, px); sheet.dispose();   // videokarta kutilmaydi, o'yin qotmaydi
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const g = cv.getContext('2d')!, im = g.createImageData(PW, PH), H = THREE.DataUtils.fromHalfFloat; for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const i = ((PH - 1 - y) * PW + x) * 4, t = (y * PW + x) * 4, a = Math.min(1, H(px[i + 3])); if (a < 0.004) continue; for (let e = 0; e < 3; e++) { const v = Math.min(1, H(px[i + e]) / a); im.data[t + e] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); } im.data[t + 3] = a * 255; } g.putImageData(im, 0, 0);
    const old = out[k], url = out[k] = cv.toDataURL(); document.querySelectorAll('img').forEach(e => { if (e.getAttribute('src') === old) e.src = url; });
  }
  const dyed = bake ? [...fm.paints] : newFarm().paints, redye = () => TRACTORS.forEach((_, i) => { if (fm.paints[i] !== dyed[i]) { dyed[i] = fm.paints[i]; void snap(`t${i}`); } });
  const pic = out;
  app.insertAdjacentHTML('beforeend', `
    <div class="hud" id="left"><div id="crop" hidden><div class="c-top"><img alt=""><div><b></b><span class="c-st"></span></div><em class="c-y" title="Hosildorlik">${ICON.star}<i></i></em></div><div class="c-bar"><i></i></div><div class="c-g">${[['wet', ICON.drop, 'Namlik'], ['fert', ICON.soil, 'Tuproq'], ['temp', ICON.temp, 'Havo'], ['wind', ICON.wind, 'Shamol']].map(([k, i, n]) => `<div data-g="${k}">${i}<b></b><small>${n}</small></div>`).join('')}</div><div class="c-note" hidden></div><button id="herd" hidden>${UI.paw}<span></span></button><div class="c-do"><button id="pour">${ICON.drop}<span>Sug'orish</span></button><button id="dung" aria-label="O'g'it solish">${ICON.soil}<span></span></button></div></div></div>
    <div class="hud" id="right"><div id="pills"><button class="pill" id="eco" aria-label="Yashil vodiy" hidden>${ICON.leaf}<div><i></i></div></button><button class="pill" id="water" aria-label="Suv sotib olish" hidden>${ICON.drop}<span></span><u>+</u></button><button class="pill" id="coins" aria-label="Pul">${ICON.coin}<span></span><u>+</u></button></div><div id="maprow"><div id="mini"><button class="round" id="more" aria-label="Menyu" aria-expanded="false"><span class="ic">${UI.menu}</span><i class="dot" hidden></i></button><button class="round" id="view" aria-label="Kabina yoki tashqi ko'rinish">${ICON.cab}</button><button class="round" id="fuel" aria-label="Salarka">${ICON.fuel}<span></span></button></div><div id="mapbox"><canvas id="map" width="256" height="256" aria-label="Karta"></canvas><i id="wx" aria-hidden="true"></i></div></div></div>
    <div id="fade"></div><div class="hud" id="menubox" hidden><div class="mb-sky">${UI.cloud}<span></span></div><div class="mb-top"><button class="mb-eco" id="mb-eko" aria-label="Yashil vodiy">${ICON.leaf}<span>Vodiy</span><div><i></i></div><u>›</u></button><button id="mb-water" aria-label="Suv sotib olish">${ICON.drop}<span></span><u>+</u></button></div><div class="mb-grid"><button id="mb-day">${UI.gift}<span>Bugun</span><i class="dot" hidden></i></button><button id="toshop">${ICON.shop}<span>Garaj</span></button><button id="mb-bozor">${UI.cart}<span>Bozor</span><i class="dot" hidden></i></button><button id="mb-mol">${UI.paw}<span>Hayvonlar</span><i class="dot" hidden></i></button><button id="mb-map">${UI.map}<span>Karta</span></button><button id="song">${ICON.note}<span>Ashula</span></button><button id="mb-rate">${UI.cup}<span>Reyting</span></button><button id="mb-fab">${ICON.hall}<span>Ko'rgazma</span></button><button id="mb-photo">${UI.photo}<span>Rasm</span></button><button id="back" aria-pressed="false">${ICON.back}<span>Orqa oyna</span></button><button id="mute"></button><button class="full">${UI.full}<span>To'liq ekran</span></button><button id="mb-dawn" hidden>${UI.dawn}<span>Tong ottirish</span></button><button id="mb-caps">${UI.caps}<span>Tugmalar</span></button></div></div>
    <div class="hud" id="stages" hidden></div><div class="hud" id="tanking" hidden>${ICON.fuel}<div><b></b><i><i></i></i></div><span></span></div><div class="hud" id="job" hidden><img alt=""><div><span></span><i><b></b></i></div><em></em></div>
    <button class="hud" id="hint"><img alt=""><span></span></button>
    <div class="hud" id="stick" role="slider" aria-label="Rul" tabindex="-1">${WHEEL}</div><div class="hud" id="cabzone"></div>
    <button class="hud" id="gps" hidden aria-pressed="false" aria-label="GPS yo'naltirgich">${UI.gps}<span>GPS</span></button><div class="hud" id="pedals"><button id="lift" aria-label="Vositani tushirish yoki ko'tarish">${LEVER}</button><button class="pedal" id="brake" aria-label="Tormoz va orqaga">${pedal(false)}</button><button class="pedal" id="gas" aria-label="Gaz">${pedal(true)}</button></div>
    <button class="hud" id="act"></button>
    <div class="hud" id="tools"><button class="tool" id="tree" aria-label="Nihol ekish" hidden><img src="${pic.tree}" alt=""><small></small></button><button class="tool" id="now" aria-label="Vositani almashtirish"><img alt=""><img id="seed" alt="" hidden><small id="kg" hidden></small></button></div>
    <div class="hud" id="rack" hidden>${(Object.keys(TOOLS) as ToolId[]).map(id => `<button class="tool" data-t="${id}" aria-label="${TOOLS[id].name}"><img src="${pic[id]}" alt=""><span>${TOOLS[id].name}</span></button>`).join('')}</div>
    <div class="hud" id="speed"><b>0</b><span>km/soat</span><em></em></div>
    <div id="sheet" hidden><div class="s-box" role="dialog"><header><b></b><button class="s-x" aria-label="Yopish">×</button></header><p></p><div class="s-cards"></div><footer></footer></div></div>`);

  /* ---------- Boshqaruv ---------- */
  const keys = new Set<string>(), press = { gas: false, brake: false, lock: false }, look = { yaw: 0, pitch: 0, id: -1, x: 0, y: 0, idle: 0 };
  /** Rul burchagi (radian, o'ngga musbat). Barmoq ushlab turganda uni barmoq buradi, qo'yib yuborilsa o'zi to'g'rilanadi */
  const LOCK = 1.75, rul = { a: 0, id: -1, x: 0, y: 0, mid: false, moved: 0 };
  // Klaviatura va sichqoncha g'ildiragi src/pc.ts da
  addEventListener('blur', () => { keys.clear(); press.gas = press.brake = false; rul.id = -1; });
  const hub = new THREE.Vector3();
  /** Rul markazi ekranda: tashqarida chizilgan rul, kabinada traktorning o'z ruli */
  function hubAt(): [number, number, number] {
    if (!cab) { const q = box($('#stick')); return [q.left + q.width / 2, q.top + q.height / 2, q.width / 2]; }
    tractor.helm.getWorldPosition(hub).project(camera); const w = app.clientWidth, h = app.clientHeight, far = tractor.helm.getWorldPosition(new THREE.Vector3()).distanceTo(camera.position);
    return [(hub.x + 1) / 2 * w, (1 - hub.y) / 2 * h, 0.25 / far * h / (2 * Math.tan(camera.fov * Math.PI / 360))];
  }
  const grab = (e: PointerEvent) => {
    wake(); e.preventDefault(); if (rul.id >= 0) return; const [x, y, R] = hubAt(); [rul.x, rul.y] = xy(e.clientX, e.clientY);
    rul.id = e.pointerId; rul.moved = 0; rul.mid = Math.hypot(rul.x - x, rul.y - y) < R * 0.42; try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* */ }
  };
  /** Chambarak barmoq ortidan aylanadi, o'rtasidan ushlansa chapga-o'ngga surib buriladi. O'rtasi surilmay bosilsa — signal */
  const spin = (e: PointerEvent) => {
    if (e.pointerId !== rul.id) return; const [x, y, R0] = hubAt(), R = Math.max(60, R0), [px, py] = xy(e.clientX, e.clientY), dx = px - rul.x, dy = py - rul.y, rx = rul.x - x, ry = rul.y - y, r = Math.max(1, Math.hypot(rx, ry)); rul.x = px; rul.y = py; rul.moved += Math.hypot(dx, dy); if (rul.mid && rul.moved < 7) return;
    // Barmoq chambarakdan chiqib ketsa ham sezgirlik pasaymaydi: masofa chambarak o'lchamidan oshirilmaydi
    rul.a = Math.max(-LOCK, Math.min(LOCK, rul.a + (rul.mid ? dx / (R * 0.75) * LOCK : (rx * dy - ry * dx) / (r * Math.max(R * 0.5, Math.min(R * 0.95, r))))));
  };
  const loose1 = (e: PointerEvent) => { if (e.pointerId !== rul.id) return; rul.id = -1; if (rul.mid && rul.moved < 7 && e.type === 'pointerup') { horn(); const m = $('#stick .mid'); m.classList.add('on'); setTimeout(() => m.classList.remove('on'), 180); } };
  for (const z of ['#stick', '#cabzone']) { const o = $(z); o.addEventListener('pointerdown', grab); o.addEventListener('pointermove', spin); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) o.addEventListener(t, e => loose1(e as PointerEvent)); }
  /** Gaz ikki marta tez bosilsa, qo'yib yuborilganda ham yuraveradi. Istalgan pedal bosilsa, bekor bo'ladi */
  let tapped = 0, gps = false, trackLine: Pass | null = null; const cruise = (on: boolean) => { press.lock = on; $('#gas').classList.toggle('lock', on); beep(on ? 660 : 440); };
  for (const k of ['gas', 'brake'] as const) { const o = $(`#${k}`), set = (on: boolean) => { if (on && !press[k]) navigator.vibrate?.(8); if (on) { const t = performance.now(); if (press.lock) cruise(false); else if (k === 'gas' && t - tapped < 320) cruise(true); tapped = k === 'gas' ? t : 0; } press[k] = on; o.classList.toggle('on', on); }; o.addEventListener('pointerdown', e => { wake(); e.preventDefault(); try { o.setPointerCapture(e.pointerId); } catch { /* */ } set(true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) o.addEventListener(t, () => set(false)); }
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { wake(); $('#rack').hidden = true; look.id = e.pointerId; [look.x, look.y] = xy(e.clientX, e.clientY); if (e.pointerType === 'mouse') try { cv.setPointerCapture(e.pointerId); } catch { /* */ } });
  addEventListener('pointermove', e => { if (e.pointerId !== look.id) return; const [ex, ey] = xy(e.clientX, e.clientY); look.yaw -= (ex - look.x) * 0.006; look.pitch = Math.max(cab ? -0.7 : -0.25, Math.min(0.9, look.pitch + (ey - look.y) * 0.004)); if (cab) look.yaw = Math.max(-2.9, Math.min(2.9, look.yaw)); look.x = ex; look.y = ey; look.idle = 0; });
  for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, e => { if (e.pointerId === look.id) look.id = -1; });
  document.addEventListener('contextmenu', e => e.preventDefault());

  /** Richag: vositani tushiradi yoki ko'taradi */
  let wasIn = -1;
  let hand: '' | 'up' | 'down' = '';   // o'yinchi richagni o'zi bosgan bo'lsa, shu dalada uning aytgani bo'ladi
  function hoist(to = !sunk, self = true) { if (fm.tool === 'cart' || to === sunk) return; sunk = to; hand = self ? (to ? 'down' : 'up') : ''; navigator.vibrate?.(12); snd.play('lift', { gain: 0.55, rate: sunk ? 0.86 : 1.04 }); setTimeout(() => snd.play('hitch', { gain: sunk ? 0.7 : 0.4, rate: sunk ? 0.55 : 0.9 }), 780); hud(); }
  $('#lift').addEventListener('pointerdown', e => { wake(); e.preventDefault(); hoist(); });
  /** Traktor va vosita shu yerga hech nimaga tegmay sig'adimi */
  function sits(x: number, z: number, a: number) { const p = { x, z, a }, r = tractor.rig(fm), was = car.trail; if (!allowedAt(x, z) || !allowedAt(x + Math.sin(a) * 3.4, z + Math.cos(a) * 3.4) || Math.abs(groundY(x + 3, z) - groundY(x - 3, z)) + Math.abs(groundY(x, z + 3) - groundY(x, z - 3)) > 1.6) return false; around(x, z); car.trail = a; const ok = !car.over(p, env, r) && car.trunk(p, env).every(d => d < 0.02); car.trail = was; return ok; }
  /** Eng yaqin bo'sh joyga suradi: avval oldinga, keyin atrofga qaraydi. Joyi bo'sh bo'lsa, qimirlatmaydi */
  function makeRoom(move = false): boolean {
    const { x, z, a } = fm, S = Math.sin(a), C = Math.cos(a), at = (X: number, Z: number, A: number) => { if (!sits(X, Z, A)) return false; fm.x = X; fm.z = Z; fm.a = A; car.place(fm, env); was = null; return true; };
    if (!move && sits(x, z, a)) return false; for (let k = 0.5; k <= 13; k += 0.5) if (at(x + S * k, z + C * k, a)) return true;
    for (let r = 1; r <= 26; r += 1) for (let q = 0; q < 16; q++) for (const t of [0, 0.5, -0.5, Math.PI]) { const u = q / 16 * 6.283; if (at(x + Math.sin(u) * r, z + Math.cos(u) * r, a + t)) return true; } return false;
  }
  function pick(id: ToolId) {
    if (engine(fm).moto && id !== 'cart') { beep(300, 220); pop(fm.x, 4, fm.z, 'Muravey faqat yuk tashiydi'); return; }
    if (id === fm.tool && id === 'planter') seedSheet(); else if (id === fm.tool && id === 'sprayer') doriSheet();
    else if (id !== fm.tool) { fm.tool = id; sunk = false; wasIn = -1; if (rides(fm) !== tractor.kind) { tractor.body(rides(fm)); dress(); inkMe(); } tractor.select(id, fm); showParked(); if (!roofed(fm.x, fm.z, 0)) makeRoom(); snd.play('hitch', { gain: 0.8, rate: 0.75 }); setTimeout(() => snd.play('clang', { gain: 0.25, rate: 1.3 }), 160); }
    hud();
  }
  document.querySelectorAll<HTMLElement>('[data-t]').forEach(b => b.addEventListener('pointerdown', () => { wake(); pick(b.dataset.t as ToolId); $('#rack').hidden = true; }));
  $('#now').addEventListener('pointerdown', () => { wake(); $('#rack').hidden = !$('#rack').hidden; beep(440); });
  // Maslahatni bossangiz, kerakli vosita o'zi ulanadi
  $('#hint').addEventListener('pointerdown', () => { wake(); said = performance.now(); setTimeout(hud, 0); if (empty()) seedSheet(); else if (noDori()) doriSheet(); else if (task?.kind === 'water') { if (nearK === task.k) waterSheet(nearK); } else if (need) hoist(need === 'down'); else if (task?.tool && task.tool !== fm.tool) { if (engine(fm).moto) return openShop(); pick(task.tool); const k = fieldAt(task.x, task.z, 1); if (task.tool === 'planter' && k >= 0 && !FIELDS[k].crop) seedSheet(); } });   // katta dalaga nima ekishni o'yinchi tanlaydi
  /** Ta'mirlash: domkrat traktorni ko'taradi, g'ildiraklar aylanadi, keyin joyiga tushadi */
  let fixing = 0;
  function fix() { if (fixing > 0 || fm.coins < fixCost(fm)) return beep(180, 140); fm.coins -= fixCost(fm); fixing = 3.4; for (let i = 0; i < 8; i++) setTimeout(() => snd.play('hitch', { gain: 0.5, rate: 1.1 + i % 3 * 0.18 }), 150 + i * 260); setTimeout(() => { fm.wear = 0; grime.value = 0; beep(523, 659, 784); pop(fm.x, 3.5, fm.z, ICON.spanner); hud(); save(); }, 2500); hud(); }
  /** Nihol traktorning yonidagi eng yaqin bo'sh joyga ekiladi */
  function spot(): [number, number] | null {
    for (const d of [4.5, 6.5, 9]) for (const s of [-1, 1]) for (const o of [0, 4, -4]) {
      const x = fm.x + Math.cos(fm.a) * d * s + Math.sin(fm.a) * o, z = fm.z - Math.sin(fm.a) * d * s + Math.cos(fm.a) * o;
      if (free(x, z, 1.6) && !fm.trees.some(t => Math.hypot(t.x - x, t.z - z) < 4)) return [x, z];
    }
    return null;
  }
  function plant() {
    const at = !fm.saplings && fm.coins < RULES.treeCost ? null : spot(); if (!at) { beep(180, 140); return; } { const [x, z] = at;
      if (fm.saplings) fm.saplings--; else fm.coins -= RULES.treeCost; fm.trees.push({ x, z, g: 0, kind: fm.trees.length % 3 }); fm.done.tree = 1; fm.log.trees++; addPost(x, z, TRUNK[KIND[fm.trees[fm.trees.length - 1].kind]] * 0.7); showTrees(); pop(x, 2, z, ICON.leaf); beep(520, 660, 830); hud();
    }
  }
  $('#tree').addEventListener('pointerdown', () => { wake(); plant(); });
  let scare = 0;
  /** Signal turi tuningdan: yuk mashinasi — yo'g'on, qo'sh ovoz — ikki nota, kuychi — qisqa kuy */
  function horn(kind = fm.tune[fm.tractor].horn ?? 0) { const r = [1, 1.16, 0.84, 0.76, 0.94, 1.1, 1.22, 0.9, 0.68, 0.72, 1.7, 1.5, 0.64][rides(fm)], at = (rate: number, wait = 0, gain = 0.8) => { if (wait) setTimeout(() => snd.play('horn', { gain, rate }), wait); else snd.play('horn', { gain, rate }); }; if (kind === 1) { at(0.52); at(0.65, 20, 0.6); } else if (kind === 2) { at(1); at(1.26, 0, 0.7); } else if (kind === 3) [1, 1, 1.26, 1.5, 1.26, 1.5].forEach((q, i) => at(q * 1.1, i * 170, 0.6)); else if (kind === 4) { for (const w of [0, 620]) { at(0.4, w); at(0.5, w + 15, 0.65); at(0.6, w + 30, 0.55); } } else if (kind === 5) { at(0.3); at(0.302, 60, 0.6); [0.6, 0.6, 0.75, 0.9].forEach((q, i) => at(q, 420 + i * 210, 0.55)); } else at(r); scare = 1.5; }
  let cab = false, rear = false, sight1 = 1;
  /** Orqa ko'rinish oynasi: kabinada doim, tashqarida tugma bosilganda yoki orqaga yurganda */
  scene.add(camera); const mirror = new Mirror(tractor.root, camera), shield = new Shield(tractor.root), backless: THREE.Object3D[] = turfs.map(g => g.mesh);
  function nextView() { cab = !cab; look.yaw = look.pitch = 0; tractor.man.visible = !cab; tractor.indoors(cab); app.classList.toggle('cab', cab); rul.id = -1; $('#view').innerHTML = cab ? ICON.view : ICON.cab; camera.near = cab ? 0.08 : 0.5; resize(); beep(440, 550); }
  $('#view').addEventListener('pointerdown', () => { wake(); nextView(); });
  $('#back').addEventListener('pointerdown', () => { wake(); if (cab) return; rear = !rear; $('#back').classList.toggle('on', rear); $('#back').setAttribute('aria-pressed', String(rear)); beep(rear ? 550 : 440); });
  const setMute = () => { $('#mute').innerHTML = `${mute ? ICON.mute : ICON.sound}<span>${mute ? "Ovoz o'chiq" : 'Ovoz'}</span>`; $('#mute').classList.toggle('off', mute); }; setMute();
  /* Kam ishlatiladigan tugmalar bitta menyuda: ☰ bosilganda ochiladi, boshqa joyga tegilsa yopiladi */
  const menu = (on: boolean) => { $('#menubox').hidden = !on; $('#more').setAttribute('aria-expanded', String(on)); $('#more .ic').innerHTML = on ? UI.close : UI.menu; }, item = (q: string, f: () => void) => $(q).addEventListener('pointerdown', () => { wake(); menu(false); f(); });
  $('#more').addEventListener('pointerdown', () => { wake(); beep(440); $('#rack').hidden = true; skyLine(); menu(!!$('#menubox').hidden); });
  app.addEventListener('pointerdown', e => { if (!$('#menubox').hidden && !(e.target as Element).closest('#menubox, #more')) menu(false); }, true);
  for (const q of ['#toshop', '#back', '#song']) $(q).addEventListener('pointerdown', () => menu(false));
  item('#mb-day', () => { beep(440); daySheet(); }); item('#mb-bozor', () => { beep(440); bozorSheet(); }); item('#mb-dawn', () => { beep(330, 440, 660); $('#fade')?.classList.add('on'); setTimeout(() => { weather.skipNight(); $('#fade')?.classList.remove('on'); }, 500); }); item('#mb-mol', () => { beep(440); molSheet(); }); item('#mb-eko', () => { beep(440); ekoSheet(); }); item('#mb-map', () => { $('#atlas').hidden = false; atlas(); }); item('#mb-rate', () => { beep(440); topSheet(); }); item('#mb-fab', () => { beep(440); visit(-1); }); item('#mb-photo', () => { beep(440, 660); if (cab) nextView(); photo.open(); }); item('#mb-water', () => { beep(440); waterSheet(-1); });
  $('#mute').onclick = () => { mute = !mute; setMute(); radio.hush(mute); save(); };

  /* ---------- Belgilar ---------- */
  const proj = new THREE.Vector3();
  function pop(x: number, y: number, z: number, html: string) {
    proj.set(x, groundY(x, z) + y, z).project(camera); if (proj.z > 1) return;
    const e = document.createElement('div'); e.className = 'pop'; e.innerHTML = html; e.style.left = `${(proj.x + 1) / 2 * app.clientWidth - 20}px`; e.style.top = `${(1 - proj.y) / 2 * app.clientHeight}px`; app.append(e); setTimeout(() => e.remove(), 1100);
  }
  /* Jarima: yo'l to'sig'i, belgi yoki avtobusga urilganda yoziladi. Ketma-ket urilishda har safar emas, bir necha soniyada bir marta */
  let finedAt = -99; const FAULTS = { rail: "To'siqqa urildingiz", sign: "Yo'l belgisini yiqitdingiz", bus: 'Avtobusga urildingiz' };
  function penalty(why: keyof typeof FAULTS) {
    if (clock - finedAt < RULES.fineEvery) return; finedAt = clock; const n = fine(fm), e = document.createElement('div'); fm.wear = Math.min(1, fm.wear + RULES.fineWear); e.id = 'fine'; e.setAttribute('role', 'alert'); e.innerHTML = `${ICON.warn}<span>${FAULTS[why]}</span><b>${n ? `Jarima −${soms(n)}` : 'Ogohlantirish'}</b>`; document.querySelector('#fine')?.remove(); app.append(e); setTimeout(() => e.remove(), 3200); setTimeout(() => beep(262, 196), 220); hud(); save();
  }
  let need: '' | 'up' | 'down' = '', act: (() => void) | null = null, task: Task | null = null;
  /** Ekranda faqat hozir kerak narsa turadi: green — oxirgi ko'rsatilgan tabiat holati, said — maslahat qachon o'zgargani */
  let green = -1, greenOff = 0, said = 0;
  /** Kombayn olingan bo'lsa, o'rgich o'rnida uning rasmi turadi */
  const toolPic = (t: ToolId) => (t === 'cart' && engine(fm).moto ? pic[`t${fm.tractor}`] : t === 'mower' && fm.up.includes('comb') ? pic['up-comb'] : pic[t]);
  const dots = () => { const on = waiting(fm) > 0; document.querySelectorAll<HTMLElement>('.dot').forEach(e => { e.hidden = !on; }); };
  function hud() {
    dots();
    $('#coins span').textContent = som(fm.coins); $('#water span').textContent = $('#mb-water span').textContent = `${Math.floor(fm.water)}`; $('#water').classList.toggle('low', fm.water < 15); panel(); { const v = Math.round(car.speed * 3.6), e = $('#speed'); $('#speed b').textContent = `${v}`; $('#speed em').textContent = `${num(sip)} l/soat`; e.classList.toggle('still', v < 1); }
    const n = nature(fm); for (const q of ['#eco i', '.mb-eco i']) Object.assign($(q).style, { width: `${n * 100}%`, background: n > 0.6 ? '#7ddb4f' : n > 0.35 ? '#ffc42e' : '#ff5a3c' }); if (Math.abs(n - green) > 0.008) { const first = green < 0; green = n; if (!first) { $('#eco').hidden = false; clearTimeout(greenOff); greenOff = window.setTimeout(() => { $('#eco').hidden = true; }, 4000); } }   // tabiat ko'rsatkichi faqat o'zgarganda chiqadi
    { const l = $('#lift'), k = fieldAt(...tractor.toolPos(fm), 2), own = k >= 0 && (fm.fields[k].own || fm.tool === 'plow'), down1 = sunk; l.classList.toggle('off', fm.tool === 'cart'); l.classList.toggle('low', down1); need = fm.tool === 'cart' ? '' : sunk && !own && !turf ? 'up' : !sunk && own && task?.kind === 'work' && task.tool === fm.tool ? 'down' : ''; l.classList.toggle('next', !!need); $('#lift').setAttribute('aria-pressed', String(sunk)); }
    const other = !!task?.tool && task.tool !== fm.tool; document.querySelectorAll<HTMLElement>('[data-t]').forEach(b => { b.classList.toggle('on', b.dataset.t === fm.tool); b.classList.toggle('next', other && b.dataset.t === task!.tool); });
    { const i = $<HTMLImageElement>('#now img'); const p = toolPic(fm.tool); if (i.dataset.k !== p.slice(-60)) { i.dataset.k = p.slice(-60); i.src = p; $<HTMLImageElement>('[data-t="mower"] img').src = toolPic('mower'); } } $('#now').classList.toggle('next', other); 
    { const t = fm.saplings ? ICON.leaf + fm.saplings : som(RULES.treeCost), o = $('#tree small'); if (o.innerHTML !== t) o.innerHTML = t; }
    { const o = $<HTMLImageElement>('#seed'), g = $('#kg'), c = sowing(); o.hidden = fm.tool !== 'planter'; g.hidden = !['planter', 'sprayer', 'mower'].includes(fm.tool) && !(fm.tool === 'cart' && fm.cart.length); if (fm.tool === 'cart') { g.textContent = `${fm.cart.length}/${loadMax(fm)}`; g.classList.remove('none'); } else if (fm.tool === 'sprayer') { g.textContent = `${Math.floor(fm.dori[fm.kind])} l`; g.classList.toggle('none', fm.dori[fm.kind] < 1); } else if (fm.tool === 'mower') { g.textContent = fm.don < 1000 ? `Don ${Math.round(fm.don)} kg` : `Don ${(fm.don / 1000).toFixed(1)} t`; g.classList.remove('none'); } if (!o.hidden) { if (o.dataset.k !== c) { o.dataset.k = c; o.src = crops[c] ??= cropPic(c); } g.textContent = `${Math.floor(fm.seeds[c] ?? 0)} kg`; g.classList.toggle('none', (fm.seeds[c] ?? 0) < 1); } }
    { // Ish paytida: shu yerning qancha qismi tayyor bo'ldi
      const e = $('#job'), k = deep && inSoil && fm.tool !== 'cart' ? fieldAt(...tractor.toolPos(fm), 2) : -1; e.hidden = k < 0 || cab; if (k >= 0) { const f = fm.fields[k], n = f.s.length, t = fm.tool, v = f.s.filter((q, i) => (t === 'plow' ? q === 3 || q === 4 || q === 1 : t === 'harrow' ? q === 4 || q === 1 : t === 'leveler' ? q === 1 : t === 'planter' ? q === 2 : t === 'sprayer' ? f.bug[i] < 0 : t === 'baler' ? q !== 5 : q !== 2 || f.g[i] < 1)).length / n; const o = $<HTMLImageElement>('#job img'); if (o.dataset.k !== t) { o.dataset.k = t; o.src = pic[t]; } $('#job span').textContent = JOB[t]; $('#job em').textContent = `${Math.round(v * 100)}%`; $<HTMLElement>('#job i b').style.width = `${v * 100}%`; }
    }
    $('#tree').classList.toggle('poor', !fm.saplings && fm.coins < RULES.treeCost); { const e = $('#tree'), on = fm.tool !== 'cart' && inSoil ? false : Math.abs(car.v) < 1.6 && (!!fm.saplings || fm.coins >= RULES.treeCost) && !roofed(fm.x, fm.z, 0) && !!spot(); e.hidden = !on; e.classList.toggle('next', !fm.done.tree && fm.coins >= RULES.treeCost * 8); }   // nihol tugmasi traktor to'xtaganda, yonida bo'sh joy bo'lsa chiqadi
    // Joyga qarab bitta katta tugma chiqadi: sotish, urug' olish yoki ta'mirlash
    label(); { const e = $('#fuel'), q = tank(fm), v = Math.round(q * 100), t = `${v}%`, s = e.querySelector('span')!; if (s.textContent !== t) s.textContent = t; e.classList.toggle('low', q < RULES.low); e.style.setProperty('--f', `${v}%`); }
    const b = $('#act'), pump = STATIONS.some(q => Math.hypot(q.x - fm.x, q.z - fm.z) < q.r) && Math.abs(car.v) < 1.2 && room(fm) > 2, home = inGarage(fm.x, fm.z) && Math.abs(car.v) < 0.4;
    act = null; let html = '', poor = false;
    if (home) { if (fm.wear > 0.04 && fixing <= 0) { poor = fm.coins < fixCost(fm); html = fixCost(fm) ? `${ICON.spanner}${som(fixCost(fm))}` : `${ICON.spanner}Bepul`; b.setAttribute('aria-label', "Ta'mirlash"); act = fix; } }
    else if ((atStore(fm.x, fm.z) || Math.hypot(fm.x - STORAGE.x, fm.z - STORAGE.z) < STORAGE.r + 4) && fm.store.length && !fm.cart.length && !landing) {
      const sum = worth(fm.store, fm); html = `${ICON.coin}+${som(sum)}`; b.setAttribute('aria-label', 'Presslarni sotish');
      act = () => { fm.coins += sum; fm.log.sold += sum; fm.store = []; showBales(); pop(SX, 4, SZ, `+${som(sum)}`); snd.play('coin', { gain: 0.7 }); beep(660, 880, 1100); hud(); save(); };
    }
    if (!html && inFab(fm.x, fm.z) && Math.abs(car.v) < 1.2) { html = `${ICON.hall}Ko'rish`; b.setAttribute('aria-label', "Ko'rgazmani ko'rish"); act = () => visit(Math.max(0, nearStand(fm.x, fm.z))); }
    if (!html && pump && !pouring) { const n = Math.min(room(fm), Math.floor(fm.coins / fuelPrice(fm))); poor = n < 1; html = `${ICON.fuel}${som(fuelCost(fm, Math.max(1, n)))}`; b.setAttribute('aria-label', "Bakni to'ldirish"); act = () => { if (n < 1) fuelSheet(); else fuelUp(n); }; }
    if (!html && atPump() && Math.abs(car.v) < 1.2 && !pouring && washing <= 0 && grime.value > 0.16) { poor = fm.coins < RULES.wash; html = `${ICON.drop}Yuvish · ${som(RULES.wash)}`; b.setAttribute('aria-label', 'Mashinani yuvish'); act = wash; }
    if (!html && empty()) { const c = sowing(); html = `<img src="${crops[c] ??= cropPic(c)}" alt="">Urug' oling`; b.setAttribute('aria-label', "Urug' sotib olish"); act = () => seedSheet(); }
    if (rest.t > 4 && !fixing && !pouring && washing <= 0) { poor = false; html = "Chiqarib qo'yish"; b.setAttribute('aria-label', "Tiqilib qolgan traktorni bo'sh joyga chiqarish"); act = () => { rest.t = 0; if (makeRoom(true)) snd.play('hitch', { gain: 0.6, rate: 0.9 }); else beep(300, 220); hud(); }; }
    if (b.innerHTML !== html) b.innerHTML = html;
    b.className = `hud${html ? ' show' : ''}${poor ? ' poor' : ''}`;
    // Maslahat: rasm va ikki so'z
    const h = $('#hint'), t = task;
    let img = '', text = '';
    if (t?.kind === 'work') { img = toolPic(t.tool!); text = TOOLS[t.tool!].hint; } else if (t?.kind === 'bale') { img = pic.cart; text = TOOLS.cart.hint; } else if (t?.kind === 'store') { img = fm.cart[0] && !round(fm.cart[0]) ? pic.crate : pic.bale; text = 'Somonxonaga olib boring'; } else if (t?.kind === 'haul') { const o = fm.hauls.on!; img = pic.crate; text = o.got ? `${HAUL_AT[o.to].name}ga eltib bering` : `Yukni oling: ${HAUL_AT[o.from].name}`; } else if (t?.kind === 'feed') { img = pic.bale; text = 'Hayvonlarni boqing'; } else if (t?.kind === 'fire') { img = pic.sprayer; text = fm.water < 1 ? "Suv oling: yong'in!" : "Yong'inni o'chiring"; } else if (t?.kind === 'dump') { img = pic.litter; text = 'Chiqindini yuklang'; } else if (t?.kind === 'waste') { img = pic.litter; text = 'Qayta ishlashga eltib bering'; } else if (t?.kind === 'grove') { img = pic.tree; text = 'Taqir yerga nihol eking'; } else if (t?.kind === 'water') { img = pic.drop; text = "Sug'oring"; } else if (t?.kind === 'litter') { img = pic.litter; text = 'Axlatni tering'; } else { img = pic.tree; text = 'Nihol eking'; }
    if (engine(fm).moto && t?.tool && t.tool !== 'cart') { img = pic[`t${fm.garage.find(i => !TRACTORS[i].moto) ?? 0}`]; text = 'Traktorga o\'ting'; }
    if (need === 'down') text = 'Vositani tushiring'; else if (need === 'up') { img = toolPic(fm.tool); text = "Vositani ko'taring"; }
    // Vosita bu yerda ish qila olmaydi: avval nima qilish kerakligi aytiladi
    { const k = fieldAt(...tractor.toolPos(fm), 1), b = k >= 0 ? before(fm, k, fm.tool) : null; if (b && b !== fm.tool && need !== 'up' && !(working > 0)) { if (b === 'wait') { img = crops[info(fm, k).crop] ??= cropPic(info(fm, k).crop); { const o = info(fm, k); text = o.left > 0 ? `Pishishiga ${hours(o.left)}` : 'Hali pishmagan'; } } else { img = pic[b]; text = `Avval: ${TOOLS[b].hint}`; } } }
    if (noDori()) { img = pic.sprayer; text = 'Dori tugadi'; }
    if (empty()) { img = crops[sowing()] ??= cropPic(sowing()); text = "Urug' tugadi"; }
    if (fm.wear > 0.6 && !home) { img = ''; text = 'Garajda ta\'mirlang'; }
    if (Math.abs(pinned) > 1.6) { img = ''; text = pinned > 0 ? 'Orqaga yuring' : 'Oldinga yuring'; }
    // Maslahat bir necha soniyadan keyin rasmga aylanadi, ish ketayotganda esa yo'qoladi. Darrov qilinishi kerak gap esa turaveradi
    const now = performance.now(), must = !!need || !img || empty() || noDori() || text.startsWith('Avval') || text.startsWith('Hali') || text.startsWith('Pishishiga'); if (h.dataset.k !== text) said = now; const short = !must && now - said > 9000;
    h.classList.toggle('mini', short); h.classList.toggle('gone', !must && !$('#job').hidden); h.classList.toggle('next', !short && (other || !!need || t?.kind === 'water' || empty()));
    if (h.dataset.k !== text) { h.dataset.k = text; { const o = $<HTMLImageElement>('#hint img'); o.style.display = img ? '' : 'none'; if (img) o.src = img; } $('#hint span').textContent = text; }
  }
  /** Gaz bosilgan-u, traktor joyidan jilmayapti: necha soniya (minus — orqaga) */
  let pinned = 0;
  /** Gaz bosib turilsa ham shu joydan 1,5 metr nariga chiqolmayotgan vaqti: to'rt soniyadan keyin «Chiqarib qo'yish» tugmasi chiqadi */
  const rest = { x: 0, z: 0, t: 0 };
  const SX = STORAGE.x, SZ = STORAGE.z;
  const JOB: Record<ToolId, string> = { plow: 'Shudgor', harrow: 'Boronalandi', leveler: 'Tekislandi', planter: 'Ekildi', sprayer: 'Dori sepildi', mower: "O'rildi", picker: 'Terildi', baler: 'Press qilindi', digger: "Yig'ildi", cart: '' };
  /* Chap tepadagi panel: yaqin turgan yerning ismi va holati, pastda o'sish bosqichlari */
  const crops: Record<string, string> = {}, stages: Record<string, string> = {}; let nearK = -1, wasPanel = '';
  /** Panel qaysi yer haqida: vosita ishlayotgan yer, bo'lmasa traktor tumshug'i qarab turgani. Yonma-yon ikki tomorqada adashib ketmaydi */
  function near() { if (fm.tool !== 'cart') { const k = fieldAt(...tractor.toolPos(fm)); if (k >= 0 && fm.fields[k].own) return k; } const px = fm.x + Math.sin(fm.a) * 3, pz = fm.z + Math.cos(fm.a) * 3; let best = -1, bd = 9; FIELDS.forEach((d, k) => { if (!fm.fields[k].own) return; const x = Math.max(d.x - px, 0, px - d.x - d.w), z = Math.max(d.z - pz, 0, pz - d.z - d.h), q = Math.hypot(x, z); if (q < bd) { bd = q; best = k; } }); return best; }
  /** Hayvon mahsuloti: nechta idish tayyor va navbatdagisi qancha to'ldi */
  const goodsOf = (k: Beast) => { const c = k === 'sheep' ? 'jun' : k === 'horse' ? 'jun' : STOCK[k].gives; return k === 'horse' ? { name: "Go'ng", n: Math.floor(fm.dung), part: fm.dung % 1 } : { name: CROPS[c].name, n: ready(fm, c), part: k === 'sheep' ? fm.wool : fm.made[k] }; };
  const penNear = (): Beast | null => { for (const k of BEASTS) { const p = PENS[k], x = Math.max(p.x0 - fm.x, 0, fm.x - p.x1), z = Math.max(p.z0 - fm.z, 0, fm.z - p.z1); if (Math.hypot(x, z) < 12 && (Math.hypot(fm.x - p.drop.x, fm.z - p.drop.z) < (k === 'hen' ? 5.5 : 9) || Math.hypot(x, z) < (k === 'hen' ? 2 : 6))) return k; } return null; };
  function panel() {
    const beast = penNear(); if (beast) {
      nearK = -1; app.classList.remove('unfold'); $('#crop').hidden = false; $('#stages').hidden = true; $('#water').hidden = true; if (wasPanel !== beast) { wasPanel = beast; $<HTMLImageElement>('#crop img').src = pic[beast]; $('#crop b').textContent = PENS[beast].name; } const v = fm.feed[beast], got = goodsOf(beast);
      $('#crop').classList.add('pen'); $('.c-st').textContent = `Ozuqa: ${v > 0.02 ? `${Math.round(v * 100)}%` : "yo'q"}`; const bar = $('.c-bar i'); bar.style.width = `${v * 100}%`; bar.classList.toggle('ripe', v < 0.3);
      note(v <= 0 ? 'Pichan olib keling' : beast === 'horse' ? `Go'ng tayyor: ${Math.floor(fm.dung)} ta. Tuproqqa solinadi` : got.n ? `${got.name} tayyor: ${got.n} ta` : `${got.name}: ${Math.round(got.part * 100)}%`, v <= 0, v > 0 && !got.n); $('#herd').hidden = !(beast in STOCK) || fm.herd[beast as Stock] >= STOCK[beast as Stock].to; if (beast in STOCK) $('#herd span').textContent = `${STOCK[beast as Stock].one} olish`; return;
    }
    const k = nearK = near(), el = $('#crop'), st = $('#stages'); el.hidden = k < 0 || (deep && inSoil && !unfold); app.classList.toggle('unfold', unfold && !el.hidden); st.hidden = k < 0 || cab || !unfold; $('#water').hidden = true; if (k < 0) { wasPanel = ''; return; }
    $('#crop').classList.remove('pen'); $('#herd').hidden = true; if (deep && inSoil) st.hidden = true;
    const f = fm.fields[k], o = info(fm, k), m = fm.wet[k], pct = Math.round(o.grown * 100), dry = needsWater(fm, k), cut = o.state === 'cut', crop = o.crop, reap = cut || (o.state === 'ripe' && CROPS[crop].by === 'baler'), bugs = pest(f), prep = o.stage === -1, step = o.state === 'tilled' ? 2 : o.state === 'plowed' ? 1 : o.state === 'empty' ? 0 : 3, key = `${o.crop}${o.state}${o.stage}${prep ? step : dry && o.stage === 0}`, row = (list: string[], at: number) => list.map((p, i) => `<div class="${i < at ? 'done' : ''}${i === at ? ' now' : ''}"><img src="${p}" alt=""><i></i></div>`).join('<u></u>');
    if (key !== wasPanel) {
      wasPanel = key; crops[o.crop] ??= cropPic(o.crop); $<HTMLImageElement>('#crop img').src = prep && !FIELDS[k].crop ? pic[(['plow', 'leveler', 'planter'] as ToolId[])[step]] : o.state === 'grow' ? stages[o.crop + o.stage] ??= stagePic(o.crop, o.stage) : crops[o.crop]; $('#crop b').textContent = prep && !FIELDS[k].crop ? 'Katta dala' : CROPS[o.crop].name;
      // Yer tayyorlanayotganda ish tartibi ko'rinadi: plug, dlinnabaza, selka, suv
      if (prep || (dry && o.stage === 0)) st.innerHTML = row([pic.plow, pic.leveler, pic.planter, pic.drop], step); else if (reap) st.innerHTML = row([pic.mower, pic.baler, pic.cart], cut ? 1 : 0);   // hosil: o'rish, press, tashish
      else st.innerHTML = [0, 1, 2, 3, 4].map(i => { const id = o.crop + i; stages[id] ??= stagePic(o.crop, i); const done = i < o.stage || o.stage === 4; return `<div class="${done ? 'done' : ''}${i === o.stage ? ' now' : ''}"><img src="${stages[id]}" alt=""><i></i></div>`; }).join('<u></u>');
    }
    $('.c-st').textContent = o.state === 'grow' ? (f.flow > 0 ? 'Suv oqyapti' : o.left < 0 ? `${pct}% · suv kerak` : hours(o.left)) : o.state === 'ripe' ? 'Hosil pishdi' : cut ? 'Pressga tayyor' : o.state === 'tilled' ? 'Tekis, ekishga tayyor' : o.state === 'plowed' ? 'Shudgor' : 'Haydash kerak'; $('.c-st').classList.toggle('bad', o.state === 'grow' && dry);
    const bar = $('.c-bar i'); bar.style.width = `${prep ? [3, 33, 66][step] : pct}%`; bar.classList.toggle('ripe', o.state === 'ripe' || cut);
    { const y = yieldOf(f), e = $('.c-y'); e.hidden = o.state !== 'grow' && o.state !== 'ripe' && !cut; $('.c-y i').textContent = `${Math.round(y * 100)}%`; e.style.color = tone(y); }
    // Datchik ko'rsatkichlari
    { const a = weather.air, g = (n: string, v: string, c: string) => { const e = $(`[data-g="${n}"] b`); if (e.textContent !== v) e.textContent = v; e.style.color = c; }; g('wet', `${Math.round(m * 100)}%`, wetTone(m)); g('fert', `${Math.round(f.fert * 100)}%`, tone(f.fert)); g('temp', `${Math.round(a.temp)}°`, a.temp > 31 ? '#ff8a5c' : a.temp < 13 ? '#8fc7ff' : '#fff'); g('wind', a.wind.toFixed(1), a.wind > 8 ? '#ff8a5c' : '#fff'); }
    const drip = f.drip > 0, flow = f.flow > 0, tired = f.fert < 0.42; const over = m > 0.9 && o.state === 'grow'; note(bugs > 0 && o.state === 'grow' ? `Zararkunanda ${Math.max(1, Math.round(bugs * 100))}%: dori seping` : dry ? (prep ? "Ekib bo'lgach, darrov sug'oring" : "Yer qurigan: ekin o'smayapti") : over ? "Suv ortiqcha: hosil kamayadi" : tired ? "Tuproq kuchsiz: o'g'it soling yoki beda eking" : drip ? `Tomchilatish: yana ${hours(f.drip)}` : f.soft > f.s.length * 0.5 && prep ? "Boronalangan: hosil ko'proq bo'ladi" : '', dry || tired || over || bugs > 0);
    const b = $('#pour'); b.style.display = o.state === 'grow' || dry || drip || flow ? '' : 'none'; $('#water').hidden = !(dry || flow); b.className = (drip || flow || m > 0.8 ? 'wet' : dry ? 'next' : '') + (dry ? '' : ' calm'); b.querySelector('span')!.textContent = flow ? 'Suv oqyapti' : drip ? 'Tomchilayapti' : m > 0.8 ? "Sug'orilgan" : "Sug'orish";
    const u = $('#dung'), free = fm.dung >= 1; u.style.display = f.fert < 0.75 && o.state !== 'ripe' ? '' : 'none'; u.className = (!free && fm.coins < RULES.manurePrice ? 'poor' : '') + (tired ? '' : ' calm'); { const t = free ? `${Math.floor(fm.dung)}` : `${som(RULES.manurePrice)}`, e = u.querySelector('span')!; if (e.innerHTML !== t) e.innerHTML = t; } $('.c-do').style.display = b.style.display && u.style.display ? 'none' : ''; $('.c-do').classList.toggle('calm', !(dry || (tired && !u.style.display)));
  }
  /** Panel yig'iq turadi: nomi, holati va muammosi. Bosilsa datchiklar va o'sish bosqichlari ochiladi */
  let unfold = false; try { unfold = localStorage.getItem('toza-ferma-panel') === '1'; } catch { /* xotira yopiq */ } $('#crop').classList.toggle('open', unfold);
  $('#crop').addEventListener('pointerdown', e => { if ((e.target as Element).closest('button')) return; wake(); beep(440); unfold = !unfold; $('#crop').classList.toggle('open', unfold); try { localStorage.setItem('toza-ferma-panel', unfold ? '1' : '0'); } catch { /* xotira yopiq */ } hud(); });
  const note = (t: string, bad = false, soft = !bad) => { const e = $('.c-note'); e.hidden = !t; e.classList.toggle('calm', soft); if (e.textContent !== t) e.textContent = t; e.classList.toggle('bad', bad); };
  /* ---------- Urug' va suv oynalari ---------- */
  /** Selka shu yerga nima ekadi: tomorqada o'z ekini, katta dalada tanlangani */
  const sowing = (): CropId => { const [x, z] = tractor.toolPos(fm), a = fieldAt(x, z, 4), k = a >= 0 && fm.fields[a].own ? a : nearK; return (k >= 0 && FIELDS[k].crop) || fm.seed; };
  /** Selka ulangan, yer tayyor, lekin urug' yo'q */
  const empty = () => fm.tool === 'planter' && (fm.seeds[sowing()] ?? 0) < 1 && nearK >= 0 && fm.fields[nearK].s.some(v => v === 1);
  const noDori = () => fm.tool === 'sprayer' && fm.dori[fm.kind] < 1;
  let last = 0, sheet: '' | 'dori' | 'seed' | 'water' | 'end' | 'ask' | 'look' | 'coin' | 'top' | 'song' | 'day' | 'name' | 'bell' | 'fuel' | 'bozor' | 'mol' | 'eko' = '', after: (() => void) | null = null; let away = false; const halted = () => sheet !== '' || away;
  function openSheet(kind: 'dori' | 'seed' | 'water' | 'end' | 'ask' | 'look' | 'coin' | 'top' | 'song' | 'day' | 'name' | 'bell' | 'fuel' | 'bozor' | 'mol' | 'eko', title: string, text: string, cards: string, foot: string) { sheet = kind; press.gas = press.brake = false; keys.clear(); rul.id = -1; $('#rack').hidden = true; const e = $('#sheet'); e.className = kind; e.hidden = false; $('#sheet header b').innerHTML = title; $('#sheet p').innerHTML = text; $('#sheet .s-cards').innerHTML = cards; $('#sheet footer').innerHTML = foot; }
  /** Pul oynasi: hozircha promokod, keyin shu yerga reklama ko'rib pul olish ham qo'shiladi. iPhone ilovasida (ios/) kod oynasi yo'q: App Store qoidasi 3.1.1 bunga ruxsat bermaydi, o'rniga pul topish yo'llari chiqadi */
  const apple = (window as { Ilova?: string }).Ilova === 'ios', CODE = apple ? 'Pul topish' : 'Promokod';
  function coinSheet() {
    if (apple) { openSheet('coin', 'Pul topish', '', `<div class="p-ways"><button data-do="day">${UI.gift}<b>Bugungi sovg'a va topshiriqlar</b></button><button data-do="bozor">${UI.cart}<b>Buyurtmalar va yuk tashish</b></button></div><div class="p-say" role="status"></div>`, `<span>${ICON.coin}<b>${soms(fm.coins)}</b></span>`); return; }
    openSheet('coin', 'Promokod', '', '<form class="promo"><input maxlength="24" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="FERMA-0000-0000" aria-label="Promokod"><button type="button">Olish</button></form><div class="p-say" role="status"></div><button class="s-link" data-do="bozor">Yuk tashib pul ishlash</button>', `<span>${ICON.coin}<b>${soms(fm.coins)}</b></span>`);
    const f = $<HTMLFormElement>('#sheet form'), inp = f.querySelector('input')!, say = $('#sheet .p-say'); let busy = false;
    inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { inp.blur(); closeSheet(); } }; inp.onfocus = () => $('#sheet').classList.add('typed'); inp.onblur = () => { scrollTo(0, 0); setTimeout(() => dispatchEvent(new Event('resize')), 350); };
    const go = f.querySelector('button')!; go.onpointerdown = e => { e.preventDefault(); f.requestSubmit(); }; go.onmousedown = e => e.preventDefault(); go.onclick = e => { if (!e.detail) f.requestSubmit(); };
    f.onsubmit = e => { e.preventDefault(); if (busy) return; busy = true; wake(); say.className = 'p-say'; say.textContent = 'Tekshirilmoqda...'; void redeem(inp.value, fm.promo).then(r => { busy = false; if (r.ok) { fm.coins += r.coins; fm.promo.push(r.id); inp.value = ''; inp.blur(); $('#sheet').classList.remove('typed'); say.className = 'p-say good'; say.textContent = `+${soms(r.coins)} olindi!`; snd.play('coin', { gain: 0.9 }); beep(660, 880, 1100); $('#sheet footer b').textContent = soms(fm.coins); shop.fresh(); hud(); save(); } else { say.className = 'p-say bad'; say.textContent = r.why; beep(180, 140); } }); };
    if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => inp.focus(), 60);
  }
  /* Reyting: ball, daraja va jadval. Onlayn manzil qo'yilmaguncha jadvalda kompyuter raqiblar turadi va bu yozib qo'yiladi */
  let topRows: Row[] | null = null;
  function topSheet(ask = true) {
    if (!fm.nick) fm.nick = someName(); const s = score(fm), l = levelOf(s), url = live(), me: Row = { name: fm.nick, s, me: true }, all = board(url ? topRows ?? [] : rivals(fm.day), me), at = all.findIndex(o => o.row.me), next = LEVELS[l + 1], safe = (t: string) => t.replace(/[<>&"]/g, '');
    const show = all.slice(0, 3).concat(all.slice(Math.max(3, at - 2), Math.max(3, at + 3))), up = all[at - 1];
    openSheet('top', 'Reyting', '', `<div class="t-me"><div class="t-lv"><b>${LEVELS[l][0]}</b><span>${money(s)} ball</span></div><i class="t-bar"><b style="width:${Math.round(climb(s) * 100)}%"></b></i><small>${next ? `${next[0]} bo'lishga ${money(next[1] - s)} ball` : 'Eng yuqori daraja!'}</small><label>Ismingiz<input maxlength="14" autocomplete="off" spellcheck="false" enterkeyhint="done" value="${safe(fm.nick)}" aria-label="Reytingdagi ismingiz"></label></div><ol class="t-list">${show.map((o, i) => `${i && o.place !== show[i - 1].place + 1 ? '<li class="gap">···</li>' : ''}<li class="${o.row.me ? 'me' : ''}"><em class="p${o.place}">${o.place}</em><span>${o.row.bot ? ICON.bot : ''}${safe(o.row.name)}</span><b>${money(o.row.s)}</b></li>`).join('')}</ol>`,
      `<span>${url ? (topRows ? (up ? `${safe(up.row.name)}gacha ${money(up.row.s - s + 1)} ball` : 'Siz birinchisiz!') : 'Yuklanmoqda...') : `${ICON.bot}Hozircha kompyuter raqiblar bilan`}</span>`);
    const inp = $<HTMLInputElement>('#sheet input'); inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') inp.blur(); }; inp.oninput = () => { const v = cleanName(inp.value); if (v !== inp.value) inp.value = v; }; inp.onblur = () => { scrollTo(0, 0); setTimeout(() => dispatchEvent(new Event('resize')), 350); const v = cleanName(inp.value).trim(); if (v !== fm.nick) { fm.nick = v || someName(); save(); topSheet(true); } };
    if (url && ask) void fetchTop(url, me).then(r => { if (r) topRows = r; if (sheet !== 'top') return; if (document.activeElement === $('#sheet input')) return; if (r) topSheet(false); else $('#sheet footer span').textContent = "Internet yo'q, keyinroq yangilanadi"; });
  }
  const radio = new Radio();
  /** Ashulalar: o'yindagilari va o'yinchi o'z telefonidan qo'shganlari. Tanlangan fayl shu qurilmada qoladi */
  let songSay = ''; const clean = (t: string) => t.replace(/[<>&"]/g, '');
  function songSheet() {
    const own = radio.list.length > 0; openSheet('song', 'Ashulalar', own ? '' : "O'zingizdagi ashula faylini (mp3) tanlang, haydaganda chalinadi. U faqat shu qurilmada turadi.", radio.list.map(o => `<div class="m-line"><button class="m-row${radio.now === o.id ? ' on' : ''}" data-song="${o.id}">${ICON.note}<span>${clean(o.name)}</span>${radio.now === o.id ? '<i class="eq"><b></b><b></b><b></b></i>' : radio.bad === o.id ? '<small>ochilmadi</small>' : ''}</button>${o.own ? `<button class="m-x" data-unsong="${o.id}" aria-label="${clean(o.name)}: ro'yxatdan olish">×</button>` : ''}</div>`).join(''),
      `<label class="m-add"><input type="file" accept="audio/*,.mp3,.m4a,.ogg" multiple>${ICON.note}<span>Ashula qo'shish</span></label>${radio.now ? `<button data-song="">To'xtatish</button>` : ''}<span class="m-say" role="status">${songSay}</span>`); songSay = '';
    const inp = $<HTMLInputElement>('#sheet input'); inp.onchange = () => { const f = [...inp.files ?? []]; if (!f.length) return; $('.m-say').textContent = "Qo'shilmoqda..."; wake(); void radio.add(f).then(t => { songSay = t; if (sheet === 'song') songSheet(); }); };
  }
  radio.hush(mute); addEventListener('pointerdown', () => radio.go(), true); addEventListener('keydown', () => radio.go(), true);   // oxirgi safar tanlangan ashula birinchi tegishda davom etadi
  radio.onchange = () => { if (sheet === 'song') songSheet(); };
  /* ---------- Xo'jalik nomi ---------- */
  const NAMES = ['Yashil olam', 'Oltin boshoq', 'Zilol buloq', 'Bahor nafasi', "Bobo bog'i", 'Quyoshli dala', 'Toza tuproq', 'Mehnat gashti', "Yangi hosil", "Ko'klam"], cleanFarm = (t: string) => t.replace(/[‘’ʻʼ`]/g, "'").replace(/[^\p{L}\p{N}' .-]/gu, '').replace(/\s+/g, ' ').slice(0, 20);
  const gate = new Gate(scene, addWall), builds = new Builds(scene, addWall, groundY); const showName = () => { const n = fm.name || 'Toza ferma'; gate.write(n); const e = document.querySelector('#sh-name'); if (e) { e.querySelector('span')!.textContent = n; e.querySelector('small')!.textContent = `${fm.name ? "fermer xo'jaligi · " : 'Yangilangan: '}${__YIG__}`; } }; showName();
  /** Nom so'raladi: yozsa bo'ladi yoki tayyoridan tanlansa ham bo'ladi */
  function nameSheet(then?: () => void) {
    openSheet('name', "Xo'jaligingizga nom bering", '', `<div class="n-sign"><b></b><small>fermer xo'jaligi</small></div><form class="promo n-form"><input maxlength="20" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="Yashil olam" aria-label="Xo'jalik nomi"><button type="button">Tayyor</button></form><div class="n-list">${NAMES.slice(0, 6).map(n => `<button data-farm="${n}">${n}</button>`).join('')}</div>`, '');
    const f = $<HTMLFormElement>('#sheet form'), inp = f.querySelector('input')!, sign = $('.n-sign b'), draw = () => { sign.textContent = inp.value.trim() || 'Yashil olam'; }; inp.value = fm.name; draw();
    inp.oninput = () => { const v = cleanFarm(inp.value); if (v !== inp.value) inp.value = v; draw(); }; inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { inp.blur(); closeSheet(); } }; inp.onfocus = () => $('#sheet').classList.add('typed'); inp.onblur = () => { scrollTo(0, 0); $('#sheet').classList.remove('typed'); setTimeout(() => dispatchEvent(new Event('resize')), 350); };
    $('.n-list').onclick = e => { const b = (e.target as Element).closest<HTMLElement>('[data-farm]'); if (b) { inp.value = b.dataset.farm!; draw(); beep(520, 700); } };
    const done = () => { wake(); fm.name = cleanFarm(inp.value).trim() || 'Yashil olam'; if (!fm.nick || /^Fermer \d{4}$/.test(fm.nick)) fm.nick = cleanName(fm.name).trim(); inp.blur(); showName(); save(); beep(523, 659, 784); closeSheet(); then?.(); };
    const go = f.querySelector('button')!; go.onpointerdown = e => { e.preventDefault(); done(); }; f.onsubmit = e => { e.preventDefault(); done(); };
  }
  /* ---------- Bugun: sovg'a, topshiriqlar, hafta maqsadi va yaqinda pishadigan ekinlar ---------- */
  const GOALPIC: Record<string, string> = { sow: pic.planter, water: pic.jet, drip: pic['up-drip'], bales: pic.bale, litter: pic.litter, waste: pic.litter, trees: pic.tree, feed: pic.sheep, sold: '' };
  function daySheet() {
    sync(); roll(fm); const d = fm.daily, at = d.got ? (d.run - 1) % 7 : d.run % 7, ripe = back && back.sec > 600 ? [back.ripe.length ? `${back.ripe.length} ta yeringiz pishdi` : '', back.coins ? `+${soms(back.coins)}` : '', ...PRODUCE.map(c => (back!.goods[c] ? `${back!.goods[c]} ta ${CROPS[c].name.toLowerCase()}` : ''))].filter(Boolean).join(', ') : '';
    const gifts = GIFTS.map((g, i) => { const done = i < at || (i === at && d.got), now = i === at && !d.got; return `<button class="g-box${done ? ' done' : ''}${now ? ' now' : ''}" ${now ? 'data-gift' : 'disabled'}><small>${i + 1}-kun</small>${done ? '<i class="ok"></i>' : i === 6 ? UI.gift : ICON.coin}<b>${now ? 'Olish' : som(g.coins)}</b>${g.trees && !done ? `<em><img src="${pic.tree}" alt="nihol">${g.trees}</em>` : ''}</button>`; }).join('');
    const bar = (img: string, text: string, n: number, need: number, coins: number, got: boolean, data: string) => { const full = n >= need; return `<div class="d-row${got ? ' done' : ''}">${img ? `<img src="${img}" alt="">` : ICON.coin}<div><span>${text}</span><i><b style="width:${Math.round(n / need * 100)}%"></b></i></div>${got ? '<em class="ok"></em>' : full ? `<button ${data}>+${som(coins)}</button>` : `<small>${need > 9999 ? `${Math.round(n / 1e6)}/${som(need)}` : `${n}/${need}`}</small>`}</div>`; };
    const near = fm.fields.flatMap((f, k) => { if (!f.own) return []; const o = info(fm, k); return o.state === 'grow' || o.state === 'ripe' ? [{ c: o.crop, t: o.state === 'ripe' ? 0 : o.left < 0 ? 1e9 : o.left }] : []; }).sort((a, b) => a.t - b.t), chips = near.filter((q, i) => near.findIndex(o => o.c === q.c) === i).slice(0, 6);
    openSheet('day', 'Bugun', ripe ? `Siz yo'g'ingizda: ${ripe}` : '', `<div class="g-days">${gifts}</div><div class="d-list">${d.list.map((g, i) => bar(GOALPIC[g.id], GOALS[g.id].text(g.need), have(fm, g), g.need, GOALS[g.id].coins, g.got, `data-goal="${i}"`)).join('')}${bar(pic.crate, `Shu hafta ${WEEK.need} ta hosil yig'`, weekHave(fm), WEEK.need, WEEK.coins, d.wgot, 'data-week')}</div>`,
      `<div class="d-soon">${chips.map(q => `<span class="${q.t ? '' : 'ripe'}"><img src="${crops[q.c] ??= cropPic(q.c)}" alt="${CROPS[q.c].name}">${q.t === 0 ? 'Pishdi' : q.t >= 1e9 ? 'Suv kerak' : hours(q.t)}</span>`).join('')}</div>${hasPhone() ? `<button data-bell class="d-bell${isOn() ? ' on' : ''}" aria-label="Telefonga xabar">${UI.bell}<span>${isOn() ? 'Xabar yoqilgan' : 'Xabar berilsin'}</span></button>` : ''}`);
  }
  /* ---------- Bozor: buyurtmalar va bugungi narxlar ---------- */
  function bozorSheet() {
    sync(); roll(fm); fillOrders(fm.orders); fillHauls(fm); const day = fm.daily.day, near = atStore(fm.x, fm.z) || Math.hypot(fm.x - STORAGE.x, fm.z - STORAGE.z) < STORAGE.r + 4;
    const rows = fm.orders.list.map((o, i) => { const c = CLIENTS[o.who], stock = fm.store.filter(q => q === o.crop).length, on = fm.cart.filter(q => q === o.crop).length, lift = near && stock && fm.tool === 'cart' && fm.cart.length < loadMax(fm); return `<div class="o-row"><img src="${crops[o.crop] ??= cropPic(o.crop)}" alt=""><div><b>${o.need} ${UNIT(o.crop)} ${CROPS[o.crop].name.toLowerCase()}</b><span>${c.name}, ${(Math.hypot(c.x - fm.x, c.z - fm.z) / 1000).toFixed(1).replace('.', ',')} km${on ? ` · aravada ${on}` : ''}${stock ? ` · omborda ${stock}` : ''}</span><i><b style="width:${o.have / o.need * 100}%"></b></i></div><em>${som(orderPay(o, day))}<small>+${Math.round((o.k - 1) * 100)}%</small></em>${lift ? `<button data-load="${i}">Yuklash</button>` : `<button data-way="${i}">Yo'l</button>`}</div>`; }).join('');
    const list = (Object.keys(CROPS) as CropId[]).filter(c => c !== 'nihol' && c !== 'chiqindi').sort((a, b) => dayRate(b, day) - dayRate(a, day)).map(c => { const r = Math.round((dayRate(c, day) - 1) * 100), t = Math.sign(dayRate(c, day + 1) - dayRate(c, day)); return `<div class="${r > 0 ? 'up' : r < 0 ? 'down' : ''}"><img src="${crops[c] ??= cropPic(c)}" alt="${CROPS[c].name}"><b>${som(priceOf(c, day))}</b><span>${r > 0 ? '+' : r < 0 ? '−' : ''}${Math.abs(r)}%${t ? `<u class="${t > 0 ? 'hi' : 'lo'}"></u>` : ''}</span></div>`; }).join('');
    const km = (m: number) => `${(m / 1000).toFixed(1).replace('.', ',')} km`, trip = (o: Haul) => `${HAUL_AT[o.from].name} → ${HAUL_AT[o.to].name}`, head = (o: Haul) => `<img src="${crops[o.crop] ??= cropPic(o.crop)}" alt=""><div><b>${o.n} ${UNIT(o.crop)} ${CROPS[o.crop].name.toLowerCase()}</b><span>`, job = fm.hauls.on;
    const jobs1 = (job ? `<div class="o-row on">${head(job)}${job.got ? `${HAUL_AT[job.to].name}ga eltib bering` : `Yukni oling: ${HAUL_AT[job.from].name}`}</span></div><em>${som(job.pay)}</em><button class="way" data-haul="x">Bekor</button><button data-haul="go">Yo'l</button></div>` : '') + fm.hauls.list.map((o, i) => `<div class="o-row">${head(o)}${trip(o)}</span></div><em>${som(o.pay)}<small>${km(meters(o))}</small></em><button data-haul="${i}"${job ? ' disabled' : ''}>Olish</button></div>`).join('');
    openSheet('bozor', 'Bozor', '', `<h4>Buyurtmalar</h4><div class="o-list">${rows}</div><h4>Yuk tashish <small>yuk mijozniki, haqi sizniki</small></h4><div class="o-list">${jobs1 || '<p class="o-none">Bugungi yuklar tugadi. Ertaga yangisi chiqadi</p>'}</div><h4>Bugungi narxlar</h4><div class="p-list">${list}</div>`, `<span class="p-tip"><u class="hi"></u> ertaga qimmatlaydi <u class="lo"></u> ertaga arzonlaydi</span>`);
  }
  /* ---------- Hayvonlar: ozuqasi, mahsuloti va yangisini sotib olish ---------- */
  function molSheet() {
    const row = (k: Beast) => { const v = fm.feed[k], g = goodsOf(k), s = k in STOCK ? STOCK[k as Stock] : null, n = s ? fm.herd[k as Stock] : PENS[k].count, left = s ? fills(fm, k as Stock) : -1, full = s && n >= s.to; return `<div class="o-row"><img src="${pic[k]}" alt=""><div><b>${PENS[k].name} <small>${n}${s ? `/${s.to}` : ''} ta</small></b><span class="${v < 0.02 ? 'bad' : ''}">${v < 0.02 ? 'Och: pichan olib keling' : g.n ? `${g.name}: ${g.n} ta tayyor` : left > 0 ? `${g.name} ${hours(left)}dan keyin` : `${g.name}: ${Math.round(g.part * 100)}%`}</span><i class="m-feed${v < 0.3 ? ' low' : ''}"><b style="width:${v * 100}%"></b></i></div>${s && !full ? `<button data-beast="${k}" class="${fm.coins < s.price ? 'poor' : ''}">+${s.pack}<small>${som(s.price)}</small></button>` : ''}<button data-pen="${k}" class="way">Yo'l</button></div>`; };
    openSheet('mol', 'Hayvonlar', '', `<div class="o-list">${BEASTS.map(row).join('')}</div>`, `<span>${ICON.coin}<b>${soms(fm.coins)}</b></span><span class="p-tip">Pichan yoki somon bering</span>`);
  }
  $('#herd').addEventListener('pointerdown', () => { wake(); beep(440); molSheet(); });
  /* ---------- Yashil vodiy: to'rt ko'rsatkich va davolanadigan joylar ro'yxati ---------- */
  const EK = (() => { const s = (d: string) => `<svg viewBox="0 0 24 24">${d}</svg>`; return { bag: s('<path d="M9.500 3h5l-1 3.500c4 1.500 6 5 6 9 0 4-3 5.500-7.500 5.500S4.500 19.500 4.500 15.500c0-4 2-7.500 6-9z" fill="#3b4248"/><path d="M9.500 3h5l-1 3.500h-3z" fill="#5a646b"/><path d="M7.500 15.500c0-2.500 1-4.500 2.500-5.500" stroke="#8d989f" stroke-width="1.500" fill="none" stroke-linecap="round"/>'), sprout: s('<path d="M4 20.500c2-2.500 14-2.500 16 0z" fill="#b98a55"/><path d="M12 19v-8" stroke="#5fae3a" stroke-width="2.200" stroke-linecap="round"/><path d="M12 12c-5 0-7-3-7-7 5 0 7 3 7 7zM12 10c0-4 2-6 7-6 0 4-2 6-7 6z" fill="#7ddb4f"/>'), fire: s('<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.500-7 1.500 1 2 2 2.200 3.500C12.500 8 12.500 5 12 2z" fill="#ff7a2a"/><path d="M12 11c.5 2.500 3 3 3 5.500a3 3 0 0 1-6 0c0-2 2-2.500 3-5.500z" fill="#ffd34a"/>'), ok: s('<circle cx="12" cy="12" r="10" fill="#4fae3a"/><path d="m7.500 12.500 3 3 6-6.500" stroke="#fff" stroke-width="2.600" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'), air: ICON.wind }; })();
  function ekoSheet() {
    fm.eko.seen = true; const h = health(fm), pc = (v: number) => Math.round(v * 100), col = (v: number) => (v > 0.6 ? '#7ddb4f' : v > 0.35 ? '#ffc42e' : '#ff6a48'), f = fm.eko.fire;
    const ring = `<div class="e-top"><div class="e-ring" style="--p:${pc(nature(fm))};--c:${col(nature(fm))}"><b>${pc(nature(fm))}%</b></div><div class="e-bars">${([['Suv', ICON.drop, h.water], ['Yer', ICON.soil, h.soil], ['Havo', EK.air, h.air], ['Hayot', ICON.leaf, h.life]] as [string, string, number][]).map(([n, i, v]) => `<div>${i}<span>${n}</span><i><b style="width:${pc(v)}%;background:${col(v)}"></b></i></div>`).join('')}</div></div>`;
    const row = (id: string, icon: string, name: string, n: number, need: number, unit: string, fact: string) => { const done = n >= need && fm.eko.paid.includes(id); return `<div class="o-row${done ? ' done' : ''}">${done ? EK.ok : icon}<div><b>${name}</b><span>${done ? fact : `${n} / ${need} ${unit}`}</span>${done ? '' : `<i class="m-feed"><b style="width:${n / need * 100}%"></b></i>`}</div>${done ? '' : `<button data-eko="${id}" class="way">Yo'l</button>`}</div>`; };
    openSheet('eko', 'Yashil vodiy', '', `${ring}<div class="o-list">${f ? `<div class="o-row on">${EK.fire}<div><b>Yong'in!</b><span>Purkagich bilan olov ustidan o'ting</span></div><button data-eko="f">Yo'l</button></div>` : ''}${DUMPS.map((d, k) => row(`d${k}`, EK.bag, d.name, fm.eko.dump[k], d.n, "to'p olindi", d.fact)).join('')}${BARRENS.map((d, k) => row(`b${k}`, EK.sprout, d.name, planted(fm, k), 9, 'nihol', d.fact)).join('')}</div>`, `<span>${ICON.coin}<b>${soms(fm.coins)}</b></span><span class="p-tip">Tozalang, eking: qushlar qaytadi</span>`);
  }
  $('#eco').addEventListener('pointerdown', () => { wake(); beep(440); ekoSheet(); });
  /** Muhim xabar: sarlavha va bir jumla. Bosilsa yopiladi */
  function tell(title: string, text: string, bad = false, sec = 9) { document.querySelector('#say')?.remove(); const e = document.createElement('div'); e.id = 'say'; e.className = bad ? 'bad' : ''; e.setAttribute('role', 'status'); e.innerHTML = `${bad ? EK.fire : EK.sprout}<div><b></b><span></span></div>`; e.querySelector('b')!.textContent = title; e.querySelector('span')!.textContent = text; app.append(e); e.addEventListener('pointerdown', () => e.remove()); setTimeout(() => e.remove(), sec * 1000); }
  let ekoIn = 0, earned = 0, lowered = false, clap = 12; const BIN_Z = [142.5, 150, 157.5];
  /** Chiqindi yuklash va topshirish, taqir yerga nihol ekish, yong'inni o'chirish */
  function ekoStep(dt: number, tx: number, tz: number, ta: number) {
    if (burnStep(fm, dt, weather.rain)) { const f = FIRES[fm.eko.fire!.k]; beep(880, 660, 880, 660); tell("Quruq o't yonyapti!", "Purkagichni ulang va olov ustidan o'ting. Yomg'ir ham o'chiradi", true); way = null; task = nextTask(fm, BARN); hud(); void f; }
    if (fm.eko.fire && fm.tool === 'sprayer') {
      const f = FIRES[fm.eko.fire.k], d = Math.hypot(tx - f.x, tz - f.z); if (d < FIRE_R + 9 && !sunk && !lowered) { lowered = true; hoist(true, false); }
      if (deep) { const r = douse(fm, tx, tz, ta, halfOf(fm, 'sprayer'), dt); if (r.hit) { working = 0.35; spill(dt); if (Math.random() < dt * 9) dust.puff(tx + (Math.random() - 0.5) * 8, groundY(tx, tz) + 0.8, tz + (Math.random() - 0.5) * 8, SPRAY, 1.5, 1.9, 1.5, 0.4); if ((hiss -= dt) < 0) { hiss = 1.1; snd.play('water', { gain: 0.45, rate: 1.5 }); } } else if (d < FIRE_R + 4 && fm.water < 1 && clock - dryAt > 5) { dryAt = clock; beep(300, 220); pop(fm.x, 4.6, fm.z, 'Suv tugadi'); } if (r.done) { snd.play('coin', { gain: 0.8 }); beep(523, 659, 784, 1047); pop(f.x, 4, f.z, `+${som(EKO.fire)}`); tell("Yong'in o'chdi", "Somonni yoqmang: presslab sotsangiz, yem va pul bo'ladi"); task = nextTask(fm, BARN); hud(); save(); } }
    } else if (lowered && !fm.eko.fire) { lowered = false; if (sunk && fm.tool === 'sprayer' && !inSoil) hoist(false, false); }
    if ((ekoIn -= dt) > 0 || busyLoad() || Math.abs(car.v) > 5) return;
    const got = loadWaste(fm, fm.x, fm.z, loadMax(fm)); if (got) { const [k] = got, [x, z] = itemAt(...got), n = fm.cart.length - 1; ekoIn = 0.34; loading++; fly.toss('chiqindi', new THREE.Vector3(x, groundY(x, z) + 0.2, z), () => tractor.loadPoint(n).add(aim2.set(0, -0.75, 0)), 0.7, 1.8, () => { loading = Math.max(0, loading - 1); showBales(); snd.play('hitch', { gain: 0.4, rate: 0.8 + Math.random() * 0.3 }); }); showBales(); if (tidy(fm, k) >= 1) for (const g of turfs) g.fresh(); task = nextTask(fm, BARN); hud(); return; }
    if (fm.cart.includes('chiqindi') && !loading) { const from = tractor.loadPoint(fm.cart.length - 1), pay = dropWaste(fm, fm.x, fm.z); if (pay) { const to = new THREE.Vector3(RECYCLE.x - 11, 1.1, BIN_Z[fm.eko.sorted % 3] + (Math.random() - 0.5) * 3); ekoIn = 0.32; earned += pay; landing++; fly.toss('chiqindi', from, () => to, 0.8, 2.4, () => { landing = Math.max(0, landing - 1); snd.play('door', { gain: 0.5, rate: 1 + Math.random() * 0.3 }); }); showBales(); if (!fm.cart.length) { pop(fm.x, 4, fm.z, `+${som(earned)}`); snd.play('coin', { gain: 0.8 }); beep(660, 880, 1100); earned = 0; task = nextTask(fm, BARN); save(); } hud(); return; } }
    // Nihol traktor yonidan ekiladi: ustidan yoki vosita ostidan emas
    BARRENS.some((b, k) => { if (Math.hypot(b.x - fm.x, b.z - fm.z) > 32) return false; return holes(k).some(([x, z], i) => {
      const dx = x - fm.x, dz = z - fm.z, d = Math.hypot(dx, dz); if (d > 7.6 || fm.trees.some(t => Math.abs(t.x - x) < 0.6 && Math.abs(t.z - z) < 0.6)) return false; const side = Math.abs(dx * Math.cos(fm.a) - dz * Math.sin(fm.a)), on = dx * Math.sin(fm.a) + dz * Math.cos(fm.a), back = Math.abs(dx * Math.cos(car.trail) - dz * Math.sin(car.trail)); if ((side < 2.9 && on > -2 && on < 9) || (back < 3.4 && on < 0)) return false;
      if (!fm.saplings && fm.coins < RULES.treeCost) { if (clock - dryAt > 6) { dryAt = clock; beep(180, 140); pop(fm.x, 4.6, fm.z, `Nihol ${som(RULES.treeCost)}`); } return true; }
      if (fm.saplings) fm.saplings--; else fm.coins -= RULES.treeCost; const kind = (k + i) % 3; fm.trees.push({ x, z, g: 0, kind }); fm.done.tree = 1; fm.log.trees++; addPost(x, z, TRUNK[KIND[kind]] * 0.7); showTrees(); pop(x, 2, z, `${ICON.leaf} ${planted(fm, k)}/9`); beep(520, 660, 830); ekoIn = 0.45; hud(); return true; }); });
  }
  const busyLoad = () => dropIn > 0;
  /** Xaritadagi belgilar: [x, z, rang, kattaligi, nomi] */
  const ekoDots = (): [number, number, string, number, string][] => [...DUMPS.flatMap((d, k): [number, number, string, number, string][] => (tidy(fm, k) < 1 ? [[d.x, d.z, '#7a5230', 9, d.name]] : [])), ...BARRENS.flatMap((d, k): [number, number, string, number, string][] => (planted(fm, k) < 9 ? [[d.x, d.z, '#d9a83c', 9, d.name]] : [])), [RECYCLE.x, RECYCLE.z, '#18a05a', 9, 'Qayta ishlash'], ...(fm.eko.fire ? [[FIRES[fm.eko.fire.k].x, FIRES[fm.eko.fire.k].z, '#ff4a1a', 11 + Math.sin(clock * 7) * 3, "Yong'in"] as [number, number, string, number, string]] : [])];
  /** Menyudagi ob-havo satri: yomg'ir qachon kelishi yoki tinishi */
  const skyLine = () => { const s = weather.wait, t = s > 75 ? `${Math.round(s / 60)} daqiqa` : s > 15 ? `${Math.round(s / 10) * 10} soniya` : ''; $('.mb-sky span').textContent = weather.cast === 'rain' ? (t ? `Yomg'ir ${t}da tinadi` : "Yomg'ir tinyapti") : t ? `Yomg'ir ${t}dan keyin` : "Yomg'ir yaqinlashdi"; $('#mb-dawn').hidden = weather.night < 0.5; const m = $('#mb-bozor .dot'); m.hidden = !fm.orders.list.some(o => fm.cart.includes(o.crop) || fm.store.includes(o.crop)); $('#mb-mol .dot').hidden = !BEASTS.some(k => fm.feed[k] < 0.05); };
  /** Birinchi marta ekin sug'orilganda bir marta so'raladi */
  const bellSheet = () => openSheet('bell', "Hosil pishganda xabar beraylikmi?", "Ekin 4–5 soatda pishadi. O'yinni yopib qo'ysangiz ham bo'ladi, telefoningizga xabar keladi.", '', `<button data-bell="yoq">Kerak emas</button><button data-bell="ha" class="go">${UI.bell}Ha, xabar ber</button>`);
  Object.assign(window, { eslatmaJavob: () => { planNotes(fm); if (sheet === 'day') daySheet(); }, eslat: () => { save(); planNotes(fm); } });
  function closeSheet() { if (sheet === 'end') return take(); sheet = ''; $('#sheet').hidden = true; hud(); }
  const waterBuy = () => fm.water >= waterMax(fm) - 1 ? `<span>${ICON.drop}Suvingiz: <b>${Math.floor(fm.water)}</b></span><span>Idish to'la</span>` : `<span>${ICON.drop}Suvingiz: <b>${Math.floor(fm.water)}</b></span><button data-do="water" class="${fm.coins < RULES.waterPrice ? 'poor' : ''}">+${RULES.waterPack}${ICON.drop}<i>${som(RULES.waterPrice)}</i></button>`;
  /* Yoqilg'i. Istalgan joyda kerakli litr tanlanadi va kanistrdan quyiladi, zapravkada kolonkadan tezroq quyiladi. Pul ham tugagan bo'lsa, qo'shni yordam beradi */
  let want = 40, sip = 0, rate = 0; let pouring: { n: number; got: number; paid: number; spot: boolean } | null = null; const pourer = new Pouring(scene), inlet = new THREE.Vector3(), flank = new THREE.Vector3();
  const atPump = () => STATIONS.some(q => Math.hypot(q.x - fm.x, q.z - fm.z) < q.r), oil = () => (petrol(fm) ? 'Benzin' : 'Salarka'), num = (v: number) => (v < 10 ? v.toFixed(1).replace('.', ',') : String(Math.round(v)));
  function fuelSheet(n?: number) {
    const have = litres(fm), T = tankOf(fm), need = room(fm), out = have < 0.05, sp = spec(engine(fm)), can = Math.min(need, Math.floor(fm.coins / fuelPrice(fm))), poor = can < 1 && need > 0, avg = per100(fm) ?? sp.road, now = sip > sp.field * 0.25 ? sip : sp.field * 0.8, left = lasts(fm, now); want = Math.max(1, Math.min(can || 1, Math.round(n ?? Math.min(want, need))));
    const quick = [5, 10, 20, 50, 100].filter(q => q < need).slice(T > 150 ? 1 : 0).slice(0, 4);
    openSheet('fuel', out ? `${oil()} tugadi` : oil(), out ? `Dvigatel o'chdi. ${atPump() ? 'Bakni to\'ldiring.' : 'Shu yerda quyib, yo\'lda davom etsa bo\'ladi.'}` : `1 litri ${soms(fuelPrice(fm))}${atPump() ? '' : '. Kanistrda shu yerga keltiriladi'}`,
      `<div class="f-tank"><i><b style="width:${Math.round(tank(fm) * 100)}%" class="${tank(fm) < RULES.low ? 'low' : ''}"></b></i><span>${num(have)} / ${T} l</span></div><div class="f-info"><div><b>${num(now)}</b><span>l/soat</span></div><div><b>${num(avg)}</b><span>l/100 km</span></div><div><b>${left > 90 ? `${num(left / 60)} soat` : `${Math.max(0, Math.round(left))} daq`}</b><span>yetadi</span></div></div>${need < 1 ? "<div class=\"f-ok\">Bak to'la</div>" : poor ? '' : `<div class="f-pick"><button data-lit="-5" aria-label="Kamroq">−</button><b>${want} l</b><button data-lit="5" aria-label="Ko'proq">+</button></div><div class="f-list">${quick.map(q => `<button data-set="${q}" class="${q > can ? 'poor' : want === q ? 'on' : ''}">${q} l</button>`).join('')}<button data-set="${need}" class="${need > can ? 'poor' : want === need ? 'on' : ''}">To'la bak</button></div>`}`,
      `<span>${ICON.coin}<b>${soms(fm.coins)}</b></span>${need < 1 ? '' : poor ? (out ? '<button data-pour="0" class="go">Qo\'shnidan ozroq olish</button>' : `<button data-do="promo" class="go">${CODE}</button>`) : `<button data-pour="${want}" class="go">${ICON.fuel}Quyish · ${som(fuelCost(fm, want))}</button>`}`);
  }
  /** Quyish boshlanadi: mashina joyida turadi, litr va pul birga sanaladi */
  function fuelUp(n: number) { if (pouring) return; const spot = !atPump(); if (!n) { if (!neighbour(fm)) { beep(180, 140); return; } beep(520, 700); closeSheet(); hud(); save(); return; } closeSheet(); car.v = 0; pouring = { n, got: 0, paid: fm.coins, spot }; rate = Math.max(spot ? RULES.pourSpot : RULES.pourPump, n / 7); where(); pourer.start(spot, inlet, flank, NOZZLES.reduce((a, b) => (Math.hypot(b[0] - fm.x, b[1] - fm.z) < Math.hypot(a[0] - fm.x, a[1] - fm.z) ? b : a))); snd.play('door', { gain: 0.5, rate: 1.3 }); hud(); }
  /** Bak og'zi: kabinaning chap yoki o'ng tomonida, kolonka qaysi tomonda bo'lsa */
  function where() { const S = Math.sin(fm.a), C = Math.cos(fm.a), near = NOZZLES.reduce((a, b) => (Math.hypot(b[0] - fm.x, b[1] - fm.z) < Math.hypot(a[0] - fm.x, a[1] - fm.z) ? b : a)), k = atPump() ? Math.sign((near[0] - fm.x) * C - (near[1] - fm.z) * S) || 1 : 1, w = engine(fm).moto ? 0.62 : 0.95; flank.set(C * k, 0, -S * k); inlet.set(fm.x + flank.x * w + S * 0.95, tractor.root.position.y + (engine(fm).moto ? 0.95 : 1.42), fm.z + flank.z * w + C * 0.95); }
  function pourStep(dt: number) {
    if (!pouring) return; const q = Math.min(rate * dt, pouring.n - pouring.got), g = buyFuel(fm, q); pouring.got += g; where(); pourer.step(dt, inlet, flank); snd.water(0.3); const e = $('#tanking'), k = pouring.got / pouring.n; e.hidden = false; e.querySelector('b')!.textContent = `${num(pouring.got)} l`; e.querySelector('span')!.textContent = `−${som(pouring.paid - fm.coins)}`; (e.querySelector('i i') as HTMLElement).style.width = `${k * 100}%`;
    if (g < q * 0.5 || pouring.got >= pouring.n - 0.01) { pop(fm.x, 4, fm.z, `${ICON.fuel}+${num(pouring.got)} l`); fm.coins = Math.round(fm.coins); pouring = null; pourer.stop(); e.hidden = true; beep(520, 700); snd.play('clang', { gain: 0.25, rate: 1.6 }); hud(); save(); }
  }
  let waterK = -1;
  /** Sug'orish turi tanlanadi: tomchilatib yoki oddiy */
  function waterSheet(k: number) {
    waterK = k; if (k < 0) { openSheet('water', 'Suv sotib olish', "Sug'orish uchun suv kerak. Yomg'ir yog'sa, zaxira o'zi to'ladi.", `<button class="s-link" data-do="promo">${apple ? CODE : 'Promokod kiritish'}</button>`, waterBuy()); return; }
    const card = (m: Mode, img: string, n: string, t: string[]) => { const c = waterCost(fm, k, m), off = fm.water < c; return `<button class="s-card${off ? ' off' : ''}" data-mode="${m}"><img src="${img}" alt=""><b>${n}</b>${t.map(q => `<span>${q}</span>`).join('')}<em>${ICON.drop}${c}</em></button>`; };
    openSheet('water', "Qanday sug'oramiz?", '', card('drip', pic['up-drip'], 'Tomchilatib', ['Kam suv ketadi', fm.up.includes('drip') ? "Tez o'sadi" : "Sekinroq o'sadi"]) + card('classic', pic.jet, 'Oddiy', ["Ko'p suv ketadi", "Tez o'sadi"]), waterBuy());
  }
  /** Urug' tanlash va sotib olish */
  function seedSheet() {
    const c0 = sowing(), list: CropId[] = nearK >= 0 && FIELDS[nearK].crop ? [FIELDS[nearK].crop!] : SEEDS, n = (c: CropId) => Math.floor(fm.seeds[c] ?? 0), prev = nearK >= 0 ? fm.fields[nearK].prev : undefined;
    openSheet('seed', list.length > 1 ? 'Nima ekamiz?' : "Urug' sotib olish", '', list.map(c => `<div class="s-card${c === c0 ? ' on' : ''}${n(c) < 1 ? ' none' : ''}" data-crop="${c}" role="button"><img src="${crops[c] ??= cropPic(c)}" alt=""><b>${CROPS[c].name}</b><span>${n(c) < 1 ? "Urug' yo'q" : `${n(c)} kg bor`}</span>${c === prev && c !== 'beda' ? '<span class="bad">Yer charchaydi</span>' : c === 'beda' ? '<span class="good">Yerni boyitadi</span>' : ''}<button data-buy="${c}" class="${fm.coins < CROPS[c].seed ? 'poor' : ''}">+${RULES.seedPack} kg<i>${som(CROPS[c].seed)}</i></button></div>`).join(''), `<span>${ICON.coin}<b>${soms(fm.coins)}</b></span><button data-do="close" class="go">Tayyor</button>`);
  }
  /** Dori tanlash: tabiiysi tabiatga zarar qilmaydi, kimyoviysi arzon, lekin yer va arilarni kuchsizlantiradi */
  function doriSheet() {
    const card = (d: Dori, n: string, t: string[], good: boolean) => { const c = d === 'bio' ? RULES.bioPrice : RULES.chemPrice, has = Math.floor(fm.dori[d]); return `<div class="s-card${fm.kind === d ? ' on' : ''}" data-dori="${d}" role="button"><span class="big">${ICON[d]}</span><b>${n}</b>${t.map(q => `<span class="${good ? 'good' : 'bad'}">${q}</span>`).join('')}<span>${has < 1 ? "Dori yo'q" : `${has} litr bor`}</span><button data-buydori="${d}" class="${fm.coins < c ? 'poor' : ''}">+${RULES.sprayPack} litr<i>${som(c)}</i></button></div>`; };
    openSheet('dori', 'Qanday dori sepamiz?', '', card('bio', 'Tabiiy dori', ['Sarimsoq va sovun suvi', 'Arilarga zararsiz'], true) + card('chem', 'Kimyoviy dori', ['Yer kuchi kamayadi', 'Tabiat zarar koʻradi'.replace('ʻ', "'")], false), `<span>${ICON.coin}<b>${soms(fm.coins)}</b></span><button data-do="close" class="go">Tayyor</button>`);
  }
  /** Kun yakuni: qilingan ish ro'yxati va qo'shimcha tangalar */
  function endDay(then?: () => void): boolean {
    const p = prize(fm); if (p.total < 1) return false; after = then ?? null;
    openSheet('end', `${fm.day}-kun yakuni`, `<span class="stars">${[1, 2, 3].map(i => `<i class="${i <= p.stars ? 'on' : ''}">${ICON.star}</i>`).join('')}</span>`, `<ul>${p.rows.map(o => `<li><span>${o.name}</span><em>${o.value}</em><b>+${som(o.coins)}</b></li>`).join('')}${p.bonus ? `<li class="plus"><span>Yaxshi ish uchun</span><em>${p.stars} yulduz</em><b>+${som(p.bonus)}</b></li>` : ''}</ul>`, `<button data-do="take" class="go">${ICON.coin}+${som(p.total)} olish</button><span class="e-top">+${money(p.points * 10)} ball</span>`);
    snd.play('coin', { gain: 0.5 }); beep(523, 659, 784, 1047); return true;
  }
  function take() { const n = claim(fm), f = after; after = null; sheet = ''; $('#sheet').hidden = true; pop(fm.x, 4, fm.z, `+${som(n)}`); snd.play('coin', { gain: 0.9 }); beep(660, 880, 1100); hud(); save(); f?.(); }
  $('#sheet').addEventListener('pointerdown', e => {
    e.stopPropagation(); wake(); const t = e.target as Element, buy = t.closest<HTMLElement>('[data-buy]'), crop = t.closest<HTMLElement>('[data-crop]'), mode = t.closest<HTMLElement>('[data-mode]'), hd = t.closest<HTMLElement>('[data-hd]'), go = t.closest<HTMLElement>('[data-do]');
    { const s = t.closest<HTMLElement>('[data-song]'), x = t.closest<HTMLElement>('[data-unsong]'); if (x) { beep(330, 260); void radio.remove(x.dataset.unsong!); return; } if (s) { const id = s.dataset.song!; if (id || radio.now) radio.pick(id || radio.now); beep(520, 700); return; } if (sheet === 'song' && t.closest('label')) return; if ((sheet === 'top' || sheet === 'name') && t.closest('input, label, form, .n-list')) return; }
    { const g = t.closest<HTMLElement>('[data-gift], [data-goal], [data-week]'); if (g) { const n = g.hasAttribute('data-gift') ? takeGift(fm) : g.hasAttribute('data-week') ? takeWeek(fm) : takeGoal(fm, Number(g.dataset.goal)); if (n) { snd.play('coin', { gain: 0.9 }); beep(660, 880, 1100); shop.fresh(); hud(); save(); daySheet(); $('#sheet header b').innerHTML = `Bugun <u class="plus">+${som(n)}</u>`; } return; }
      const q = t.closest<HTMLElement>('[data-bell]'); if (q) { const on = q.dataset.bell ? q.dataset.bell === 'ha' : !isOn(); setWish(on, fm); beep(520, 700); if (sheet === 'day') daySheet(); else closeSheet(); return; } }
    { const a = t.closest<HTMLElement>('[data-eko]'); if (a) { const v = a.dataset.eko!, q = v === 'f' ? FIRES[fm.eko.fire?.k ?? 0] : v[0] === 'd' ? DUMPS[+v[1]] : BARRENS[+v[1]]; way = { x: q.x, z: q.z }; beep(520, 700); return closeSheet(); } }
    { const a = t.closest<HTMLElement>('[data-beast]'), b = t.closest<HTMLElement>('[data-pen]'); if (a) { const k = a.dataset.beast as Stock; if (buyBeast(fm, k)) { snd.play('coin', { gain: 0.7 }); snd.play(k, { gain: 0.8 }); shop.fresh(); hud(); save(); molSheet(); } else beep(180, 140); return; } if (b) { way = { ...PENS[b.dataset.pen as Beast].drop }; beep(520, 700); return closeSheet(); } }
    { const a = t.closest<HTMLElement>('[data-haul]'); if (a) { const v = a.dataset.haul!; if (v === 'x') { dropHaul(fm); way = null; showBales(); beep(300, 220); task = nextTask(fm, BARN); hud(); save(); return bozorSheet(); } if (v !== 'go' && !acceptHaul(fm, Number(v))) return beep(180, 140); const p = haulGoal(fm); if (p) way = { x: p.x, z: p.z }; task = nextTask(fm, BARN); beep(520, 700); hud(); save(); return closeSheet(); } }
    { const a = t.closest<HTMLElement>('[data-way]'), b = t.closest<HTMLElement>('[data-load]'); if (a) { const c = CLIENTS[fm.orders.list[Number(a.dataset.way)].who]; way = { x: c.x, z: c.z }; beep(520, 700); return closeSheet(); } if (b) { const i = Number(b.dataset.load), n = loadFor(fm, i, loadMax(fm)); if (n) { showBales(); const c = CLIENTS[fm.orders.list[i].who]; way = { x: c.x, z: c.z }; snd.play('door', { gain: 0.6 }); beep(520, 700); save(); } return closeSheet(); } }
    { const a = t.closest<HTMLElement>('[data-lit]'), b = t.closest<HTMLElement>('[data-set]'), c = t.closest<HTMLElement>('[data-pour]'); if (a) { beep(440); const s = Number(a.dataset.lit); return fuelSheet(s > 0 ? Math.floor(want / 5) * 5 + s : Math.ceil(want / 5) * 5 + s); } if (b) { beep(500); return fuelSheet(Number(b.dataset.set)); } if (c) return fuelUp(Number(c.dataset.pour)); }
    const bd = t.closest<HTMLElement>('[data-buydori]'), dk = t.closest<HTMLElement>('[data-dori]');
    if (bd) { if (buyDori(fm, bd.dataset.buydori as Dori)) { fm.kind = bd.dataset.buydori as Dori; snd.play('coin', { gain: 0.6 }); beep(520, 700); doriSheet(); hud(); save(); } else beep(180, 140); }
    else if (dk) { fm.kind = dk.dataset.dori as Dori; beep(520, 700); if (fm.dori[fm.kind] >= 1) closeSheet(); else doriSheet(); }
    else if (buy) { const c = buy.dataset.buy as CropId; if (buySeed(fm, c)) { if (SEEDS.includes(c as FieldCrop)) fm.seed = c as FieldCrop; snd.play('coin', { gain: 0.6 }); beep(520, 700); seedSheet(); hud(); save(); } else beep(180, 140); }
    else if (crop) { const c = crop.dataset.crop as CropId; if (SEEDS.includes(c as FieldCrop)) fm.seed = c as FieldCrop; beep(520, 700); if ((fm.seeds[c] ?? 0) >= 1) closeSheet(); else seedSheet(); }
    else if (mode) { const m = mode.dataset.mode as Mode; if (pour(fm, waterK, m)) { soak(waterK, m); closeSheet(); save(); if (hasPhone() && !wish() && info(fm, waterK).state === 'grow') bellSheet(); } else beep(180, 140); }
    else if (hd) { crisp = hd.dataset.hd as typeof crisp; ratio = TOPS[crisp]; stuckAt = 9; resize(); beep(520, 700); closeSheet(); save(); }
    else if (go) { const a = go.dataset.do; if (a === 'water') { if (buyWater(fm)) { snd.play('coin', { gain: 0.6 }); snd.water(); waterSheet(waterK); hud(); save(); } else beep(180, 140); } else if (a === 'take') take(); else if (a === 'promo') coinSheet(); else if (a === 'day') { daySheet(); } else if (a === 'bozor') bozorSheet(); else if (a === 'wipe') { wiped = true; try { localStorage.removeItem(KEY); } catch { /* xotira yopiq */ } location.reload(); } else closeSheet(); }
    else if (t.closest('.s-x') || t.id === 'sheet') closeSheet();
  });
  $('#coins').addEventListener('pointerdown', () => { wake(); beep(440); coinSheet(); });
  $('#water').addEventListener('pointerdown', () => { wake(); beep(440); waterSheet(-1); });
  $('#fuel').addEventListener('pointerdown', () => { wake(); beep(440); fuelSheet(); });
  $('#dung').addEventListener('pointerdown', () => { wake(); if (nearK < 0) return; if (!enrich(fm, nearK)) return beep(180, 140); snd.play('door', { gain: 0.5, rate: 0.7 }); beep(420, 560); const d = FIELDS[nearK]; for (let i = 0; i < 160; i++) bits.throw(d.x + Math.random() * d.w, 1.2 + Math.random() * 1.6, d.z + Math.random() * d.h, Math.random() - 0.5, 0.4, Math.random() - 0.5, Math.random() < 0.5 ? 0x4a3018 : 0x6b4a28, 0.2); hud(); save(); });
  /** Tomizgichlardan tushayotgan tomchilar: yaqindagi bir nechtasi yetadi */
  function drops(k: number) { const d = FIELDS[k], y = d.crop ? 0.42 : 0.33, list = Array.from({ length: 60 }, () => ({ x: Math.max(d.x + 1, Math.min(d.x + d.w - 1, fm.x + (Math.random() - 0.5) * 44)), y, z: d.z + (d.crop ? 0.5 : 1) + Math.floor(Math.random() * d.h / 2) * 2, a: Math.random() * 6.28, wide: 6, far: 0.35 })); rain.start(list, 2.4, 240); }
  const soak = (k: number, m: Mode) => { if (m === 'drip') { views[k].wet(fm.wet[k], fm.fields[k].drip); drops(k); snd.water(); } else { views[k].pour(flowDir(k), flowTime(k), Math.max(fm.wet[k], RULES.full)); splash(k); } hud(); };
  /** Dalani sug'orish ko'rinishi: mashina yuradi yoki purkagichlar ishlaydi */
  function splash(k: number) { if (!world.irrigation.launch(k)) rain.start(jetsOf(k), flowTime(k)); if (Math.hypot(FIELDS[k].x + FIELDS[k].w / 2 - fm.x, FIELDS[k].z + FIELDS[k].h / 2 - fm.z) < 70) snd.water(); }
  $('#pour').addEventListener('pointerdown', () => { wake(); if (nearK < 0) return; if (fm.fields[nearK].drip > 5 || fm.fields[nearK].flow > 0 || fm.wet[nearK] > 0.8) return beep(180, 140); beep(440); waterSheet(nearK); });
  $('#act').addEventListener('pointerdown', () => { wake(); act?.(); });

  /* ---------- Karta ---------- */
  const mc = $<HTMLCanvasElement>('#map').getContext('2d')!, MAP = 105, MS = 128 / MAP, HALF = VALLEY + 24;   // MAP — kichik kartada markazdan har tomonga metr
  /** O'zgarmaydigan qismi bir marta chiziladi: yer, daraxt, daryo, kanal, yo'l va binolar */
  const base = (() => {
    const cv = document.createElement('canvas'), n = cv.width = cv.height = Math.ceil(HALF * 2 * MS), c = cv.getContext('2d')!; c.setTransform(MS, 0, 0, MS, HALF * MS, HALF * MS); c.fillStyle = '#86b84f'; c.fillRect(-HALF, -HALF, n, n); c.lineCap = c.lineJoin = 'round';
    const line = (p: [number, number][], w: number, k: string) => { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); p.forEach(q => c.lineTo(...q)); c.stroke(); };
    c.fillStyle = '#c9ab7a'; for (const [a, b, x, z] of PADS) c.fillRect(a, b, x - a, z - b); for (const t of TRACKS) line(t.pts, 6, '#c9ab7a');
    line(Array.from({ length: 90 }, (_, i): [number, number] => { const z = -HALF + i * 10; return [riverX(z), z]; }), 21, '#46a5d0');
    for (const l of CANALS) { line(l, 9, '#b9a273'); line(l, 5, '#3f9fc9'); } c.fillStyle = '#3f9fc9'; c.fillRect(POND.x - POND.w, POND.z - POND.d, POND.w * 2, POND.d * 2); for (const l of FLUMES) line(l, 2.2, '#5fc0e6');
    for (const r of ROADS) line(r.ew ? [[r.a, r.at], [r.b, r.at]] : [[r.at, r.a], [r.at, r.b]], ROAD * 2 + 1, '#565b61'); for (const q of CROSSES) { c.fillStyle = '#565b61'; c.fillRect(q.x - ROAD - 2, q.z - ROAD - 2, ROAD * 2 + 4, ROAD * 2 + 4); }
    c.fillStyle = '#3f7f39'; for (const t of world.spots) if (t.t !== 'buta') { c.beginPath(); c.arc(t.x, t.z, t.t === 'chinor' ? 3.6 : 2.3, 0, 7); c.fill(); }
    c.fillStyle = '#a8502f'; for (const w of footprints()) { c.save(); c.translate(w.x, w.z); c.rotate(-w.rot); c.fillRect(-w.w, -w.d, w.w * 2, w.d * 2); c.restore(); }
    c.beginPath(); c.rect(-HALF, -HALF, HALF * 2, HALF * 2); c.moveTo(VALLEY, 0); c.arc(0, 0, VALLEY, 0, Math.PI * 2, true); c.fillStyle = '#8f867a'; c.fill('evenodd'); return cv;
  })();
  const MAPC: Record<FieldCrop, string> = { beda: '#4f9b3a', bugdoy: '#e9c04a', paxta: '#f1efe6', makka: '#8fae2f', kungaboqar: '#ffb013' };
  /** Harakatlanadigan qismi: dalalar holati, hayvonlar, yuklar, belgilar. s — bir metrga nuqta */
  function plots(c: CanvasRenderingContext2D, P: (x: number, z: number) => [number, number], s: number) {
    FIELDS.forEach((d, k) => { const f = fm.fields[k], [x, y] = P(d.x, d.z); c.fillStyle = d.crop ? `#${CROPS[d.crop].tint.toString(16).padStart(6, '0')}` : !f.own ? '#a8b068' : f.s[f.s.length >> 1] > 2 ? '#4a2e1a' : f.s[f.s.length >> 1] === 1 ? '#c39c70' : f.s.some(v => v === 2) ? MAPC[f.c[f.s.indexOf(2)] as FieldCrop] : '#c9a35a'; c.fillRect(x, y, d.w * s, d.h * s); c.strokeStyle = '#fff'; c.lineWidth = f.own ? 3.4 : 1.4; c.strokeRect(x, y, d.w * s, d.h * s); });
    for (const k of BEASTS) { const p = PENS[k], [x, y] = P(p.x0, p.z0); c.fillStyle = k === 'horse' ? '#7fae4c' : '#c2a468'; c.fillRect(x, y, (p.x1 - p.x0) * s, (p.z1 - p.z0) * s); c.strokeStyle = '#7a5230'; c.lineWidth = 3; c.strokeRect(x, y, (p.x1 - p.x0) * s, (p.z1 - p.z0) * s); c.fillStyle = k === 'sheep' ? '#fff' : '#241a12'; if (k !== 'hen') for (const o of herds[k].seen) c.fillRect(...P(o.x, o.z), 4, 4); }
  }
  const PLACES: [number, number, string][] = [[SX, SZ, '#3c86ae'], [GARAGE.x, GARAGE.z, '#c9472f'], ...BASES.map((b): [number, number, string] => [b.x, b.z, '#c9472f']), [MARKET.x, MARKET.z, '#ffc933'], [FAB.x, FAB.z + FAB.d / 2, '#57b13c'], ...STATIONS.map((q): [number, number, string] => [q.x, q.z, '#ff8a2a'])];
  const arrow = (c: CanvasRenderingContext2D, x: number, y: number, k: number) => { c.save(); c.translate(x, y); c.rotate(Math.PI - fm.a); c.scale(k, k); c.fillStyle = '#e23d2c'; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -17); c.lineTo(12, 13); c.lineTo(0, 6); c.lineTo(-12, 13); c.closePath(); c.stroke(); c.fill(); c.restore(); };
  let way: { x: number; z: number } | null = null;   // o'yinchi kartada qo'ygan manzil
  function minimap() {
    const s = MS, P = (x: number, z: number): [number, number] => [128 + (x - fm.x) * s, 128 + (z - fm.z) * s]; mc.fillStyle = '#8f867a'; mc.fillRect(0, 0, 256, 256); mc.drawImage(base, ...P(-HALF, -HALF)); plots(mc, P, s);
    const dot = (x: number, z: number, c: string, r: number) => { mc.fillStyle = c; mc.beginPath(); mc.arc(...P(x, z), r, 0, 7); mc.fill(); };
    const edge = (x: number, z: number): [number, number] => { const m = Math.max(1, Math.abs(x - fm.x) / (MAP * 0.88), Math.abs(z - fm.z) / (MAP * 0.88)); return [fm.x + (x - fm.x) / m, fm.z + (z - fm.z) / m]; };
    for (const [x, z, c] of PLACES) if (c !== '#c9472f' || Math.hypot(x - fm.x, z - fm.z) < 260) dot(...edge(x, z), c, 11);
    for (const [x, z, c, r] of ekoDots()) dot(...edge(x, z), c, r); for (const t of fm.trees) dot(t.x, t.z, '#2f7a37', 5); for (const l of fm.litter) dot(l.x, l.z, '#2b2b33', 6); for (const b of fm.bales) dot(b.x, b.z, '#fff0b0', 5);
    const goal = way ?? task; if (goal) { mc.strokeStyle = way ? '#ff6bd6' : '#ffc42e'; mc.lineWidth = 6; mc.beginPath(); mc.arc(...P(...edge(goal.x, goal.z)), 13 + Math.sin(clock * 6) * 3, 0, 7); mc.stroke(); } arrow(mc, 128, 128, 1);
  }
  /* Katta karta: kichik karta bosilganda ochiladi, bosilgan joyga manzil qo'yiladi */
  app.insertAdjacentHTML('beforeend', `<div id="atlas" hidden><canvas width="1024" height="1024" aria-label="Katta karta"></canvas><div class="at-side"><b>Karta</b><p>Bormoqchi bo'lgan joyingizni bosing</p><ul><li style="--c:#c9472f">Garaj</li><li style="--c:#3c86ae">Ombor</li><li style="--c:#ffc933">Bozor</li><li style="--c:#57b13c">Yashil fabrika</li><li style="--c:#7a5230">Axlatxona</li><li style="--c:#d9a83c">Taqir yer</li><li style="--c:#18a05a">Qayta ishlash</li><li style="--c:#ff8a2a">Salarka</li><li style="--c:#3f9fc9">Kanal va lotok</li><li style="--c:#fff">Sizning yeringiz</li></ul><button id="at-clear">Manzilni o'chirish</button><button id="at-close">Yopish</button></div></div>`);
  const ac2 = $<HTMLCanvasElement>('#atlas canvas'), at2 = ac2.getContext('2d')!, AS = 1024 / (HALF * 2), AP = (x: number, z: number): [number, number] => [(x + HALF) * AS, (z + HALF) * AS];
  function atlas() {
    at2.drawImage(base, 0, 0, 1024, 1024); plots(at2, AP, AS); at2.textAlign = 'center'; at2.lineJoin = 'round';
    const tag = (x: number, z: number, t: string, size = 19, ink = '#fff') => { at2.font = `700 ${size}px Rubik, sans-serif`; const [a, b] = AP(x, z); at2.lineWidth = 5; at2.strokeStyle = '#2b1c0fcc'; at2.strokeText(t, a, b); at2.fillStyle = ink; at2.fillText(t, a, b); };
    FIELDS.forEach((d, k) => { const X = d.x + d.w / 2, Z = d.z + d.h / 2 + 3; if (!fm.fields[k].own) return tag(X, Z, "Bo'sh", 21); const o = info(fm, k), n = d.crop ? 19 : 25; if (isYard(k)) { if (o.state !== 'grow' && o.state !== 'ripe') return; const [a, b] = AP(X, Z - 3); at2.fillStyle = o.state === 'ripe' ? '#ffd34a' : o.left < 0 ? '#4db8ff' : '#5fd14a'; at2.strokeStyle = '#1b1208'; at2.lineWidth = 3; at2.beginPath(); at2.arc(a, b, 7, 0, 7); at2.fill(); at2.stroke(); return; } if (o.state === 'ripe' || o.state === 'cut') tag(X, Z, 'Pishdi', n, '#ffd34a'); else if (o.state === 'grow') tag(X, Z, o.left < 0 ? 'Suv' : o.left >= 3600 ? hours(o.left).slice(0, 4) : `${Math.ceil(o.left / 60)} daq`, n, o.left < 0 ? '#8fd3ff' : '#fff'); }); for (const [x, z, c] of PLACES) { const [a, b] = AP(x, z); at2.fillStyle = c; at2.strokeStyle = '#fff'; at2.lineWidth = 3; at2.beginPath(); at2.arc(a, b, 9, 0, 7); at2.fill(); at2.stroke(); }
    for (const [x, z, c, r, name] of ekoDots()) { const [a, b] = AP(x, z); at2.fillStyle = c; at2.strokeStyle = '#fff'; at2.lineWidth = 3; at2.beginPath(); at2.arc(a, b, r, 0, 7); at2.fill(); at2.stroke(); tag(x, z - 11, name, 20); }
    const T = 27; tag(GARAGE.x + 6, GARAGE.z - 17, 'Garaj', T); tag(BARN.x - 6, BARN.z + 30, 'Somonxona', T); tag(MARKET.x + 22, MARKET.z + 22, 'Bozor', T); tag(BASES[0].x, BASES[0].z - 17, 'Baza 2', T); tag(BASES[1].x - 10, BASES[1].z - 17, 'Baza 3', T); tag(-131, 72, 'Tomorqa', T); tag(FAB.x, FAB.z - 34, 'Yashil fabrika', T); tag(-156, -16, "Qo'yxona", T); tag(POND.x + 6, POND.z - 22, 'Hovuz', T); tag(riverX(-150) + 26, -168, "To'g'on", T); for (const v of [VILLAGES[2], VILLAGES[3]]) tag(v.x + Math.sign(v.x) * 62, (v.a + v.b) / 2, v.name, T);
    const goal = way ?? task; if (goal) { at2.strokeStyle = way ? '#ff6bd6' : '#ffc42e'; at2.lineWidth = 6; at2.beginPath(); at2.arc(...AP(goal.x, goal.z), 15 + Math.sin(clock * 6) * 4, 0, 7); at2.stroke(); } arrow(at2, ...AP(fm.x, fm.z), 1.15);
  }
  $('#map').addEventListener('pointerdown', e => { e.preventDefault(); wake(); $('#atlas').hidden = false; atlas(); });
  $('#at-close').onclick = () => { $('#atlas').hidden = true; }; $('#at-clear').onclick = () => { way = null; atlas(); };
  ac2.addEventListener('pointerdown', e => { const q = box(ac2), [ex, ey] = xy(e.clientX, e.clientY), x = (ex - q.left) / q.width * HALF * 2 - HALF, z = (ey - q.top) / q.height * HALF * 2 - HALF; if (Math.hypot(x, z) < VALLEY) { way = { x, z }; beep(520, 700); atlas(); } });

  /* ---------- Asosiy tsikl ---------- */
  const wheelEl = $<HTMLElement>('#stick svg');
  let close: FieldView[] = [], turnOf = 0, spillIn = 0, rural = 6, clock = 0, slow = 0, view = 0, working = 0, deep = false, inSoil = false, turf = false, was: { at: Spot3; wheel: Spot3 } | null = null, camYaw = fm.a, eco = nature(fm), hitAtTime = 0, shake = 0, zoom = 14, reach = 1, roof = 0, pourK = 0, dusty = 0, misty = 0, smoky = 0, litterIn = RULES.litterEvery;
  const SPRAY = new THREE.Color(0xdfe9f0), MUD = new THREE.Color(0x4a3420), DUSTY = [new THREE.Color(0xb08a5c), new THREE.Color(0xc9c79a), new THREE.Color(0x4a4a4e)], pipe = new THREE.Vector3(), eye = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ea = new THREE.Euler();
  /** Yomg'ir uriladigan tomi va kapoti */
  const TOPS_OF = (k: number): [number, number, number, number][] => { const [ry, rf, rb, rw] = SPOTS[k].roof, [z0, z1, hw] = SPOTS[k].hood; return k === 10 ? [[0.7, 0.78, -0.9, 0.9]] : k === 11 ? [[rw, ry, rb, rf], [0.75, 0.82, -1.3, 1.2]] : [[rw, ry, rb, rf], [hw, k === COMBINE ? 3.4 : k === 4 ? 2.85 : 2.05, z0, z1]]; };
  const PITCH = [1, 1.14, 0.88, 0.8, 0.96, 1.1, 1.18, 1.02, 0.74, 0.7, 1.95, 1.7, 0.72];
  const WX = { sun: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="6.5" fill="#ffd23f"/><g stroke="#ffd23f" stroke-width="3" stroke-linecap="round"><path d="M16 3v3M16 26v3M3 16h3M26 16h3M6.8 6.8l2.1 2.1M23.1 23.1l2.1 2.1M6.8 25.2l2.1-2.1M23.1 8.9l2.1-2.1"/></g></svg>', moon: '<svg viewBox="0 0 32 32"><path d="M21 4a12.5 12.5 0 1 0 7 17A10.5 10.5 0 0 1 21 4z" fill="#dfe8ff"/></svg>', rain: '<svg viewBox="0 0 32 32"><path d="M9 19a5.5 5.5 0 0 1 .4-11A7.5 7.5 0 0 1 23.600 9.600 4.800 4.800 0 0 1 23.500 19z" fill="#dfe6ea"/><g stroke="#5fc0ee" stroke-width="2.600" stroke-linecap="round"><path d="M11 23l-1.500 4M17 23l-1.500 4M23 23l-1.500 4"/></g></svg>' }; let sign: keyof typeof WX | '' = '';
  const splashes = new Splashes(scene, groundY, (x, z) => roofed(x, z, 0.3));
  const weather = new Weather(scene, { sun, hemi, fog: scene.fog as THREE.Fog, sky: sky.material as THREE.ShaderMaterial, leaf: forest.light.value, lamp, wet: wetable, pools }, { thunder: () => snd.play('thunder', { gain: 0.75, rate: 0.85 + Math.random() * 0.25 }), dawn: () => snd.play('rooster', { gain: 0.35 }) });
  const life = new Life(scene, [[POND.x - 2, POND.z, 0.96, 6.5, 6], ...[-72, 66, 178, -190].map((z): [number, number, number, number, number] => [riverX(z), z, -1.52, 5, 3])], scene.fog as THREE.Fog);
  const NEST = { x: -51, z: -13.6 }, ekoView = new EkoView(scene, groundY, forest.light, scene.fog as THREE.Fog, addWall, addPost, NEST);
  const camAt = new THREE.Vector3();
  const path = { tool: 0, wheel: 0 }, from = new THREE.Vector3(), aim = new THREE.Vector3(), SOIL = [0x4a2e1a, 0x6b4527, 0x3a2313];
  /** Seyalkadan don to'kiladi, plug kesakni ag'daradi, boronadan mayda tuproq, pressdan somon, yig'gichdan hosil sachraydi */
  const MIST = new THREE.Color(0xeaf7ff), aim2 = new THREE.Vector3();
  function spill(dt: number) {
    const id = fm.tool, half = halfOf(fm, id), v = Math.abs(car.v), pivot = tractor.tools[id].pivot, ax = -RIGS[id].axle; spillIn += dt * (id === 'planter' ? 150 : id === 'plow' ? 16 + v * 16 : id === 'harrow' ? 14 + v * 12 : id === 'sprayer' ? 170 : id === 'mower' ? 90 : id === 'picker' ? 0 : 60);
    const fall = (x: number, y: number, z: number, vx: number, vy: number, vz: number, c: number) => { from.set(x, y, z).applyMatrix4(pivot.matrixWorld); aim.set(vx, vy, vz).transformDirection(pivot.matrixWorld).multiplyScalar(Math.hypot(vx, vy, vz)); bits.throw(from.x, from.y, from.z, aim.x + Math.sin(fm.a) * car.v * 0.35, aim.y, aim.z + Math.cos(fm.a) * car.v * 0.35, c, groundY(from.x, from.z) + 0.17); };
    const R = () => Math.random(), J = (k: number) => (R() - 0.5) * k; while (spillIn > 1) {
      spillIn--; if (id === 'planter') fall((Math.round(R() * half * 4) / 2 - half) * 0.96, 0.62, ax + 0.1 + J(0.1), J(0.5), -0.6, -0.4 + J(0.5), R() < 0.8 ? 0xffd977 : 0xe0a83c);
      else if (id === 'plow') { const b = bodies(isBig(fm, id)), q = b[Math.floor(R() * b.length)]; fall(q.x - 0.15, 0.22, q.z, -0.8 - R() * v * 0.22, 0.7 + R() * 1.3, -0.3 + J(0.6), SOIL[Math.floor(R() * 3)]); }
      else if (id === 'leveler') { const u = J(half * 2); if (R() < 0.6) fall(u, 0.35, -4.3, J(0.4), 0.25, 1.1, SOIL[Math.floor(R() * 3)]); else fall((R() < 0.5 ? -1 : 1) * half, 0.2, -4.7, J(0.6), 0.5, -0.4, SOIL[1]); }
      else if (id === 'sprayer') { const x = J(half * 2), n = Math.round(x * 2) / 2; fall(n + J(0.25), 0.72, -2.45 + J(0.2), J(0.7), -1.6 - R(), -0.5, R() < 0.5 ? 0xe4f6ff : fm.kind === 'bio' ? 0xcdf0b4 : 0xffd9c4); if (R() < 0.42) { from.set(n, 0.6, -2.7).applyMatrix4(pivot.matrixWorld); dust.puff(from.x, from.y, from.z, MIST, 0.9, -0.15, 0.95, 0.42); } }
      else if (id === 'mower' && turf) fall(J(half * 1.9), 0.3 + R() * 0.5, 6.9, J(1.6), 1 + R() * 1.4, -1 - R() * 1.2, R() < 0.5 ? 0x8fb552 : 0x6f9a3e);
      else if (id === 'mower') { const c = fm.fields[fieldAt(...tractor.toolPos(fm), 1)]?.c[0], q = R(); if (q < 0.65) fall(J(half * 1.9), 0.6 + R() * 0.9, 6.9, J(1.6), 1.2 + R() * 1.6, -1.2 - R() * 1.4, R() < 0.5 ? 0xe9cf82 : c === 'beda' ? 0x9cc05a : 0xc9a95a); else fall(J(1.4), 0.7, -2.3, J(0.6), 0.5, -1.2, 0xe2c677); }
      else if (id === 'harrow') fall(J(half * 2), 0.16, ax + J(1.4), J(0.8), 0.5 + R() * 1, -0.5, SOIL[Math.floor(R() * 2)]); else if (id === 'baler') fall(J(half * 1.6), 0.4, -1.3, J(0.5), 0.9 + R(), -0.8 - R(), R() < 0.5 ? 0xe6cf86 : 0xb9c766); else { const u = R(); fall(J(1.5), 0.95 + u * 1.25, -2 - u * 2.5, J(0.2), 0.7, -1.3, R() < 0.6 ? CROPS[fm.fields[fieldAt(fm.x, fm.z, 6)]?.c[0] ?? 'sabzi'].tint : 0x5a3a20); }
    }
  }
  /* Elektr avtobuslar */
  const buses = [new Bus(scene, 60, 'Toza qishloq', addWall, moveWall), new Bus(scene, 60 + LOOP / 2, 'Bozor · Daryobod', addWall, moveWall)];
  /* Datchik stansiyalari: har bir olingan yer yonida */
  const posts: (Station | undefined)[] = [];
  function station(k: number): Station {
    if (posts[k]) return posts[k]!; const d = FIELDS[k], spots: [number, number, number][] = [], ends: [number, number, number][] = [], yard = !!d.crop, S = d.z + d.h, busy = (x: number, z: number) => onRoad(x, z, 1.2) || onWalk(x, z, 0.5) || onDirt(x, z, 0.3) || nearWater(x, z, 0.6) || !!hitAt(x, z, 0.7) || world.spots.some(t => Math.hypot(t.x - x, t.z - z) < 2.6) || Math.abs(groundY(x, z)) > 0.6 || fieldAt(x, z, 0.4) >= 0;
    if (yard) spots.push(laneEast(d) ? [d.x + 3, S + 0.55, 0] : [d.x + d.w - 3, S + 0.55, 0]);
    else for (const o of [2.6, 3.4]) for (const u of [0.24, 0.76, 0.12, 0.88, 0.4, 0.6]) { const x = d.x + d.w * u, z = d.z + d.h * u, near = d.z < 0 ? [[x, S + o, 0], [x, d.z - o, Math.PI]] : [[x, d.z - o, Math.PI], [x, S + o, 0]]; spots.push(...near as [number, number, number][]); ends.push([d.x + d.w + o, z, Math.PI / 2], [d.x - o, z, -Math.PI / 2]); } spots.push(...ends);   // traktor sharq-g'arb yo'nalishida qatnaydi: dala boshlari bo'sh qoladi
    const wide = yard ? 0 : 1.9, fit = ([x, z, a]: [number, number, number]) => [-wide, 0, wide, yard ? 0 : 3.6].every(q => !busy(x + Math.cos(a) * q, z - Math.sin(a) * q)), [x, z, a] = spots.find(fit) ?? spots.find(([x, z]) => !busy(x, z)) ?? spots[0];
    if (!yard) for (const q of [0, wide, -wide, 3.6]) addPost(x + Math.cos(a) * q, z - Math.sin(a) * q, 0.24); return posts[k] = new Station(scene, k, x, groundY(x, z), z, a);
  }
  let dripIn = 0, dryAt = -9, wide = 0, hiss = 0;
  function sense(dt: number) {
    Station.air(dt, weather.air); let wetK = -1; fm.fields.forEach((f, k) => { if (!f.own) return; const d = FIELDS[k], q = Math.hypot(Math.max(d.x - fm.x, 0, fm.x - d.x - d.w), Math.max(d.z - fm.z, 0, fm.z - d.z - d.h)); if (f.drip > 1 && q < 50) wetK = k; if (q > 190 && !posts[k]) return; station(k).step(dt, { wet: fm.wet[k], fert: f.fert, yield: yieldOf(f), air: weather.air, dir: weather.dir, live: f.time > 0.5 }, q); });
    if ((dripIn -= dt) < 0) { dripIn = 2.2; if (wetK >= 0) drops(wetK); }
  }
  /** Dunyo haqiqiy soat bo'yicha yuradi. Uzoq tanaffusdan keyin (oyna ochiq turgan, telefon o'chgan) o'tgan vaqt birdaniga hisoblanadi. Sinovda vaqtni tezlatsa bo'ladi */
  let fast = 1; function pass(dt: number): { grown: number; pest: number } {
    const now = Date.now(), s = testing ? dt * fast : (now - fm.seen) / 1000; fm.seen = now; if (s <= 0) return { grown: 0, pest: -1 }; if (s < 30 || testing) return grow(fm, s, weather.air);
    const r = awayFrom(fm, s); showBales(); if (s > 600) { back = r; if (r.ripe.length || r.coins || roll(fm)) daySheet(); } return { grown: 0, pest: -1 };
  }
  /** Garajda turganda ham vaqt o'tadi */
  function sync() { const s = (Date.now() - fm.seen) / 1000; if (testing || Math.abs(s) < 5) return; fm.seen = Date.now(); if (s > 0) { const r = awayFrom(fm, s); if (s > 600) back = r; views.forEach(v => { v.ground(fm); v.crops(fm); }); } }
  /** GPS chizig'i: ko'k yorug' tasma dala bo'ylab yotadi */
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x38b0ff, transparent: true, opacity: 0.8, depthWrite: false })); lane.visible = false; lane.renderOrder = 5; scene.add(lane); const cabTour = () => tour !== -2;
  $('#gps').addEventListener('pointerdown', () => { wake(); gps = !gps; trackLine = null; $('#gps').classList.toggle('on', gps); $('#gps').setAttribute('aria-pressed', String(gps)); beep(...(gps ? [520, 780] : [520, 390])); });
  /* Moyka: suv purkaladi, chang va loy ketadi */
  let washing = 0; const wash = () => { if (washing > 0 || fm.coins < RULES.wash) { beep(180, 140); return; } fm.coins -= RULES.wash; washing = 3.6; car.v = 0; pop(fm.x, 4, fm.z, `−${som(RULES.wash)}`); hud(); save(); };
  const washStep = (dt: number) => { if (washing <= 0) return; washing -= dt; car.v = 0; grime.value = Math.max(0, grime.value - dt * 0.34); snd.water(0.4); const S = Math.sin(fm.a), C = Math.cos(fm.a), m = engine(fm).moto; for (let i = 0; i < 3; i++) { const s = Math.random() < 0.5 ? -1 : 1, u = s * (m ? 0.8 : 1.35), v = (Math.random() * (m ? 3.4 : 5)) - (m ? 1.1 : 1), y = 0.4 + Math.random() * (m ? 1.2 : 2.6); dust.puff(fm.x + C * u + S * v, tractor.root.position.y + y, fm.z - S * u + C * v, SPRAY, 0.55, -0.7, 0.5, 0.42); } if (washing <= 0) { grime.value = 0; beep(660, 880); pop(fm.x, 4, fm.z, 'Yarqirab ketdi'); } };
  let healedAt = '';
  /** Joy tugaganini tekshiradi: mukofot, bitta foydali gap. O't qaytadi, laylak tumshug'ini taqillatadi */
  function ekoTick() {
    const r = settleSites(fm); if (r) { const d = r.id[0] === 'd' ? DUMPS[+r.id[1]] : BARRENS[+r.id[1]]; pop(fm.x, 4.6, fm.z, `+${som(r.coins)}`); snd.play('coin', { gain: 0.9 }); beep(523, 659, 784, 1047); tell(r.all ? "Vodiy sog'aydi!" : r.id[0] === 'd' ? `${d.name} tozalandi` : `${d.name}: daraxtlar ekildi`, r.all ? "Hamma joy tozalandi va ko'kardi. Laylaklar uyasiga qaytdi" : d.fact); for (const g of turfs) g.fresh(); task = nextTask(fm, BARN); hud(); save(); }
    const k = BARRENS.map((_, i) => healed(fm, i).toFixed(1)).join() + (fm.eko.scar?.v.toFixed(1) ?? '') + !!fm.eko.fire; if (k !== healedAt) { if (healedAt) for (const g of turfs) g.fresh(); healedAt = k; }
    if (!fm.eko.seen && fm.log.sold + fm.past.sold > 0 && !fm.cart.length && !sheet && Math.abs(car.v) < 0.6 && clock > 6) ekoSheet();
    if ((clap -= 0.25) < 0) { clap = 16 + Math.random() * 26; if (nature(fm) > 0.55 && weather.night < 0.4 && Math.hypot(NEST.x - fm.x, NEST.z - fm.z) < 90) snd.play('laylak', { gain: 0.7, at: [NEST.x, NEST.z], reach: 40 }); }
  }
  function update(dt: number) {
    if (halted() || photo.on) return; clock += dt;
    const K = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
    const side = tour !== -2 ? 0 : K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'), busy = fixing > 0, dead = tank(fm) <= 0, held = K('KeyW', 'ArrowUp') || K('KeyS', 'ArrowDown') || press.brake, gas = busy || dead || pouring || washing > 0 || tour !== -2 ? 0 : (K('KeyW', 'ArrowUp') || press.gas || press.lock ? 1 : 0) - (K('KeyS', 'ArrowDown') || press.brake ? 1 : 0);
    if (press.lock && (held || dead)) cruise(false);
    // GPS: dalada, vosita ishlayotganda va rulga tegilmaganda yo'lak bo'ylab o'zi buradi
    { const on = fm.up.includes('gps') && fm.tool !== 'cart' && !engine(fm).moto && inSoil && !cabTour(), b = $('#gps'); if (b.hidden === on) b.hidden = !on; if (!on) trackLine = null; else if (gps) trackLine = choose(Math.max(0, fieldAt(fm.x, fm.z, 6)), fm.x, fm.z, fm.a, halfOf(fm, fm.tool), side || rul.id >= 0 ? null : trackLine); }
    const auto = gps && trackLine && !side && rul.id < 0 && car.v > 0.15 && Math.abs(Math.sin(fm.a - (trackLine.ns ? 0 : Math.PI / 2))) < 0.75 ? follow(trackLine, fm.x, fm.z, fm.a, car.v) : 0; lane.visible = gps && !!trackLine; if (trackLine) { const d = FIELDS[trackLine.k]; lane.position.set(trackLine.ns ? trackLine.at : d.x + d.w / 2, groundY(d.x + d.w / 2, d.z + d.h / 2) + 0.42, trackLine.ns ? d.z + d.h / 2 : trackLine.at); lane.rotation.y = trackLine.ns ? 0 : Math.PI / 2; lane.scale.z = trackLine.ns ? d.h : d.w; }
    if (rul.id < 0) { const to = (side || auto) * LOCK, sp = side || auto ? 4.2 : 3.4 + Math.abs(rul.a) * 2; rul.a += Math.max(-sp * dt, Math.min(sp * dt, to - rul.a)); }
    const turn = rul.a / LOCK; tractor.turned = rul.a; wheelEl.style.transform = `rotate(${(rul.a * 57.3).toFixed(1)}deg)`;
    if (busy) { fixing = Math.max(0, fixing - dt); const t = 3.4 - fixing; tractor.jack = 0.42 * Math.min(1, t / 0.9) * Math.min(1, fixing / 0.7); car.v = 0; }
    else tractor.jack = 0;
    pourStep(dt); washStep(dt); { const e = engine(fm), kw = e.hp * 0.7457, lph = pouring || dead ? 0 : thirst(e, (car.pull + (deep ? PTO[fm.tool] ?? 0 : 0)) / kw, car.rpm, fm.wear) * mods(fm).fuel * (busy ? 0.4 : 1); sip += (lph - sip) * Math.min(1, dt * 1.2);
      if (!busy && !pouring && burn(fm, dt, lph, Math.abs(car.v) * dt)) { snd.play('clang', { gain: 0.4, rate: 0.5 }); beep(330, 262, 196); hud(); setTimeout(() => { if (!sheet) fuelSheet(); }, 900); } }
    if (dead && (keys.has('KeyW') || keys.has('ArrowUp') || press.gas) && clock - dryAt > 2.5) { dryAt = clock; fuelSheet(); }
    car.tune = 1 - fm.wear * 0.35; fm.wear = Math.min(1, fm.wear + Math.abs(car.v) * dt * RULES.wearPerMeter * wearRate(fm));
    car.slick = weather.wet * 0.2;
    around(fm.x, fm.z); car.step(fm, env, tractor.rig(fm, deep && fm.tool !== 'cart' && fm.tool !== 'mower' ? heavy(fm, ...tractor.toolPos(fm)) : 1), gas, turn, dt, deep && (inSoil || turf));
    pinned = gas && Math.abs(car.v) < 0.45 && Math.sign(pinned || gas) === gas ? pinned + gas * dt : 0;
    if (Math.hypot(fm.x - rest.x, fm.z - rest.z) > 1.5) { rest.x = fm.x; rest.z = fm.z; rest.t = 0; } else if (gas) rest.t += dt;
    if (car.bang > 0.8 && clock - hitAtTime > 0.25) { hitAtTime = clock; thud(car.bang); fm.wear = Math.min(1, fm.wear + car.bang * RULES.wearPerHit * wearRate(fm)); shake = Math.min(0.4, car.bang * 0.05); } if (car.struck > 1.2 && car.what) penalty(car.what);
    { const [tx, tz] = tractor.toolPos(fm), S = Math.sin(fm.a), C = Math.cos(fm.a), me = [{ x: fm.x, z: fm.z, r: 1.6 }, { x: fm.x + S * 3, z: fm.z + C * 3, r: 1.3 }, { x: tx, z: tz, r: 1.8 }, ...tractor.rig(fm).body.filter((_, i) => i % 4 === 0).map(b => ({ x: fm.x - S * 1.2 + Math.sin(car.trail) * b.z + Math.cos(car.trail) * b.x, z: fm.z - C * 1.2 + Math.cos(car.trail) * b.z - Math.sin(car.trail) * b.x, r: 0.9 }))]; buses.forEach((b, i) => { if (b.step(dt, [...me, { x: buses[1 - i].at.x, z: buses[1 - i].at.z, r: 5.5 }], camera.position)) snd.play('door', { gain: 0.35, rate: 1.5 }); }); }
    if (bayWait > 0 && (bayWait -= dt) <= 0) showParked();
    working = Math.max(0, working - dt); rain.night = weather.night; rain.step(dt); for (const v of views) v.stream(dt);
    { const S = Math.sin(fm.a), C = Math.cos(fm.a), [tx, tz] = tractor.toolPos(fm); if (soft.step(dt, [{ x: fm.x + S * 1.2, z: fm.z + C * 1.2, r: 1.2 }, { x: fm.x + S * 3.2, z: fm.z + C * 3.2, r: 1 }, { x: fm.x, z: fm.z, r: 1.4 }, { x: tx, z: tz, r: 1.5 }], car.v)) { thud(2.2); shake = Math.max(shake, 0.1); car.v *= 0.45; penalty('sign'); } }
    /* Vosita faqat richag bilan tushirilganda ishlaydi va aynan yurgan yo'lida iz qoldiradi */
    const [tx, tz] = tractor.toolPos(fm), at = { x: tx, z: tz, a: car.trail }, wheel = { x: fm.x, z: fm.z, a: fm.a }, tk = fieldAt(tx, tz, 1); deep = sunk && fm.tool !== 'cart' && tractor.lift < 0.3;
    if (tk >= 0 && deep && car.v > 0.25 && claimLand(fm, tk)) { views[tk].ground(fm); views[tk].flush(0, true); pop(tx, 3, tz, `${ICON.leaf} Yangi yer`); beep(440, 554, 659, 880); }   // bo'sh yer: hayday boshlasangiz, o'zingizniki
    const inside = inSoil = tk >= 0 && fm.fields[tk].own, sod = SOD[fm.tool]; turf = deep && !!sod && tk < 0 && surfaceAt(tx, tz) === 'grass';
    { const plow = fm.tool === 'plow', k = inside || (tk >= 0 && plow) ? tk : -1; if (k !== wasIn) { hand = ''; if (k >= 0) { if (!sunk && (!plow || !inside) && useful(fm, k, fm.tool)) hoist(true, false); } else if (sunk && wasIn >= 0) hoist(false, false); wasIn = k; }   // dalaga kirganda vosita o'zi tushadi, chiqqanda ko'tariladi. Richag ham ishlaydi
      if (k >= 0 && plow && inside && Math.floor(clock * 7) !== Math.floor((clock - dt) * 7)) { const q = plowHere(fm, k, tx, tz, car.trail, halfOf(fm, 'plow')); if (q > 0 && !sunk && hand !== 'up' && car.v > 0.2) hoist(true, false); else if (q < 0 && sunk && hand !== 'down') hoist(false, false); } }
    car.cap = !deep ? 99 : inside || turf || (tk >= 0 && fm.tool === 'plow') ? TOOLS[fm.tool].speed * Math.min(1.22, car.power ** 0.25) * (isBig(fm, fm.tool) ? 0.95 : 1) : fm.tool === 'sprayer' && EkoView.blaze(fm) < 20 ? 3 : 1.8;
    if (was) {
      const go = Math.hypot(at.x - was.at.x, at.z - was.at.z), roll = Math.hypot(wheel.x - was.wheel.x, wheel.z - was.wheel.z); path.tool += go; path.wheel += roll;
      if (roll > 0.001 && roll < 1.5) { const k = fieldAt(fm.x, fm.z, 0.6); if (k >= 0 && fm.fields[k].own) views[k].tyres(fm, was.wheel, wheel, path.wheel, !!WHEELS[tractor.kind].dual); }
      if (deep && inside && car.v > 0.25 && go > 0.001 && go < 1.5) {
        const ripe = fm.tool === 'mower' ? fm.fields[tk].c[cellAt(tk, at.x, at.z)] : null, r = work(fm, at.x, at.z, car.trail, halfOf(fm, fm.tool)), v = views[tk]; if (ripe && r.cells) v.fell(r.list, ripe, car.trail); if (r.bale && fm.tool === 'baler') tractor.eject();
        if (v.trace(fm, was.at, at, path.tool, r.list)) { working = 0.35; spill(dt); }
        if (r.cells) { v.ground(fm); v.crops(fm); }
        if (r.none && !r.cells && clock - dryAt > 4) { dryAt = clock; beep(300, 220); hud(); }
        if (r.bale) { snd.play('door', { gain: 0.6, rate: r.bale.box ? 1.2 : 0.7 }); pop(r.bale.x, 2, r.bale.z, `<img src="${r.bale.box ? pic.crate : pic.bale}" width="54" alt="">`); }
        if (r.dry && !r.cells && clock - dryAt > 4) { dryAt = clock; beep(300, 220); hud(); }
        if (fm.tool === 'picker' && r.list.length) for (const i of r.list) { const [ax, az] = appleTree(tk, i), y = groundY(ax, az); for (let q = 0; q < 12; q++) { const h = Math.random() * 6.28; fly.toss('olma', new THREE.Vector3(ax + Math.cos(h) * 1.5, y + 2.2 + Math.random() * 1.5, az + Math.sin(h) * 1.5), () => { const p = tractor.tools.picker.pivot; return aim2.set((q % 2 ? 0.45 : -0.45), 1.3, -4.4 - (q % 3) * 0.5).applyMatrix4(p.matrixWorld); }, 0.6 + Math.random() * 0.5, 0.7, q ? undefined : () => snd.play('hitch', { gain: 0.3, rate: 1.7 }), true); } }
        if (r.sapling) { beep(620, 820); pop(at.x, 2, at.z, `${ICON.leaf}+1`); }
      }
    }
    // Dala tashqarisida ham yer haydaladi: o'tloqda iz qoladi, o't yo'qoladi
    if (turf && sod && car.v > 0.25) {
      const C = Math.cos(at.a), S = Math.sin(at.a), ax = RIGS.plow.axle, half = halfOf(fm, fm.tool), runs = fm.tool === 'plow' ? bodies(isBig(fm, 'plow')).map(b => ({ q: { x: at.x + C * b.x + S * (b.z + ax), z: at.z - S * b.x + C * (b.z + ax), a: at.a }, half: 0.25 })) : [{ q: at, half }];
      if (furrow.step(sod, runs)) for (const g of turfs) g.mow(at.x, at.z, half + 4); working = 0.35; spill(dt);
    } else furrow.lift();
    ekoStep(dt, tx, tz, at.a);
    tractor.push(fm.tool === 'leveler' && working > 0, dt, Math.abs(car.v));
    if (working > 0 && fm.tool === 'sprayer' && (hiss -= dt) < 0) { hiss = 1.7; snd.play('water', { gain: 0.3, rate: 1.7 }); } if (working > 0 && fm.tool === 'mower' && (hiss -= dt) < 0) { hiss = 0.34; snd.play('hitch', { gain: 0.12, rate: 1.9 + Math.random() * 0.3 }); }
    if (deep && !inside && !turf && Math.abs(car.v) > 0.6) { fm.wear = Math.min(1, fm.wear + dt * 0.004); if (Math.floor(clock * 3) !== Math.floor((clock - dt) * 3)) snd.play('clang', { gain: 0.16, rate: 0.6 + Math.random() * 0.3 }); }
    was = { at, wheel }; bits.step(dt); for (const v of close) v.flush(dt);
    // Presslar: itarilsa dumalaydi
    if (fm.bales.length) {
      const S = Math.sin(fm.a), C = Math.cos(fm.a), vx = S * car.v + C * car.u, vz = C * car.v - S * car.u, near = fm.bales.filter(b => b.y === undefined || Math.hypot(b.x - fm.x, b.z - fm.z) < 9 || Math.abs(b.vx ?? 0) + Math.abs(b.vz ?? 0) > 0.01 || (b.vy ?? 0) !== 0 || b.y > groundY(b.x, b.z) + 0.05);
      const push = [0.2, 1.7, 3].map(o => ({ x: fm.x + S * o, z: fm.z + C * o, r: 1.1, vx, vz, load: 0 })); let moved = false;
      if (['plow', 'harrow', 'leveler', 'planter', 'sprayer', 'mower'].includes(fm.tool)) { const T = Math.sin(car.trail), U = Math.cos(car.trail), hx = fm.x - S * 1.2, hz = fm.z - C * 1.2; for (const b of tractor.rig(fm).body) push.push({ x: hx + T * b.z + U * b.x, z: hz + U * b.z - T * b.x, r: b.r * 0.8, vx, vz, load: 0 }); }   // vosita ham o'ramni itaradi, ichidan o'tib ketmaydi
      for (const b of near) moved = stepBale(b, env, dt, push) || moved;
      { const j = push.reduce((s, p) => s + p.load, 0) / (car.car.mass + tractor.rig(fm).mass); if (j > 0) car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v) * 0.5, j); }   // turtilgan o'ram og'ir: traktor ham biroz sekinlaydi
      if (moved) partBales(fm.bales, near);
      if (moved || near.length) showBales();
    }
    // Tuproqdan chang, quvurdan tutun
    { const sp0 = Math.abs(car.v), g = car.surface === 'road' ? 0 : (working > 0 ? 1.8 : 1) * (1 + weather.wet * 2.2) * Math.abs(car.v) * dt / 520; grime.value = Math.max(0, Math.min(1, grime.value + g - (roofed(fm.x, fm.z, 0) ? 0 : weather.rain * dt / (car.surface === 'road' || sp0 < 1 ? 26 : 90)))); }   // dalada chang o'tiradi, yomg'ir yuvadi
    const sp = Math.abs(car.v); if (sp > 1.5 && car.surface !== 'road' && weather.wet < 0.45) { if ((dusty -= dt * sp) < 0) { dusty = 1.1; const [x, z] = working > 0 ? tractor.toolPos(fm) : [fm.x, fm.z]; dust.puff(x + (Math.random() - 0.5) * (working > 0 ? 5 : 2), groundY(x, z) + 0.3, z, car.surface === 'grass' ? DUSTY[1] : DUSTY[0], 1.1, 0.7, 1.6, car.surface === 'grass' ? 0.12 : 0.3); } }
    if (sp > 0.3 && car.surface === 'grass') { const m = engine(fm).moto; lawns[0].press(fm.x, fm.z, fm.a, m ? 0.6 : 1, m ? 0.2 : 0.42); if (fm.tool === 'cart' && !m) { const [cx, cz] = car.axle(fm, RIGS.cart, 6.6); lawns[0].press(cx, cz, car.trail, 1.15, 0.3); } }   // o't g'ildirak ostida yotib qoladi
    // Ho'l asfaltda g'ildirak ortidan suv changi ko'tariladi, ho'l tuproqda loy sachraydi
    if (sp > 2 && weather.wet > 0.35 && !roofed(fm.x, fm.z, 0) && (misty -= dt * sp) < 0) { misty = 0.9; const S = Math.sin(fm.a), C = Math.cos(fm.a), road = car.surface === 'road', w = engine(fm).moto ? 0.6 : 1; for (const s of [-1, 1]) dust.puff(fm.x + C * s * w - S * 0.9, groundY(fm.x, fm.z) + 0.25, fm.z - S * s * w - C * 0.9, road ? SPRAY : MUD, road ? 0.75 : 0.32, road ? 0.9 : 1.8, road ? 0.55 : 0.4, (road ? 0.16 : 0.5) * Math.min(1, sp / 6)); }
    if ((smoky -= dt * (0.6 + Math.abs(car.gas) * 3 + car.spin * 3)) < 0) { smoky = fm.tune[fm.tractor].pipe === 3 ? 0.8 : 0.22; pipe.set(...PIPE(tractor.kind)).applyMatrix4(tractor.root.matrixWorld); dust.puff(pipe.x, pipe.y, pipe.z, DUSTY[2], 0.22 + fm.wear * 0.3, 1.5, 0.9, 0.08 + fm.wear * 0.3 + Math.abs(car.gas) * 0.16 * Math.max(0.3, 1 - sp / 9)); }
    dust.step(dt);
    fly.step(dt); dropIn -= dt;
    if (fm.tool === 'cart') {
      const [x, z] = tractor.toolPos(fm);
      if (fm.hauls.on && !loading && Math.abs(car.v) < 2.5) { const o = fm.hauls.on, r = haulStop(fm, fm.x, fm.z); if (r === 'loaded') { showBales(); pop(fm.x, 4.2, fm.z, 'Yuk ortildi'); snd.play('door', { gain: 0.7, rate: 0.8 }); beep(520, 700); const p = haulGoal(fm)!; way = { x: p.x, z: p.z }; task = nextTask(fm, BARN); hud(); save(); } else if (r === 'paid') { showBales(); pop(fm.x, 4, fm.z, `+${som(o.pay)}`); snd.play('coin', { gain: 0.8 }); snd.play('door', { gain: 0.5, rate: 0.8 }); beep(660, 880, 1100); way = null; setTimeout(() => pop(fm.x, 4.6, fm.z, 'Yuk yetkazildi'), 700); task = nextTask(fm, BARN); hud(); save(); } else if ((r === 'full' || r === 'small') && clock - dryAt > 6) { dryAt = clock; beep(300, 220); pop(fm.x, 4.6, fm.z, r === 'full' ? "Avval aravani bo'shating" : `Kattaroq arava kerak: ${o.n} ta yuk`); } }
      const mine = !hired(fm);   // mijozning yuki ortilgan bo'lsa, arava boshqa ish qilmaydi
      if (mine && fm.cart.length < loadMax(fm) && dropIn < 0 && !atStore(fm.x, fm.z)) { const i = fm.bales.findIndex(b => Math.min(Math.hypot(b.x - x, b.z - z), Math.hypot(b.x - fm.x, b.z - fm.z)) < RULES.pickRadius); if (i >= 0) { const b = fm.bales.splice(i, 1)[0], n = fm.cart.length; dropIn = 0.16; loading++; fm.cart.push(b.c); fly.toss(b.c, new THREE.Vector3(b.x, (b.y ?? groundY(b.x, b.z)) + (round(b.c) ? 0.75 : 0), b.z), () => tractor.loadPoint(n), 0.55, 1.5, () => { loading = Math.max(0, loading - 1); showBales(); snd.play('door', { gain: 0.5, rate: 0.9 }); }); showBales(); hud(); } }
      if (mine && fm.cart.length && !loading && dropIn < 0 && atStore(fm.x, fm.z) && Math.abs(car.v) < 5) { if (fm.store.length < RULES.storage) { dropIn = 0.26; unload(); hud(); } else if (clock - dryAt > 5) { dryAt = clock; beep(300, 220); } }
      if (fm.cart.length && !loading && Math.abs(car.v) < 2.5) { const i = orderAt(fm, fm.x, fm.z); if (i >= 0) { const o = fm.orders.list[i], c = CLIENTS[o.who], r = deliver(fm, i); showBales(); pop(c.x, 4, c.z, `+${som(r.coins)}`); snd.play('coin', { gain: 0.8 }); snd.play('door', { gain: 0.5, rate: 0.8 }); beep(660, 880, 1100); if (r.full) { way = null; setTimeout(() => pop(fm.x, 4.6, fm.z, 'Buyurtma bajarildi'), 700); } hud(); save(); } }
      if (mine && fm.cart.length && !loading && Math.hypot(fm.x - MARKET.x, fm.z - MARKET.z) < MARKET.r) { const sum = Math.round(worth(fm.cart, fm) * RULES.marketBonus); fm.coins += sum; fm.log.sold += sum; fm.cart = []; showBales(); pop(fm.x, 4, fm.z, `+${som(sum)}`); snd.play('coin', { gain: 0.7 }); beep(660, 880, 1100); hud(); }
    }
    if (fm.don >= RULES.donMin && (atStore(fm.x, fm.z) || Math.hypot(fm.x - MARKET.x, fm.z - MARKET.z) < MARKET.r)) { const kg = Math.round(fm.don), n = sellDon(fm); pop(fm.x, 4, fm.z, `Don ${kg < 1000 ? `${kg} kg` : `${(kg / 1000).toFixed(1)} t`}: +${som(n)}`); snd.play('coin', { gain: 0.7 }); beep(660, 880); hud(); save(); }
    scare = Math.max(0, scare - dt); flock(); for (const k of BEASTS) {
      herds[k].step(dt, { x: fm.x, z: fm.z, v: car.v }, fm.feed[k], snd, scare > 1.3); const y = racks[k].hay; y.scale.y = 0.25 + fm.feed[k] * 0.95; y.visible = fm.feed[k] > 0.02;
      const d = PENS[k].drop; if (fm.tool === 'cart' && fm.cart.length && Math.hypot(fm.x - d.x, fm.z - d.z) < 7) { const n = giveFeed(fm, k); if (n) { showBales(); snd.play('door', { gain: 0.6, rate: 0.7 }); snd.play(({ sheep: 'sheep2', horse: 'neigh', cow: 'cow', hen: 'hen' } as const)[k], { gain: 0.7 }); pop(racks[k].x, 2.4, racks[k].z, `<img src="${pic.bale}" width="54" alt="">`); hud(); } }
    }
    if ((rural -= dt) < 0) { rural = 9 + Math.random() * 16; const q = [['rooster', -98, -14], ['dog', 15, 62], ['dog', -15, -92]][Math.floor(Math.random() * 3)] as ['rooster' | 'dog', number, number]; snd.play(q[0], { at: [q[1], q[2]], gain: 0.8, reach: 40 }); }
    if (car.v < -0.4 && Math.floor(clock * 1.6) !== Math.floor((clock - dt) * 1.6)) beep(980);
    const li = fm.litter.findIndex(l => Math.hypot(l.x - fm.x, l.z - fm.z) < RULES.litterRadius);
    if (li >= 0) { const l = fm.litter.splice(li, 1)[0]; fm.cleaned++; fm.log.litter++; fm.coins += RULES.litterCoins; snd.play('coin', { gain: 0.4, rate: 1.15 }); showLitter(); pop(l.x, 2, l.z, `+${som(RULES.litterCoins)}`); beep(500, 700); }
    // Shamol yo'l bo'yiga vaqti-vaqti bilan axlat olib keladi
    if ((litterIn -= dt) < 0) { litterIn = RULES.litterEvery * (0.7 + Math.random() * 0.6); const d = (Math.random() - 0.5) * 210, e = Math.random() < 0.5 ? 7 : -7; if (Math.abs(d) > 14 && !hitAt(d, e, 1.5) && Math.abs(d - 150) > 18) { if (Math.random() < 0.5) addLitter(d, e); else addLitter(e, d); } }
    if ((view += dt) > 0.6) { { if (today() > fm.daily.day) roll(fm); const e = pass(view); if (e.grown) beep(620, 820); if (e.pest >= 0) { const d = FIELDS[e.pest]; if (Math.hypot(d.x + d.w / 2 - fm.x, d.z + d.h / 2 - fm.z) < 120) { beep(520, 390, 520, 390); pop(d.x + d.w / 2, 3, d.z + d.h / 2, `<span class="bugpop">${ICON.bug}</span>`); } task = nextTask(fm, BARN); hud(); } } view = 0; const k = thirsty(fm); if (k >= 0 && pour(fm, k, 'drip')) soak(k, 'drip'); showTrees(); }
    // Har kadrda bitta dala tekshiriladi: hammasi birdan yangilanib, o'yin tutilib qolmaydi
    views[turnOf = (turnOf + 1) % views.length].tick(fm);
    if ((slow += dt) > 0.25) { slow = 0; ekoTick(); for (const v of views) if (v.sign.visible) { const on = Math.hypot(v.sign.position.x - fm.x, v.sign.position.z - fm.z) < 150; for (const c of v.sign.children) c.visible = on; } if (fm.fields.some((f, k) => f.flow > 0 && Math.hypot(FIELDS[k].x + FIELDS[k].w / 2 - fm.x, FIELDS[k].z + FIELDS[k].h / 2 - fm.z) < 60)) snd.water(0.7); close = views.filter(v => v.near(fm.x, fm.z) < 40); task = nextTask(fm, BARN); hud(); minimap(); if (cab) mapTex.needsUpdate = true; if (!$('#atlas').hidden) atlas(); }
    { const t = weather.time; rainOn(fm, dt, weather.tick(dt)); if (t < 0.8 && weather.time >= 0.8) endDay(); } sense(dt); world.irrigation.step(dt, rain.curtain); builds.step(dt, weather.air.wind);
    if (weather.sign !== sign) { sign = weather.sign; $('#wx').innerHTML = WX[sign]; }
  }
  /* ---------- Rasm rejimi ---------- */
  const photo: Photo = new Photo({ app, ground: groundY, name: () => fm.name, beep, note: t => { if (!t) return; document.querySelector('#fine')?.remove(); const e = document.createElement('div'); e.id = 'fine'; e.className = 'ok'; e.innerHTML = `<span></span>`; e.querySelector('span')!.textContent = t; app.append(e); setTimeout(() => e.remove(), 2600); }, time: { get: () => weather.time, set: v => { weather.time = v; } }, look,
    fit: (p, x, z, gy) => {
      const g = garageBox(x, z); if (g) { p.x = Math.max(g[0] + 0.8, Math.min(g[2] + 6, p.x)); p.z = Math.max(g[1] + 0.8, Math.min(g[3] + 6, p.z)); if (x < 0) p.z = Math.min(g[3] - 0.8, p.z); p.y = Math.min(p.y, 4.1); return; }
      const dx = p.x - x, dy = p.y - gy - 1.3, dz = p.z - z, L = Math.hypot(dx, dz), inside = indoors(x, z, 0); if (inside) { const k = Math.min(1, 7 / Math.max(0.1, L)); p.set(x + dx * k, Math.min(p.y, gy + 3.8), z + dz * k); return; }
      for (let k = 2.5; k < L; k += 0.5) if (gy + 1.3 + dy * k / L < 7.5 && indoors(x + dx * k / L, z + dz * k / L, 0.5)) { const q = Math.max(2.5, k - 0.5) / L; p.set(x + dx * q, gy + 1.3 + dy * q, z + dz * q); return; }
    },
    // Rasm ekrandagidan aniqroq chiziladi, keyin ekran o'z o'lchamiga qaytadi
    draw: () => { const w = app.clientWidth, h = app.clientHeight; renderer.setDrawingBufferSize(w, h, Math.min(3, Math.max(ratio, 1920 / Math.max(w, h)))); turn = 0; present(0.001); sized = [0, 0, 0]; setTimeout(resize); return renderer.domElement; } });
  /* ---------- Ko'rgazma zali bo'ylab sayr: kamera maketdan maketga o'tadi. tour: −2 — sayr yo'q, −1 — kirish, oxirgisi — g'oliblar taxtasi ---------- */
  const ARROW = '<svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  let tour = -2, seenAt = -1; const goAt = new THREE.Vector3(), goTo = new THREE.Vector3(), nowAt = new THREE.Vector3(), nowTo = new THREE.Vector3();
  app.insertAdjacentHTML('beforeend', `<div id="tour" hidden><button id="to-x" aria-label="Chiqish">×</button><div class="to-card"><button id="to-prev" aria-label="Oldingisi">${ARROW}</button><div><b></b><p></p><i></i></div><button id="to-next" aria-label="Keyingisi">${ARROW}</button></div></div><div id="stand" class="hud" hidden><b></b><span></span></div>`);
  function visit(k: number) {
    const first = tour === -2, n = STANDS.length; look.yaw = look.pitch = 0; tour = Math.max(-1, Math.min(n, k)); app.classList.add('touring'); $('#tour').hidden = false; for (const q of Object.keys(press)) press[q as keyof typeof press] = false; car.v = 0;
    const e = tour < 0 ? { name: 'Yashil tashabbuslar fabrikasi', text: "Yoshlarning g'olib loyihalari shu yerda. Ichkariga kiring!" } : tour === n ? { name: "Yana g'oliblar", text: MORE.map(q => q.name).join(', ') } : STANDS[tour], c = $('#tour .to-card'); c.querySelector('b')!.textContent = e.name; c.querySelector('p')!.textContent = e.text; c.querySelector('i')!.textContent = tour < 0 ? '' : tour === n ? '' : `${tour + 1} / ${n}`; $('#to-prev').classList.toggle('off', tour < 0); $('#to-next').classList.toggle('off', tour === n);
    const s = standSight(tour, camera.aspect < 0.8); goAt.set(...s.eye); goTo.set(...s.to); if (first) { nowAt.copy(goAt).add(new THREE.Vector3(2, 3, 9)); nowTo.copy(goTo); }
  }
  const leave = () => { if (tour === -2) return; tour = -2; app.classList.remove('touring'); $('#tour').hidden = true; beep(440); };
  $('#to-x').onclick = leave; $('#to-prev').onclick = () => { beep(500); visit(tour - 1); }; $('#to-next').onclick = () => { beep(600); visit(tour + 1); };
  addEventListener('keydown', e => { if (tour === -2) return; if (e.code === 'Escape') leave(); else if (e.code === 'ArrowRight' || e.code === 'KeyD') visit(tour + 1); else if (e.code === 'ArrowLeft' || e.code === 'KeyA') visit(tour - 1); });
  /** Zal ichida haydab yurganda yaqin maketning nomi ko'rinib turadi */
  function label() { const k = tour === -2 && inFab(fm.x, fm.z, 1) ? nearStand(fm.x, fm.z) : -1; if (k === seenAt) return; seenAt = k; const e = $('#stand'); e.hidden = k < 0; if (k >= 0) { e.querySelector('b')!.textContent = STANDS[k].name; e.querySelector('span')!.textContent = STANDS[k].text; } }
  function present(dt: number) {
    if (tour === -2) { tractor.root.visible = true; frame(dt); return; }
    // Sayr paytida dunyoning markazi — zal: soya, o't va daraxtlar o'sha yerda chiziladi, traktor esa o'z joyida kutadi
    const x = fm.x, z = fm.z; fm.x = FAB.x; fm.z = tour < 0 ? FAB.z + FAB.d / 2 + 8 : FAB.z; tractor.root.visible = false; const tools = Object.values(tractor.tools), on = tools.map(t => t.pivot.visible); for (const t of tools) t.pivot.visible = false;
    const k = Math.min(1, dt * 2.4); nowAt.lerp(goAt, k); nowTo.lerp(goTo, k); frame(dt); tools.forEach((t, i) => { t.pivot.visible = on[i]; }); fm.x = x; fm.z = z;
  }
  function frame(dt: number) { life.indoors(roof > 0.5); inside.visible = Math.hypot(fm.x - HALL.x, fm.z - HALL.z) < 90;
    tractor.dark = weather.night; tractor.pose(fm, dt, sunk); blow(clock, cab);
    eco += (Math.min(1, nature(fm) + 0.12) - eco) * Math.min(1, dt * 0.8); ekoView.step(fm, dt, weather.air.wind, weather.dir, fm.x, fm.z, weather.night); life.level = eco - 0.12; life.wet = health(fm).water;
    look.idle += dt; if (look.id < 0 && look.idle > 1.6 && Math.abs(car.v) > 1 && !cab) { look.yaw *= 1 - Math.min(1, dt * 2); look.pitch *= 1 - Math.min(1, dt * 2); }
    shake *= Math.exp(-dt * 7);
    let d = fm.a - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); camYaw += d * Math.min(1, dt * 2.6);
    wide += ((deep && inSoil && !cab ? 1 : 0) - wide) * Math.min(1, dt * 1.3);   // ish paytida kamera ortga chekinadi: vosita qoldirgan iz ko'rinib turadi
    const tall = camera.aspect < 0.8, low = roof; let dist = ((tall ? 18 : 14) + Math.abs(car.v) * 0.15 + wide * 5.5) * reach * (engine(fm).moto ? 0.68 : 1), a = camYaw + look.yaw + (tall ? 0.14 : 0.3), el = ((tall ? 0.52 : 0.42) + wide * 0.16 + look.pitch) * (1 - low) + low * (0.13 + look.pitch * 0.25);
    const stop = !pouring && (washing > 0 || (roof > 0.55 && roofed(fm.x, fm.z, 0.5) && Math.abs(car.v) < 0.35 && atPump())); if (stop) where(); pourK += (((pouring || stop) && !cab ? 1 : 0) - pourK) * Math.min(1, dt * 3); if (pourK > 0.004) { const k = pourK * pourK * (3 - 2 * pourK), S = Math.sin(fm.a), C = Math.cos(fm.a), q = atPump() ? 0.42 : 0.95, t = Math.atan2(-(flank.x * q + S * 0.9), -(flank.z * q + C * 0.9)) + look.yaw; a += Math.atan2(Math.sin(t - a), Math.cos(t - a)) * k; dist += ((tall ? 9.5 : 7.4) - dist) * k; el += (0.2 - el) * k; }   // quyish paytida kamera bak tomonga o'tadi
    // Zapravkadan chiqayotganda soyabon orada qolsa, kamera pastdan — soyabon ostidan qaraydi
    let veil = false; if (STATIONS.some(q => Math.hypot(q.x - fm.x, q.z - fm.z) < 30)) for (let k = 3; k <= dist && !veil; k += 1.5) veil = canopy(fm.x - Math.sin(a) * k, fm.z - Math.cos(a) * k, 0.8);
    roof += ((veil || roofed(fm.x, fm.z, 3) ? 1 : 0) - roof) * Math.min(1, dt * 2.5);
    // Orqada bino bo'lsa, kamera yaqinlashadi
    let clearTo = dist; if (roof < 0.5 || atPump()) for (let k = 5; k <= dist; k += 0.7) if (indoors(fm.x - Math.sin(a) * Math.cos(el) * k, fm.z - Math.cos(a) * Math.cos(el) * k, 1.6)) { clearTo = Math.max(5, k - 1); break; }
    zoom += (clearTo - zoom) * Math.min(1, dt * (clearTo < zoom ? 9 : 2));
    const cx = fm.x - Math.sin(a) * Math.cos(el) * zoom, cz = fm.z - Math.cos(a) * Math.cos(el) * zoom, gy = groundY(fm.x, fm.z);
    camAt.set(cx, Math.max(gy + Math.sin(el) * zoom + 1.5 + (dist - zoom) * 0.95 * (1 - low), groundY(cx, cz) + 2 - low), cz);
    // Garaj ichida kamera devordan chiqib ketmaydi
    { const g = garageBox(fm.x, fm.z); if (g) { camAt.x = Math.max(g[0] + 0.8, Math.min(g[2] + 6, camAt.x)); camAt.z = Math.max(g[1] + 0.8, Math.min(g[3] + 6, camAt.z)); if (fm.x < 0) camAt.z = Math.min(g[3] - 0.8, camAt.z); camAt.y = Math.min(camAt.y, 4.1); } }
    if (photo.on) photo.aim(camera, fm.x, fm.z, fm.a);
    else if (tour !== -2) { const w = Math.max(-1.2, Math.min(1.2, look.yaw * 0.7)); camera.position.copy(nowAt); camera.lookAt(shotC.set(nowTo.x - nowAt.x, 0, nowTo.z - nowAt.z).applyAxisAngle(up, w).add(nowAt).setY(nowTo.y + look.pitch * 3)); }
    else if (cab) {
      // Haydovchi ko'zi: kabina bilan birga tebranadi, burilishda ozgina burilish tomonga qaraydi
      camera.position.copy(eye.set(Math.sin(look.yaw) * 0.2, 2.56 + tractor.seat + Math.min(0.1, Math.abs(look.yaw) * 0.04) + Math.sin(clock * 47) * 0.0015 * (0.4 + car.rpm), -0.06 + tractor.fore).applyMatrix4(tractor.root.matrixWorld));
      camera.quaternion.copy(tractor.root.quaternion).multiply(qa.setFromEuler(ea.set(0, Math.PI + look.yaw - car.steer * 0.3 * (1 - Math.min(1, Math.abs(look.yaw))), 0))).multiply(qb.setFromEuler(ea.set((tall ? -0.34 : -0.24) - look.pitch, 0, 0)));
    } else { camera.position.copy(camAt); const to = (4 - wide * 6.5) * (1 - pourK); camera.lookAt(fm.x + Math.sin(a) * to, gy + 1.8 - low * 0.2 - wide - pourK * 0.9, fm.z + Math.cos(a) * to); }
    if (shake > 0.005) { camera.position.x += Math.sin(clock * 71) * shake * 0.4; camera.position.y += Math.sin(clock * 93) * shake * 0.4; }
    world.fab.step(dt, camera.position.x, camera.position.z, weather.night); sky.position.copy(camera.position); weather.apply(camera.position, fm.x, fm.z, fm.x + Math.sin(a) * 14, fm.z + Math.cos(a) * 14, eco, roof, dt); flowWater(dt, sky.material as THREE.ShaderMaterial, sun, forest.light.value, scene.fog as THREE.Fog, weather.rain, ekoView.dirty); splashes.step(dt, roof > 0.6 ? 0 : weather.rain, cab ? fm.x + Math.sin(a) * 9 : fm.x, cab ? fm.z + Math.cos(a) * 9 : fm.z, 1 - weather.night * 0.55, app.clientHeight * ratio * 0.5 / Math.tan(camera.fov * Math.PI / 360), cab ? null : tractor.root.matrixWorld, TOPS_OF(tractor.kind)); life.step(dt, fm.x + Math.sin(a) * 12, gy, fm.z + Math.cos(a) * 12, weather.night, weather.rain, forest.light.value); forest.update(camera.position); { const n = fm.fields.reduce((q, f) => q + (f.own ? 1 : 0), 0); if (n !== lands) { lands = n; grass.fresh(); } } grass.update(fm.x, fm.z, Math.sin(a), Math.cos(a));
    steady(sun, NEAR, weather.toSun, dt); farShade.step(dt, fm.x, fm.z, weather.toSun); farShade.frame(camera, fm.x, fm.z, fm.a); gloss(null, weather.shine); busGloss(null, weather.shine); villageGloss(null, weather.shine); lawnLight(sun, weather.toSun, hemi, scene.fog as THREE.Fog, weather.air.wind, weather.dir, dt, lamp); nightWindows(weather.night); stationNight(weather.night); solar.envMapIntensity = weather.shine * 1.1;
    if (way && Math.hypot(way.x - fm.x, way.z - fm.z) < 9) { way = null; beep(660, 880); } const goal = way ?? task; mark.visible = !!goal && tour === -2 && !photo.on; if (goal) { const y = groundY(goal.x, goal.z); markMat.color.set(way ? 0xff6bd6 : 0xffc42e); ringMat.color.copy(markMat.color); mark.position.set(goal.x, y, goal.z); { const d = camera.position.distanceTo(mark.position); cone.scale.setScalar(Math.max(0.35, Math.min(1.7, d / 34))); cone.visible = Math.hypot(goal.x - fm.x, goal.z - fm.z) > 6; } cone.position.y = 5.2 + Math.sin(clock * 4) * 0.5; cone.rotation.y = clock * 2; ring.position.y = 0.34; ring.rotation.y = clock * 0.5; ring.scale.setScalar(1 + Math.sin(clock * 4) * 0.06); }
    views.forEach(v => { if (v.sign.visible) v.sign.position.y = Math.abs(Math.sin(clock * 3)) * 0.25; });
    radio.place(cab); snd.listen(cab ? fm.x : camera.position.x, cab ? fm.z : camera.position.z, a); snd.step(dt, { on: tank(fm) > 0 && !pouring, rpm: car.rpm, gas: car.gas, speed: Math.abs(car.v), soft: car.surface !== 'road', cab, pitch: PITCH[tractor.kind], wear: fm.wear, dig: working > 0 ? 1 : 0, rain: weather.rain, night: weather.night, fire: fm.eko.fire ? Math.max(0, 1 - EkoView.blaze(fm) / 75) ** 1.5 * Math.min(1, fm.eko.fire.hp.reduce((s, v) => s + Math.max(0, v), 0) / FLAMES * 2) : 0 });
    app.classList.toggle('rear', mirror.on && !cab); shield.step(dt, tractor.kind, roof > 0.5 || engine(fm).moto ? 0 : weather.rain, 1 - weather.night * 0.6); mirror.step(dt, renderer, scene, tractor.kind, cab, !cab && (rear || car.v < -0.4), c => farShade.frame(c, fm.x, fm.z, fm.a), backless, app.clientWidth, app.clientHeight, camera.aspect < 0.8 ? 118 : 62); farShade.frame(camera, fm.x, fm.z, fm.a);
    archa?.step(dt, weather.night, app.clientHeight * ratio / (2 * Math.tan(camera.fov * Math.PI / 360)), camera.position.x, camera.position.z);
    renderer.shadowMap.needsUpdate = beat(); detail(camera.position, forest.reach < 0.8 ? 0.7 : 1); renderer.render(scene, camera);
  }
  /* Soya xaritasi har ikkinchi, qiynalgan telefonda har uchinchi kadrda yangilanadi. Birinchi kadrda albatta chiziladi */
  let turn = 0; const beat = () => turn++ % (forest.reach < 0.8 ? 3 : 2) === 0;
  /* ---------- Do'kon: o'yindan oldin narsalar ko'rgazmada aylanib turadi ---------- */
  /** Kombaynning tashqi tuningi yo'q, saloni va nomeri esa tanlangan traktorniki bilan bir xil */
  const inkOf = (t: number) => PAINTS[fm.paints[t === COMBINE ? fm.tractor : t]] ?? PAINTS[0], inkMe = () => paint.color.set(inkOf(rides(fm))), tuneOf = (t: number): Tune => { if (t !== COMBINE) return fm.tune[t]; const q = fm.tune[fm.tractor], o: Tune = {}; for (const p of INNER) if (q[p]) o[p] = q[p]; return o; };
  const dress = (t = rides(fm), tune = tuneOf(t)) => { tractor.dress(t, tune, fm.plates[t === COMBINE ? fm.tractor : t], bestKit(fm) + 1); const b = beam(tune); lamp.color.setHex(b.color); weather.beam = b.power; { const m = TRACTORS[t]?.moto; lamp.position.set(0, m ? 1.5 : t === COMBINE ? 3 : 2.2, m ? 2.3 : 4.1); }   // nur kapotdan oldinda boshlanadi: o'z kapotini yoritmaydi
    tractor.body(tractor.kind); };
  const equip = () => { tractor.body(rides(fm)); dress(); inkMe(); tractor.select(fm.tool, fm); tractor.showLoad(fm.cart); showParked(); car.place(fm, env); };
  let flash = 0, camSide = 0, peekAt: BuildId | null = null;
  const shop = new Shop(app, () => fm, pic, ICON.coin, {
    change() { const l = shop.look; tractor.body(l.tractor); dress(l.tractor, l.tune); paint.color.set(inkOf(l.tractor)); showHall(l.tractor === COMBINE ? fm.tractor : l.tractor); flash = 1; redye(); if (peekAt !== (l.build ?? null)) { peekAt = l.build ?? null; builds.peek(peekAt, fm.up); farShade.reset(); } },
    poor() { coinSheet(); $('#sheet .p-say').textContent = apple ? "Pul yetmayapti: hosil soting yoki topshiriq bajaring" : "Pul yetmayapti: promokod kiriting yoki hosil soting"; },
    play() { sync(); builds.peek(peekAt = null, fm.up); inside1 = false; tractor.man.visible = !cab; tractor.indoors(cab); camera.near = cab ? 0.08 : 0.5; showKit(bestKit(fm)); app.classList.remove('shopping'); camera.clearViewOffset(); look.yaw = look.pitch = 0; equip(); showHall(fm.tractor); camYaw = fm.a; zoom = 14; roof = 1; loose.show(true); tractor.cartLoad.show(true); for (const t of Object.values(tractor.tools)) t.pivot.visible = t === tractor.tools[fm.tool]; resize(); task = nextTask(fm, BARN); wake(); snd.ignite(); hud(); save(); },
    honk(k) { horn(k); },
    sound(ok, buy) { wake(); if (buy) { builds.show(fm.up); snd.play('coin', { gain: 0.8 }); beep(523, 659, 784, 1047); } else if (ok) snd.play('hitch', { gain: 0.3, rate: 1.5 }); else beep(180, 140); },
  });
  showName(); builds.show(fm.up);
  /** Do'konga kirish: traktor har doim garajdagi o'z joyiga qaytadi */
  function openShop() { if (fixing > 0) return; if (endDay(openShop)) return; grime.value = 0; if (cab) nextView(); menu(false); Object.assign(fm, START); sunk = false; was = null; app.classList.add('shopping'); $('#rack').hidden = true; keys.clear(); press.gas = press.brake = false; rul.a = 0; rul.id = -1; look.yaw = look.pitch = 0; tractor.cartLoad.show(false); save(); shop.start(); }
  $('#toshop').addEventListener('pointerdown', () => { wake(); openShop(); });
  $('#sh-hd').addEventListener('pointerdown', () => { wake(); beep(440); const card = (k: typeof crisp, n: string, a: string, b: string, lines: number) => `<div class="s-card${crisp === k ? ' on' : ''}" data-hd="${k}" role="button"><svg viewBox="0 0 72 48" class="hd">${Array.from({ length: lines }, (_, i) => Array.from({ length: Math.round(lines * 1.5) }, (_, j) => { const w = 72 / Math.round(lines * 1.5), h = 48 / lines, x = (j + 0.5) * w, y = (i + 0.5) * h, up = y > 40 - 26 * Math.max(0, 1 - Math.abs(x - 40) / 30); return `<rect x="${j * w}" y="${i * h}" width="${w + 0.3}" height="${h + 0.3}" fill="${up ? (y < 25 ? '#f4f8ff' : '#6b8f4a') : '#6db7ea'}"/>`; }).join('')).join('')}</svg><b>${n}</b><span>${a}</span><span>${b}</span></div>`; openSheet('look', 'Tasvir tiniqligi', '', card('fast', 'Tejamkor', 'Eski telefon uchun', 'Batareya kam ketadi', 6) + card('auto', 'Avto', "O'zi moslashadi", 'Tavsiya qilinadi', 14) + card('max', 'Eng tiniq', 'Kuchli telefon va', 'kompyuter uchun', 30), ''); });
  $('#sh-new').addEventListener('pointerdown', () => { wake(); beep(440); openSheet('ask', 'Yangidan boshlaysizmi?', "Pul, traktorlar, yerlar va ekinlar o'chib ketadi." + (apple ? '' : ' Promokodlar yana ishlaydi.'), '', '<button data-do="close">Yo\'q, davom etaman</button><button data-do="wipe" class="bad">Ha, boshidan</button>'); });
  const shotA = new THREE.Vector3(), shotB = new THREE.Vector3(), shotC = new THREE.Vector3(), sight = [0.4, 6, 2, 1.4, 1.2]; let near1 = 0;
  /** Qismga qarash: burchak (0 — oldidan, π — orqadan), masofa, kamera balandligi, qaraladigan nuqta balandligi va oldinga surilishi */
  const SIGHT: Partial<Record<PartId, [number, number, number, number, number]>> = { plate: [0.34, 6, 1.7, 1.2, 2.4], tint: [-0.78, 5.6, 2.6, 2.1, 0.8], lamp: [0.3, 5.4, 1.9, 1.4, 2.8], bar: [0.45, 6.4, 3.6, 2.6, 0.8], beacon: [0.7, 6.4, 3.8, 2.7, 0.4], guard: [0.5, 6, 1.7, 1.05, 2.9], pipe: [0.66, 6.2, 2.7, 1.9, 1.4], rim: [1.25, 5.6, 1.3, 0.95, 1.3], wrap: [0.64, 5.8, 3.3, 1.7, 1.8], neon: [-0.78, 7, 1.5, 0.9, 1.4], horn: [0.42, 7, 2.1, 1.4, 1.2], work: [2.75, 7, 3.4, 2.4, -0.4], grille: [0.16, 5.2, 1.8, 1.4, 2.8], visor: [0.34, 5.6, 3.1, 2.7, 1.1], rack: [0.62, 5.6, 3.75, 2.9, 0.4], flap: [2.45, 5.6, 1.5, 0.9, -0.9], mirror: [0.5, 4.6, 2.6, 2.35, 1], motor: [0.7, 6, 2.6, 1.5, 2], tank: [1.35, 5.4, 1.7, 1.1, 1.2], tyre: [1.2, 5.6, 1.4, 0.95, 1] };
  /** Garaj ichidagi tanlov: traktor old tomondan, vosita esa yon tomondan ko'rinadi */
  /** Salon qismlari: kamera kabina ichida turadi — [ko'z x, y, z, qarash x, y, z] */
  const CABIN: Partial<Record<PartId, number[]>> = { helm: [0.02, 2.55, -0.1, -0.02, 2.04, 0.6], seat: [0.42, 2.5, 0.62, -0.02, 1.96, -0.2], dash: [0.02, 2.5, -0.2, -0.06, 1.95, 0.8], mat: [0.4, 2.3, -0.05, -0.02, 1.44, 0.42], knob: [-0.1, 2.32, -0.16, -0.43, 1.98, 0.16], glow: [0.08, 2.58, -0.46, -0.1, 2.05, 0.8], flag: [-0.2, 2.52, 0.2, -0.62, 2.56, 0.84], charm: [0.06, 2.62, 0.02, 0.1, 2.5, 0.75] }, inner = [0, 0, 0, 0, 0, 0]; let inside1 = false;
  const kitShow = new THREE.Group(), kitCase: (THREE.Group | undefined)[] = []; { const t = group(kitTable()); kitShow.add(t); kitShow.position.set(KIT_AT.x, 0.08, KIT_AT.z); scene.add(kitShow); }
  /** Garajdagi stol ustida sotib olingan eng yaxshi nabor, do'konda esa tanlangani turadi */
  const showKit = (k: number) => { if (k >= 0 && !kitCase[k]) { const o = kitCase[k] = group(kitModel(k)); o.position.y = k === 3 ? 0 : 0.88; kitShow.add(o); } kitCase.forEach((o, i) => { if (o) o.visible = i === k; }); kitShow.children[0].visible = k >= 0 && k < 3; };
  function exhibit(dt: number) { life.indoors(true); inside.visible = true;
    clock += dt; const l = shop.look, id = l.tool, w = app.clientWidth, h = app.clientHeight, tall = w < h, pose = { ...fm, ...START, tool: id ?? fm.tool, use: l.big && id ? [id] : [], cart: [] } as Farm; tractor.sizes(pose);
    tractor.dark = l.part === 'neon' || l.part === 'lamp' || l.part === 'bar' || l.part === 'beacon' || l.part === 'work' ? 0.85 : 0.2; if (flash === 1) car.place(pose, env); for (const [k, t] of Object.entries(tractor.tools)) t.pivot.visible = k === id; tractor.pose(pose, dt, id === 'baler' || id === 'digger'); parked.forEach((o, k) => { o.visible = k !== id; });
    flash = Math.max(0, flash - dt * 3); tractor.root.position.y += Math.sin(Math.min(1, flash) * Math.PI) * 0.12; camSide += ((id ? 1 : 0) - camSide) * Math.min(1, dt * 3.5); if (dt < 0.002) camSide = id ? 1 : 0; const u = camSide * camSide * (3 - 2 * camSide);
    // Tuning: kamera tanlangan qismning oldiga boradi
    { const v = l.part ? SIGHT[l.part] : null; near1 += ((v ? 1 : 0) - near1) * Math.min(1, dt * 3.5); if (v) { const k = near1 < 0.05 ? 1 : Math.min(1, dt * 4), S = tractor.seat; for (const [i, q] of [v[0], v[1] * (tall ? 1.45 : 1), v[2] + S, v[3] + S, v[4]].entries()) sight[i] += (q - sight[i]) * k; } }
    const t = 0.42 + Math.sin(clock * 0.25) * 0.1 - Math.max(-1, Math.min(0.75, look.yaw)), small = !!WHEELS[l.tractor].moto && !id, R = (tall ? 11.5 : 8.6) * (small ? 0.72 : 1), el = Math.max(-0.3, Math.min(0.5, look.pitch)); shotA.set(START.x + 1.4 + Math.cos(t) * R, (small ? 1.9 : 2.3) + el * 4, START.z + Math.sin(t) * R); shotB.set(START.x - (tall ? 3.8 : 2.2) - Math.max(-2.5, Math.min(4, look.yaw * 4)), 2.7 + el * 2.4, START.z + 9);
    camera.position.lerpVectors(shotA, shotB, u); shotA.set(START.x + (small ? 0.9 : 1.2), small ? 0.95 : 1.35, START.z); shotB.set(START.x - (tall ? 4 : 2.6), 1.15, START.z); { const k = near1 * near1 * (3 - 2 * near1); shotA.lerp(shotB, u); if (k > 0.001) { const a = sight[0] - Math.max(-1.6, Math.min(1.6, look.yaw)); shotC.set(START.x + 1.2 + Math.cos(a) * sight[1], Math.max(0.5, sight[2] + look.pitch * 3), START.z + Math.sin(a) * sight[1]); camera.position.lerp(shotC, k); shotC.set(START.x + sight[4], sight[3], START.z); shotA.lerp(shotC, k); } camera.lookAt(shotA); } camera.fov = tall ? 66 + u * 24 : 54;
    { const S = tractor.seat, c0 = l.part ? CABIN[l.part] : undefined, c = c0 && S ? c0.map((v, i) => (i === 2 ? Math.max(0.08, v) : v)) : c0, now = !!c; if (now !== inside1) { inside1 = now; tractor.man.visible = !now; tractor.indoors(now); camera.near = now ? 0.04 : 0.5; } if (c) { for (let i = 0; i < 6; i++) inner[i] += (c[i] - inner[i]) * (inner[1] ? Math.min(1, dt * 5) : 1); const a = look.yaw * 0.8, dx = inner[3] - inner[0], dz = inner[5] - inner[2]; camera.position.set(inner[0], inner[1] + S, inner[2] + S).applyMatrix4(tractor.root.matrixWorld); camera.lookAt(shotC.set(inner[0] + dx * Math.cos(a) - dz * Math.sin(a), inner[4] + S + look.pitch * 1.2, inner[2] + S + dz * Math.cos(a) + dx * Math.sin(a)).applyMatrix4(tractor.root.matrixWorld)); camera.fov = tall ? 84 : 66; } else inner[1] = 0;
      if (l.kit !== undefined) { const h = l.kit === 3 ? 1.05 : 0.95, a = 1.1 - look.yaw * 0.8, d = l.kit === 3 ? 2.5 : 1.55; camera.position.set(KIT_AT.x + Math.cos(a) * d * 0.6 - 0.25, h + 0.75 + look.pitch, KIT_AT.z + Math.sin(a) * d); camera.lookAt(KIT_AT.x + 0.1, h - (l.kit === 3 ? 0.3 : 0.02), KIT_AT.z); camera.near = 0.05; inside1 = true; } showKit(l.kit ?? bestKit(fm)); } camera.setViewOffset(w, h, tall ? 0 : w * 0.12, tall ? h * 0.06 : h * 0.11, w, h);
    // Bino tanlansa kamera xaritadagi joyiga boradi: olinsa nima qurilishi oldindan ko'rinadi
    const at = peekAt ? SITES[peekAt] : START; if (peekAt) { const s = SITES[peekAt], y = groundY(s.x, s.z), a = Math.sin(clock * 0.2) * 0.12 - look.yaw * 0.8, [ex, ey, ez, up1] = s.eye, k = tall ? 1.5 : 1; camera.position.set(s.x + (ex * Math.cos(a) - ez * Math.sin(a)) * k, y + ey * k + look.pitch * 6, s.z + (ez * Math.cos(a) + ex * Math.sin(a)) * k); camera.lookAt(shotC.set(s.x, y + up1, s.z)); camera.fov = tall ? 66 : 50; builds.step(dt, 2.5); }
    shield.step(dt, tractor.kind, 0, 1); weather.studio(); forest.update(camera.position); grass.update(peekAt ? at.x : START.x + 10, at.z); sky.position.copy(camera.position); sun.target.position.set(at.x, 0, at.z); steady(sun, NEAR, weather.toSun, dt); farShade.step(dt, at.x, at.z, weather.toSun); farShade.frame(camera, at.x, at.z, START.a); lawnLight(sun, weather.toSun, hemi, scene.fog as THREE.Fog, 3, 0.8, dt); gloss(null, 1); mark.visible = false; flowWater(dt, sky.material as THREE.ShaderMaterial, sun, forest.light.value, scene.fog as THREE.Fog, 0); blow(clock, false);
    snd.listen(camera.position.x, camera.position.z, 0); snd.step(dt, { on: false, rpm: 0, gas: 0, speed: 0, soft: false, cab: false, pitch: 1, wear: 0, dig: 0 }); renderer.shadowMap.needsUpdate = beat(); detail(camera.position, forest.reach < 0.8 ? 0.7 : 1); renderer.render(scene, camera);
  }
  /** reach — tashqi kamera uzoqligi, sight1 — kabinada ko'rish kengligi: kompyuterda sichqoncha g'ildiragi bilan o'zgaradi */
  $('#sh-top').addEventListener('pointerdown', () => { wake(); beep(440); topSheet(); }); $('#song').addEventListener('pointerdown', () => { wake(); beep(440); songSheet(); });
  $('#sh-name').addEventListener('pointerdown', () => { wake(); beep(440); nameSheet(); }); $('#sh-day').addEventListener('pointerdown', () => { wake(); beep(440); daySheet(); });
  $('#sh-coins').addEventListener('pointerdown', () => { wake(); beep(440); coinSheet(); });
  desktop({ app, keys, wake, shopping: () => app.classList.contains('shopping'), sheet: () => sheet, closeSheet, shopKey: c => shop.key(c), horn: () => horn(), mute: () => $('#mute').click(), pause: on => { away = on; snd.rest(on); radio.hush(on || mute); if (on) save(); else last = 0; },
    map: () => { const o = $('#atlas'); o.hidden = !o.hidden; if (!o.hidden) atlas(); }, zoom: k => { if (cab) { sight1 = Math.max(0.5, Math.min(1.2, sight1 * k)); resize(); } else reach = Math.max(0.55, Math.min(2.1, reach * k)); } });
  const ease = () => { lean = true; forest.reach = 0.6; grass.thin(); }, unlit = () => { dark = true; renderer.shadowMap.enabled = false; sun.castShadow = false; };
  if (phone) forest.reach = 0.85; if (pace?.thin) ease(); if (pace?.dark) unlit();
  /** Har 2 soniyada bir: fps — o'rtacha tezlik */
  function govern(fps: number) {
    if (crisp === 'max' && fps > 20) return;
    if (fps < 42 && ratio > LOW) { stuckAt = ratio; calm = 0; ratio = Math.max(LOW, ratio - (fps < 28 ? 0.5 : 0.25)); resize(); learn(); }
    else if (fps < 30 && !lean) { ease(); learn(); }
    else if (fps < 22 && !dark) { unlit(); learn(); }
    else if (fps > 54 && crisp === 'auto' && ratio < TOPS.auto && ++calm >= 2 && ratio + 0.25 < stuckAt) { calm = 0; ratio = Math.min(TOPS.auto, ratio + 0.25); resize(); learn(); }
  }
  function resize() { const w = app.clientWidth, h = app.clientHeight; if (w !== sized[0] || h !== sized[1] || ratio !== sized[2]) { sized = [w, h, ratio]; renderer.setDrawingBufferSize(w, h, ratio); } camera.aspect = w / h; camera.fov = cab ? (w < h ? 84 : 70) * sight1 : w < h ? 66 : 54; dust.mat.uniforms.h.value = h * ratio / (2 * Math.tan(camera.fov * Math.PI / 360)); camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(app); resize();

  const mapTex = new THREE.CanvasTexture($<HTMLCanvasElement>('#map')); mapTex.colorSpace = THREE.SRGBColorSpace; mapTex.repeat.set(1, 0.62); mapTex.offset.set(0, 0.19); tractor.screen.material = new THREE.MeshBasicMaterial({ map: mapTex });
  equip(); views.forEach(v => { v.ground(fm); v.crops(fm); v.near(fm.x, fm.z); }); showLitter(); showTrees(); showBales(); task = nextTask(fm, BARN); hud(); minimap(); await stage(92); await renderer.compileAsync(crew(true), camera, scene).catch(() => null); bar(97); await new Promise(r => setTimeout(r, 16)); { const draw = renderer.render; renderer.render = () => {}; present(0.016); renderer.render = draw; }   // o'yin ko'rinishi hali chizilmaydi: birinchi garaj ko'rinadi
  { const l = fm.log; fm.log = newLog(); openShop(); fm.log = l; } exhibit(0.016);
  await Promise.race([Promise.all(jobs.filter(([k]) => out[k].startsWith('data:image/svg') && (/^t\d/.test(k) || k === fm.tool || k === 'tree')).map(([k]) => snap(k))), new Promise(r => setTimeout(r, 900))]).catch(() => null);   // birinchi ko'rinadigan rasmlar tayyor turadi, qolgani keyin
  const load = $('#load'); load.style.opacity = '0'; setTimeout(() => load.remove(), 500);
  // Birinchi marta: xo'jalik nomi, keyin sovg'a. Keyingi safar yangi kun bo'lsa yoki yo'g'ida biror narsa pishgan bo'lsa, "Bugun" oynasi o'zi ochiladi
  if (!testing && !bake) { const day = roll(fm); if (!fm.name) nameSheet(daySheet); else if (day || (back && back.sec > 600 && (back.ripe.length || back.coins))) daySheet(); } dots();
  const icons = (async () => { for (const [k] of jobs) if (out[k].startsWith('data:image/svg')) { await new Promise(r => setTimeout(r, 24)); await snap(k).catch(() => null); } redye(); })();
  void (async () => { const rest = crew(false), all = rest.children; for (let i = 0; i < all.length; i += 2) { rest.children = all.slice(i, i + 2); renderer.compile(rest, camera, scene); await new Promise(r => setTimeout(r, 30)); } })();   // qolgan shaderlar orqa fonda, bittalab
  let sum = 0, frames = 0, saved = 0, warm = 0, told = 0;
  const test = location.hash.startsWith('#test') || bake;
  function loop(t: number) {
    requestAnimationFrame(loop);
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016, real = last ? (t - last) / 1000 : 0.016; last = t;
    if (shop.open) { exhibit(dt); } else { update(dt); present(dt); }
    sum += real; frames++; if (sum > 2) { const fps = frames / sum; sum = frames = 0; if (++warm > 3) govern(fps); }   // boshlanishdagi tutilishlar hisobga olinmaydi
    if ((saved += dt) > 7) { saved = 0; save(); if (++told > 8) { told = 0; planNotes(fm); } }
  }
  if (test) Object.assign(window, { G: { ekoView, ekoSheet, tell, makeRoom, mark, turfs, herds, pens: PENS, portrait, wash, grime, get gps() { return gps; }, set gps(v: boolean) { gps = v; }, get pass() { return trackLine; }, clients: CLIENTS, bozorSheet, fuelSheet, fuelUp, get pouring() { return pouring; }, get sip() { return sip; }, route, LOOP, crossed, visit, leave, get tour() { return tour; }, fab: world.fab, daySheet, nameSheet, bellSheet, builds, set fast(v: number) { fast = v; }, icons, out, irr: world.irrigation, equip, horn, TRACKS, ROADS, BARN, doriSheet, get sunk() { return sunk; }, mirror, shield, buses, get ratio() { return ratio; }, govern, THREE, onRoad, onWalk, onDirt, farShade, weather, soak, waterSheet, seedSheet, endDay, take, closeSheet, get sheet() { return sheet; }, posts, get task() { return task; }, hoist, F: FIELDS, splash, forest, snd, scene, camera, get fm() { return fm; }, shop, openShop, exhibit, pour, rain, soft, info, tractor, car, env, keys, press, rul, hubAt, fix, garage: world.garage, look, update, present, hud, renderer, views, plant, pick, nextView, spots: world.spots, act: () => act?.(), showAll: () => { views.forEach(v => { v.ground(fm); v.crops(fm); }); showBales(); showTrees(); showLitter(); } } });
  else requestAnimationFrame(loop);
  // Ilova orqaga o'tsa: saqlanadi va ovoz to'xtaydi
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); planNotes(fm); last = 0; keys.clear(); press.gas = press.brake = false; } snd.rest(document.hidden); radio.hush(document.hidden || mute); if (ac) void (document.hidden ? ac.suspend() : ac.resume()); });
  // Android'dagi "orqaga" tugmasi: ochiq oyna bo'lsa yopadi, bo'lmasa false qaytaradi va ilova chiqishni so'raydi
  Object.assign(window, { ortga: () => { if (photo.close()) return true; if (sheet) { closeSheet(); return true; } if (!$('#menubox').hidden) { menu(false); return true; } if (!$('#atlas').hidden) { $('#atlas').hidden = true; return true; } if (!$('#rack').hidden) { $('#rack').hidden = true; return true; } save(); return false; } });
}
start().catch(e => { console.error(e); $('#load').innerHTML = "<b>Ochilmadi</b><span>Sahifani yangilab ko'ring</span>"; });
