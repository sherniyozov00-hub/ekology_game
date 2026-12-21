// O'yin qoidalari. Bu yerda ekranga oid hech narsa yo'q, shuning uchun test qilish oson.
import { CFG, type Region } from './config';

export type Land = 'river' | 'forest' | 'mountain' | 'steppe' | 'desert';
export type Building = 'wind' | 'solar' | 'pump' | 'canal' | 'city' | 'factory';
export type Tile = Land | Building;
export type Cell = Tile | null;
export type Board = Cell[]; // size × size, qatorma-qator
export interface PieceCell { x: number; y: number; t: Tile }
export type Piece = PieceCell[];
export type Rng = () => number;

const N = CFG.size;
export const at = (b: Board, x: number, y: number): Cell | undefined =>
  x < 0 || y < 0 || x >= N || y >= N ? undefined : b[y * N + x];
export const emptyBoard = (): Board => Array(N * N).fill(null);

export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Figuralar va koloda ---------- */

const SHAPES: [number, number][][] = [
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 2]],
  [[1, 0], [1, 1], [1, 2], [0, 2]],
  [[1, 0], [2, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [3, 0]],
];
const DOUBLE: Building[] = ['city', 'factory', 'canal'];

const touching = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
const hostile = (a: Tile, b: Tile) =>
  (a === 'desert' && (b === 'forest' || b === 'river')) || (b === 'desert' && (a === 'forest' || a === 'river'));

export const pieceIsLegal = (p: Piece) =>
  p.every((a, i) => p.slice(i + 1).every(b => !(touching(a, b) && hostile(a.t, b.t))));

function pickLand(w: Region['weights'], rng: Rng): Land {
  const entries = Object.entries(w) as [Land, number][];
  let r = rng() * entries.reduce((s, e) => s + e[1], 0);
  for (const [t, v] of entries) if ((r -= v) < 0) return t;
  return entries[0][0];
}

function landPiece(w: Region['weights'], rng: Rng): Piece {
  for (;;) {
    const shape = SHAPES[Math.floor(rng() * SHAPES.length)];
    const p: Piece = [];
    for (const [x, y] of shape) {
      const near = p.find(c => touching(c, { x, y }));
      p.push({ x, y, t: near && rng() < 0.4 ? near.t : pickLand(w, rng) });
    }
    if (pieceIsLegal(p)) return p;
  }
}

export function makeDeck(region: Region, rng: Rng): Piece[] {
  const deck: Piece[] = Array.from({ length: region.figures }, () => landPiece(region.weights, rng));
  for (const [t, n] of Object.entries(region.buildings) as [Building, number][])
    for (let i = 0; i < n; i++)
      deck.push(DOUBLE.includes(t) ? [{ x: 0, y: 0, t }, { x: 1, y: 0, t }] : [{ x: 0, y: 0, t }]);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** Soat mili bo'yicha 90° */
export function rotate(p: Piece): Piece {
  const h = Math.max(...p.map(c => c.y));
  return p.map(c => ({ x: h - c.y, y: c.x, t: c.t }));
}

export const canPlace = (b: Board, p: Piece, ox: number, oy: number) =>
  p.every(c => at(b, c.x + ox, c.y + oy) === null);

export function place(b: Board, p: Piece, ox: number, oy: number): Board {
  const out = b.slice();
  for (const c of p) out[(c.y + oy) * N + c.x + ox] = c.t;
  return out;
}

export function fitsAnywhere(b: Board, p: Piece): boolean {
  for (let r = 0; r < 4; r++, p = rotate(p))
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (canPlace(b, p, x, y)) return true;
  return false;
}

/* ---------- Sinergiyalar ---------- */

export interface Stats {
  water: number; shield: number; energy: number;
  deserts: number; empty: number; buildings: number;
  /** 1 energiya nasosda necha suv beradi (0 — daryoga ulangan nasos yo'q) */
  pumpRate: number;
  /** 1 energiyadan chiqadigan pul va sanoat ochkosi */
  moneyRate: number; pointsRate: number;
}

const around = (b: Board, i: number): number[] => {
  const x = i % N, y = Math.floor(i / N), r: number[] = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
    if ((dx || dy) && at(b, x + dx, y + dy) !== undefined) r.push((y + dy) * N + x + dx);
  return r;
};
export const isWater = (t: Cell | undefined) => t === 'river' || t === 'canal';

/** Yonma-yon daryo va kanallar bitta tarmoq hisoblanadi */
export function riverNetworks(b: Board): number[][] {
  const seen = new Set<number>(), nets: number[][] = [];
  b.forEach((t, i) => {
    if (!isWater(t) || seen.has(i)) return;
    const net: number[] = [], queue = [i];
    seen.add(i);
    while (queue.length) {
      const c = queue.pop()!, x = c % N, y = Math.floor(c / N);
      net.push(c);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = (y + dy) * N + x + dx;
        if (isWater(at(b, x + dx, y + dy)) && !seen.has(n)) { seen.add(n); queue.push(n); }
      }
    }
    nets.push(net);
  });
  return nets;
}

export function evaluate(b: Board): Stats {
  const s: Stats = { water: 0, shield: 0, energy: 0, deserts: 0, empty: 0, buildings: 0, pumpRate: 0, moneyRate: 0, pointsRate: 0 };
  const count = (i: number, ...t: Tile[]) => around(b, i).filter(n => b[n] && t.includes(b[n]!)).length;

  for (const net of riverNetworks(b)) {
    const rivers = net.filter(i => b[i] === 'river');
    const mountains = new Set(net.flatMap(i => around(b, i).filter(n => b[n] === 'mountain'))).size;
    const flow = 1 + Math.min(CFG.river.maxMountainBonus, mountains * CFG.river.perMountain);
    for (const i of rivers)
      s.water += Math.max(0, CFG.river.water + CFG.river.perDesert * count(i, 'desert')) * flow;
    if (rivers.length && net.some(i => count(i, 'pump')))
      s.pumpRate = Math.max(s.pumpRate, CFG.pump.rate + CFG.pump.perRiver * rivers.length);
  }

  let city = 0, factory = 0;
  b.forEach((t, i) => {
    if (t === null) s.empty++;
    if (t === 'desert') s.deserts++;
    if (t === 'forest')
      s.shield += Math.max(0, CFG.forest.shield + CFG.forest.perRiver * count(i, 'river')
        + CFG.forest.perForest * count(i, 'forest') + CFG.forest.perDesert * count(i, 'desert'));
    if (t === 'wind')
      s.energy += Math.max(0, CFG.wind.energy + CFG.wind.good * count(i, 'steppe', 'desert') + CFG.wind.bad * count(i, 'mountain', 'forest'));
    if (t === 'solar')
      s.energy += Math.max(0, CFG.solar.energy + CFG.solar.good * count(i, 'desert') + CFG.solar.bad * count(i, 'forest'));
    if (t === 'city') { s.buildings++; city += CFG.output.city * (1 + CFG.output.perNeighbour * count(i, 'river', 'forest')); }
    if (t === 'factory') { s.buildings++; factory += CFG.output.factory * (1 + CFG.output.perNeighbour * count(i, 'mountain', 'forest')); }
  });
  // Ishlab chiqarishga berilgan energiya binolarga teng bo'linadi.
  if (s.buildings) { s.moneyRate = city / s.buildings; s.pointsRate = factory / s.buildings; }
  return s;
}

/* ---------- 2-faza ---------- */

export interface Trial {
  board: Board; stats: Stats; region: Region;
  energy: number; shield: number; happiness: number;
  money: number; points: number; eco: number;
}
const r1 = (n: number) => Math.round(n * 10) / 10;

export const fillDesert = (b: Board): Board => b.map(t => t ?? 'desert');

export function startTrial(board: Board, region: Region): Trial {
  const full = fillDesert(board), stats = evaluate(full);
  return { board: full, stats, region, energy: Math.floor(stats.energy), shield: r1(stats.shield), happiness: CFG.happiness, money: 0, points: 0, eco: 0 };
}

export const droughtOf = (s: Stats, region: Region) => (s.deserts + s.empty) * CFG.drought.perDesert * region.droughtMod;

export function runDrought(t: Trial, pumpEnergy: number) {
  const water = r1(t.stats.water + pumpEnergy * t.stats.pumpRate), drought = r1(droughtOf(t.stats, t.region));
  const damage = Math.ceil(Math.max(0, drought - water) * CFG.drought.damage), surplus = r1(Math.max(0, water - drought));
  return { water, drought, damage, surplus,
    next: { ...t, energy: t.energy - pumpEnergy, shield: r1(t.shield + surplus), happiness: t.happiness - damage } };
}

/** Bo'ron yuqoridan pastga, qatorma-qator yuradi. path[y][x] — shu katakka yetgan kuch. */
export function runStorm(t: Trial, stormEnergy: number) {
  const total = N * N * CFG.storm.modifier * t.region.stormMod;
  const lanes: number[] = Array(N).fill(total / N), path: number[][] = [];
  let shield = t.shield;
  for (let y = 0; y < N; y++) {
    path.push(lanes.slice());
    for (let x = 0; x < N; x++) {
      const c = at(t.board, x, y);
      if (c === 'mountain') lanes[x] = 0;
      if (c === 'forest') {
        const a = Math.min(lanes[x], CFG.storm.forestAbsorb, shield);
        lanes[x] -= a; shield -= a;
      }
    }
  }
  const left = lanes.reduce((a, b) => a + b, 0), blocked = Math.min(left, stormEnergy * CFG.storm.energyRate);
  const damage = Math.ceil(r1(left - blocked) * CFG.storm.damage);
  return { total: r1(total), passed: r1(left), blocked: r1(blocked), damage, lanes, path,
    next: { ...t, energy: t.energy - stormEnergy, shield: r1(shield), happiness: t.happiness - damage } };
}

export function runSmog(t: Trial, workEnergy: number, cleanEnergy: number) {
  const work = t.stats.buildings ? workEnergy : 0;
  const smog = r1(t.stats.buildings * CFG.smog.perBuilding + work * CFG.smog.perEnergy);
  const air = r1(cleanEnergy * CFG.smog.cleanRate), held = air >= smog;
  const damage = Math.ceil(Math.max(0, smog - air) * CFG.smog.damage);
  const eco = held ? Math.round(CFG.eco.hold + (air - smog) * CFG.eco.perSurplus) : 0;
  return { smog, air, held, damage,
    next: { ...t, energy: t.energy - work - cleanEnergy, happiness: t.happiness - damage,
      money: Math.round(work * t.stats.moneyRate), points: Math.round(work * t.stats.pointsRate), eco } };
}

export function finish(t: Trial) {
  const win = t.happiness > 0;
  const k = 1 + Math.max(0, t.happiness) / CFG.happiness;
  return win
    ? { win, money: Math.round(t.money * k), points: Math.round(t.points * k), eco: t.eco + t.happiness * CFG.eco.perHappiness }
    : { win, money: 0, points: 0, eco: 0 };
}
