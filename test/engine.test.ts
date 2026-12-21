import { describe, expect, it } from 'vitest';
import { CFG, REGIONS } from '../src/config';
import {
  canPlace, emptyBoard, evaluate, finish, makeDeck, makeRng, pieceIsLegal, place, riverNetworks,
  rotate, runDrought, runSmog, runStorm, startTrial, type Board, type Tile,
} from '../src/engine';

const N = CFG.size;
const put = (...c: [number, number, Tile][]): Board => {
  const b = emptyBoard();
  for (const [x, y, t] of c) b[y * N + x] = t;
  return b;
};

describe('figuralar', () => {
  it("cho'l bitta figurada o'rmon yoki daryoga tegmaydi", () => {
    for (let s = 0; s < 300; s++) for (const r of REGIONS) expect(makeDeck(r, makeRng(s)).every(pieceIsLegal)).toBe(true);
  });
  it('4 marta burilsa joyiga qaytadi', () => {
    const p = makeDeck(REGIONS[0], makeRng(1))[0];
    expect(rotate(rotate(rotate(rotate(p))))).toEqual(p);
  });
  it("band katakka va maydon tashqarisiga qo'yilmaydi", () => {
    const p = [{ x: 0, y: 0, t: 'city' as Tile }, { x: 1, y: 0, t: 'city' as Tile }];
    expect(canPlace(emptyBoard(), p, N - 1, 0)).toBe(false);
    expect(canPlace(place(emptyBoard(), p, 0, 0), p, 1, 0)).toBe(false);
  });
});

describe('sinergiyalar', () => {
  it("tog' butun daryo tarmog'ini kuchaytiradi, kanal tarmoqlarni ulaydi", () => {
    const apart = put([0, 0, 'mountain'], [1, 0, 'river'], [3, 0, 'river']);
    const joined = put([0, 0, 'mountain'], [1, 0, 'river'], [2, 0, 'canal'], [3, 0, 'river']);
    expect(riverNetworks(apart)).toHaveLength(2);
    expect(riverNetworks(joined)).toHaveLength(1);
    expect(evaluate(joined).water).toBeGreaterThan(evaluate(apart).water);
  });
  it("cho'l suv va qalqonni kamaytiradi, quyosh paneliga foyda beradi", () => {
    expect(evaluate(put([0, 0, 'river'], [1, 0, 'desert'])).water).toBeLessThan(evaluate(put([0, 0, 'river'])).water);
    expect(evaluate(put([0, 0, 'forest'], [1, 0, 'desert'])).shield).toBeLessThan(evaluate(put([0, 0, 'forest'])).shield);
    expect(evaluate(put([0, 0, 'solar'], [1, 0, 'desert'])).energy).toBeGreaterThan(evaluate(put([0, 0, 'solar'])).energy);
  });
  it('nasos faqat daryo yonida ishlaydi', () => {
    expect(evaluate(put([0, 0, 'pump'], [5, 5, 'river'])).pumpRate).toBe(0);
    expect(evaluate(put([0, 0, 'pump'], [1, 0, 'river'])).pumpRate).toBeGreaterThan(0);
  });
});

describe('sinov fazasi', () => {
  const region = REGIONS[1];
  it("bo'sh kataklar cho'lga aylanadi", () => expect(startTrial(emptyBoard(), region).stats.deserts).toBe(N * N));
  it("tog'lar qatori bo'ronni to'liq to'xtatadi", () => {
    const b = put(...Array.from({ length: N }, (_, x): [number, number, Tile] => [x, 3, 'mountain']));
    expect(runStorm(startTrial(b, region), 0).damage).toBe(0);
  });
  it("ortiqcha suv o'rmon qalqoniga o'tadi", () => {
    const t = startTrial(Array(N * N).fill('river'), region), r = runDrought(t, 0);
    expect(r.damage).toBe(0);
    expect(r.next.shield).toBeCloseTo(t.shield + r.surplus);
  });
  it("tozalanmagan smog Baxtni kamaytiradi, Baxt 0 bo'lsa mag'lubiyat", () => {
    const t = startTrial(Array(N * N).fill('factory'), region), r = runSmog(t, 0, 0);
    expect(r.held).toBe(false);
    expect(finish(r.next).win).toBe(false);
  });
});
