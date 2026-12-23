import { describe, expect, it } from 'vitest';
import { AYVON, FIELDS, GARAGE, HALL, PENS, START, VALLEY, riverX } from '../src/config';
import { jetsOf } from '../src/irrigation';
import { BASES, CANALS, CROSSES, FLUMES, PADS, PUMPS, ROADS, TRACKS, nearWater, onDirt, onRoad, roadGap } from '../src/map';

const inside = (f: { x: number; z: number; w: number; h: number }, x: number, z: number, m: number) => x > f.x - m && x < f.x + f.w + m && z > f.z - m && z < f.z + f.h + m;
describe('karta', () => {
  it("dalalar yo'l, kanal, lotok va daryo ustiga tushmaydi", () => {
    FIELDS.forEach((f, k) => { for (let x = f.x; x <= f.x + f.w; x += 2) for (let z = f.z; z <= f.z + f.h; z += 2) { expect(onRoad(x, z, 1), `yo'l ${k}`).toBe(false); expect(onDirt(x, z, -0.2), `dala yo'li ${k} ${x},${z}`).toBe(false); expect(nearWater(x, z, 0.4), `suv ${k} ${x},${z}`).toBe(false); expect(Math.abs(x - riverX(z)), `daryo ${k}`).toBeGreaterThan(13); expect(Math.hypot(x, z)).toBeLessThan(VALLEY - 20); } });
  });
  it("lotok va kanallar yo'lni kesmaydi", () => {
    for (const l of [...CANALS, ...FLUMES]) for (let i = 1; i < l.length; i++) for (let t = 0; t <= 1; t += 0.004) { const x = l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, z = l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t; expect(onRoad(x, z, 1), `asfalt ${x},${z}`).toBe(false); expect(onDirt(x, z, 0.6), `tuproq yo'l ${x.toFixed(0)},${z.toFixed(0)}`).toBe(false); }
  });
  it('binolar dalaga tegmaydi', () => { for (const b of BASES) for (const f of FIELDS) expect(inside(f, b.x, b.z, 10)).toBe(false); for (const p of PUMPS) for (const f of FIELDS) expect(inside(f, p.x, p.z, 4)).toBe(false); for (const p of Object.values(PENS)) expect(onRoad(p.x0, p.z1, 2)).toBe(false); });
  it("har bir dalaga yo'l boradi", () => { for (const f of FIELDS) { let near = 1e9; for (let x = f.x - 15; x <= f.x + f.w + 15; x += 1.5) for (let z = f.z - 15; z <= f.z + f.h + 15; z += 1.5) if (onRoad(x, z) || onDirt(x, z)) near = Math.min(near, Math.hypot(Math.max(f.x - x, 0, x - f.x - f.w), Math.max(f.z - z, 0, z - f.z - f.h))); expect(near, `${f.x},${f.z}`).toBeLessThan(15); } });
  it('chorrahalar soni va turi', () => { expect(CROSSES).toHaveLength(9); expect(CROSSES.filter(c => +c.e + +c.w + +c.n + +c.s === 4)).toHaveLength(5); expect(CROSSES.filter(c => +c.e + +c.w + +c.n + +c.s === 2)).toHaveLength(4); expect(ROADS).toHaveLength(6); expect(roadGap(30, 12)).toBe(12); expect(TRACKS.length).toBeGreaterThan(10); expect(PADS.length).toBeGreaterThan(8); });
  it("boshlanish joyi garaj ichida", () => { expect(Math.abs(START.x - GARAGE.x)).toBeLessThan(GARAGE.w / 2); expect(Math.abs(START.z - GARAGE.z)).toBeLessThan(GARAGE.h / 2); expect(HALL.x).toBe(GARAGE.x); expect(AYVON.w).toBeGreaterThan(30); });
});

it("sug'orish suvi yo'lga emas, faqat dalaga tushadi", () => { let bad: string[] = []; FIELDS.forEach((d, k) => { if (d.rig) return; for (const j of jetsOf(k)) for (let u = -1; u <= 1; u += 0.25) for (const q of [0.5, 0.75, 1]) { const a = j.a + (j.mid ?? 0) + u * j.wide / 2, x = j.x + Math.sin(a) * j.far * q, z = j.z + Math.cos(a) * j.far * q, o = Math.max(d.x - x, x - d.x - d.w, d.z - z, z - d.z - d.h); if (o > 1.2) bad.push(`${k}: ${o.toFixed(1)} u${u} q${q}`); } }); expect(bad.slice(0, 8)).toEqual([]); });
