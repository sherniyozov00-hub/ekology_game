// Hudud: relyef, tog'lar, daryo, yo'llar, qishloq va daraxtlar.
import * as THREE from 'three';
import { FIELDS, MARKET, STORAGE, VALLEY, riverX } from './config';
import { Batch, box, joined, model, type Model } from './models';

/* ---------- Shovqin ---------- */
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function rng(seed: number) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

/* ---------- Balandlik ---------- */
export const ROAD = 4; // yo'lning yarim eni
export const onRoad = (x: number, z: number, m = 0) => (Math.abs(x) < ROAD + m && Math.abs(z) < VALLEY + 8) || (Math.abs(z) < ROAD + m && Math.abs(x) < VALLEY + 8);
function land(x: number, z: number): number {
  const r = Math.hypot(x, z) + (noise(x / 40, z / 40) - 0.5) * 40, river = Math.abs(x - riverX(z));
  const ridge = (s: number, o: number) => 1 - Math.abs(noise(x / s + o, z / s - o) * 2 - 1);
  let m = smooth(VALLEY - 4, VALLEY + 130, r) * smooth(8, 75, river);
  const road = Math.min(Math.abs(x), Math.abs(z));
  if (Math.hypot(x, z) < VALLEY + 14) m *= smooth(9, 26, road);
  const peaks = ridge(120, 7) ** 2 * 105 + ridge(48, 31) * 34 + noise(x / 17, z / 17) * 9;
  const bumps = (noise(x / 26, z / 26) - 0.5) * 2.2 * smooth(125, 200, Math.hypot(x, z)) * smooth(8, 24, road);
  return m * (14 + peaks) + bumps - 4.2 * (1 - smooth(5, 13, river));
}
/** Traktor turgan joy balandligi: yo'l va ko'prik ustida doim 0 */
export const groundY = (x: number, z: number) => (onRoad(x, z, 0.8) ? 0 : land(x, z));

/* ---------- To'siqlar (binolar, daraxtlar) ---------- */
export interface Block { x: number; z: number; r: number }
export const blocks: Block[] = [];

function terrain(scene: THREE.Scene) {
  const size = 1150, seg = 210, geo = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), p = geo.attributes.position;
  const col = new Float32Array(p.count * 3), c = new THREE.Color(), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) p.setY(i, land(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = noise(x / 14, z / 14), flat = nrm.getY(i);
    c.set(0x7fb04a).lerp(t.set(0x5d9440), n);
    c.lerp(t.set(0xb5b860), Math.max(0, noise(x / 55 + 9, z / 55) - 0.55) * 1.3);
    if (y < -0.7) c.set(0xb9a272);
    if (y > 6) c.lerp(t.set(0x4f7d3c), smooth(6, 20, y));
    if (y > 8) c.lerp(t.set(0x8a7f74).lerp(new THREE.Color(0x6f6860), n), Math.max(smooth(0.86, 0.66, flat), smooth(34, 58, y)));
    if (y > 50) c.lerp(t.set(0xf7fbff), smooth(58, 78, y + n * 14));
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function strip(scene: THREE.Scene, points: [number, number][], width: number, y: number, mat: THREE.Material, reps = 1) {
  const pos: number[] = [], uv: number[] = [], ix: number[] = [];
  let len = 0;
  points.forEach(([x, z], i) => {
    const [ax, az] = points[Math.max(0, i - 1)], [bx, bz] = points[Math.min(points.length - 1, i + 1)], d = Math.hypot(bx - ax, bz - az), nx = (bz - az) / d, nz = -(bx - ax) / d;
    if (i) len += Math.hypot(x - points[i - 1][0], z - points[i - 1][1]);
    pos.push(x + nx * width, y, z + nz * width, x - nx * width, y, z - nz * width);
    uv.push(0, len / reps, 1, len / reps);
    if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
  return m;
}
function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
function speckle(c: CanvasRenderingContext2D, w: number, h: number, tones: string[], n: number) {
  const r = rng(5); for (let i = 0; i < n; i++) { c.fillStyle = tones[i % tones.length]; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
}
function roads(scene: THREE.Scene) {
  const asphalt = canvasTex(128, 256, c => {
    c.fillStyle = '#565b61'; c.fillRect(0, 0, 128, 256); speckle(c, 128, 256, ['#62676d', '#4d5257', '#5d6268'], 500);
    c.fillStyle = '#b9ab8a'; c.fillRect(0, 0, 10, 256); c.fillRect(118, 0, 10, 256);
    c.fillStyle = '#f2f2ea'; c.fillRect(15, 0, 3, 256); c.fillRect(110, 0, 3, 256); c.fillStyle = '#f5cf4b'; c.fillRect(62, 30, 4, 120);
  });
  const opt = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const mat = new THREE.MeshLambertMaterial({ map: asphalt, ...opt });
  const L = VALLEY + 8, line = (a: number, b: number) => Array.from({ length: 21 }, (_, i) => a + (b - a) * i / 20);
  for (const [a, b] of [[-L, -5], [5, L]]) { strip(scene, line(a, b).map(v => [v, 0]), ROAD + 0.6, 0.07, mat, 12); strip(scene, line(a, b).map(v => [0, v]), ROAD + 0.6, 0.07, mat, 12); }
  // Chorraha
  const cross = canvasTex(256, 256, c => {
    c.fillStyle = '#565b61'; c.fillRect(0, 0, 256, 256); speckle(c, 256, 256, ['#62676d', '#4d5257'], 700); c.fillStyle = '#f2f2ea';
    for (let i = 0; i < 7; i++) for (const e of [6, 226]) { c.fillRect(38 + i * 27, e, 15, 24); c.fillRect(e, 38 + i * 27, 24, 15); }
  });
  const sq = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 10.4).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: cross, ...opt })); sq.position.y = 0.08; sq.receiveShadow = true; scene.add(sq);
  // Tuproq yo'l va maydonchalar
  const dirt = canvasTex(128, 128, c => { c.fillStyle = '#c2a675'; c.fillRect(0, 0, 128, 128); speckle(c, 128, 128, ['#b29562', '#d0b587', '#a98c5c'], 500); c.fillStyle = '#a98c5c66'; c.fillRect(24, 0, 20, 128); c.fillRect(84, 0, 20, 128); });
  const dm = new THREE.MeshLambertMaterial({ map: dirt, ...opt });
  strip(scene, [[59, -4], [59, -75]], 3, 0.05, dm, 8); strip(scene, [[59, 4], [59, 60]], 3, 0.05, dm, 8);
  strip(scene, [[-4, -30], [-20, -30], [-50, -30]], 3, 0.05, dm, 8);
  const pad = (x: number, z: number, w: number, h: number) => { const g = new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 9, u.getY(i) * h / 9); const m = new THREE.Mesh(g, dm); m.position.set(x, 0.045, z); m.receiveShadow = true; scene.add(m); };
  pad(STORAGE.x, STORAGE.z, 26, 26); pad(-48, -34, 22, 14); pad(MARKET.x, MARKET.z - 3, 34, 16);
}

function water(scene: THREE.Scene) {
  const pts = Array.from({ length: 81 }, (_, i): [number, number] => { const z = -560 + i * 14; return [riverX(z), z]; });
  const tex = canvasTex(128, 128, c => { c.fillStyle = '#3f9fc9'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#8fd0e8'; c.lineWidth = 2; const r = rng(3); for (let i = 0; i < 16; i++) { const x = r() * 110, y = r() * 128; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y - 5, x + 18, y); c.stroke(); } });
  strip(scene, pts, 11.5, -1.5, new THREE.MeshLambertMaterial({ map: tex, transparent: true, opacity: 0.9 }), 14);
  return tex;
}

/* ---------- Binolar ---------- */
/** G'aramxona: ustunli shiypon, presslar uning tagiga teriladi */
const shelter = (): Model => {
  const p: Model = [];
  for (const x of [-7.5, 0, 7.5]) for (const z of [-4, 4]) p.push(box(0.35, 5.4, 0.35, 0x7a5533, x, 2.7, z));
  for (const s of [-1, 1]) { const b = box(17.4, 0.16, 5.4, s < 0 ? 0x3c86ae : 0x347799); b.geo.rotateX(s * 0.3).translate(0, 6, s * 2.45); p.push(b); }
  p.push(box(16.5, 0.3, 0.3, 0x7a5533, 0, 5.4, -4), box(16.5, 0.3, 0.3, 0x7a5533, 0, 5.4, 4), box(16, 0.12, 9, 0xcfc4ae, 0, 0.06, 0));
  return joined(p);
};
export const SHELTER = { x: STORAGE.x, z: STORAGE.z - 13 };

function village(scene: THREE.Scene) {
  const b = new Batch();
  const put = (name: string, x: number, z: number, rot = 0, r = 0, s = 1) => { b.add(model(name), x, name === 'tunnel_portal' || onRoad(x, z) ? 0 : land(x, z), z, rot, s); if (r) blocks.push({ x, z, r }); };
  const P = Math.PI;
  // Hovli
  b.add(shelter(), SHELTER.x, 0, SHELTER.z); for (const x of [-7.5, 0, 7.5]) blocks.push({ x: SHELTER.x + x, z: SHELTER.z, r: 4.2 });
  put('farmhouse_with_veranda', -48, -66, 0, 0); for (const x of [-7, 0, 7]) blocks.push({ x: -48 + x, z: -66, r: 7.5 });
  put('barn', -66, -26, P / 2, 6); put('machinery_shed_workshop', -72, -48, P / 2, 8);
  put('rural_water_tower', -14, -56, 0, 3); put('chicken_coop', -66, -12, P / 2, 3.5); put('nelore_cattle_herd', -84, -28, 0, 4);
  // Qishloq
  const homes: [string, number, number, number][] = [
    ['small_farmhouse', 14, -62, -P / 2], ['small_farmhouse_blue', 14, -80, -P / 2], ['small_farmhouse', -14, -92, P / 2], ['small_farmhouse_blue', 15, -100, -P / 2], ['small_farmhouse', -15, -112, P / 2],
    ['small_farmhouse_blue', -14, 58, P / 2], ['small_farmhouse', 14, 62, -P / 2], ['small_farmhouse_blue', 14, 80, -P / 2], ['small_farmhouse', -15, 78, P / 2], ['small_farmhouse', -15, 98, P / 2],
    ['small_farmhouse_blue', -80, 13, 0], ['small_farmhouse', -98, 14, 0], ['small_farmhouse', -96, -14, P],
  ];
  for (const [n, x, z, r] of homes) put(n, x, z, r, 4.6);
  put('greenhouse', -36, 66, P / 2, 7); put('greenhouse', -36, 78, P / 2, 7); put('windmill_water_pump', 72, -62, 0, 4);
  put('mountain_cabin', 118, 118, -2.3, 5.5); put('mountain_cabin', -150, -128, 0.8, 5.5); put('mountain_cabin', -168, 92, 1.9, 5.5);
  // Bozor
  put('grain_warehouse', MARKET.x, MARKET.z - 19, 0, 0); for (const x of [-6, 0, 6]) blocks.push({ x: MARKET.x + x, z: MARKET.z - 19, r: 7.5 });
  put('small_farmhouse', 212, 14, 0, 4.6); put('small_farmhouse_blue', 176, 15, 0, 4.6);
  b.add(model('concrete_bridge'), riverX(0), 0, 0, P / 2);
  for (const [x, z, r] of [[0, -VALLEY - 6, 0], [0, VALLEY + 6, P], [-VALLEY - 6, 0, P / 2], [VALLEY + 6, 0, -P / 2]]) put('tunnel_portal', x, z, r);
  // Simyog'ochlar, dala belgilari va simto'rlar
  for (let v = -210; v <= 210; v += 30) { if (Math.abs(v) < 12) continue; if (Math.abs(v - 150) > 14) put('wooden_utility_pole', v, 7.5, P / 2); put('wooden_utility_pole', -7.5, v, 0); }
  FIELDS.forEach(f => { for (let x = f.x + 3; x < f.x + f.w; x += 6) put('wire_fence', x, f.z < 0 ? f.z - 3 : f.z + f.h + 3, 0); });
  b.build(scene);
}

function forest(scene: THREE.Scene) {
  const r = rng(11);
  const busy = (x: number, z: number, m: number) => onRoad(x, z, 5) || Math.abs(x - riverX(z)) < 14 || Math.hypot(x - MARKET.x, z - MARKET.z + 8) < 28 || (x > 54 && x < 64 && Math.abs(z) < 80)
    || (x > -96 && x < -8 && z > -82 && z < -6) || FIELDS.some(f => x > f.x - m && x < f.x + f.w + m && z > f.z - m && z < f.z + f.h + m) || blocks.some(b => Math.hypot(b.x - x, b.z - z) < b.r + 3);
  const scatter = (name: string, n: number, from: number, to: number, s0: number, s1: number, solidR = 0, ymin = -0.3, ymax = 48) => {
    const at: THREE.Matrix4[] = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (let tries = 0; at.length < n && tries < n * 14; tries++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(from * from + r() * (to * to - from * from)), x = Math.cos(a) * d, z = Math.sin(a) * d, y = land(x, z);
      if (busy(x, z, 5) || y < ymin || y > ymax) continue;
      const s = s0 + r() * (s1 - s0);
      at.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.1, z), q.setFromAxisAngle(up, r() * 7).clone(), new THREE.Vector3(s, s, s)));
      if (solidR && d < VALLEY + 5) blocks.push({ x, z, r: solidR * s });
    }
    for (const { geo, mat } of model(name)) { const m = new THREE.InstancedMesh(geo, mat, at.length); at.forEach((k, i) => m.setMatrixAt(i, k)); m.castShadow = solidR > 0; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
  };
  scatter('pine_tree', 330, 205, 400, 0.8, 1.5, 1.1); scatter('pine_tree_tall', 260, 215, 420, 0.9, 1.6, 1.1); scatter('pine_tree_snowy', 130, 250, 460, 0.9, 1.4, 0, 30, 66);
  scatter('broadleaf_tree', 80, 60, 225, 0.8, 1.2, 0.8); scatter('broadleaf_tree_large', 70, 60, 225, 0.8, 1.2, 0.9);
  scatter('bush_green', 130, 20, 240, 0.6, 1.2); scatter('bush_dry', 50, 60, 250, 0.6, 1.1); scatter('rock', 60, 90, 300, 0.6, 1.8); scatter('rock_large', 60, 200, 380, 0.8, 3, 1.8); scatter('rock_snowy', 50, 260, 440, 1, 3, 0, 40, 90);
  scatter('grass_tuft_green', 1500, 8, 200, 0.7, 1.4);
}

export function buildWorld(scene: THREE.Scene) {
  terrain(scene); roads(scene); const tex = water(scene); village(scene); forest(scene);
  return { flow: (dt: number) => { tex.offset.y -= dt * 0.12; } };
}
