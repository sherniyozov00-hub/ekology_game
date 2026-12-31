import { describe, expect, it } from 'vitest';
import { FIELDS, VALLEY, riverX } from '../src/config';
import { BARE_R, BARRENS, DUMPS, DUMP_R, EKO, FIRES, FLAMES, RECYCLE, SITES, burnStep, clean, douse, dropWaste, ekoNeed, flameAt, green, health, holes, itemAt, loadWaste, planted, settleSites, sick, valley, wasteOn } from '../src/eko';
import { loadMax, newFarm, nextTask, pack, upgrade, type Farm } from '../src/farm';
import { hired } from '../src/haul';
import { nearWater, onDirt, onRoad, roadGap } from '../src/map';

const all = [...DUMPS.map(d => ({ ...d, r: DUMP_R })), ...BARRENS.map(d => ({ ...d, r: BARE_R })), ...FIRES.map(d => ({ ...d, name: 'olov', r: 6 })), { ...RECYCLE, name: 'qayta ishlash', r: 9 }];
const haul = (fm: Farm, k: number) => { fm.tool = 'cart'; for (let q = 0; q < 9 && clean(fm, k) < 1; q++) { while (loadWaste(fm, DUMPS[k].x, DUMPS[k].z, loadMax(fm))); while (dropWaste(fm, RECYCLE.x, RECYCLE.z)); } };
const plantAll = (fm: Farm, k: number, g = 1) => { for (const [x, z] of holes(k)) fm.trees.push({ x, z, g, kind: 1 }); };
describe('yashil vodiy', () => {
  it("joylar yo'l, dala, suv ustiga tushmaydi va xarita ichida", () => {
    for (const d of all) for (let a = 0; a < 6.28; a += 0.4) for (const q of [0, 0.5, 1]) { const x = d.x + Math.cos(a) * d.r * q, z = d.z + Math.sin(a) * d.r * q, n = `${d.name} ${x.toFixed(0)},${z.toFixed(0)}`; expect(onRoad(x, z, 1.5), n).toBe(false); expect(nearWater(x, z, 0.5), n).toBe(false); expect(FIELDS.some(f => x > f.x - 3 && x < f.x + f.w + 3 && z > f.z - 3 && z < f.z + f.h + 3), n).toBe(false); expect(Math.abs(x - riverX(z)), n).toBeGreaterThan(12); expect(Math.hypot(x, z)).toBeLessThan(VALLEY - 12); if (d.name !== 'qayta ishlash') expect(onDirt(x, z), n).toBe(false); }
    for (const d of all) expect(roadGap(d.x, d.z), d.name).toBeLessThan(135);
  });
  it("nihollar orasidan traktor o'tadi, to'plar bir-birining ustida emas", () => {
    for (let k = 0; k < BARRENS.length; k++) for (const [i, a] of holes(k).entries()) for (const [j, b] of holes(k).entries()) if (i !== j) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(7);
    DUMPS.forEach((d, k) => { for (let i = 0; i < d.n; i++) { const a = itemAt(k, i); expect(Math.hypot(a[0] - d.x, a[1] - d.z)).toBeLessThan(DUMP_R); for (let j = 0; j < i; j++) { const b = itemAt(k, j); expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(1.1); } } });
  });
  it("chiqindi aravaga yuklanadi, boshqa yukka aralashmaydi, sotilmaydi va qayta ishlashda pul beradi", () => {
    const fm = newFarm(), m = fm.coins; fm.tool = 'plow'; expect(loadWaste(fm, DUMPS[0].x, DUMPS[0].z, 8)).toBe(null); fm.tool = 'cart'; fm.cart = ['sabzi']; expect(loadWaste(fm, DUMPS[0].x, DUMPS[0].z, 8)).toBe(null); fm.cart = []; expect(loadWaste(fm, 0, 0, 8)).toBe(null);
    for (let i = 0; i < 8; i++) expect(loadWaste(fm, DUMPS[0].x, DUMPS[0].z, 8)).toEqual([0, 11 - i]); expect(loadWaste(fm, DUMPS[0].x, DUMPS[0].z, 8)).toBe(null); expect(wasteOn(fm)).toBe(8); expect(hired(fm)).toBe(true); expect(nextTask(fm, { x: 0, z: 0 })!.kind).toBe('waste');
    expect(dropWaste(fm, 0, 0)).toBe(0); while (dropWaste(fm, RECYCLE.x, RECYCLE.z)); expect(fm.coins).toBe(m + 8 * EKO.unit); expect(fm.cart).toHaveLength(0); expect(hired(fm)).toBe(false); expect(clean(fm, 0)).toBeCloseTo(8 / 12);
  });
  it("joy tugasa mukofot bir marta beriladi, hammasi tugasa vodiy sog'ayadi", () => {
    const fm = newFarm(), a = valley(fm); expect(a).toBeLessThan(0.4); haul(fm, 0); const r = settleSites(fm)!; expect(r.id).toBe('d0'); expect(r.coins).toBe(EKO.dump); expect(settleSites(fm)).toBe(null); expect(valley(fm)).toBeGreaterThan(a); expect(health(fm).water).toBeGreaterThan(0.5);
    for (const k of [1, 2, 3]) haul(fm, k); for (const k of [0, 1, 2]) plantAll(fm, k); let last = null; for (let r2 = settleSites(fm); r2; r2 = settleSites(fm)) last = r2; expect(last!.all).toBe(true); expect(fm.eko.paid).toHaveLength(SITES.length); fm.litter = []; fm.up.push('solar', 'drip'); expect(valley(fm)).toBeGreaterThan(0.85); expect(ekoNeed(fm, 8, true)).toBe(null);
  });
  it("bemor joyda o't yo'q, davolangach qaytadi", () => { const fm = newFarm(); expect(sick(fm, DUMPS[1].x, DUMPS[1].z)).toBe(1); expect(sick(fm, BARRENS[0].x, BARRENS[0].z)).toBe(1); expect(sick(fm, 30, -30)).toBe(0); haul(fm, 1); plantAll(fm, 0, 0); expect(planted(fm, 0)).toBe(9); expect(sick(fm, DUMPS[1].x, DUMPS[1].z)).toBe(0); expect(green(fm, 0)).toBeCloseTo(0.4); expect(sick(fm, BARRENS[0].x, BARRENS[0].z)).toBeCloseTo(0.6); });
  it("yong'in birinchi sotuvdan keyin chiqadi, purkagich o'chiradi, suv ketadi", () => {
    const fm = newFarm(); for (let i = 0; i < 3000; i++) burnStep(fm, 1, 0, () => 0.3); expect(fm.eko.fire).toBe(null); fm.log.sold = 1; let lit = false; for (let i = 0; i < 1200 && !lit; i++) lit = burnStep(fm, 1, 0, () => 0.3); expect(lit).toBe(true); for (let i = 0; i < 120; i++) burnStep(fm, 1, 0); expect(fm.eko.fire!.hp.every(v => v > 0.9)).toBe(true); const n = valley(fm), m = fm.coins, w = fm.water; expect(nextTask(fm, { x: 0, z: 0 })).toMatchObject({ kind: 'fire', tool: 'sprayer' });
    let done = false; for (let pass = 0; pass < 4 && !done; pass++) for (let t = -10; t < 10 && !done; t += 3.7 / 60) done = douse(fm, FIRES[1].x + (pass % 2 ? 2.5 : -2.5), FIRES[1].z + t, 0, 6, 1 / 60).done; expect(done).toBe(true); expect(fm.eko.fire).toBe(null); expect(fm.eko.out).toBe(1); expect(fm.coins).toBe(m + EKO.fire); expect(w - fm.water).toBeGreaterThan(3); expect(w - fm.water).toBeLessThan(45); expect(valley(fm)).toBeGreaterThan(n); expect(flameAt(0, FLAMES - 1)).toHaveLength(2);
  });
  it("yomg'ir yong'inni o'zi o'chiradi", () => { const fm = newFarm(); fm.eko.fire = { k: 0, hp: Array(FLAMES).fill(1) }; for (let i = 0; i < 20; i++) burnStep(fm, 1, 1); expect(fm.eko.fire).toBe(null); expect(fm.eko.out).toBe(0); });
  it("saqlanadi va eski o'yin ham ochiladi", () => { const fm = newFarm(); haul(fm, 0); fm.eko.fire = { k: 2, hp: Array(FLAMES).fill(0.5) }; const r = upgrade(JSON.parse(JSON.stringify(pack(fm)))); expect(r.eko.dump[0]).toBe(12); expect(r.eko.fire!.k).toBe(2); const old = JSON.parse(JSON.stringify(pack(newFarm()))); delete old.eko; expect(upgrade(old).eko.dump).toEqual([0, 0, 0, 0]); });
});
