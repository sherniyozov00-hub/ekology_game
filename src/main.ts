import '@fontsource/rubik/latin-700.css';
import './style.css';
import * as THREE from 'three';
import { FIELDS, MARKET, RULES, STORAGE, TOOLS, VALLEY, riverX, type ToolId } from './config';
import { fieldAt, grow, nature, newFarm, nextTask, work, worth, type Farm, type Task } from './farm';
import { group, loadModels, model } from './models';
import { buildWorld, groundY, onRoad, blocks } from './world';
import { FieldView, Person, Tractor, baleModel, baleSet, cropGeo, cropMat, fillBales, litterModel, storeSlot } from './actors';

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const svg = (d: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
const ICON = {
  coin: svg('<circle cx="24" cy="24" r="21" fill="#d9920f"/><circle cx="24" cy="22.5" r="19.5" fill="#ffc933"/><circle cx="24" cy="22.5" r="13" fill="none" stroke="#e0a012" stroke-width="3"/><path d="M24 15q7 5 0 15-7-10 0-15Z" fill="#c9830a"/>'),
  leaf: svg('<path d="M7 41Q3 9 42 6q3 37-27 34" fill="#6cc04a"/><path d="M42 6q3 37-27 34Z" fill="#4fa53c"/><path d="M6 44Q16 26 33 16" stroke="#e4f7cf" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  heart: svg('<path d="M24 42C8 30 4 23 4 15a10 10 0 0 1 20-4 10 10 0 0 1 20 4c0 8-4 15-20 27Z" fill="#ff4f6d"/>'),
  horn: svg('<path d="M6 19h9L36 8v32L15 29H6Z" fill="#ff8a1f"/><path d="M6 19h9v10H6Z" fill="#c65f06"/><path d="M41 17q4 7 0 14" stroke="#ff8a1f" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M12 30l3 11h6l-3-10" fill="#c65f06"/>'),
  sound: svg('<path d="M6 18h9L26 8v32L15 30H6Z" fill="currentColor"/><path d="M33 17q5 7 0 14M39 11q9 13 0 26" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  mute: svg('<path d="M6 18h9L26 8v32L15 30H6Z" fill="currentColor"/><path d="M33 18 44 30M44 18 33 30" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>'),
};

/* ---------- Saqlash ---------- */
const KEY = 'toza-ferma-3d-1';
let fm: Farm = newFarm(), mute = false;
try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d?.fm?.fields?.length === FIELDS.length) { fm = d.fm; mute = d.mute; } } catch { /* saqlangan o'yin yo'q */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ fm, mute })); } catch { /* xotira yopiq */ } };

/* ---------- Tovush ---------- */
let ac: AudioContext | null = null, engine: { o: OscillatorNode; f: BiquadFilterNode; g: GainNode } | null = null;
function wake() {
  try {
    ac ??= new AudioContext(); void ac.resume();
    if (!engine) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 180; g.gain.value = 0; o.connect(f).connect(g).connect(ac.destination); o.start(); engine = { o, f, g }; }
  } catch { /* tovushsiz */ }
}
function beep(...n: number[]) {
  if (mute || !ac) return;
  n.forEach((f, i) => { const o = ac!.createOscillator(), g = ac!.createGain(), t = ac!.currentTime + i * 0.08; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g).connect(ac!.destination); o.start(t); o.stop(t + 0.19); });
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
  const people = Array.from({ length: RULES.people }, (_, i) => new Person(scene, i));

  /* Axlat va nihollar */
  const trash = litterModel()[0], piles = new THREE.InstancedMesh(trash.geo, trash.mat, RULES.litterMax + 4); piles.castShadow = true; piles.frustumCulled = false; scene.add(piles);
  const treeParts = ['broadleaf_tree_large', 'broadleaf_tree', 'pine_tree'].map(n => model(n).map(p => { const o = new THREE.InstancedMesh(p.geo, p.mat, 200); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o; }));
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const showLitter = () => { piles.count = fm.litter.length; fm.litter.forEach((l, i) => piles.setMatrixAt(i, m4.compose(v3.set(l.x, groundY(l.x, l.z), l.z), q4.setFromAxisAngle(up, l.rot), s3.setScalar(1.15)))); piles.instanceMatrix.needsUpdate = true; };
  const showTrees = () => treeParts.forEach((set, kind) => { const list = fm.trees.filter(t => t.kind === kind).slice(0, 200); for (const o of set) { o.count = list.length; list.forEach((t, i) => o.setMatrixAt(i, m4.compose(v3.set(t.x, groundY(t.x, t.z), t.z), q4.setFromAxisAngle(up, t.x), s3.setScalar(0.18 + t.g * 0.75)))); o.instanceMatrix.needsUpdate = true; } });
  const showBales = () => { fillBales(loose, fm.bales.map(b => b.c), i => [fm.bales[i].x, 0.76, fm.bales[i].z, fm.bales[i].rot]); fillBales(stack, fm.store, storeSlot); tractor.showLoad(fm.cart); };
  const free = (x: number, z: number, m: number) => !onRoad(x, z, m) && fieldAt(x, z, 2) < 0 && !blocks.some(b => Math.hypot(b.x - x, b.z - z) < b.r + 1.5) && groundY(x, z) > -0.8 && Math.hypot(x, z) < VALLEY;
  function addLitter(x: number, z: number) { if (fm.litter.length < RULES.litterMax && !fm.litter.some(l => Math.hypot(l.x - x, l.z - z) < 4)) { fm.litter.push({ x, z, rot: x * 3 }); showLitter(); } }
  if (!fm.litter.length && !fm.cleaned) for (let i = 0; i < RULES.litterStart; i++) { const s = i % 2 ? 7 : -7, d = -100 + i * 25; if (Math.abs(d) < 14) continue; if (i % 3) addLitter(d, s); else addLitter(s, d); }
  for (const t of fm.trees) if (t.g > 0.6) blocks.push({ x: t.x, z: t.z, r: 0.5 });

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
    out.tree = shot(group(model('broadleaf_tree_large'))); out.bale = shot(group(bm)); out.litter = shot(group(litterModel())); r.dispose(); r.forceContextLoss();
    return out;
  }
  const pic = thumbs();
  app.insertAdjacentHTML('beforeend', `
    <div class="hud" id="left"><div class="pill" id="coins">${ICON.coin}<span></span></div><div class="pill" id="eco" aria-label="Tabiat">${ICON.leaf}<div><i></i></div></div><div class="pill" id="load3" hidden></div></div>
    <div class="hud" id="right"><canvas id="map" width="256" height="256" aria-label="Karta"></canvas><button class="round" id="mute" aria-label="Tovush"></button></div>
    <div class="hud" id="hint"><img alt=""><span></span></div>
    <div class="hud" id="stick"><i></i></div>
    <button class="hud" id="act"></button>
    <div class="hud" id="tools">${(Object.keys(TOOLS) as ToolId[]).map(id => `<button class="tool" data-t="${id}" aria-label="${TOOLS[id].name}"><img src="${pic[id]}" alt="">${id === 'planter' ? '<small class="seed"></small>' : ''}</button>`).join('')}
      <button class="tool" id="tree" aria-label="Nihol ekish"><img src="${pic.tree}" alt=""><small>${ICON.coin}${RULES.treeCost}</small></button><button class="tool" id="horn" aria-label="Signal">${ICON.horn}</button></div>`);

  /* ---------- Boshqaruv ---------- */
  const keys = new Set<string>(), stick = { x: 0, y: 0, id: -1 }, look = { yaw: 0, pitch: 0, id: -1, x: 0, y: 0, idle: 0 };
  addEventListener('keydown', e => { keys.add(e.code); wake(); if (e.repeat) return; const n = Number(e.key); if (n >= 1 && n <= 4) pick((Object.keys(TOOLS) as ToolId[])[n - 1]); if (e.code === 'KeyH') horn(); if (e.code === 'KeyT') plant(); if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); act?.(); } });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); stick.x = stick.y = 0; });
  const pad = $('#stick'), knob = $('#stick i');
  const moveStick = (e: PointerEvent) => { const r = pad.getBoundingClientRect(), m = r.width / 2; let x = (e.clientX - r.left - m) / (m * 0.8), y = (e.clientY - r.top - m) / (m * 0.8); const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } stick.x = x; stick.y = y; knob.style.transform = `translate(${x * m * 0.6}px,${y * m * 0.6}px)`; };
  pad.addEventListener('pointerdown', e => { wake(); stick.id = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch { /* */ } moveStick(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === stick.id) moveStick(e); });
  for (const t of ['pointerup', 'pointercancel'] as const) pad.addEventListener(t, () => { stick.id = -1; stick.x = stick.y = 0; knob.style.transform = ''; });
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { wake(); look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; });
  addEventListener('pointermove', e => { if (e.pointerId !== look.id) return; look.yaw -= (e.clientX - look.x) * 0.006; look.pitch = Math.max(-0.25, Math.min(0.9, look.pitch + (e.clientY - look.y) * 0.004)); look.x = e.clientX; look.y = e.clientY; look.idle = 0; });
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
      fm.coins -= RULES.treeCost; fm.trees.push({ x, z, g: 0, kind: fm.trees.length % 3 }); fm.done.tree = 1; showTrees(); pop(x, 2, z, ICON.leaf); beep(520, 660, 830); hud(); return;
    }
    beep(180, 140);
  }
  $('#tree').addEventListener('pointerdown', () => { wake(); plant(); });
  function horn() {
    beep(392, 392, 330);
    const p = people.filter(o => !o.good).map(o => ({ o, d: Math.hypot(o.x - fm.x, o.z - fm.z) })).sort((a, b) => a.d - b.d)[0];
    if (!p || p.d > RULES.hornRadius) return;
    p.o.reform(); fm.helped++; fm.done.horn = 1; pop(p.o.x, 3, p.o.z, ICON.heart); beep(523, 659, 784);
    setTimeout(() => { if (people.length < 7) people.push(new Person(scene, people.length)); }, 45000);
  }
  $('#horn').addEventListener('pointerdown', () => { wake(); horn(); });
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
    $('#coins span').textContent = `${fm.coins}`;
    const n = nature(fm); Object.assign($('#eco i').style, { width: `${n * 100}%`, background: n > 0.6 ? '#7ddb4f' : n > 0.35 ? '#ffc42e' : '#ff5a3c' });
    const load = $('#load3'); load.hidden = fm.tool !== 'cart'; load.style.display = load.hidden ? 'none' : ''; load.innerHTML = Array.from({ length: RULES.cartLoad }, (_, i) => `<span class="${fm.cart[i] ?? ''}"></span>`).join('');
    document.querySelectorAll<HTMLElement>('[data-t]').forEach(b => { b.classList.toggle('on', b.dataset.t === fm.tool); b.classList.toggle('next', !!task?.tool && task.tool !== fm.tool && b.dataset.t === task.tool); });
    $('.seed').className = `seed ${fm.seed}`;
    $('#tree').classList.toggle('poor', fm.coins < RULES.treeCost); $('#tree').classList.toggle('next', !fm.done.tree && fm.coins >= 45);
    $('#horn').classList.toggle('next', people.some(p => !p.good && Math.hypot(p.x - fm.x, p.z - fm.z) < RULES.hornRadius));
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
    mc.fillStyle = '#7fb04a'; mc.fillRect(0, 0, 256, 256);
    // Tog'lar vodiyni o'rab turadi
    mc.beginPath(); mc.rect(0, 0, 256, 256); { const [cx, cy] = P(0, 0); mc.moveTo(cx + VALLEY * s, cy); mc.arc(cx, cy, VALLEY * s, 0, Math.PI * 2, true); } mc.fillStyle = '#8f867a'; mc.fill('evenodd');
    mc.strokeStyle = '#46a5d0'; mc.lineWidth = 20 * s; mc.beginPath(); for (let z = fm.z - 120; z <= fm.z + 120; z += 12) mc.lineTo(...P(riverX(z), z)); mc.stroke();
    FIELDS.forEach((d, k) => { const f = fm.fields[k], [x, y] = P(d.x, d.z); mc.fillStyle = !f.own ? '#a8b068' : f.s[0] === 1 ? '#74482a' : f.s.some(v => v === 2) ? (f.c[f.s.indexOf(2)] === 'beda' ? '#4f9b3a' : '#e9c04a') : '#c9a35a'; mc.fillRect(x, y, d.w * s, d.h * s); mc.strokeStyle = '#fff'; mc.lineWidth = f.own ? 4 : 1.5; mc.strokeRect(x, y, d.w * s, d.h * s); });
    mc.strokeStyle = '#565b61'; mc.lineWidth = 9 * s; mc.beginPath(); mc.moveTo(...P(-VALLEY, 0)); mc.lineTo(...P(VALLEY, 0)); mc.moveTo(...P(0, -VALLEY)); mc.lineTo(...P(0, VALLEY)); mc.stroke();
    const dot = (x: number, z: number, c: string, r: number) => { mc.fillStyle = c; mc.beginPath(); mc.arc(...P(x, z), r, 0, 7); mc.fill(); };
    const edge = (x: number, z: number): [number, number] => { const m = Math.max(1, Math.abs(x - fm.x) / (MAP * 0.88), Math.abs(z - fm.z) / (MAP * 0.88)); return [fm.x + (x - fm.x) / m, fm.z + (z - fm.z) / m]; };
    dot(...edge(SX, SZ), '#3c86ae', 13); dot(...edge(MARKET.x, MARKET.z), '#ffc933', 13);
    for (const t of fm.trees) dot(t.x, t.z, '#2f7a37', 5); for (const l of fm.litter) dot(l.x, l.z, '#2b2b33', 6); for (const b of fm.bales) dot(b.x, b.z, '#fff0b0', 5);
    for (const p of people) dot(p.x, p.z, p.good ? '#46d04a' : '#e8402f', 7);
    if (task) { mc.strokeStyle = '#ffc42e'; mc.lineWidth = 6; mc.beginPath(); mc.arc(...P(...edge(task.x, task.z)), 13 + Math.sin(clock * 6) * 3, 0, 7); mc.stroke(); }
    mc.save(); mc.translate(128, 128); mc.rotate(Math.PI - fm.a); mc.fillStyle = '#e23d2c'; mc.strokeStyle = '#fff'; mc.lineWidth = 5; mc.beginPath(); mc.moveTo(0, -17); mc.lineTo(12, 13); mc.lineTo(0, 6); mc.lineTo(-12, 13); mc.closePath(); mc.stroke(); mc.fill(); mc.restore();
  }

  /* ---------- Asosiy tsikl ---------- */
  let clock = 0, slow = 0, view = 0, working = 0, camYaw = fm.a, eco = nature(fm);
  const camAt = new THREE.Vector3(), HAZE = [new THREE.Color(0xcfc3a0), new THREE.Color(0xc4e4f4)], TOP = [new THREE.Color(0xa7a58c), new THREE.Color(0x3f9be0)];
  function update(dt: number) {
    clock += dt;
    const K = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
    let gas = K('KeyW', 'ArrowUp') - K('KeyS', 'ArrowDown'), turn = K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft');
    if (stick.id >= 0) { const d = Math.hypot(stick.x, stick.y); if (d > 0.15) { gas = stick.y > 0.55 ? -d : Math.max(0.45, d) ; turn = stick.x * (Math.abs(stick.x) > 0.12 ? 1 : 0); if (gas < 0) turn = stick.x; } }
    tractor.drive(fm, gas, turn, dt, working > 0);
    working = Math.max(0, working - dt);
    if (Math.abs(tractor.v) > 0.4 && fm.tool !== 'cart') {
      const [x, z] = tractor.toolPos(fm), r = work(fm, x, z, tractor.trail, TOOLS[fm.tool].half);
      if (r.cells) { working = 0.5; views[r.field].ground(fm); views[r.field].crops(fm); }
      if (r.bale) { showBales(); beep(260, 340); pop(r.bale.x, 2, r.bale.z, `<img src="${pic.bale}" width="54" alt="">`); }
    }
    if (fm.tool === 'cart') {
      const [x, z] = tractor.toolPos(fm);
      if (fm.cart.length < RULES.cartLoad) { const i = fm.bales.findIndex(b => Math.min(Math.hypot(b.x - x, b.z - z), Math.hypot(b.x - fm.x, b.z - fm.z)) < RULES.pickRadius); if (i >= 0) { fm.cart.push(fm.bales.splice(i, 1)[0].c); showBales(); beep(300, 380); hud(); } }
      if (fm.cart.length && Math.hypot(fm.x - SX, fm.z - SZ) < STORAGE.r) { while (fm.cart.length && fm.store.length < RULES.storage) fm.store.push(fm.cart.pop()!); showBales(); beep(420, 520, 620); hud(); }
      if (fm.cart.length && Math.hypot(fm.x - MARKET.x, fm.z - MARKET.z) < MARKET.r) { const sum = Math.round(worth(fm.cart) * RULES.marketBonus); fm.coins += sum; fm.cart = []; showBales(); pop(fm.x, 4, fm.z, `+${sum}`); beep(660, 880, 1100); hud(); }
    }
    const li = fm.litter.findIndex(l => Math.hypot(l.x - fm.x, l.z - fm.z) < RULES.litterRadius);
    if (li >= 0) { const l = fm.litter.splice(li, 1)[0]; fm.cleaned++; fm.coins += RULES.litterCoins; showLitter(); pop(l.x, 2, l.z, `+${RULES.litterCoins}`); beep(500, 700); }
    for (const p of people) {
      const near = (x: number, z: number) => { const l = fm.litter.filter(o => !people.some(q => q !== p && q.target === o)); return l.length ? l.reduce((m, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(m.x - x, m.z - z) ? b : m)) : null; };
      if (p.step(dt, near, l => { const i = fm.litter.indexOf(l); if (i >= 0) { fm.litter.splice(i, 1); fm.cleaned++; showLitter(); pop(l.x, 2, l.z, ICON.heart); } })) addLitter(p.x, p.z);
    }
    if ((view += dt) > 0.6) { if (grow(fm, view)) beep(620, 820); view = 0; views.forEach(v => v.crops(fm)); showTrees(); }
    if ((slow += dt) > 0.25) { slow = 0; task = nextTask(fm, STORAGE); hud(); minimap(); }
    world.flow(dt);
  }
  function present(dt: number) {
    tractor.pose(fm, dt, clock);
    eco += (nature(fm) - eco) * Math.min(1, dt * 0.8);
    // Tabiat tozalangan sari osmon ochiladi, tog'lar ko'rinadi
    const f = scene.fog as THREE.Fog, sm = sky.material as THREE.ShaderMaterial;
    f.color.copy(HAZE[0]).lerp(HAZE[1], eco); f.near = 90 + eco * 190; f.far = 720 + eco * 800; sm.uniforms.low.value.copy(f.color); sm.uniforms.top.value.copy(TOP[0]).lerp(TOP[1], eco);
    sun.intensity = 1.9 + eco * 0.9;
    look.idle += dt; if (look.id < 0 && look.idle > 1.6 && Math.abs(tractor.v) > 1) { look.yaw *= 1 - Math.min(1, dt * 2); look.pitch *= 1 - Math.min(1, dt * 2); }
    let d = fm.a - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); camYaw += d * Math.min(1, dt * 2.6);
    const tall = camera.aspect < 0.8, dist = (tall ? 18 : 14) + Math.abs(tractor.v) * 0.15, a = camYaw + look.yaw + (tall ? 0.14 : 0.3), el = (tall ? 0.52 : 0.42) + look.pitch;
    const cx = fm.x - Math.sin(a) * Math.cos(el) * dist, cz = fm.z - Math.cos(a) * Math.cos(el) * dist, gy = groundY(fm.x, fm.z);
    camAt.set(cx, Math.max(gy + Math.sin(el) * dist + 1.5, groundY(cx, cz) + 2), cz);
    camera.position.copy(camAt); camera.lookAt(fm.x + Math.sin(a) * 4, gy + 1.8, fm.z + Math.cos(a) * 4);
    sky.position.copy(camera.position); puff.rotation.y += dt * 0.002;
    sun.position.set(fm.x + 70, 95, fm.z + 42); sun.target.position.set(fm.x + Math.sin(a) * 14, 0, fm.z + Math.cos(a) * 14);
    mark.visible = !!task; if (task) { const y = groundY(task.x, task.z); mark.position.set(task.x, y, task.z); cone.position.y = 5.2 + Math.sin(clock * 4) * 0.5; cone.rotation.y = clock * 2; ring.position.y = 0.4; ring.scale.setScalar(1 + Math.sin(clock * 4) * 0.12); }
    views.forEach((v, k) => { if (v.sign.visible) v.sign.position.y = fm.coins >= FIELDS[k].price ? Math.abs(Math.sin(clock * 3)) * 0.25 : 0; });
    if (engine && ac) { const s = Math.abs(tractor.v); engine.o.frequency.setTargetAtTime(38 + s * 5.5, ac.currentTime, 0.1); engine.f.frequency.setTargetAtTime(170 + s * 28, ac.currentTime, 0.1); engine.g.gain.setTargetAtTime(mute || document.hidden ? 0 : 0.028 + s * 0.002, ac.currentTime, 0.1); }
    renderer.render(scene, camera);
  }
  let ratio = Math.min(devicePixelRatio || 1, 2);
  function resize() { const w = app.clientWidth, h = app.clientHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 66 : 54; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(app); resize();

  tractor.select(fm.tool, fm); views.forEach(v => { v.ground(fm); v.crops(fm); }); showLitter(); showTrees(); showBales(); task = nextTask(fm, STORAGE); hud(); minimap(); present(0.016);
  const load = $('#load'); load.style.opacity = '0'; setTimeout(() => load.remove(), 500);
  let last = 0, sum = 0, frames = 0, saved = 0;
  const test = location.hash === '#test';
  function loop(t: number) {
    requestAnimationFrame(loop);
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016, real = last ? (t - last) / 1000 : 0.016; last = t;
    update(dt); present(dt);
    // Telefon qiynalsa, sifat o'zi pasayadi
    sum += real; frames++; if (sum > 3) { const fps = frames / sum; sum = frames = 0; if (fps < 32 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); resize(); } else if (fps < 24 && renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; sun.castShadow = false; } }
    if ((saved += dt) > 4) { saved = 0; save(); }
  }
  if (test) Object.assign(window, { G: { get fm() { return fm; }, tractor, keys, people, stick, look, update, present, hud, renderer, views, horn, plant, pick, act: () => act?.(), showAll: () => { views.forEach(v => { v.ground(fm); v.crops(fm); }); showBales(); showTrees(); showLitter(); } } });
  else requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); last = 0; } });
}
start().catch(e => { console.error(e); $('#load').innerHTML = "<b>Ochilmadi</b><span>Sahifani yangilab ko'ring</span>"; });
