import { describe, expect, it } from 'vitest';
import { loadMax, newFarm, nextTask, upgrade } from '../src/farm';
import { PER_DAY, SPOTS, acceptHaul, dropHaul, fillHauls, haulGoal, haulStop, hired, meters } from '../src/haul';
import { orderAt } from '../src/orders';

const day = (d: number) => { const fm = newFarm(); fm.tool = 'cart'; fm.daily.day = d; fillHauls(fm); return fm; };
describe('yuk tashish', () => {
  it("har kuni to'rtta ish chiqadi, manzillari har xil va yaqin emas", () => {
    for (let d = 20800; d < 21000; d++) { const { list } = day(d).hauls; expect(list).toHaveLength(PER_DAY); for (const o of list) { expect(o.from).not.toBe(o.to); expect(meters(o)).toBeGreaterThan(80); expect(o.pay).toBeGreaterThan(1.5e6); expect(o.pay).toBeLessThan(9e6); } }
  });
  it("shu kuni ro'yxat qaytadan to'lmaydi", () => { const fm = day(20900); acceptHaul(fm, 0); fillHauls(fm); expect(fm.hauls.list).toHaveLength(PER_DAY - 1); });
  it('olib borib topshirsa, haqi beriladi', () => {
    const fm = day(20900), pay = fm.hauls.list[0].pay, was = fm.coins; expect(acceptHaul(fm, 0)).toBe(true); expect(acceptHaul(fm, 0)).toBe(false);
    const a = haulGoal(fm)!; expect(nextTask(fm, { x: 0, z: 0 })).toMatchObject({ kind: 'haul', x: a.x, z: a.z }); expect(haulStop(fm, a.x + 40, a.z)).toBe('far');
    fm.cart = ['beda']; expect(haulStop(fm, a.x, a.z)).toBe('full'); fm.cart = []; expect(haulStop(fm, a.x, a.z)).toBe('loaded'); expect(fm.cart).toHaveLength(4); expect(hired(fm)).toBe(true);
    const b = haulGoal(fm)!; expect(b).not.toBe(a); expect(haulStop(fm, b.x, b.z)).toBe('paid'); expect(fm.coins).toBe(was + pay); expect(fm.cart).toHaveLength(0); expect(fm.hauls.on).toBeNull();
  });
  it("mijozning yukini buyurtmaga topshirib bo'lmaydi", () => {
    const fm = day(20900); acceptHaul(fm, 0); const a = haulGoal(fm)!; haulStop(fm, a.x, a.z); fm.orders.list = [{ who: 0, crop: fm.cart[0], need: 4, have: 0, k: 1.4 }]; expect(orderAt(fm, SPOTS[0].x, SPOTS[0].z)).toBe(-1);
  });
  it("bekor qilinsa, yuk qaytadi va ish ro'yxatda qoladi", () => { const fm = day(20900); acceptHaul(fm, 1); const a = haulGoal(fm)!; haulStop(fm, a.x, a.z); dropHaul(fm); expect(fm.cart).toHaveLength(0); expect(fm.hauls.list).toHaveLength(PER_DAY); expect(fm.hauls.list[0].got).toBe(false); });
  it('kichik aravaga katta yuk ortilmaydi', () => { const fm = day(20900); fm.garage.push(10); fm.tractor = 10; expect(loadMax(fm)).toBe(4); const i = fm.hauls.list.findIndex(o => o.n === 8); acceptHaul(fm, i); const a = haulGoal(fm)!; expect(haulStop(fm, a.x, a.z)).toBe('small'); });
  it("eski saqlangan o'yin ochiladi", () => { const old = JSON.parse(JSON.stringify(newFarm())); delete old.hauls; expect(upgrade(old).hauls.on).toBeNull(); });
});
