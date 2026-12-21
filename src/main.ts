import '@fontsource/rubik/latin-700.css';
import './style.css';
import * as THREE from 'three';
import { CELL, FIELDS, MARKET, RULES, STORAGE, TOOLS, VALLEY, riverX, type ToolId } from './config';
import { canWork, fieldAt, grow, nature, newFarm, nextTask, work, worth, type Farm, type Task } from './farm';
import { group, loadModels } from './models';
import { BALE_R, stepBale, type Env } from './physics';
import { buildWorld, indoors, addPost, allowedAt, groundY, hitAt, inField, onDirt, onRoad, rideY, surfaceAt } from './world';
import { Forest, Grass, TRUNK, blow, type Species, type Spot } from './trees';
import { glass } from './tractorModel';
import { Dust, FieldView, Tractor, baleModel, baleSet, cropGeo, cropMat, fillBales, litterModel, storeSlot } from './actors';

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const svg = (d: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
const ICON = {
  coin: svg('<circle cx="24" cy="24" r="21" fill="#d9920f"/><circle cx="24" cy="22.5" r="19.5" fill="#ffc933"/><circle cx="24" cy="22.5" r="13" fill="none" stroke="#e0a012" stroke-width="3"/><path d="M24 15q7 5 0 15-7-10 0-15Z" fill="#c9830a"/>'),
  leaf: svg('<path d="M7 41Q3 9 42 6q3 37-27 34" fill="#6cc04a"/><path d="M42 6q3 37-27 34Z" fill="#4fa53c"/><path d="M6 44Q16 26 33 16" stroke="#e4f7cf" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  horn: svg('<path d="M8 19h8L34 9v30L16 29H8Z" fill="currentColor"/><path d="M40 17q4 7 0 14" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  view: svg('<path d="M9 15h7l3-5h10l3 5h7a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V18a3 3 0 0 1 3-3Z" fill="#2b5e66"/><circle cx="24" cy="26.5" r="9" fill="#e9f6f7"/><circle cx="24" cy="26.5" r="5.5" fill="#0f9aa0"/><circle cx="22" cy="24.5" r="1.8" fill="#fff"/>'),
  cab: svg('<circle cx="24" cy="24" r="18" fill="none" stroke="#2b5e66" stroke-width="5"/><circle cx="24" cy="24" r="5" fill="#2b5e66"/><path d="M24 26v14M20 23 7 20M28 23l13-3" stroke="#2b5e66" stroke-width="5"/>'),
  sound: svg('<path d="M6 18h9L26 8v32L15 30H6Z" fill="currentColor"/><path d="M33 17q5 7 0 14M39 11q9 13 0 26" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  mute: svg('<path d="M6 18h9L26 8v32L15 30H6Z" fill="currentColor"/><path d="M33 18 44 30M44 18 33 30" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>'),
};

/** Aylana boshqaruv: to'rtta yoysimon tugma va o'rtada signal */
function padSvg() {
  const P = (r: number, a: number) => `${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`, names = ['right', 'down', 'left', 'up'], label = ["O'ngga", 'Orqaga va tormoz', 'Chapga', 'Oldinga'];
  const seg = names.map((n, i) => { const c = i * Math.PI / 2, g = 0.045, a = c - Math.PI / 4 + g, b = c + Math.PI / 4 - g; return `<g class="seg ${n}" aria-label="${label[i]}"><path class="key" d="M${P(94, a)}A94 94 0 0 1 ${P(94, b)}L${P(41, b + 0.05)}A41 41 0 0 0 ${P(41, a - 0.05)}Z"/><path class="arr" transform="rotate(${i * 90} 100 100)" d="M${n === 'left' || n === 'right' ? '154 82 174 100 154 118' : '153 80 175 100 153 120'}Z"/></g>`; }).join('');
  return `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="99" class="rim"/>${seg}<g class="seg mid" aria-label="Signal"><circle class="key" cx="100" cy="100" r="33"/><g transform="translate(82 82) scale(.75)" class="arr">${ICON.horn.replace(/<\/?svg[^>]*>/g, '')}</g></g></svg>`;
}

/* ---------- Saqlash ---------- */
const KEY = 'toza-ferma-3d-1';
let fm: Farm = newFarm(), mute = false;
try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d?.fm?.fields?.length === FIELDS.length) { fm = d.fm; mute = d.mute; } } catch { /* saqlangan o'yin yo'q */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ fm, mute })); } catch { /* xotira yopiq */ } };

/* ---------- Tovush ---------- */
let ac: AudioContext | null = null, engine: { o: OscillatorNode[]; f: BiquadFilterNode; g: GainNode } | null = null;
function wake() {
  try {
    ac ??= new AudioContext(); void ac.resume();
    if (!engine) { const f = ac.createBiquadFilter(), g = ac.createGain(), o = ['sawtooth', 'square', 'sawtooth'].map(t => { const k = ac!.createOscillator(); k.type = t as OscillatorType; k.connect(f); k.start(); return k; }); f.type = 'lowpass'; f.frequency.value = 180; g.gain.value = 0; f.connect(g).connect(ac.destination); engine = { o, f, g }; }
  } catch { /* tovushsiz */ }
}
function beep(...n: number[]) {
  if (mute || !ac) return;
  n.forEach((f, i) => { const o = ac!.createOscillator(), g = ac!.createGain(), t = ac!.currentTime + i * 0.08; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g).connect(ac!.destination); o.start(t); o.stop(t + 0.19); });
}

function thud(v: number) {
  if (mute || !ac) return;
  const n = ac.sampleRate * 0.22, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  f.type = 'lowpass'; f.frequency.value = 260 + v * 60; g.gain.value = Math.min(0.7, 0.12 + v * 0.07); s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start();
}

async function start() {
  await loadModels('./models.glb', f => { $<HTMLElement>('#load i').style.width = `${3 + f * 90}%`; });
  await new Promise(r => setTimeout(r, 30));
  const app = $('#app');
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  app.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.5, 1500);
  const hemi = new THREE.HemisphereLight(0xdff1ff, 0x8a9a5a, 1.7), sun = new THREE.DirectionalLight(0xfff0cf, 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 10, far: 260 });
  scene.add(hemi, sun, sun.target);
  scene.fog = new THREE.Fog(0xbfe0f2, 160, 900);

  /* Osmon va bulutlar */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top, low; varying vec3 p; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(0.0, 0.42, normalize(p).y)), 1.);\n#include <colorspace_fragment>\n}',
  }));
  sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
  const puff = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9fb4c4, emissiveIntensity: 0.5, fog: false, flatShading: true }), 60);
  for (let i = 0; i < 60; i++) { const c = Math.floor(i / 5), a = c * 2.4, d = 260 + c % 4 * 90, s = 14 + (i * 7 % 5) * 4; puff.setMatrixAt(i, new THREE.Matrix4().makeScale(s * 1.6, s * 0.62, s).setPosition(Math.cos(a) * d + (i % 5 - 2) * 20, 185 + c % 3 * 22 + (i % 2) * 5, Math.sin(a) * d + (i % 3) * 9)); }
  puff.frustumCulled = false; scene.add(puff);

  const world = buildWorld(scene), bm = baleModel(), tractor = new Tractor(scene, bm);
  const geo = cropGeo(), mat = cropMat(), views = FIELDS.map((_, k) => new FieldView(scene, k, geo, mat));
  const loose = baleSet(bm, 160), stack = baleSet(bm, RULES.storage); for (const o of [...loose, ...stack]) scene.add(o);
  const forest = new Forest(scene, scene.fog as THREE.Fog); forest.set(world.spots);
  const grass = new Grass(scene, groundY, (x, z) => !onRoad(x, z, 1.4) && !onDirt(x, z, 0.4) && !inField(x, z, 0.4) && groundY(x, z) > -0.5);
  const dust = new Dust(scene), car = tractor.phys;
  const env: Env = { height: rideY, surface: surfaceAt, hit: hitAt, allowed: allowedAt };

  /* Axlat va nihollar */
  const trash = litterModel()[0], piles = new THREE.InstancedMesh(trash.geo, trash.mat, RULES.litterMax + 4); piles.castShadow = true; piles.frustumCulled = false; scene.add(piles);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const showLitter = () => { piles.count = fm.litter.length; fm.litter.forEach((l, i) => piles.setMatrixAt(i, m4.compose(v3.set(l.x, groundY(l.x, l.z), l.z), q4.setFromAxisAngle(up, l.rot), s3.setScalar(1.15)))); piles.instanceMatrix.needsUpdate = true; };
  const KIND: Species[] = ['chinor', 'terak', 'orik'], FULL = [0.95, 0.95, 1];
  let shown = '';
  const showTrees = () => { const k = fm.trees.map(t => Math.round(t.g * 24)).join(); if (k === shown) return; shown = k; forest.setPlanted(fm.trees.map((t): Spot => ({ t: KIND[t.kind], x: t.x, y: groundY(t.x, t.z) - 0.04, z: t.z, s: FULL[t.kind] * (0.16 + 0.84 * t.g) }))); };
  const showBales = () => { fillBales(loose, fm.bales.map(b => b.c), i => { const b = fm.bales[i]; return [b.x, (b.y ?? groundY(b.x, b.z)) + BALE_R, b.z, b.rot, b.turn ?? 0]; }); fillBales(stack, fm.store, storeSlot); tractor.showLoad(fm.cart); };
  const free = (x: number, z: number, m: number) => !onRoad(x, z, m) && !onDirt(x, z, 1) && fieldAt(x, z, 2.5) < 0 && !hitAt(x, z, 1.8) && groundY(x, z) > -0.8 && Math.hypot(x, z) < VALLEY - 4;
  function addLitter(x: number, z: number) { if (fm.litter.length < RULES.litterMax && !fm.litter.some(l => Math.hypot(l.x - x, l.z - z) < 4)) { fm.litter.push({ x, z, rot: x * 3 }); showLitter(); } }
  if (!fm.litter.length && !fm.cleaned) for (let i = 0; i < RULES.litterStart; i++) { const s = i % 2 ? 7 : -7, d = -100 + i * 25; if (Math.abs(d) < 14) continue; if (i % 3) addLitter(d, s); else addLitter(s, d); }
  for (const t of fm.trees) addPost(t.x, t.z, TRUNK[KIND[t.kind]] * 0.7);

  /* Nishon ko'rsatkichi */
  const mark = new THREE.Group(), markMat = new THREE.MeshBasicMaterial({ color: 0xffc42e, fog: false });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 4).rotateX(Math.PI), markMat), ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.16, 6, 28).rotateX(Math.PI / 2), markMat);
  mark.add(cone, ring); scene.add(mark);
  const padMark = (x: number, z: number, r: number) => { const o = new THREE.Mesh(new THREE.RingGeometry(r - 0.5, r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -4 })); o.position.set(x, 0.09, z); scene.add(o); };
  padMark(STORAGE.x, STORAGE.z, 6); padMark(MARKET.x, MARKET.z, 6);

  /* ---------- Tugmalar uchun rasmlar: modelning o'zidan olinadi ---------- */
  function thumbs() {
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(180, 150);
    const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1.2, 0.1, 100), out: Record<string, string> = {};
    s.add(new THREE.HemisphereLight(0xffffff, 0xb0b090, 2.4)); const l = new THREE.DirectionalLight(0xffffff, 2.4); l.position.set(6, 9, 5); s.add(l);
    const shot = (o: THREE.Object3D) => { s.add(o); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), d = b.getSize(new THREE.Vector3()).length(); cam.position.set(c.x + d * 1.25, c.y + d * 0.8, c.z + d * 1.1); cam.lookAt(c); r.render(s, cam); s.remove(o); return r.domElement.toDataURL(); };
    for (const id of Object.keys(TOOLS) as ToolId[]) { const o = tractor.tools[id].pivot.clone(true); o.visible = true; o.traverse(k => { if ((k as THREE.InstancedMesh).isInstancedMesh) k.visible = false; }); out[id] = shot(o); }
    out.tree = forest.icon('chinor', shot); out.bale = shot(group(bm)); out.litter = shot(group(litterModel())); r.dispose(); r.forceContextLoss();
    return out;
  }
  const pic = thumbs();
  app.insertAdjacentHTML('beforeend', `
    <div class="hud" id="left"><div class="pill" id="coins">${ICON.coin}<span></span></div><div class="pill" id="eco" aria-label="Tabiat">${ICON.leaf}<div><i></i></div></div><div class="pill" id="load3" hidden></div></div>
    <div class="hud" id="right"><canvas id="map" width="256" height="256" aria-label="Karta"></canvas><button class="round" id="mute" aria-label="Tovush"></button></div>
    <div class="hud" id="hint"><img alt=""><span></span></div>
    <div class="hud" id="stick" role="group" aria-label="Haydash">${padSvg()}</div>
    <button class="hud" id="act"></button>
    <div class="hud" id="tools">${(Object.keys(TOOLS) as ToolId[]).map(id => `<button class="tool" data-t="${id}" aria-label="${TOOLS[id].name}"><img src="${pic[id]}" alt="">${id === 'planter' ? '<small class="seed"></small>' : ''}</button>`).join('')}
      <button class="tool" id="tree" aria-label="Nihol ekish"><img src="${pic.tree}" alt=""><small>${ICON.coin}${RULES.treeCost}</small></button><button class="tool" id="view" aria-label="Kabina yoki tashqi ko'rinish">${ICON.cab}</button></div>
    <div class="hud" id="speed"><b>0</b><span>km/soat</span></div>`);

  /* ---------- Boshqaruv ---------- */
  const keys = new Set<string>(), press = { up: false, down: false, left: false, right: false }, fingers = new Map<number, [number, number]>(), look = { yaw: 0, pitch: 0, id: -1, x: 0, y: 0, idle: 0 };
  addEventListener('keydown', e => { keys.add(e.code); wake(); if (e.repeat) return; const n = Number(e.key); if (n >= 1 && n <= 4) pick((Object.keys(TOOLS) as ToolId[])[n - 1]); if (e.code === 'KeyH') horn(); if (e.code === 'KeyT') plant(); if (e.code === 'KeyC') nextView(); if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); act?.(); } });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); fingers.clear(); readPad(); });
  const pad = $('#stick'), segs = Object.fromEntries((['up', 'down', 'left', 'right', 'mid'] as const).map(n => [n, $(`.seg.${n}`)]));
  /** Barmoq turgan joy: to'rt tomon va ular orasidagi qiyshiq yo'nalishlar */
  function readPad() {
    const on = { up: false, down: false, left: false, right: false };
    for (const [x, y] of fingers.values()) { const d = Math.hypot(x, y); if (d < 0.36) continue; if (y / d < -0.4) on.up = true; if (y / d > 0.4) on.down = true; if (x / d < -0.4) on.left = true; if (x / d > 0.4) on.right = true; }
    if (on.left && on.right) on.left = on.right = false;
    for (const k of ['up', 'down', 'left', 'right'] as const) { if (on[k] && !press[k]) navigator.vibrate?.(8); press[k] = on[k]; segs[k].classList.toggle('on', on[k]); }
  }
  const finger = (e: PointerEvent): [number, number] => { const r = pad.getBoundingClientRect(), m = r.width / 2; return [(e.clientX - r.left - m) / m, (e.clientY - r.top - m) / m]; };
  pad.addEventListener('pointerdown', e => { wake(); e.preventDefault(); const p = finger(e); if (Math.hypot(...p) < 0.34) { segs.mid.classList.add('on'); horn(); setTimeout(() => segs.mid.classList.remove('on'), 180); return; } fingers.set(e.pointerId, p); try { pad.setPointerCapture(e.pointerId); } catch { /* */ } readPad(); });
  pad.addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, finger(e)); readPad(); } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) pad.addEventListener(t, e => { fingers.delete((e as PointerEvent).pointerId); readPad(); });
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { wake(); look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; });
  addEventListener('pointermove', e => { if (e.pointerId !== look.id) return; look.yaw -= (e.clientX - look.x) * 0.006; look.pitch = Math.max(cab ? -0.7 : -0.25, Math.min(0.9, look.pitch + (e.clientY - look.y) * 0.004)); if (cab) look.yaw = Math.max(-2.9, Math.min(2.9, look.yaw)); look.x = e.clientX; look.y = e.clientY; look.idle = 0; });
  for (const t of ['pointerup', 'pointercancel'] as const) addEventListener(t, e => { if (e.pointerId === look.id) look.id = -1; });
  document.addEventListener('contextmenu', e => e.preventDefault());

  function pick(id: ToolId) {
    if (id === fm.tool && id === 'planter') fm.seed = fm.seed === 'beda' ? 'bugdoy' : 'beda';
    else if (id !== fm.tool) { fm.tool = id; tractor.select(id, fm); }
    beep(330, 440); hud();
  }
  document.querySelectorAll<HTMLElement>('[data-t]').forEach(b => b.addEventListener('pointerdown', () => { wake(); pick(b.dataset.t as ToolId); }));
  function plant() {
    // Nihol traktorning yonidagi eng yaqin bo'sh joyga ekiladi
    if (fm.coins < RULES.treeCost) { beep(180, 140); return; }
    for (const d of [4.5, 6.5, 9]) for (const s of [-1, 1]) for (const o of [0, 4, -4]) {
      const x = fm.x + Math.cos(fm.a) * d * s + Math.sin(fm.a) * o, z = fm.z - Math.sin(fm.a) * d * s + Math.cos(fm.a) * o;
      if (!free(x, z, 1.6) || fm.trees.some(t => Math.hypot(t.x - x, t.z - z) < 4)) continue;
      fm.coins -= RULES.treeCost; fm.trees.push({ x, z, g: 0, kind: fm.trees.length % 3 }); fm.done.tree = 1; addPost(x, z, TRUNK[KIND[fm.trees[fm.trees.length - 1].kind]] * 0.7); showTrees(); pop(x, 2, z, ICON.leaf); beep(520, 660, 830); hud(); return;
    }
    beep(180, 140);
  }
  $('#tree').addEventListener('pointerdown', () => { wake(); plant(); });
  function horn() { beep(311, 311); setTimeout(() => beep(311, 311, 311), 190); }
  let cab = false;
  function nextView() { cab = !cab; look.yaw = look.pitch = 0; tractor.man.visible = !cab; glass.opacity = cab ? 0.1 : 0.42; $('#view').innerHTML = cab ? ICON.view : ICON.cab; camera.near = cab ? 0.08 : 0.5; resize(); beep(440, 550); }
  $('#view').addEventListener('pointerdown', () => { wake(); nextView(); });
  const setMute = () => { $('#mute').innerHTML = mute ? ICON.mute : ICON.sound; }; setMute();
  $('#mute').onclick = () => { mute = !mute; setMute(); save(); };

  /* ---------- Belgilar ---------- */
  const proj = new THREE.Vector3();
  function pop(x: number, y: number, z: number, html: string) {
    proj.set(x, groundY(x, z) + y, z).project(camera); if (proj.z > 1) return;
    const e = document.createElement('div'); e.className = 'pop'; e.innerHTML = html; e.style.left = `${(proj.x + 1) / 2 * innerWidth - 20}px`; e.style.top = `${(1 - proj.y) / 2 * innerHeight}px`; app.append(e); setTimeout(() => e.remove(), 1100);
  }
  let act: (() => void) | null = null, task: Task | null = null;
  function hud() {
    $('#coins span').textContent = `${fm.coins}`; $('#speed b').textContent = `${Math.round(car.speed * 3.6)}`;
    const n = nature(fm); Object.assign($('#eco i').style, { width: `${n * 100}%`, background: n > 0.6 ? '#7ddb4f' : n > 0.35 ? '#ffc42e' : '#ff5a3c' });
    const load = $('#load3'); load.hidden = fm.tool !== 'cart'; load.style.display = load.hidden ? 'none' : ''; load.innerHTML = Array.from({ length: RULES.cartLoad }, (_, i) => `<span class="${fm.cart[i] ?? ''}"></span>`).join('');
    document.querySelectorAll<HTMLElement>('[data-t]').forEach(b => { b.classList.toggle('on', b.dataset.t === fm.tool); b.classList.toggle('next', !!task?.tool && task.tool !== fm.tool && b.dataset.t === task.tool); });
    $('.seed').className = `seed ${fm.seed}`;
    $('#tree').classList.toggle('poor', fm.coins < RULES.treeCost); $('#tree').classList.toggle('next', !fm.done.tree && fm.coins >= 45);
    // Joyga qarab bitta katta tugma chiqadi: yer sotib olish yoki sotish
    const k = fieldAt(fm.x, fm.z, 5), b = $('#act');
    act = null; let html = '', poor = false;
    if (k >= 0 && !fm.fields[k].own) {
      const price = FIELDS[k].price; poor = fm.coins < price; html = `${ICON.coin}${price}`; b.setAttribute('aria-label', 'Yerni sotib olish');
      act = () => { if (fm.coins < price) return beep(180, 140); fm.coins -= price; fm.fields[k].own = true; views[k].ground(fm); pop(fm.x, 3, fm.z, ICON.leaf); beep(440, 554, 659, 880); hud(); save(); };
    } else if (Math.hypot(fm.x - STORAGE.x, fm.z - STORAGE.z) < STORAGE.r + 4 && fm.store.length && !fm.cart.length) {
      const sum = worth(fm.store); html = `${ICON.coin}+${sum}`; b.setAttribute('aria-label', 'Presslarni sotish');
      act = () => { fm.coins += sum; fm.store = []; showBales(); pop(SX, 4, SZ, `+${sum}`); beep(660, 880, 1100); hud(); save(); };
    }
    if (b.innerHTML !== html) b.innerHTML = html;
    b.className = `hud${html ? ' show' : ''}${poor ? ' poor' : ''}`;
    // Maslahat: rasm va ikki so'z
    const h = $('#hint'), t = task;
    let img = '', text = '';
    if (t?.kind === 'work') { img = pic[t.tool!]; text = TOOLS[t.tool!].hint; } else if (t?.kind === 'bale') { img = pic.cart; text = TOOLS.cart.hint; } else if (t?.kind === 'store') { img = pic.bale; text = "G'aramxonaga olib boring"; } else if (t?.kind === 'litter') { img = pic.litter; text = 'Axlatni tering'; } else { img = pic.tree; text = 'Nihol eking'; }
    if (h.dataset.k !== text) { h.dataset.k = text; $<HTMLImageElement>('#hint img').src = img; $('#hint span').textContent = text; }
  }
  const SX = STORAGE.x, SZ = STORAGE.z;
  $('#act').addEventListener('pointerdown', () => { wake(); act?.(); });

  /* ---------- Karta ---------- */
  const mc = $<HTMLCanvasElement>('#map').getContext('2d')!, MAP = 105; // markazdan har tomonga metr
  function minimap() {
    const s = 128 / MAP, P = (x: number, z: number): [number, number] => [128 + (x - fm.x) * s, 128 + (z - fm.z) * s];
    mc.fillStyle = '#86b84f'; mc.fillRect(0, 0, 256, 256);
    mc.fillStyle = '#3f7f39'; for (const t of world.spots) if (t.t !== 'buta' && Math.abs(t.x - fm.x) < MAP + 4 && Math.abs(t.z - fm.z) < MAP + 4) { const [x, y] = P(t.x, t.z); mc.beginPath(); mc.arc(x, y, t.t === 'chinor' ? 4.4 : 2.8, 0, 7); mc.fill(); }
    // Tog'lar vodiyni o'rab turadi
    mc.beginPath(); mc.rect(0, 0, 256, 256); { const [cx, cy] = P(0, 0); mc.moveTo(cx + VALLEY * s, cy); mc.arc(cx, cy, VALLEY * s, 0, Math.PI * 2, true); } mc.fillStyle = '#8f867a'; mc.fill('evenodd');
    mc.strokeStyle = '#46a5d0'; mc.lineWidth = 20 * s; mc.beginPath(); for (let z = fm.z - 120; z <= fm.z + 120; z += 12) mc.lineTo(...P(riverX(z), z)); mc.stroke();
    FIELDS.forEach((d, k) => { const f = fm.fields[k], [x, y] = P(d.x, d.z); mc.fillStyle = !f.own ? '#a8b068' : f.s[0] === 1 ? '#74482a' : f.s.some(v => v === 2) ? (f.c[f.s.indexOf(2)] === 'beda' ? '#4f9b3a' : '#e9c04a') : '#c9a35a'; mc.fillRect(x, y, d.w * s, d.h * s); mc.strokeStyle = '#fff'; mc.lineWidth = f.own ? 4 : 1.5; mc.strokeRect(x, y, d.w * s, d.h * s); });
    mc.strokeStyle = '#565b61'; mc.lineWidth = 9 * s; mc.beginPath(); mc.moveTo(...P(-VALLEY, 0)); mc.lineTo(...P(VALLEY, 0)); mc.moveTo(...P(0, -VALLEY)); mc.lineTo(...P(0, VALLEY)); mc.stroke();
    const dot = (x: number, z: number, c: string, r: number) => { mc.fillStyle = c; mc.beginPath(); mc.arc(...P(x, z), r, 0, 7); mc.fill(); };
    const edge = (x: number, z: number): [number, number] => { const m = Math.max(1, Math.abs(x - fm.x) / (MAP * 0.88), Math.abs(z - fm.z) / (MAP * 0.88)); return [fm.x + (x - fm.x) / m, fm.z + (z - fm.z) / m]; };
    dot(...edge(SX, SZ), '#3c86ae', 13); dot(...edge(MARKET.x, MARKET.z), '#ffc933', 13);
    for (const t of fm.trees) dot(t.x, t.z, '#2f7a37', 5); for (const l of fm.litter) dot(l.x, l.z, '#2b2b33', 6); for (const b of fm.bales) dot(b.x, b.z, '#fff0b0', 5);
    if (task) { mc.strokeStyle = '#ffc42e'; mc.lineWidth = 6; mc.beginPath(); mc.arc(...P(...edge(task.x, task.z)), 13 + Math.sin(clock * 6) * 3, 0, 7); mc.stroke(); }
    mc.save(); mc.translate(128, 128); mc.rotate(Math.PI - fm.a); mc.fillStyle = '#e23d2c'; mc.strokeStyle = '#fff'; mc.lineWidth = 5; mc.beginPath(); mc.moveTo(0, -17); mc.lineTo(12, 13); mc.lineTo(0, 6); mc.lineTo(-12, 13); mc.closePath(); mc.stroke(); mc.fill(); mc.restore();
  }

  /* ---------- Asosiy tsikl ---------- */
  let clock = 0, slow = 0, view = 0, working = 0, down = false, camYaw = fm.a, eco = nature(fm), hitAtTime = 0, shake = 0, zoom = 14, dusty = 0, smoky = 0, litterIn = RULES.litterEvery;
  const DUSTY = [new THREE.Color(0xb08a5c), new THREE.Color(0xc9c79a), new THREE.Color(0x4a4a4e)], pipe = new THREE.Vector3(), eye = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ea = new THREE.Euler();
  const camAt = new THREE.Vector3(), HAZE = [new THREE.Color(0xcfc3a0), new THREE.Color(0xc4e4f4)], TOP = [new THREE.Color(0xa7a58c), new THREE.Color(0x3f9be0)];
  function update(dt: number) {
    clock += dt;
    const K = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
    const gas = (K('KeyW', 'ArrowUp') || press.up ? 1 : 0) - (K('KeyS', 'ArrowDown') || press.down ? 1 : 0), turn = (K('KeyD', 'ArrowRight') || press.right ? 1 : 0) - (K('KeyA', 'ArrowLeft') || press.left ? 1 : 0);
    car.step(fm, env, tractor.rig(fm), gas, turn, dt, working > 0);
    if (car.bang > 0.8 && clock - hitAtTime > 0.25) { hitAtTime = clock; thud(car.bang); shake = Math.min(0.4, car.bang * 0.05); }
    working = Math.max(0, working - dt);
    // Vosita o'z dalasida ish topsa, yerga tushadi
    { const [x, z] = tractor.toolPos(fm), k = fieldAt(x, z, 1); down = false; if (k >= 0 && fm.fields[k].own && fm.tool !== 'cart') { const f = fm.fields[k], d = FIELDS[k], c = Math.max(0, Math.min(f.cols - 1, Math.floor((x - d.x) / CELL))), w = Math.max(0, Math.min(f.rows - 1, Math.floor((z - d.z) / CELL))); down = working > 0 || canWork(f, w * f.cols + c, fm.tool); } }
    if (Math.abs(car.v) > 0.4 && fm.tool !== 'cart') {
      const [x, z] = tractor.toolPos(fm), r = work(fm, x, z, car.trail, TOOLS[fm.tool].half);
      if (r.cells) { working = 0.5; views[r.field].ground(fm); views[r.field].crops(fm); }
      if (r.bale) { beep(260, 340); pop(r.bale.x, 2, r.bale.z, `<img src="${pic.bale}" width="54" alt="">`); }
    }
    // Presslar: itarilsa dumalaydi
    if (fm.bales.length) {
      const S = Math.sin(fm.a), C = Math.cos(fm.a), vx = S * car.v + C * car.u, vz = C * car.v - S * car.u, near = fm.bales.filter(b => b.y === undefined || Math.hypot(b.x - fm.x, b.z - fm.z) < 9 || Math.abs(b.vx ?? 0) + Math.abs(b.vz ?? 0) > 0.01 || (b.vy ?? 0) !== 0 || b.y > groundY(b.x, b.z) + 0.05);
      const push = [0.2, 1.7, 3].map(o => ({ x: fm.x + S * o, z: fm.z + C * o, r: 1.1, vx, vz })); let moved = false;
      for (const b of near) moved = stepBale(b, env, dt, push) || moved;
      if (moved || near.length) showBales();
    }
    // Tuproqdan chang, quvurdan tutun
    const sp = Math.abs(car.v); if (sp > 1.5 && car.surface !== 'road') { if ((dusty -= dt * sp) < 0) { dusty = 1.1; const [x, z] = working > 0 ? tractor.toolPos(fm) : [fm.x, fm.z]; dust.puff(x + (Math.random() - 0.5) * (working > 0 ? 5 : 2), groundY(x, z) + 0.3, z, car.surface === 'grass' ? DUSTY[1] : DUSTY[0], 1.1, 0.7, 1.6, car.surface === 'grass' ? 0.12 : 0.3); } }
    if ((smoky -= dt * (0.6 + Math.abs(car.gas) * 3 + car.spin * 3)) < 0) { smoky = 0.22; pipe.set(-0.86, 3.15, 1.12).applyMatrix4(tractor.root.matrixWorld); dust.puff(pipe.x, pipe.y, pipe.z, DUSTY[2], 0.22, 1.5, 0.9, 0.08 + Math.abs(car.gas) * 0.16 * Math.max(0.3, 1 - sp / 14)); }
    dust.step(dt);
    if (fm.tool === 'cart') {
      const [x, z] = tractor.toolPos(fm);
      if (fm.cart.length < RULES.cartLoad) { const i = fm.bales.findIndex(b => Math.min(Math.hypot(b.x - x, b.z - z), Math.hypot(b.x - fm.x, b.z - fm.z)) < RULES.pickRadius); if (i >= 0) { fm.cart.push(fm.bales.splice(i, 1)[0].c); showBales(); beep(300, 380); hud(); } }
      if (fm.cart.length && Math.hypot(fm.x - SX, fm.z - SZ) < STORAGE.r) { while (fm.cart.length && fm.store.length < RULES.storage) fm.store.push(fm.cart.pop()!); showBales(); beep(420, 520, 620); hud(); }
      if (fm.cart.length && Math.hypot(fm.x - MARKET.x, fm.z - MARKET.z) < MARKET.r) { const sum = Math.round(worth(fm.cart) * RULES.marketBonus); fm.coins += sum; fm.cart = []; showBales(); pop(fm.x, 4, fm.z, `+${sum}`); beep(660, 880, 1100); hud(); }
    }
    const li = fm.litter.findIndex(l => Math.hypot(l.x - fm.x, l.z - fm.z) < RULES.litterRadius);
    if (li >= 0) { const l = fm.litter.splice(li, 1)[0]; fm.cleaned++; fm.coins += RULES.litterCoins; showLitter(); pop(l.x, 2, l.z, `+${RULES.litterCoins}`); beep(500, 700); }
    // Shamol yo'l bo'yiga vaqti-vaqti bilan axlat olib keladi
    if ((litterIn -= dt) < 0) { litterIn = RULES.litterEvery * (0.7 + Math.random() * 0.6); const d = (Math.random() - 0.5) * 210, e = Math.random() < 0.5 ? 7 : -7; if (Math.abs(d) > 14 && !hitAt(d, e, 1.5) && Math.abs(d - 150) > 18) { if (Math.random() < 0.5) addLitter(d, e); else addLitter(e, d); } }
    if ((view += dt) > 0.6) { if (grow(fm, view)) beep(620, 820); view = 0; views.forEach(v => v.crops(fm)); showTrees(); }
    if ((slow += dt) > 0.25) { slow = 0; task = nextTask(fm, STORAGE); hud(); minimap(); mapTex.needsUpdate = true; }
    world.flow(dt);
  }
  function present(dt: number) {
    tractor.pose(fm, dt, down); blow(clock, cab);
    eco += (nature(fm) - eco) * Math.min(1, dt * 0.8);
    // Tabiat tozalangan sari osmon ochiladi, tog'lar ko'rinadi
    const f = scene.fog as THREE.Fog, sm = sky.material as THREE.ShaderMaterial;
    f.color.copy(HAZE[0]).lerp(HAZE[1], eco); f.near = 90 + eco * 190; f.far = 720 + eco * 800; sm.uniforms.low.value.copy(f.color); sm.uniforms.top.value.copy(TOP[0]).lerp(TOP[1], eco);
    sun.intensity = 1.9 + eco * 0.9;
    look.idle += dt; if (look.id < 0 && look.idle > 1.6 && Math.abs(car.v) > 1 && !cab) { look.yaw *= 1 - Math.min(1, dt * 2); look.pitch *= 1 - Math.min(1, dt * 2); }
    shake *= Math.exp(-dt * 7);
    let d = fm.a - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); camYaw += d * Math.min(1, dt * 2.6);
    const tall = camera.aspect < 0.8, dist = (tall ? 18 : 14) + Math.abs(car.v) * 0.15, a = camYaw + look.yaw + (tall ? 0.14 : 0.3), el = (tall ? 0.52 : 0.42) + look.pitch;
    // Orqada bino bo'lsa, kamera yaqinlashadi
    let clearTo = dist; for (let k = 5; k <= dist; k += 0.7) if (indoors(fm.x - Math.sin(a) * Math.cos(el) * k, fm.z - Math.cos(a) * Math.cos(el) * k, 1.6)) { clearTo = Math.max(5, k - 1); break; }
    zoom += (clearTo - zoom) * Math.min(1, dt * (clearTo < zoom ? 9 : 2));
    const cx = fm.x - Math.sin(a) * Math.cos(el) * zoom, cz = fm.z - Math.cos(a) * Math.cos(el) * zoom, gy = groundY(fm.x, fm.z);
    camAt.set(cx, Math.max(gy + Math.sin(el) * zoom + 1.5 + (dist - zoom) * 0.95, groundY(cx, cz) + 2), cz);
    if (cab) {
      // Haydovchi ko'zi: kabina bilan birga tebranadi, burilishda ozgina burilish tomonga qaraydi
      camera.position.copy(eye.set(Math.sin(look.yaw) * 0.2, 2.56 + Math.min(0.1, Math.abs(look.yaw) * 0.04) + Math.sin(clock * 47) * 0.0015 * (0.4 + car.rpm), -0.06).applyMatrix4(tractor.root.matrixWorld));
      camera.quaternion.copy(tractor.root.quaternion).multiply(qa.setFromEuler(ea.set(0, Math.PI + look.yaw - car.steer * 0.3 * (1 - Math.min(1, Math.abs(look.yaw))), 0))).multiply(qb.setFromEuler(ea.set((tall ? -0.3 : -0.09) - look.pitch, 0, 0)));
    } else { camera.position.copy(camAt); camera.lookAt(fm.x + Math.sin(a) * 4, gy + 1.8, fm.z + Math.cos(a) * 4); }
    if (shake > 0.005) { camera.position.x += Math.sin(clock * 71) * shake * 0.4; camera.position.y += Math.sin(clock * 93) * shake * 0.4; }
    forest.light.value.setScalar(0.82 + eco * 0.3); forest.update(camera.position); grass.update(fm.x + Math.sin(a) * 16, fm.z + Math.cos(a) * 16);
    sky.position.copy(camera.position); puff.rotation.y += dt * 0.002;
    sun.position.set(fm.x + 70, 95, fm.z + 42); sun.target.position.set(fm.x + Math.sin(a) * 14, 0, fm.z + Math.cos(a) * 14);
    mark.visible = !!task; if (task) { const y = groundY(task.x, task.z); mark.position.set(task.x, y, task.z); cone.position.y = 5.2 + Math.sin(clock * 4) * 0.5; cone.rotation.y = clock * 2; ring.position.y = 0.4; ring.scale.setScalar(1 + Math.sin(clock * 4) * 0.12); }
    views.forEach((v, k) => { if (v.sign.visible) v.sign.position.y = fm.coins >= FIELDS[k].price ? Math.abs(Math.sin(clock * 3)) * 0.25 : 0; });
    if (engine && ac) { const f = 34 + car.rpm * 62; engine.o.forEach((o, i) => o.frequency.setTargetAtTime(f * [1, 0.5, 1.51][i], ac!.currentTime, 0.05)); engine.f.frequency.setTargetAtTime((cab ? 130 : 180) + car.rpm * 260 + Math.abs(car.gas) * 90, ac.currentTime, 0.08); engine.g.gain.setTargetAtTime(mute || document.hidden ? 0 : 0.02 + car.rpm * 0.018 + Math.abs(car.gas) * 0.008, ac.currentTime, 0.08); }
    renderer.render(scene, camera);
  }
  let ratio = Math.min(devicePixelRatio || 1, 2);
  function resize() { const w = app.clientWidth, h = app.clientHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = cab ? (w < h ? 84 : 70) : w < h ? 66 : 54; dust.mat.uniforms.h.value = h * ratio / (2 * Math.tan(camera.fov * Math.PI / 360)); camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(app); resize();

  if (hitAt(fm.x, fm.z, 1.6) || !allowedAt(fm.x, fm.z)) { fm.x = 1.8; fm.z = -9; }
  const mapTex = new THREE.CanvasTexture($<HTMLCanvasElement>('#map')); mapTex.colorSpace = THREE.SRGBColorSpace; mapTex.repeat.set(1, 0.62); mapTex.offset.set(0, 0.19); tractor.screen.material = new THREE.MeshBasicMaterial({ map: mapTex });
  tractor.select(fm.tool, fm); car.place(fm, env); views.forEach(v => { v.ground(fm); v.crops(fm); }); showLitter(); showTrees(); showBales(); task = nextTask(fm, STORAGE); hud(); minimap(); present(0.016);
  const load = $('#load'); load.style.opacity = '0'; setTimeout(() => load.remove(), 500);
  let last = 0, sum = 0, frames = 0, saved = 0;
  const test = location.hash === '#test';
  function loop(t: number) {
    requestAnimationFrame(loop);
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016, real = last ? (t - last) / 1000 : 0.016; last = t;
    update(dt); present(dt);
    // Telefon qiynalsa, sifat o'zi pasayadi
    sum += real; frames++; if (sum > 3) { const fps = frames / sum; sum = frames = 0; if (fps < 34 && forest.reach === 1) { forest.reach = 0.6; grass.thin(); } else if (fps < 32 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); resize(); } else if (fps < 24 && renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; sun.castShadow = false; } }
    if ((saved += dt) > 4) { saved = 0; save(); }
  }
  if (test) Object.assign(window, { G: { get fm() { return fm; }, tractor, car, env, keys, press, look, update, present, hud, renderer, views, plant, pick, nextView, spots: world.spots, act: () => act?.(), showAll: () => { views.forEach(v => { v.ground(fm); v.crops(fm); }); showBales(); showTrees(); showLitter(); } } });
  else requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); last = 0; } });
}
start().catch(e => { console.error(e); $('#load').innerHTML = "<b>Ochilmadi</b><span>Sahifani yangilab ko'ring</span>"; });
