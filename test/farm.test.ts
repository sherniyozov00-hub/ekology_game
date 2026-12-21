import { describe, expect, it } from 'vitest';
import { CROPS, FIELDS, RULES, STORAGE } from '../src/config';
import { cellPos, fieldAt, grow, nature, newFarm, nextTask, work, type Farm } from '../src/farm';

/** Dalani boshidan oxirigacha yo'l-yo'l qilib o'tadi */
const sweep = (fm: Farm, k = 0) => { const d = FIELDS[k]; let bales = 0; for (let z = d.z + 2.5; z < d.z + d.h + 2; z += 5) for (let x = d.x; x <= d.x + d.w; x += 0.5) if (work(fm, x, z, Math.PI / 2, 2.9).bale) bales++; return bales; };

describe('dala', () => {
  it('pishgan beda press bo\'ladi va qayta o\'sadi', () => {
    const fm = newFarm(), n = fm.fields[0].s.length, b = sweep(fm);
    expect(b).toBe(Math.floor(n / RULES.cellsPerBale)); expect(fm.bales.every(x => x.c === 'beda')).toBe(true);
    expect(fm.fields[0].s.every(s => s === 2)).toBe(true); grow(fm, CROPS.beda.grow * 1.3); expect(fm.fields[0].g.every(g => g === 1)).toBe(true);
  });
  it("borona, seyalka, press: bug'doydan somon chiqadi", () => {
    const fm = newFarm(); fm.fields[1].own = true;
    fm.tool = 'planter'; sweep(fm, 1); expect(fm.fields[1].s.every(s => s === 0)).toBe(true);
    fm.tool = 'harrow'; sweep(fm, 1); expect(fm.fields[1].s.every(s => s === 1)).toBe(true);
    fm.tool = 'planter'; sweep(fm, 1); expect(fm.fields[1].s.every(s => s === 2)).toBe(true);
    fm.tool = 'baler'; expect(sweep(fm, 1)).toBe(0); grow(fm, CROPS.bugdoy.grow * 1.3); expect(sweep(fm, 1)).toBeGreaterThan(8);
    expect(fm.bales[0].c).toBe('bugdoy'); expect(fm.fields[1].s.every(s => s === 0)).toBe(true);
  });
  it("sotib olinmagan yerda ishlab bo'lmaydi, pishayotgan ekin boronaga chidaydi", () => {
    const fm = newFarm(); fm.tool = 'harrow'; sweep(fm, 1); expect(fm.fields[1].s.every(s => s === 0)).toBe(true);
    sweep(fm, 0); expect(fm.fields[0].s.every(s => s === 2)).toBe(true);
  });
  it('katak joyi dala ichida', () => { FIELDS.forEach((_, k) => { const [x, z] = cellPos(k, 7); expect(fieldAt(x, z)).toBe(k); }); });
});
describe('maslahat va tabiat', () => {
  it("press → arava → g'aramxona tartibida yetaklaydi", () => {
    const fm = newFarm(); expect(nextTask(fm, STORAGE)).toMatchObject({ tool: 'baler', kind: 'work' });
    sweep(fm); expect(nextTask(fm, STORAGE)).toMatchObject({ tool: 'cart', kind: 'bale' });
    fm.cart = Array(RULES.cartLoad).fill('beda'); expect(nextTask(fm, STORAGE)).toMatchObject({ kind: 'store' });
  });
  it('axlat tabiatni kamaytiradi, daraxt oshiradi', () => {
    const fm = newFarm(), a = nature(fm); fm.litter = [{ x: 0, z: 0, rot: 0 }]; expect(nature(fm)).toBeLessThan(a);
    fm.litter = []; fm.trees = [{ x: 0, z: 0, g: 1, kind: 0 }]; expect(nature(fm)).toBeGreaterThan(a);
  });
});
