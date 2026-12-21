// O'yin mantiqi. Ekranga bog'liq emas: step(dt) vaqtni yuritadi, tapCell/tapFoe — barmoq.
import { BALE_PRICE, CROPS, FOES, LAND_PRICE, LEVELS, RULES, TOOLS, WASTE, XP, foeEvery, foeList, type Bale, type CardId, type CropId, type FoeId, type ToolId } from './config';

export const W = 7, H = 9, ROAD_X = 3, ROAD_Y = 4;
export type Kind = 'road' | 'yard' | 'verge' | 'soil';
export interface Cell {
  kind: Kind; q: number; // q — qaysi karta yer (−1 — ko'cha)
  crop?: { t: CropId; g: number; sick: number };
  dirt?: { t: 'litter' | 'chem'; taps: number; age: number; item: number };
  tool?: { t: ToolId; n: number }; // to'siq: mustahkamlik, quti: axlat soni, it: dam olish, nihol: o'sish 0…1
}
type P = [number, number];
export interface Foe {
  id: number; t: FoeId; x: number; y: number; wp: P[]; target: number; hp: number; wait: number;
  state: 'walk' | 'fence' | 'dump' | 'leave' | 'help'; happy?: boolean;
}
export interface Tractor { x: number; y: number; path: number[]; queue: number[]; load: Bale[]; wait: number; left: boolean }
export interface Truck { x: number; phase: 'in' | 'load' | 'out'; cargo: Bale[]; wait: number }
/** item — idishga uchadigan axlat, full — idish to'ldi */
export interface Fx { x: number; y: number; text?: string; kind: 'coin' | 'ok' | 'heart' | 'bad' | 'no' | 'leaf'; item?: number; full?: boolean }
export interface Game {
  coins: number; xp: number; level: number; harvested: number; helpers: number;
  cells: Cell[]; owned: boolean[]; sorted: number[]; store: Bale[];
  tractor: Tractor; truck: Truck | null; foes: Foe[]; next: number; spawned: number; id: number;
}

export const idx = (x: number, y: number) => y * W + x;
export const xy = (i: number): P => [i % W, Math.floor(i / W)];
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;
export const HOME = idx(1, ROAD_Y);
export const isStore = (i: number) => { const [x, y] = xy(i); return x < 2 && (y === 2 || y === 3); };
const near = (f: { x: number; y: number }, i: number, r: number) => { const [x, y] = xy(i); return Math.hypot(f.x - x, f.y - y) <= r; };
const SIDES: P[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function newGame(): Game {
  const cells = Array.from({ length: W * H }, (_, i): Cell => {
    const [x, y] = xy(i);
    if (x === ROAD_X || y === ROAD_Y) return { kind: 'road', q: -1 };
    const q = (x > ROAD_X ? 1 : 0) + (y > ROAD_Y ? 2 : 0);
    if (q === 0) return { kind: x < 2 ? 'yard' : 'verge', q };
    return { kind: Math.abs(y - ROAD_Y) === 1 ? 'verge' : 'soil', q };
  });
  // O'yin pishgan beda bilan boshlanadi, birinchi bosishdayoq traktor yuradi.
  for (const x of [4, 5, 6]) cells[idx(x, 2)].crop = { t: 'hay', g: 1, sick: 0 };
  return {
    coins: RULES.coins, xp: 0, level: 1, harvested: 0, helpers: 0, cells, owned: [true, true, false, false], sorted: [0, 0, 0, 0], store: [],
    tractor: { x: 1, y: ROAD_Y, path: [], queue: [], load: [], wait: 0, left: false }, truck: null, foes: [], next: 3, spawned: 0, id: 1,
  };
}

/* ---------- Yordamchi hisoblar ---------- */
export const isReady = (c: Cell) => !!c.crop && c.crop.g >= 1 && !c.dirt;
export const isBale = (c: Cell) => isReady(c) && !!CROPS[c.crop!.t].bale;
export const seenByCamera = (g: Game, f: Foe) => f.t !== 'smoke' && g.cells.some((c, i) => c.tool?.t === 'camera' && near(f, i, RULES.cameraRadius));
export const smokeOver = (g: Game, i: number) => g.foes.some(f => f.t === 'smoke' && f.state === 'dump' && f.target === i);
export const dirtyCount = (g: Game) => g.cells.filter((c, i) => c.dirt || smokeOver(g, i)).length;
export const grownTrees = (g: Game) => g.cells.filter(c => c.tool?.t === 'tree' && c.tool.n >= 1).length;
export const infoOf = (id: CardId) => (id in CROPS ? CROPS[id as CropId] : TOOLS[id as ToolId]);
export const canUse = (g: Game, i: number, id: CardId) => {
  const c = g.cells[i];
  if (c.q < 0 || !g.owned[c.q] || c.kind === 'yard' || c.crop || c.dirt || c.tool) return false;
  return id in CROPS ? c.kind === 'soil' : true;
};
function addXp(g: Game, n: number) {
  g.xp += n;
  while (g.level < LEVELS.length && g.xp >= LEVELS[g.level]) g.level++;
}

/** Axlat o'z idishiga tushadi. Idish to'lsa: tanga, organik bo'lsa hamma ekin o'sadi. */
function collect(g: Game, i: number, kind: Fx['kind']): Fx {
  const c = g.cells[i], [x, y] = xy(i), d = c.dirt!;
  delete c.dirt;
  addXp(g, XP.clean);
  if (d.t === 'chem') return { x, y, kind };
  const full = ++g.sorted[d.item] >= RULES.recycle;
  if (full) {
    g.sorted[d.item] = 0;
    addXp(g, XP.recycle);
    if (WASTE[d.item] === 'organic') g.cells.forEach(o => { if (o.crop) o.crop.g = Math.min(1, o.crop.g + RULES.compost); });
    else g.coins += RULES.recycleCoins;
  }
  return { x, y, kind, item: d.item, full };
}

/* ---------- Barmoq ---------- */
export function tapCell(g: Game, i: number, card: CardId): Fx | null {
  const c = g.cells[i], [x, y] = xy(i), no: Fx = { x, y, kind: 'no' };
  if (isStore(i)) {
    if (!g.store.length || g.truck) return null;
    g.truck = { x: W + 1, phase: 'in', cargo: [], wait: 0 };
    return { x: 0.5, y: 2.5, kind: 'ok' };
  }
  if (c.q < 0 || c.kind === 'yard') return null;
  if (!g.owned[c.q]) {
    const price = LAND_PRICE[c.q];
    if (g.coins < price) return no;
    g.coins -= price; g.owned[c.q] = true; addXp(g, XP.land);
    return { x, y, text: `−${price}`, kind: 'bad' };
  }
  if (c.dirt) return --c.dirt.taps > 0 ? null : collect(g, i, 'ok');
  if (isBale(c)) { if (!g.tractor.queue.includes(i)) g.tractor.queue.push(i); return null; }
  if (isReady(c)) {
    const t = CROPS[c.crop!.t];
    g.coins += t.sell; g.harvested++; addXp(g, XP.harvest); delete c.crop;
    return { x, y, text: `+${t.sell}`, kind: 'coin' };
  }
  if (c.tool?.t === 'bin' && c.tool.n) { c.tool.n = 0; return { x, y, kind: 'ok' }; }
  if (c.crop || c.tool) return null;
  const { cost } = infoOf(card);
  if (!canUse(g, i, card) || g.coins < cost) return no;
  g.coins -= cost;
  if (card in CROPS) c.crop = { t: card as CropId, g: 0, sick: 0 };
  else c.tool = { t: card as ToolId, n: card === 'fence' ? RULES.fenceTime : 0 };
  if (card === 'tree') addXp(g, XP.plant);
  return card === 'tree' ? { x, y, kind: 'leaf' } : cost ? { x, y, text: `−${cost}`, kind: 'bad' } : null;
}

export function tapFoe(g: Game, id: number): Fx | null {
  const f = g.foes.find(e => e.id === id);
  if (!f || f.happy || f.state === 'leave') return null;
  const seen = seenByCamera(g, f);
  f.hp -= seen ? 3 : 1;
  if (f.hp > 0) return null;
  const { x, y } = f;
  if (f.t === 'smoke') { g.foes = g.foes.filter(e => e !== f); return { x, y, kind: 'ok' }; }
  reform(g, f);
  if (!seen) return { x, y, kind: f.happy ? 'heart' : 'ok' };
  g.coins += FOES[f.t].fine;
  return { x, y, text: `+${FOES[f.t].fine}`, kind: 'coin' };
}

/* ---------- Buzg'unchilar ---------- */
function sendAway(f: Foe, happy = false) {
  f.state = 'leave'; f.happy = happy;
  const y = Math.round(f.y), x = Math.round(f.x);
  // Eng yaqin ko'chaga chiqib, xaritadan ketadi.
  if (y === ROAD_Y) f.wp = [[x > ROAD_X ? W + 1 : -2, ROAD_Y]];
  else f.wp = [...(x === ROAD_X ? [] : [[ROAD_X, y] as P]), [ROAD_X, y < ROAD_Y ? -2 : H + 1]];
}
/** Ushlangan odam yaxshilanadi: iflos joy bo'lsa, borib axlatni o'zi teradi. */
function reform(g: Game, f: Foe) {
  if (f.t !== 'litter') return sendAway(f);
  g.helpers++; addXp(g, XP.helper); f.happy = true;
  const taken = g.foes.filter(o => o.state === 'help').map(o => o.target);
  const far = (i: number) => { const [x, y] = xy(i); return Math.hypot(x - f.x, y - f.y); };
  const todo = g.cells.map((_, i) => i).filter(i => g.cells[i].dirt?.t === 'litter' && !taken.includes(i)).sort((a, b) => far(a) - far(b));
  if (!todo.length) return sendAway(f, true);
  f.state = 'help'; f.target = todo[0]; f.wait = RULES.helpTime; f.wp = [xy(todo[0])];
}
function spawn(g: Game, rnd: () => number) {
  const aims = g.foes.filter(f => f.state !== 'leave' && f.state !== 'help').map(f => f.target);
  const pool = g.cells.map((_, i) => i).filter(i => g.cells[i].crop && !g.cells[i].dirt && !aims.includes(i));
  if (!pool.length) return;
  const target = pool[Math.floor(rnd() * pool.length)], [x, y] = xy(target);
  // Ko'chadan yurib keladi, so'ng yerga buriladi.
  const wp: P[] = rnd() < 0.5
    ? [[ROAD_X, y < ROAD_Y ? -1 : H], [ROAD_X, y], [x, y]]
    : [[x < ROAD_X ? -1 : W, ROAD_Y], [x, ROAD_Y], [x, y]];
  const [sx, sy] = wp.shift()!, list = foeList(g.level), t = list[g.spawned++ % list.length];
  g.foes.push({ id: g.id++, t, x: sx, y: sy, wp, target, hp: FOES[t].taps, wait: 0, state: 'walk' });
}
/** wp nuqtalari bo'ylab yuradi, oxiriga yetsa true */
function walk(f: { x: number; y: number; wp: P[] }, d: number): boolean {
  while (f.wp.length) {
    const [x, y] = f.wp[0], r = Math.hypot(x - f.x, y - f.y);
    if (r > d) { f.x += (x - f.x) / r * d; f.y += (y - f.y) / r * d; return false; }
    f.x = x; f.y = y; d -= r; f.wp.shift();
  }
  return true;
}
function stepFoe(g: Game, f: Foe, dt: number, fx: Fx[], rnd: () => number) {
  const v = FOES[f.t].speed * dt, [tx, ty] = xy(f.target);
  if (f.state === 'leave') { if (walk(f, v * 3.2)) f.hp = -99; return; }
  if (f.state === 'help') {
    if (g.cells[f.target].dirt?.t !== 'litter') return sendAway(f, true);
    if (walk(f, v * 2.6) && (f.wait -= dt) <= 0) { fx.push(collect(g, f.target, 'heart')); sendAway(f, true); }
    return;
  }
  if (f.t === 'smoke' && g.cells.some((c, i) => c.tool?.t === 'tree' && c.tool.n >= 1 && near(f, i, RULES.treeRadius)) && (f.hp -= dt * 2.5) <= 0) {
    fx.push({ x: f.x, y: f.y, kind: 'leaf' }); return;
  }
  if (f.t === 'litter') {
    const bin = g.cells.find((c, i) => c.tool?.t === 'bin' && c.tool.n < RULES.binSize && near(f, i, RULES.binRadius));
    if (bin) { bin.tool!.n++; g.helpers++; addXp(g, XP.helper); sendAway(f, true); fx.push({ x: f.x, y: f.y, kind: 'heart' }); return; }
  }
  if (f.state === 'dump') {
    if ((f.wait -= dt) > 0) return;
    if (f.t === 'smoke') { f.hp = 0; return; }
    const c = g.cells[f.target];
    if (!c.tool) c.dirt = { t: f.t, taps: RULES.dirtTaps[f.t], age: 0, item: Math.floor(rnd() * 4) };
    fx.push({ x: tx, y: ty, kind: 'no' });
    return sendAway(f);
  }
  const [wx, wy] = f.wp[0] ?? [f.x, f.y], r = Math.hypot(wx - f.x, wy - f.y) || 1;
  const ax = Math.round(f.x + (wx - f.x) / r * 0.62), ay = Math.round(f.y + (wy - f.y) / r * 0.62);
  const c = inside(ax, ay) ? g.cells[idx(ax, ay)] : undefined;
  if (f.t !== 'smoke' && c?.tool?.t === 'fence') {
    f.state = 'fence';
    if ((c.tool.n -= dt * (f.t === 'chem' ? 1.5 : 1)) <= 0) { delete c.tool; fx.push({ x: ax, y: ay, kind: 'no' }); }
    return;
  }
  f.state = 'walk';
  if (walk(f, v)) { f.state = 'dump'; f.wait = f.t === 'smoke' ? RULES.smokeStay : RULES.dumpTime; }
}

/* ---------- Traktor va yuk mashinasi ---------- */
/** Eng arzon yo'l: ko'cha afzal, hovli va sotib olinmagan yer yopiq */
export function route(g: Game, from: number, to: number): number[] {
  const cost = (i: number) => { const c = g.cells[i]; return c.kind === 'road' ? 1 : c.kind === 'yard' || !g.owned[c.q] ? Infinity : c.tool ? 9 : c.kind === 'soil' ? 1.6 : 2.5; };
  const dist = Array(W * H).fill(Infinity), prev = Array(W * H).fill(-1), open = new Set([from]);
  dist[from] = 0;
  while (open.size) {
    const a = [...open].reduce((m, i) => (dist[i] < dist[m] ? i : m));
    if (a === to) break;
    open.delete(a);
    const [x, y] = xy(a);
    for (const [dx, dy] of SIDES) if (inside(x + dx, y + dy)) {
      const b = idx(x + dx, y + dy), d = dist[a] + cost(b);
      if (d < dist[b]) { dist[b] = d; prev[b] = a; open.add(b); }
    }
  }
  const path: number[] = [];
  for (let i = to; i !== from && i >= 0; i = prev[i]) path.unshift(i);
  return path;
}
function stepTractor(g: Game, dt: number, fx: Fx[]) {
  const t = g.tractor;
  if ((t.wait -= dt) > 0) return;
  t.wait = 0;
  if (t.path.length) {
    const [x, y] = xy(t.path[0]), r = Math.hypot(x - t.x, y - t.y), d = RULES.tractorSpeed * dt;
    if (Math.abs(x - t.x) > 0.01) t.left = x < t.x;
    if (r > d) { t.x += (x - t.x) / r * d; t.y += (y - t.y) / r * d; return; }
    t.x = x; t.y = y;
    const i = t.path.shift()!, c = g.cells[i];
    // Yo'lida uchragan pishgan beda va bug'doyni ham press qilib ketadi.
    if (isBale(c) && t.load.length < RULES.tractorLoad) {
      const crop = CROPS[c.crop!.t];
      t.load.push(crop.bale!); t.wait = RULES.pressTime;
      g.harvested++; addXp(g, XP.harvest); g.coins += crop.sell;
      if (crop.sell) fx.push({ x, y, text: `+${crop.sell}`, kind: 'coin' }); else fx.push({ x, y, kind: 'ok' });
      if (crop.regrow) c.crop = { t: c.crop!.t, g: 0, sick: 0 }; else delete c.crop;
    }
    return;
  }
  const here = idx(Math.round(t.x), Math.round(t.y));
  t.queue = t.queue.filter(i => isBale(g.cells[i]));
  if (here === HOME && t.load.length) {
    if (g.store.length < RULES.storage) { g.store.push(t.load.pop()!); t.wait = RULES.unloadTime; }
    return;
  }
  const goal = t.queue.length && t.load.length < RULES.tractorLoad ? t.queue[0] : HOME;
  if (goal !== here) t.path = route(g, here, goal);
}
function stepTruck(g: Game, dt: number, fx: Fx[]) {
  const k = g.truck;
  if (!k) return;
  if (k.phase === 'in') { k.x -= RULES.truckSpeed * dt; if (k.x <= 2.3) { k.x = 2.3; k.phase = 'load'; k.wait = 0.3; } }
  else if (k.phase === 'load') {
    if ((k.wait -= dt) > 0) return;
    if (g.store.length && k.cargo.length < RULES.truckLoad) { k.cargo.push(g.store.pop()!); k.wait = RULES.unloadTime; return; }
    const sum = k.cargo.reduce((s, b) => s + BALE_PRICE[b], 0);
    g.coins += sum; addXp(g, k.cargo.length * XP.bale);
    fx.push({ x: k.x, y: ROAD_Y, text: `+${sum}`, kind: 'coin' });
    k.phase = 'out';
  } else if ((k.x += RULES.truckSpeed * dt) > W + 1) g.truck = null;
}

/* ---------- Vaqt ---------- */
export function step(g: Game, dt: number, rnd: () => number = Math.random): Fx[] {
  const fx: Fx[] = [];
  if (g.harvested >= RULES.firstFoeAfter && (g.next -= dt) <= 0) { spawn(g, rnd); g.next = foeEvery(g.level) * (0.8 + rnd() * 0.4); }

  const boost = 1 + Math.min(RULES.treeBoostMax, grownTrees(g) * RULES.treeBoost);
  g.cells.forEach((c, i) => {
    const [x, y] = xy(i);
    if (c.crop) {
      if (c.dirt || smokeOver(g, i)) {
        if ((c.crop.sick += dt) > RULES.cropDies) { delete c.crop; fx.push({ x, y, kind: 'no' }); }
      } else {
        c.crop.sick = Math.max(0, c.crop.sick - dt);
        const bees = SIDES.some(([a, b]) => inside(x + a, y + b) && g.cells[idx(x + a, y + b)].crop?.t === 'flower');
        c.crop.g = Math.min(1, c.crop.g + dt / CROPS[c.crop.t].time * boost * (bees ? 1 + RULES.beeBoost : 1));
      }
    }
    if (c.dirt?.t === 'chem' && (c.dirt.age += dt) > RULES.chemSpread) {
      c.dirt.age = 0;
      const to = SIDES.filter(([a, b]) => inside(x + a, y + b)).map(([a, b]) => g.cells[idx(x + a, y + b)]).filter(o => o.kind === 'soil' && !o.dirt && !o.tool);
      if (to.length) to[Math.floor(rnd() * to.length)].dirt = { t: 'chem', taps: RULES.dirtTaps.chem, age: 0, item: 0 };
    }
    if (c.tool?.t === 'tree' && c.tool.n < 1 && (c.tool.n += dt / RULES.treeGrows) >= 1) { c.tool.n = 1; addXp(g, XP.grown); fx.push({ x, y, kind: 'leaf' }); }
    if (c.tool?.t === 'dog') {
      c.tool.n = Math.max(0, c.tool.n - dt);
      const f = !c.tool.n && g.foes.find(e => e.t !== 'smoke' && !e.happy && e.state !== 'leave' && near(e, i, RULES.dogRadius));
      if (f) { reform(g, f); c.tool.n = RULES.dogRest; fx.push({ x: f.x, y: f.y, kind: f.happy ? 'heart' : 'ok' }); }
    }
  });
  for (const f of g.foes) stepFoe(g, f, dt, fx, rnd);
  g.foes = g.foes.filter(f => f.hp > 0 || (f.hp > -99 && (f.state === 'leave' || f.state === 'help')));
  stepTractor(g, dt, fx);
  stepTruck(g, dt, fx);
  return fx;
}
