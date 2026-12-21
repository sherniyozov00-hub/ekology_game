import { describe, expect, it } from 'vitest';
import { BALE_PRICE, CROPS, FOES, LAND_PRICE, RULES } from '../src/config';
import { HOME, ROAD_Y, dirtyCount, idx, isReady, newGame, route, step, tapCell, tapFoe, xy, type Foe, type Game } from '../src/engine';

const run = (g: Game, sec: number) => { for (let t = 0; t < sec; t += 0.05) step(g, 0.05, () => 0.6); };
const calm = () => { const g = newGame(); g.next = 1e9; g.cells.forEach(c => delete c.crop); return g; };
const A = idx(5, 1);
const foe = (g: Game, over: Partial<Foe> = {}): Foe => {
  const f: Foe = { id: g.id++, t: 'litter', x: 3, y: 0, wp: [[3, 1], [5, 1]], target: A, hp: 3, wait: 0, state: 'walk', ...over };
  f.hp = FOES[f.t].taps; g.foes.push(f); return f;
};

describe('ferma', () => {
  it("gul ekiladi, o'sadi, qo'lda teriladi", () => {
    const g = calm(); g.coins = 10; tapCell(g, A, 'flower'); run(g, CROPS.flower.time + 1);
    expect(isReady(g.cells[A])).toBe(true);
    tapCell(g, A, 'flower'); expect(g.coins).toBe(10 - CROPS.flower.cost + CROPS.flower.sell);
  });
  it("traktor bedani press qilib g'aramxonaga olib keladi, beda qayta o'sadi", () => {
    const g = newGame(); g.next = 1e9;
    for (const x of [4, 5, 6]) tapCell(g, idx(x, 2), 'hay');
    run(g, 12);
    expect(g.store).toEqual(['beda', 'beda', 'beda']);
    expect(g.cells[idx(4, 2)].crop?.t).toBe('hay');
    expect([g.tractor.x, g.tractor.y]).toEqual(xy(HOME));
  });
  it("bug'doydan somon pressi chiqadi", () => {
    const g = calm(); g.cells[A].crop = { t: 'wheat', g: 1, sick: 0 }; tapCell(g, A, 'hay'); run(g, 12);
    expect(g.store).toEqual(['somon']); expect(g.cells[A].crop).toBeUndefined();
  });
  it('yuk mashinasi presslarni sotib oladi', () => {
    const g = calm(); g.coins = 0; g.store = ['beda', 'somon']; tapCell(g, idx(0, 2), 'hay'); run(g, 8);
    expect(g.coins).toBe(BALE_PRICE.beda + BALE_PRICE.somon); expect(g.store).toHaveLength(0); expect(g.truck).toBeNull();
  });
  it("g'aramxona to'lsa traktor kutadi, sotilsa davom etadi", () => {
    const g = calm(); g.store = Array(RULES.storage).fill('beda'); g.cells[A].crop = { t: 'hay', g: 1, sick: 0 }; tapCell(g, A, 'hay'); run(g, 12);
    expect(g.tractor.load).toHaveLength(1);
    tapCell(g, idx(0, 2), 'hay'); run(g, 10); expect(g.tractor.load).toHaveLength(0);
  });
  it("yer sotib olinmaguncha ekib bo'lmaydi", () => {
    const g = calm(), i = idx(1, 7); g.coins = LAND_PRICE[2] - 1; tapCell(g, i, 'hay'); expect(g.owned[2]).toBe(false);
    g.coins = LAND_PRICE[2]; tapCell(g, i, 'hay'); expect(g.owned[2]).toBe(true); tapCell(g, i, 'hay'); expect(g.cells[i].crop).toBeDefined();
  });
  it("traktor yo'li hovli orqali o'tmaydi", () => {
    const g = newGame(); expect(route(g, HOME, idx(6, 0)).every(i => g.cells[i].kind !== 'yard')).toBe(true);
    expect(route(g, HOME, idx(6, ROAD_Y))).toHaveLength(5);
  });
});

describe('tabiat', () => {
  it('axlat tashlanadi va tozalanadi', () => {
    const g = calm(); foe(g); run(g, 9); expect(dirtyCount(g)).toBe(1);
    tapCell(g, A, 'hay'); tapCell(g, A, 'hay'); expect(dirtyCount(g)).toBe(0); expect(g.sorted.reduce((a, b) => a + b)).toBe(1);
  });
  it('ushlangan odam yaxshilanib, axlatni terib beradi', () => {
    const g = calm(); g.cells[idx(5, 0)].dirt = { t: 'litter', taps: 2, age: 0, item: 0 };
    const f = foe(g); for (let i = 0; i < 3; i++) tapFoe(g, f.id);
    run(g, 12); expect(dirtyCount(g)).toBe(0); expect(g.helpers).toBe(1); expect(g.foes).toHaveLength(0);
  });
  it("kamera bir bosishda ushlaydi, to'siq ushlab turadi", () => {
    const g = calm(); g.coins = 0; g.cells[idx(4, 0)].tool = { t: 'camera', n: 0 }; const f = foe(g); tapFoe(g, f.id);
    expect(f.happy).toBe(true); expect(g.coins).toBe(FOES.litter.fine);
    const b = calm(); b.cells[idx(4, 1)].tool = { t: 'fence', n: RULES.fenceTime }; const h = foe(b); run(b, 5); expect(h.state).toBe('fence');
  });
  it('quti, daraxt va it yerni toza saqlaydi', () => {
    for (const [t, tool] of [['litter', 'bin'], ['smoke', 'tree'], ['chem', 'dog']] as const) {
      const g = calm(); g.cells[idx(4, 1)].tool = { t: tool, n: tool === 'tree' ? 1 : 0 }; foe(g, { t }); run(g, 16);
      expect(dirtyCount(g), tool).toBe(0); expect(g.foes, tool).toHaveLength(0);
    }
  });
  it("nihol katta daraxt bo'ladi va ball beradi", () => {
    const g = calm(); g.coins = 50; tapCell(g, idx(4, 3), 'tree'); const xp = g.xp; run(g, RULES.treeGrows + 1);
    expect(g.cells[idx(4, 3)].tool!.n).toBe(1); expect(g.xp).toBeGreaterThan(xp);
  });
});
