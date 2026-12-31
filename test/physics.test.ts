import { describe, expect, it } from 'vitest';
import { OUTLINE, rim } from '../src/outline';
import { GROUND, MOTO, Vehicle, partBales, stepBale, type Env, type Rig, type Surface } from '../src/physics';

const rig: Rig = { mass: 2500, axle: 2.9, drag: 9000, body: [{ x: 0, z: -2.9, r: 1.5 }] };
const world = (o: Partial<Env> & { kind?: Surface } = {}): Env => ({ height: () => 0, surface: () => o.kind ?? 'road', hit: () => null, allowed: () => true, ...o });
const go = (env: Env, gas: number, turn: number, sec: number, v = new Vehicle(), p = { x: 0, z: 0, a: 0 }, work = false) => { for (let t = 0; t < sec; t += 1 / 60) v.step(p, env, rig, gas, turn, 1 / 60, work); return { v, p }; };

describe('haydash', () => {
  it("asfaltda tezroq, haydalgan yerda sekinroq yuradi", () => {
    const a = go(world(), 1, 0, 15).v.v, b = go(world({ kind: 'soil' }), 1, 0, 15).v.v;
    expect(a).toBeGreaterThan(8); expect(a).toBeLessThanOrEqual(GROUND.road.top + 0.1); expect(b).toBeLessThan(GROUND.soil.top + 0.1); expect(b).toBeGreaterThan(3); expect(a * 3.6, 'oddiy traktor 31 km/soatdan oshmaydi').toBeLessThan(32);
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
    expect(p.z).toBeLessThan(36.4); expect(bang).toBeGreaterThan(3); expect(Math.abs(v.v)).toBeLessThan(1);
  });
  it("osma notekis yerda ham barqaror", () => {
    const rough = world({ kind: 'soil', height: (x, z) => Math.sin(x * 3) * 0.06 + Math.sin(z * 5) * 0.06 }), { v } = go(rough, 1, 0.3, 20);
    expect(Math.abs(v.pitch)).toBeLessThan(0.25); expect(Math.abs(v.roll)).toBeLessThan(0.25); expect(Math.abs(v.y)).toBeLessThan(0.3);
  });
});
describe('muravey', () => {
  const none: Rig = { mount: true, mass: 40, axle: -0.9, drag: 0, body: [] }, run = (env: Env, gas: number, turn: number, sec: number, k = 0) => { const v = new Vehicle(), p = { x: 0, z: 0, a: 0 }; v.car = MOTO[k]; v.place(p, env); let r = 0; for (let t = 0; t < sec; t += 1 / 60) { v.step(p, env, none, gas, turn, 1 / 60, false); r = Math.max(r, Math.abs(v.roll)); } return { v, p, r }; };
  it("yengil: tez tezlashadi, tik burilishda ag'darilmaydi, g'adir-budirda barqaror", () => {
    for (const k of [0, 1]) { const a = run(world(), 1, 0, 14, k); expect(a.v.v).toBeGreaterThan(9.5); expect(a.v.v * 3.6).toBeLessThan(46); const b = run(world({ kind: 'soil', height: (x, z) => Math.sin(x * 3) * 0.06 + Math.sin(z * 5) * 0.06 }), 1, 1, 12, k); expect(b.r).toBeLessThan(0.4); expect(Number.isFinite(b.p.x)).toBe(true); }
  });
  it("devordan o'tib ketmaydi", () => { const wall = world({ hit: (_x, z, r) => (z + r > 40 ? { nx: 0, nz: -1, depth: z + r - 40 } : null) }); expect(run(wall, 1, 0, 12).p.z).toBeLessThan(37.7); });
});

describe('press', () => {
  it("itarilsa dumalaydi va to'xtaydi", () => {
    const b = { x: 0, z: 0, rot: 0, vx: 0, vz: 3 }; let on = true, n = 0; while (on && n++ < 2000) on = stepBale(b, world(), 1 / 60, []);
    expect(b.z).toBeGreaterThan(2); expect(b.z).toBeLessThan(8); expect(on).toBe(false);
  });
});
describe('osma vosita', () => {
  const plow: Rig = { ...rig, mount: true };
  it("traktor bilan birga buriladi, orqaga yurganda buklanmaydi", () => {
    const v = new Vehicle(), p = { x: 0, z: 0, a: 0 }; for (let i = 0; i < 600; i++) { v.step(p, world({ kind: 'dirt' }), plow, i < 300 ? 1 : -1, 1, 1 / 60, false); expect(Math.abs(Math.sin(p.a - v.trail))).toBeLessThan(0.12); }
  });
  it("tuproqda turganda aylanasi kattaroq bo'ladi", () => {
    const run = (w: boolean) => { const v = new Vehicle(), p = { x: 0, z: 0, a: 0 }; v.cap = 2.5; for (let i = 0; i < 360; i++) v.step(p, world({ kind: 'soil' }), plow, 1, 1, 1 / 60, w); return Math.abs(p.a); }; expect(run(true)).toBeLessThan(run(false) * 0.8);
  });
});
describe('qisilib qolish', () => {
  const ring = (posts: number[][]) => world({ kind: 'grass', hit: (x, z, r) => { let best: { nx: number; nz: number; depth: number } | null = null; for (const [a, b] of posts) { const d = Math.hypot(x - a, z - b), k = r + 0.3 - d; if (k > 0 && (!best || k > best.depth)) best = { nx: (x - a) / d, nz: (z - b) / d, depth: k }; } return best; } });
  /** Vosita va traktorning to'siqqa eng ko'p botgani */
  const deepest = (e: Env, r: Rig, drive: (t: number, v: Vehicle) => [number, number], sec: number) => { const v = new Vehicle(), p = { x: 0, z: 0, a: 0 }; v.place(p, e); let tool = 0, body = 0; for (let t = 0; t < sec; t += 1 / 60) { const [g, s] = drive(t, v); v.step(p, e, r, g, s, 1 / 60, false); const S = Math.sin(v.trail), C = Math.cos(v.trail), hx = p.x - Math.sin(p.a) * 1.2, hz = p.z - Math.cos(p.a) * 1.2; for (const b of r.body) tool = Math.max(tool, e.hit(hx + S * b.z + C * b.x, hz + C * b.z - S * b.x, b.r)?.depth ?? 0); for (const b of v.car.body) body = Math.max(body, e.hit(p.x + Math.sin(p.a) * b.z, p.z + Math.cos(p.a) * b.z, b.r)?.depth ?? 0); } return { tool, body, p, v }; };
  const plug: Rig = { key: 'p', mount: true, mass: 1700, axle: 3.4, drag: 0, body: rim(OUTLINE.plow[0], 0) }, dlin: Rig = { key: 'd', mass: 2100, axle: 7.4, drag: 0, body: rim(OUTLINE.leveler[0], 0) };
  it("vosita ustun, daraxt va panjaradan o'tib ketmaydi, gaz bosib turilsa ham", () => {
    for (const [n, r] of [['plug', plug], ['dlinnabaza', dlin]] as [string, Rig][]) for (const posts of [[[0, -11]], [[1.8, -11]], [[2.9, 6]], [[-3, 9]], [[2.6, 5], [-2.8, 12], [3, 19]]]) for (const g of [1, -1]) for (const s of [0, 0.5, -0.5]) { const q = deepest(ring(posts), r, () => [g, s], 14); expect(q.tool, `${n} ${JSON.stringify(posts)} ${g} ${s}`).toBeLessThan(0.12); expect(q.body).toBeLessThan(0.4); }
  });
  it("yon panjaraga tegib qolsa, orqa-oldinga yurib chiqib ketadi", () => {
    for (const r of [plug, dlin]) { const e = ring([[2.6, 7], [2.6, 8.5], [2.6, 10], [-3.2, 7], [-3.2, 9]]), q = deepest(e, r, t => (t < 4 ? [1, 0] : t < 10 ? [-1, 0.1] : [-1, 0]), 16); expect(q.tool).toBeLessThan(0.12); expect(q.p.z).toBeLessThan(-6); }
  });
});
describe("to'satdan harakat yo'q", () => {
  const wall = (z0: number) => world({ kind: 'dirt', hit: (_x, z, r) => (z + r > z0 ? { nx: 0, nz: -1, depth: z + r - z0 } : null) });
  it("ustida to'siq paydo bo'lsa ham turgan traktor otilib ketmaydi", () => { const { p } = go(wall(2), 0, 0, 3); expect(Math.hypot(p.x, p.z)).toBeLessThan(0.05); });
  it("qiyalikda gazsiz turgan traktor yurib ketmaydi", () => { const { p } = go(world({ kind: 'grass', height: (_x, z) => z * 0.2 }), 0, 0, 5); expect(Math.hypot(p.x, p.z)).toBeLessThan(0.05); });
  it("to'xtagach darrov orqaga ketmaydi, tormoz bosib turilsa keyin yuradi", () => { const v = new Vehicle(), p = { x: 0, z: 0, a: 0 }, e = world({ kind: 'road' }); v.place(p, e); for (let i = 0; i < 180; i++) v.step(p, e, rig, 1, 0, 1 / 60, false); let stop = -1, back = -1; for (let i = 0; i < 300; i++) { v.step(p, e, rig, -1, 0, 1 / 60, false); if (stop < 0 && v.v <= 0) stop = i; if (back < 0 && v.v < -0.02) back = i; } expect(back - stop).toBeGreaterThan(28); });
  it("panjaraga qiya tegsa, bo'ylab to'g'rilanib ketaveradi; to'g'ri urilsa to'xtaydi", () => {
    const w = world({ kind: 'dirt', hit: (x, _z, r) => (x + r > 4 ? { nx: -1, nz: 0, depth: x + r - 4 } : null) }), v = new Vehicle(), p = { x: 0, z: 0, a: 0.5 }; v.place(p, w); for (let i = 0; i < 60 * 12; i++) v.step(p, w, rig, 1, 0, 1 / 60, false); expect(Math.abs(p.a)).toBeLessThan(0.12); expect(v.v).toBeGreaterThan(3);
    const q = { x: 0, z: 0, a: Math.PI / 2 }; v.place(q, w); for (let i = 0; i < 60 * 3; i++) v.step(q, w, rig, 1, 0, 1 / 60, false); expect(Math.abs(q.a - Math.PI / 2)).toBeLessThan(0.05); expect(v.speed).toBeLessThan(0.5);
  });
  it("vosita ko'tarilganda tezlik asta oshadi", () => { const v = new Vehicle(), p = { x: 0, z: 0, a: 0 }, e = world({ kind: 'grass' }); v.place(p, e); v.cap = 2.5; for (let i = 0; i < 240; i++) v.step(p, e, rig, 1, 0, 1 / 60, true); expect(v.v).toBeLessThan(2.8); v.cap = 99; let top = 0; for (let i = 0; i < 60; i++) { const a = v.v; v.step(p, e, rig, 1, 0, 1 / 60, false); top = Math.max(top, (v.v - a) * 60); } expect(top).toBeLessThan(2.6); expect(v.v).toBeLessThan(5.2); });
});
describe('presslar', () => {
  it("bir-birining ichiga kirib ketmaydi", () => {
    const a = { x: 0, z: 0, rot: 0, vx: 0, vz: 4 }, b = { x: 0, z: 3, rot: 0, vx: 0, vz: 0 }; for (let i = 0; i < 600; i++) { stepBale(a, world(), 1 / 60, []); stepBale(b, world(), 1 / 60, []); partBales([a, b], [a, b]); }
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1.45); expect(b.z).toBeGreaterThan(3.3);
  });
});
describe('karta cheti', () => {
  const edge = world({ kind: 'grass', allowed: x => x < 20 });
  it("yonlab kelganda chet bo'ylab yuradi, tashqariga chiqmaydi", () => { const v = new Vehicle(), p = { x: 0, z: 0, a: 0.9 }; let max = 0; for (let i = 0; i < 900; i++) { v.step(p, edge, rig, 1, 0, 1 / 60, false); max = Math.max(max, p.x); } expect(max).toBeLessThan(20); expect(p.z).toBeGreaterThan(35); });
  it("to'g'ri kelganda to'xtaydi", () => { const v = new Vehicle(), p = { x: 0, z: 0, a: Math.PI / 2 }; for (let i = 0; i < 900; i++) v.step(p, edge, rig, 1, 0, 1 / 60, false); expect(p.x).toBeLessThan(20); expect(p.x).toBeGreaterThan(14); });
});
