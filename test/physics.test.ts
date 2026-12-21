import { describe, expect, it } from 'vitest';
import { GROUND, Vehicle, stepBale, type Env, type Rig, type Surface } from '../src/physics';

const rig: Rig = { mass: 2500, axle: 2.9, drag: 9000, body: [{ x: 0, z: -2.9, r: 1.5 }] };
const world = (o: Partial<Env> & { kind?: Surface } = {}): Env => ({ height: () => 0, surface: () => o.kind ?? 'road', hit: () => null, allowed: () => true, ...o });
const go = (env: Env, gas: number, turn: number, sec: number, v = new Vehicle(), p = { x: 0, z: 0, a: 0 }, work = false) => { for (let t = 0; t < sec; t += 1 / 60) v.step(p, env, rig, gas, turn, 1 / 60, work); return { v, p }; };

describe('haydash', () => {
  it("asfaltda tezroq, haydalgan yerda sekinroq yuradi", () => {
    const a = go(world(), 1, 0, 15).v.v, b = go(world({ kind: 'soil' }), 1, 0, 15).v.v;
    expect(a).toBeGreaterThan(11); expect(a).toBeLessThanOrEqual(GROUND.road.top + 0.1); expect(b).toBeLessThan(GROUND.soil.top + 0.1); expect(b).toBeGreaterThan(5);
  });
  it("bir zumda emas, asta tezlashadi", () => { const v = go(world(), 1, 0, 1).v.v; expect(v).toBeGreaterThan(0.8); expect(v).toBeLessThan(6); });
  it("tormoz to'xtatadi, gazsiz o'zi sekinlaydi", () => {
    const r = go(world(), 1, 0, 10); go(world(), 0, 0, 14, r.v, r.p); expect(r.v.v).toBe(0);
    const q = go(world(), 1, 0, 10); go(world(), -1, 0, 2.4, q.v, q.p); expect(q.v.v).toBeLessThan(0.2); go(world(), -1, 0, 4, q.v, q.p); expect(q.v.v).toBeLessThan(-2);
  });
  it("o'ngga buriladi va joyida aylanadi", () => { const { p } = go(world({ kind: 'grass' }), 0.5, 1, 4); expect(p.a).toBeLessThan(-0.8); expect(p.x).toBeLessThan(0); });
  it('qiyalikka qiyinroq chiqadi, joyida turganda sirpanib ketmaydi', () => {
    const hill = world({ height: (_x, z) => z * 0.2, kind: 'grass' }), flat = go(world({ kind: 'grass' }), 1, 0, 3).p.z;
    expect(go(hill, 1, 0, 3).p.z).toBeLessThan(flat); const mild = world({ height: (_x, z) => z * 0.08, kind: 'grass' }); expect(Math.abs(go(mild, 0, 0, 5).p.z)).toBeLessThan(0.05);
  });
  it("devordan o'tib ketmaydi, zarba seziladi", () => {
    const wall = world({ hit: (_x, z, r) => (z + r > 40 ? { nx: 0, nz: -1, depth: z + r - 40 } : null) }), v = new Vehicle(), p = { x: 0, z: 0, a: 0 }; let bang = 0;
    for (let t = 0; t < 12; t += 1 / 60) { v.step(p, wall, rig, 1, 0, 1 / 60, false); bang = Math.max(bang, v.bang); }
    expect(p.z).toBeLessThan(36.2); expect(bang).toBeGreaterThan(3); expect(Math.abs(v.v)).toBeLessThan(1);
  });
  it("osma notekis yerda ham barqaror", () => {
    const rough = world({ kind: 'soil', height: (x, z) => Math.sin(x * 3) * 0.06 + Math.sin(z * 5) * 0.06 }), { v } = go(rough, 1, 0.3, 20);
    expect(Math.abs(v.pitch)).toBeLessThan(0.25); expect(Math.abs(v.roll)).toBeLessThan(0.25); expect(Math.abs(v.y)).toBeLessThan(0.3);
  });
});
describe('press', () => {
  it("itarilsa dumalaydi va to'xtaydi", () => {
    const b = { x: 0, z: 0, rot: 0, vx: 0, vz: 3 }; let on = true, n = 0; while (on && n++ < 2000) on = stepBale(b, world(), 1 / 60, []);
    expect(b.z).toBeGreaterThan(2); expect(b.z).toBeLessThan(8); expect(on).toBe(false);
  });
});
