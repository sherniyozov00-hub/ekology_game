import { choose, follow, passes } from '../src/gps';
import { Vehicle, type Env, type Rig } from '../src/physics';
import { CLIENTS, deliver, fillOrders, loadFor, orderAt, rate } from '../src/orders';
import { som } from '../src/som';
import { burn, buyFuel, fine, fuelPrice, litres, mods, neighbour, per100, petrol, ride, room, spec, tank, tankOf, thirst } from '../src/farm';
import { CODE, buyBeast, ready, bestKit, buyKit, fixCost, wearRate } from '../src/farm';
import { LEVELS, board, climb, cleanName, fetchTop, levelOf, rivals, score } from '../src/rating';
import { cleanCode, redeem } from '../src/promo';
import { HALTS, LOOP, route } from '../src/bus';
import { BAY, BAYS, ROAD, fromBay, inBay, onRoad } from '../src/map';
import { describe, expect, it } from 'vitest';
import { cleanPlate, randomPlate, PARTS, PART_IDS } from '../src/tunes';
import { GIFTS, GOALS, WEEK, giftOf, have, roll, takeGift, takeGoal, takeWeek, today, total, waiting, weekOf } from '../src/daily';
import { notes, polite } from '../src/remind';
import { STOCK, COMBINE, isYard, UPS, H, CROPS, FIELDS, STORAGE, RULES, TRACTORS, type CropId, type ToolId } from '../src/config';
import { plowHere, buyPart, fitPart, hasPart, before, buyDori, pest, sellDon, useful, CALM, buySeed, buyWater, claim, enrich, evaporation, growRate, needsWater, newLog, prize, yieldOf, buyTool, buyTractor, buyUp, rainOn, thirsty, waterMax, giveFeed, under, cellAt, halfOf, info, loadMax, pour, useTool, cellPos, fieldAt, flowTime, grow, heavy, nature, newFarm, nextTask, pack, upgrade, work, type Farm, claimLand, away, soon, starter, clock, worth, income, AWAY_MAX, rides } from '../src/farm';

/** Yerni boshidan oxirigacha yo'l-yo'l qilib o'tadi */
const sweep = (fm: Farm, k: number, tool: ToolId) => { fm.tool = tool; const d = FIELDS[k], before = fm.bales.length; for (let z = d.z + 3; z < d.z + d.h + 2; z += 6) for (let x = d.x - 1; x <= d.x + d.w + 1; x += 0.4) work(fm, x, z, Math.PI / 2, 3.5); return fm.bales.length - before; };
/** Urug'i ko'p, hamma ekin bilan ishlasa bo'ladigan ferma */
const rich = () => { const fm = newFarm(); for (const c of Object.keys(CROPS) as CropId[]) fm.seeds[c] = 9999; return fm; };
const beda = (fm: Farm) => { const f = fm.fields[0]; f.s.fill(2); f.c.fill('beda'); f.g.fill(1); f.look.fill(6); return fm; };
const wait = (fm: Farm, sec: number) => { for (let i = 0; i < sec; i++) { fm.fields.forEach((_, k) => { if (fm.wet[k] < 0.5) fm.wet[k] = 0.7; fm.fields[k].hit = 9; }); grow(fm, 300); } };
/** O'rish va press: o'rgich poyani uyum qiladi, press uni o'raydi */
const reap = (fm: Farm, k: number) => { sweep(fm, k, 'mower'); return sweep(fm, k, 'baler'); };
const K = (c: string) => FIELDS.findIndex(f => f.crop === c);

describe('tuning foydasi', () => {
  it("motor, bak, balon va quyosh paneli haydashga ta'sir qiladi", () => {
    const fm = newFarm(); fm.coins = 1e9; const T = TRACTORS[0].tank; expect(tankOf(fm)).toBe(T); buyPart(fm, 'tank', 2); expect(tankOf(fm)).toBe(Math.round(T * 1.8)); buyPart(fm, 'motor', 1); buyPart(fm, 'rack', 2); expect(mods(fm).fuel).toBeCloseTo(0.85 * 0.94, 5); expect(mods(fm).power).toBeLessThan(1);
    buyPart(fm, 'motor', 3); expect(mods(fm).power).toBeCloseTo(1.25, 5); buyPart(fm, 'tyre', 1); expect(mods(fm).grip).toBeGreaterThan(1.1); expect(mods(fm).fast).toBeLessThan(1); fm.tractor = 4; expect(mods(fm).power).toBe(1);
  });
});

describe('bozor', () => {
  it("narx 0,8–1,3 oralig'ida, kun sayin o'zgaradi, sotuvga ta'sir qiladi", () => {
    let same = 0; for (let d = 20000; d < 20100; d++) for (const c of ['sabzi', 'olma', 'beda'] as CropId[]) { const r = rate(c, d); expect(r).toBeGreaterThanOrEqual(0.8); expect(r).toBeLessThanOrEqual(1.3); if (r === rate(c, d + 1)) same++; } expect(same).toBeLessThan(120);
    const fm = newFarm(); expect(worth(['sabzi'], fm)).toBe(CROPS.sabzi.price); fm.daily.day = 20003; expect(worth(['sabzi'], fm)).toBe(Math.round(CROPS.sabzi.price * rate('sabzi', 20003)));
  });
  it("doim uchta har xil buyurtma, topshirilsa bozordan qimmat to'lanadi va yangisi keladi", () => {
    const fm = newFarm(); fm.daily.day = 20003; fillOrders(fm.orders); expect(fm.orders.list.length).toBe(3); expect(new Set(fm.orders.list.map(o => o.who)).size).toBe(3); const o = fm.orders.list[0], c = CLIENTS[o.who]; fm.cart = Array(3).fill(o.crop); fm.cart.push('beda');
    expect(orderAt(fm, c.x + 5, c.z)).toBe(0); expect(orderAt(fm, c.x + 50, c.z)).toBe(-1); const was = fm.coins, r = deliver(fm, 0); expect(r.n).toBe(3); expect(r.full).toBe(false); expect(fm.cart).toEqual(['beda']); expect(fm.coins - was).toBeGreaterThan(worth(Array(3).fill(o.crop), fm) * 1.3);
    fm.store = Array(9).fill(o.crop); fm.cart = []; expect(loadFor(fm, 0, 8)).toBe(o.need - 3); expect(deliver(fm, 0).full).toBe(true); expect(fm.orders.done).toBe(1); expect(fm.orders.list.length).toBe(3); for (let k = 0; k < 200; k++) { fm.orders.list.shift(); fillOrders(fm.orders); expect(new Set(fm.orders.list.map(q => q.crop)).size).toBe(3); }
    expect(upgrade(JSON.parse(JSON.stringify(pack(fm)))).orders.done).toBe(1); const q = JSON.parse(JSON.stringify(pack(fm))); delete q.orders; expect(upgrade(q).orders.list).toEqual([]);
  });
});

describe('GPS', () => {
  it("yo'laklar dalani ochiq joy qoldirmay qoplaydi", () => { for (const size of [26, 30, 44.5, 60, 71, 7]) for (const half of [2.5, 3.2, 3.5, 5, 6]) { const l = passes(size, half); expect(l[0] - half).toBeLessThanOrEqual(0.001); expect(l[l.length - 1] + half).toBeGreaterThanOrEqual(size - 0.001); for (let i = 1; i < l.length; i++) expect(l[i] - l[i - 1]).toBeLessThanOrEqual(half * 1.95); } });
  it("qiya kirgan traktorni yo'lakka qaytaradi", () => {
    const k = 0, d = FIELDS[k], none: Rig = { mount: true, mass: 1500, axle: 2, drag: 3000, body: [] }, env: Env = { height: () => 0, surface: () => 'soil', hit: () => null, allowed: () => true };
    for (const a0 of [0.35, -0.35, Math.PI + 0.3, Math.PI / 2 - 0.3, -Math.PI / 2 + 0.25]) { const p = { x: d.x + d.w * 0.5, z: d.z + d.h * 0.5, a: a0 }, v = new Vehicle(); v.place(p, env); let pass = null as ReturnType<typeof choose>, off = 9; for (let t = 0; t < 14; t += 1 / 60) { pass = choose(k, p.x, p.z, p.a, 2.5, pass); v.step(p, env, none, 0.6, pass ? follow(pass, p.x, p.z, p.a, v.v) : 0, 1 / 60, true); off = Math.abs((pass!.ns ? p.x : p.z) - pass!.at); } expect(off, String(a0)).toBeLessThan(0.12); }
  });
});

describe('muravey', () => {
  const M = TRACTORS.findIndex(t => t.moto);
  it("vosita ulamaydi, o'z kuzovida yuk tashiydi, benzinda yuradi", () => {
    const fm = newFarm(); fm.coins = 1e9; fm.tool = 'plow'; expect(buyTractor(fm, M)).toBe(true); expect(fm.tractor).toBe(M); expect(fm.tool).toBe('cart'); expect(loadMax(fm)).toBe(TRACTORS[M].moto); expect(petrol(fm)).toBe(true); expect(fuelPrice(fm)).toBe(RULES.petrol);
    fm.cart = ['beda', 'beda', 'beda', 'beda']; expect(nextTask(fm, STORAGE)?.kind).toMatch(/store|feed/); ride(fm, 0); expect(loadMax(fm)).toBeGreaterThan(4); expect(petrol(fm)).toBe(false);
    const o = JSON.parse(JSON.stringify(pack(fm))); o.tractor = M; o.tool = 'plow'; expect(upgrade(o).tool).toBe('cart'); expect(COMBINE).toBe(TRACTORS.length);
  });
});

describe('katta dala', () => {
  it("pishgan beda press bo'ladi va qayta o'sadi", () => {
    const fm = beda(newFarm()), n = fm.fields[0].s.length; expect(sweep(fm, 0, 'baler')).toBe(0); expect(sweep(fm, 0, 'mower')).toBe(0); expect(fm.fields[0].s.every(s => s === 5)).toBe(true); expect(info(fm, 0).state).toBe('cut'); expect(Math.abs(sweep(fm, 0, 'baler') - n / CROPS.beda.per)).toBeLessThan(2);
    expect(fm.fields[0].s.every(s => s === 2)).toBe(true); wait(fm, 60); expect(fm.fields[0].g.every(g => g === 1)).toBe(true);
  });
  it("plug, dlinnabaza, selka, suv, press: bug'doydan somon chiqadi", () => {
    const fm = rich(); fm.fields[1].own = true; sweep(fm, 1, 'planter'); expect(fm.fields[1].s.every(s => s === 0)).toBe(true);
    sweep(fm, 1, 'leveler'); expect(fm.fields[1].s.every(s => s === 0)).toBe(true); sweep(fm, 1, 'plow'); expect(fm.fields[1].s.every(s => s === 3)).toBe(true); sweep(fm, 1, 'planter'); expect(fm.fields[1].s.every(s => s === 3)).toBe(true);
    sweep(fm, 1, 'leveler'); expect(fm.fields[1].s.every(s => s === 1)).toBe(true); sweep(fm, 1, 'planter'); expect(fm.fields[1].s.every(s => s === 2)).toBe(true); expect(sweep(fm, 1, 'baler')).toBe(0);
    expect(sweep(fm, 1, 'mower')).toBe(0); expect(fm.don).toBe(0); wait(fm, 70); expect(sweep(fm, 1, 'baler')).toBe(0); expect(reap(fm, 1)).toBeGreaterThan(8); expect(fm.don).toBeGreaterThan(1500); expect(fm.fields[1].s.every(s => s === 0)).toBe(true); const c = fm.coins, n = sellDon(fm); expect(n).toBeGreaterThan(20); expect(fm.coins).toBe(c + n); expect(fm.don).toBe(0); expect(fm.bales.at(-1)!.c).toBe('bugdoy');
  });
  it("borona shart emas, lekin hosilni ko'paytiradi", () => {
    const run = (soft: boolean) => { const fm = rich(); for (const t of (soft ? ['plow', 'harrow', 'leveler', 'planter'] : ['plow', 'leveler', 'planter']) as ToolId[]) sweep(fm, 0, t); fm.fields[0].g.fill(1); fm.fields[0].time = 10; fm.fields[0].sum = 6; reap(fm, 0); return fm.bales.length * CROPS.bugdoy.per + (fm.part.bugdoy ?? 0); };
    expect(run(true)).toBeGreaterThan(run(false) * 1.04);
  });
  it("sotib olinmagan yerda ishlab bo'lmaydi", () => { const fm = newFarm(); sweep(fm, 1, 'plow'); expect(fm.fields[1].s.every(s => s === 0)).toBe(true); });
});
describe('tomorqa', () => {
  it("har bir ekinning o'z yeri bor va ular ustma-ust tushmaydi", () => {
    for (const c of ['sabzi', 'kartoshka', 'piyoz', 'gul', 'olma', 'nihol', 'pomidor', 'tarvuz', 'qovun', 'karam']) expect(isYard(K(c)), c).toBe(true);
    FIELDS.forEach((a, i) => FIELDS.forEach((b, j) => { if (i < j) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.z + a.h <= b.z || b.z + b.h <= a.z).toBe(true); }));
  });
  it("sabzi yashikka yig'iladi, so'ng yana yumshatib ekiladi", () => {
    const fm = newFarm(), k = K('sabzi'); expect(sweep(fm, k, 'baler')).toBe(0); expect(sweep(fm, k, 'digger')).toBe(14); expect(fm.bales.every(b => b.box && b.c === 'sabzi')).toBe(true);
    expect(fm.fields[k].s.every(s => s === 0)).toBe(true); fm.seeds.sabzi = 300; sweep(fm, k, 'plow'); sweep(fm, k, 'leveler'); sweep(fm, k, 'planter'); expect(fm.fields[k].c.every(c => c === 'sabzi')).toBe(true);
  });
  it("olma bog'i haydab tashlanmaydi, hosili qayta pishadi", () => {
    const fm = newFarm(), k = K('olma'); expect(fm.fields[k].s).toHaveLength(16); expect(sweep(fm, k, 'digger')).toBe(0); expect(sweep(fm, k, 'picker')).toBe(8); sweep(fm, k, 'plow'); expect(fm.fields[k].s.every(s => s === 2)).toBe(true);
  });
  it('nihol yeri ekish uchun nihol beradi', () => { const fm = newFarm(), k = K('nihol'); fm.fields[k].g.fill(1); expect(sweep(fm, k, 'digger')).toBe(0); expect(fm.saplings).toBe(14); });
  it('tomorqa yerlari avvalgidan uch barobardan katta', () => { FIELDS.forEach((f, k) => { if (isYard(k)) expect(f.w * f.h).toBeGreaterThanOrEqual(24 * 12 * 3); }); });
  it("eski o'lchamdagi tomorqa ekinlari yangi yerga ko'chadi", () => { const fm = newFarm(), k = K('sabzi'), n = 14 * 6, o = JSON.parse(JSON.stringify(fm)); o.fields[k] = { ...o.fields[k], cols: 14, rows: 6, s: Array.from({ length: n }, (_, i) => (i % 14 < 7 ? 2 : 1)), g: Array(n).fill(0.5), c: Array(n).fill('sabzi'), look: Array(n).fill(2), dir: Array(n).fill(31) }; const f = upgrade(o).fields[k]; expect(f.s.length).toBe(newFarm().fields[k].s.length); expect(f.s[0]).toBe(2); expect(f.s[f.cols - 1]).toBe(1); expect(f.g[0]).toBe(0.5); });
  it('katak joyi teskarisiga ham mos', () => { FIELDS.forEach((_, k) => { const [x, z] = cellPos(k, 7); expect(fieldAt(x, z)).toBe(k); expect(cellAt(k, x, z)).toBe(7); }); });
});
describe('maslahat, tabiat, saqlash', () => {
  it("press → arava → g'aramxona tartibida yetaklaydi", () => {
    const fm = beda(newFarm()); fm.tool = 'baler'; expect(nextTask(fm, STORAGE)).toMatchObject({ tool: 'mower' }); sweep(fm, 0, 'mower'); expect(nextTask(fm, STORAGE)).toMatchObject({ tool: 'baler' }); sweep(fm, 0, 'baler'); expect(nextTask(fm, STORAGE)).toMatchObject({ tool: 'cart', kind: 'bale' });
    fm.cart = Array(RULES.cartLoad).fill('beda'); expect(nextTask(fm, STORAGE)).toMatchObject({ kind: 'store' });
  });
  it("axlat tabiatni kamaytiradi, daraxt oshiradi", () => { const fm = newFarm(), a = nature(fm); fm.litter = [{ x: 0, z: 0, rot: 0 }]; expect(nature(fm)).toBeLessThan(a); fm.litter = []; fm.trees = [{ x: 0, z: 0, g: 1, kind: 0 }]; expect(nature(fm)).toBeGreaterThan(a); });
  it("eski saqlangan o'yin yo'qolmaydi, yangi yerlar qo'shiladi", () => {
    const now = newFarm(), old = { coins: 345, fields: now.fields.slice(0, 5).map(f => ({ ...f, own: true })), bales: [], cart: [], store: [], trees: [], litter: [], tool: 'cart' as const }, fm = upgrade(old);
    expect(fm.coins).toBe(345 * 200000); expect(fm.v).toBe(2); expect(upgrade(JSON.parse(JSON.stringify(pack(fm)))).coins).toBe(345 * 200000); expect(fm.fields).toHaveLength(FIELDS.length); expect(fm.fields[4].own).toBe(true); expect(fm.saplings).toBe(0); expect(fm.fields[K('gul')].own).toBe(true);
  });
});
describe("do'kon", () => {
  it("tanga yetmasa qulf ochilmaydi, yetsa ochiladi va tanga kamayadi", () => {
    const fm = newFarm(); expect(buyTractor(fm, 1)).toBe(false); expect(fm.garage).toEqual([0, 4]); fm.coins = TRACTORS[1].price + 50; expect(buyTractor(fm, 1)).toBe(true); expect(fm.coins).toBe(50); expect(fm.tractor).toBe(1); expect(buyTractor(fm, 1)).toBe(false); expect(fm.coins).toBe(50);
  });
  it("katta vosita keng ishlaydi va kichigiga qaytsa bo'ladi", () => {
    const fm = newFarm(); expect(useTool(fm, 'harrow', true)).toBe(false); fm.coins = 1e9; buyTool(fm, 'harrow'); buyTool(fm, 'cart'); expect(halfOf(fm, 'harrow')).toBe(5); expect(loadMax(fm)).toBe(14); useTool(fm, 'harrow', false); expect(halfOf(fm, 'harrow')).toBe(3.5); expect(fm.big).toContain('harrow');
  });
  it("tanlangan rang eski o'yindan o'tadi", () => { expect(upgrade({ paint: 4 }).paints[0]).toBe(4); });
});
describe("suv va holat", () => {
  it("suvsiz ekin o'smaydi, suv zaxirasi tugaydi va sotib olinadi", () => {
    const fm = rich(); for (const t of ['plow', 'leveler', 'planter'] as ToolId[]) sweep(fm, 0, t); fm.wet[0] = 0.05; for (let i = 0; i < 20; i++) grow(fm, 300); expect(info(fm, 0).grown).toBe(0); expect(info(fm, 0).left).toBe(-1); expect(needsWater(fm, 0)).toBe(true);
    expect(pour(fm, 0)).toBe(true); expect(fm.water).toBe(70); for (let i = 0; i < 20; i++) grow(fm, 300); expect(info(fm, 0).grown).toBeGreaterThan(0.3); expect(fm.water).toBe(70);
    fm.water = 3; fm.wet[0] = 0; expect(pour(fm, 0)).toBe(false); fm.coins = RULES.waterPrice; expect(buyWater(fm)).toBe(true); expect(fm.water).toBe(53); expect(fm.coins).toBe(0); expect(buyWater(fm)).toBe(false);
  });
  it("tomchilatish kam suv oladi, lekin ekin sekinroq yetiladi", () => {
    const run = (m: 'drip' | 'classic') => { const fm = rich(); for (const t of ['plow', 'leveler', 'planter'] as ToolId[]) sweep(fm, 0, t); fm.water = 300; fm.wet[0] = 0.1; fm.fields[0].hit = 9; let t = 0; while (info(fm, 0).state !== 'ripe' && t < 400) { if (needsWater(fm, 0)) pour(fm, 0, m); grow(fm, 300); t++; } return { t, used: 300 - fm.water, y: yieldOf(fm.fields[0]) }; };
    const a = run('classic'), b = run('drip'); expect(b.used).toBeLessThan(a.used * 0.6); expect(b.t).toBeGreaterThan(a.t * 1.08); expect(a.t).toBeLessThan(90); expect(b.t).toBeLessThan(140); expect(b.y).toBeGreaterThan(0.75);
  });
  it("panel holatni to'g'ri aytadi", () => { const fm = rich(), k = K('sabzi'); expect(info(fm, k)).toMatchObject({ crop: 'sabzi', state: 'ripe', stage: 4 }); sweep(fm, k, 'digger'); expect(info(fm, k).state).toBe('empty'); sweep(fm, k, 'plow'); expect(info(fm, k).state).toBe('plowed'); sweep(fm, k, 'leveler'); expect(info(fm, k).state).toBe('tilled'); sweep(fm, k, 'planter'); expect(info(fm, k)).toMatchObject({ state: 'grow', stage: 0 }); });
});
describe('zararkunanda va dori', () => {
  const sown = () => { const fm = rich(); for (const t of ['plow', 'leveler', 'planter'] as ToolId[]) sweep(fm, 0, t); return fm; };
  it("o'sayotgan ekinga tushadi, tarqaladi, o'sishni sekinlashtiradi; dori uni yo'qotadi va qaytarmaydi", () => {
    const fm = sown(), f = fm.fields[0]; expect(f.hit).toBeGreaterThan(0.1); expect(f.hit).toBeLessThan(0.5); fm.wet[0] = 0.7; let hit = -1; for (let i = 0; i < 40 && hit < 0; i++) { fm.wet[0] = 0.7; hit = grow(fm, 300).pest; } expect(hit).toBe(0); expect(pest(f)).toBeGreaterThan(0); const a = pest(f);
    expect(useful(fm, 0, 'sprayer')).toBe(true); expect(nextTask(fm, STORAGE)).toMatchObject({ tool: 'sprayer' }); for (let i = 0; i < 12; i++) { fm.wet[0] = 0.7; f.g.fill(0.4); grow(fm, 300); } expect(pest(f)).toBeGreaterThan(a * 1.4);
    const l = fm.dori.bio; sweep(fm, 0, 'sprayer'); expect(pest(f)).toBe(0); expect(f.bug.every(b => b === -1)).toBe(true); expect(fm.dori.bio).toBe(l - 300); expect(fm.log.spray).toBeGreaterThan(10); expect(fm.chem).toBe(0);
    for (let i = 0; i < 20; i++) { fm.wet[0] = 0.7; f.g.fill(0.4); grow(fm, 300); } expect(pest(f)).toBe(0); expect(useful(fm, 0, 'sprayer')).toBe(false);
  });
  it("kimyoviy dori arzon, lekin tabiat va yer zarar ko'radi", () => { const fm = sown(), n = nature(fm), e = fm.fields[0].fert; fm.coins = RULES.chemPrice; expect(buyDori(fm, 'bio')).toBe(false); expect(buyDori(fm, 'chem')).toBe(true); expect(fm.coins).toBe(0); fm.kind = 'chem'; fm.fields[0].bug.fill(5); sweep(fm, 0, 'sprayer'); expect(nature(fm)).toBeLessThan(n - 0.03); expect(fm.fields[0].fert).toBeLessThan(e - 0.05); });
  it("zararkunanda bosgan ekin sekinroq o'sadi va kam hosil beradi", () => { const run = (b: number) => { const fm = sown(), f = fm.fields[0]; f.hit = 9; f.bug.fill(b); let t = 0; while (info(fm, 0).state !== 'ripe' && t < 400) { fm.wet[0] = 0.7; grow(fm, 300); t++; } return [t, yieldOf(f)]; }; const [t0, y0] = run(-1), [t1, y1] = run(9); expect(t1).toBeGreaterThan(t0 * 1.7); expect(y1).toBeLessThan(y0 * 0.6); });
  it("dori tugasa sepilmaydi", () => { const fm = sown(); fm.dori = { bio: 0, chem: 0 }; fm.fields[0].bug.fill(3); fm.tool = 'sprayer'; const [x, z] = cellPos(0, 30), r = work(fm, x, z, 0, 6); expect(r.dry).toBe(true); expect(r.cells).toBe(0); });
});
describe("vosita qachon o'zi tushadi", () => {
  it("ish bor bo'lsagina: plug o'sayotgan ekinni buzmaydi, har vosita o'z navbatida", () => {
    const fm = rich(); const can = () => (['plow', 'leveler', 'planter', 'mower', 'baler'] as ToolId[]).filter(t => useful(fm, 0, t)); expect(can()).toEqual(['plow']); expect(before(fm, 0, 'planter')).toBe('plow'); sweep(fm, 0, 'plow'); expect(can()).toEqual(['leveler']); expect(before(fm, 0, 'planter')).toBe('leveler');
    sweep(fm, 0, 'leveler'); expect(can()).toEqual(['planter']); sweep(fm, 0, 'planter'); fm.fields[0].g.fill(0.5); expect(can()).toEqual([]); expect(before(fm, 0, 'mower')).toBe('wait'); expect(before(fm, 0, 'plow')).toBe('wait'); fm.fields[0].g.fill(1); expect(can()).toEqual(['mower']); expect(before(fm, 0, 'baler')).toBe('mower'); sweep(fm, 0, 'mower'); expect(can()).toEqual(['baler']); expect(before(fm, 0, 'plow')).toBe('baler'); sweep(fm, 0, 'baler'); expect(can()).toEqual(['plow']); expect(useful(fm, K('olma'), 'picker')).toBe(true); expect(before(fm, K('olma'), 'digger')).toBe('picker');
  });
  it("disk borona poyali yerni ham ekishga tayyorlaydi", () => { const fm = rich(); sweep(fm, 0, 'harrow'); expect(fm.fields[0].s.every(s => s === 4)).toBe(true); expect(info(fm, 0).state).toBe('tilled'); sweep(fm, 0, 'planter'); expect(fm.fields[0].s.every(s => s === 2)).toBe(true); });
});
describe("qo'yxona va otxona", () => {
  it("pichan ozuqa bo'ladi, sabzi aravada qoladi", () => { const fm = newFarm(); fm.feed.sheep = 0; fm.cart = ['beda', 'sabzi', 'bugdoy', 'beda']; expect(giveFeed(fm, 'sheep')).toBe(3); expect(fm.cart).toEqual(['sabzi']); expect(fm.feed.sheep).toBe(0.75); });
  it("to'q qo'ylar jun beradi, och qo'ylar bermaydi", () => { const fm = newFarm(); fm.feed = { sheep: 1, horse: 0, cow: 0, hen: 0 }; fm.wool = 0; for (let i = 0; i < 30; i++) grow(fm, 300); expect(fm.bales.filter(b => b.c === 'jun')).toHaveLength(1); fm.feed.sheep = 0; fm.wool = 0; for (let i = 0; i < 80; i++) grow(fm, 300); expect(fm.bales).toHaveLength(1); });
  it("sigir sut, tovuq tuxum beradi: to'q bo'lsa, ko'p bo'lsa tezroq", () => {
    const run = (cow: number, hen: number, food: number, sec: number) => { const fm = newFarm(); fm.feed = { sheep: 0, horse: 0, cow: food, hen: food }; fm.herd = { cow, hen }; fm.made = { cow: 0, hen: 0 }; for (let t = 0; t < sec; t += 60) grow(fm, 60); return [ready(fm, 'sut'), ready(fm, 'tuxum')]; };
    expect(run(1, 10, 1, 2.1 * H)).toEqual([1, 1]); expect(run(4, 20, 1, 2.1 * H)).toEqual([4, 2]); expect(run(4, 20, 0, 5 * H)).toEqual([0, 0]); expect(run(8, 40, 1, 9 * H)).toEqual([STOCK.cow.max, STOCK.hen.max]);
    const fm = newFarm(); fm.feed.cow = 1; fm.herd.cow = 8; for (let i = 0; i < 60; i++) grow(fm, 300); const at = fm.bales.filter(b => b.c === 'sut'); expect(new Set(at.map(b => b.z)).size).toBe(at.length);
  });
  it("sigir va tovuq puliga olinadi, chegarasi bor", () => { const fm = newFarm(); fm.coins = 0; expect(buyBeast(fm, 'cow')).toBe(false); fm.coins = 1e9; for (let i = 0; i < 20; i++) buyBeast(fm, 'cow'); expect(fm.herd.cow).toBe(STOCK.cow.to); expect(fm.coins).toBe(1e9 - 7 * STOCK.cow.price); expect(buyBeast(fm, 'hen')).toBe(true); expect(fm.herd.hen).toBe(20); });
  it("saqlashdagi ekin raqamlari o'zgarmaydi", () => { expect(CODE.slice(0, 16).join()).toBe('beda,bugdoy,paxta,makka,kungaboqar,sabzi,kartoshka,piyoz,gul,olma,pomidor,tarvuz,qovun,karam,jun,nihol'); expect(new Set(CODE)).toEqual(new Set(Object.keys(CROPS))); });
  it("buzilgan ekin raqami o'yinni to'xtatmaydi", () => { const old = JSON.parse(JSON.stringify(pack(newFarm()))), k = FIELDS.findIndex(d => d.crop === 'nihol'); for (const f of old.fields) if (f) f.z[3] = f.z[3].replace(/./g, 'q'); const fm = upgrade(old); expect(fm.fields[k].c.every(c => c === 'nihol')).toBe(true); expect(fm.fields.every((f, i) => f.c.every(c => FIELDS[i].crop ? c === FIELDS[i].crop : ['beda', 'bugdoy', 'paxta', 'makka', 'kungaboqar'].includes(c)))).toBe(true); });
  it("eski saqlangan o'yin ham sigir va tovuq bilan ochiladi", () => { const old = JSON.parse(JSON.stringify(pack(newFarm()))); const { herd, made, ...rest } = old; void herd; void made; delete rest.feed.cow; delete rest.feed.hen; const fm = upgrade(rest); expect(fm.herd).toEqual({ cow: 1, hen: 10 }); expect(fm.feed.cow).toBeGreaterThan(0); });
  it("boqilgan otlardan go'ng chiqadi, u tuproqni kuchaytiradi", () => { const fm = newFarm(); fm.dung = 0; fm.feed.horse = 1; for (let i = 0; i < 70; i++) grow(fm, 300); expect(fm.dung).toBeGreaterThan(1); fm.fields[0].fert = 0.3; const c = fm.coins; expect(enrich(fm, 0)).toBe(true); expect(fm.coins).toBe(c); expect(fm.fields[0].fert).toBeCloseTo(0.65, 2); fm.dung = 0; fm.fields[0].fert = 0.3; expect(enrich(fm, 0)).toBe(true); expect(fm.coins).toBe(c - RULES.manurePrice); });
  it("o'yin doim garajdan boshlanadi", () => { expect(upgrade({ x: 50, z: 50, a: 1 })).toMatchObject({ x: newFarm().x, z: newFarm().z, a: Math.PI / 2 }); });
});
describe('tuproq izi', () => {
  it("har bir vosita o'z ko'rinishini va yo'nalishini qoldiradi", () => {
    const fm = rich(), k = K('sabzi'), f = fm.fields[k]; sweep(fm, k, 'digger'); expect(new Set(f.look)).toEqual(new Set([5])); sweep(fm, k, 'plow'); expect(new Set(f.look)).toEqual(new Set([3])); expect(f.dir[0]).toBe(31); sweep(fm, k, 'harrow'); expect(new Set(f.look)).toEqual(new Set([1])); sweep(fm, k, 'leveler'); expect(new Set(f.look)).toEqual(new Set([8])); sweep(fm, k, 'planter'); expect(new Set(f.look)).toEqual(new Set([2]));
  });
  it("plug har qanday yerni ag'daradi, ustida ekin bo'lsa ham", () => { const fm = newFarm(), k = K('kartoshka'); expect(under(fm, k, cellPos(k, 20)[0], cellPos(k, 20)[1], 3, 'plow').length).toBeGreaterThan(0); sweep(fm, k, 'plow'); expect(fm.fields[k].s.every(s => s === 3)).toBe(true); });
  it("keyingi ish tartib bilan aytiladi: plug, dlinnabaza, selka, suv", () => { const fm = rich(), k = K('sabzi'), next = () => nextTask({ ...fm, x: FIELDS[k].x, z: FIELDS[k].z, fields: fm.fields.map((f, i) => (i === k ? f : { ...f, own: false })), bales: [], litter: [] }, STORAGE); sweep(fm, k, 'digger'); expect(next()?.tool).toBe('plow'); sweep(fm, k, 'plow'); expect(next()?.tool).toBe('leveler'); sweep(fm, k, 'leveler'); expect(next()?.tool).toBe('planter'); fm.wet[k] = 0.1; sweep(fm, k, 'planter'); expect(next()).toMatchObject({ kind: 'water', k }); });
  it("eski saqlangan dalaga ko'rinish qo'shiladi", () => { const a = newFarm(), b = JSON.parse(JSON.stringify(a)); for (const f of b.fields) { delete f.look; delete f.dir; } expect(upgrade(b).fields.map(f => f.look[0])).toEqual(a.fields.map(f => f.look[0])); });
});
describe('qurilmalar', () => {
  it("nasos zaxirani oshirib o'zi to'ldiradi, quyosh paneli tanga beradi, aqlli tomchilatish sekinlashtirmaydi", () => {
    const fm = newFarm(); fm.coins = 1e9; expect(buyUp(fm, 'pump')).toBe(true); expect(buyUp(fm, 'pump')).toBe(false); expect(waterMax(fm)).toBe(RULES.pumpWater); for (let i = 0; i < 500; i++) grow(fm, 300); expect(fm.water).toBe(300); buyUp(fm, 'solar'); const c = fm.coins; for (let i = 0; i < 24; i++) grow(fm, 300); expect(fm.coins).toBe(c + 2 * UPS.solar.earn!);
    fm.wet[0] = 0.6; const a = growRate(fm, 0); fm.fields[0].drip = 50; expect(growRate(fm, 0)).toBeLessThan(a); buyUp(fm, 'drip'); expect(growRate(fm, 0)).toBeCloseTo(a, 5);
  });
  it("avto sug'orish faqat o'sayotgan quruq tomorqani tanlaydi", () => { const fm = newFarm(); fm.wet.fill(0.05); expect(thirsty(fm)).toBe(-1); fm.up = ['auto']; const k = thirsty(fm); expect(isYard(k)).toBe(true); expect(pour(fm, k, 'drip')).toBe(true); expect(thirsty(fm)).not.toBe(k); });
});
describe("urug'", () => {
  it("boshida ozroq beriladi, ekkanda kamayadi, tugasa sotib olinadi", () => {
    const fm = newFarm(); expect(fm.seeds.bugdoy).toBe(300); sweep(fm, 0, 'plow'); sweep(fm, 0, 'leveler'); sweep(fm, 0, 'planter'); expect(fm.fields[0].s.every(s => s === 2)).toBe(true); expect(fm.seeds.bugdoy).toBe(0);
    sweep(fm, 0, 'plow'); sweep(fm, 0, 'leveler'); fm.tool = 'planter'; const [x, z] = cellPos(0, 30), r = work(fm, x, z, 0, 3.5); expect(r.none).toBe('bugdoy'); expect(r.cells).toBe(0); fm.coins = CROPS.bugdoy.seed + 1; expect(buySeed(fm, 'paxta')).toBe(false); expect(buySeed(fm, 'bugdoy')).toBe(true); expect(fm.coins).toBe(1); expect(work(fm, x, z, 0, 3.5).cells).toBeGreaterThan(0);
  });
});
describe('datchiklar va hosildorlik', () => {
  it("quruq, kuchsiz yerda hosil kam, yaxshi qaralgan yerda ko'p", () => {
    const run = (wet: number, fert: number) => { const fm = rich(); for (const t of ['plow', 'leveler', 'planter'] as ToolId[]) sweep(fm, 0, t); const f = fm.fields[0]; f.fert = fert; f.hit = 9; f.g.fill(0.1); for (let i = 0; i < 200 && info(fm, 0).state !== 'ripe'; i++) { fm.wet[0] = wet; grow(fm, 300); } const y = yieldOf(f); reap(fm, 0); return { y, kg: fm.bales.filter(b => b.c === 'bugdoy').length * CROPS.bugdoy.per + (fm.part.bugdoy ?? 0) }; };
    const good = run(0.6, 0.85), dry = run(0.16, 0.3); expect(good.y).toBeGreaterThan(0.95); expect(dry.y).toBeLessThan(0.55); expect(good.kg).toBeGreaterThan(dry.kg * 1.2);
  });
  it("issiq va shamol yerni tezroq quritadi", () => { expect(evaporation({ temp: 32, wind: 8, hum: 0.2 })).toBeGreaterThan(evaporation(CALM) * 1.4); expect(evaporation({ temp: 14, wind: 1, hum: 0.9 })).toBeLessThan(0.5); });
  it("hosil tuproq kuchini oladi, beda qaytaradi", () => { const a = rich(), f = a.fields[0]; for (const t of ['plow', 'leveler', 'planter'] as ToolId[]) sweep(a, 0, t); f.g.fill(1); const v = f.fert; reap(a, 0); expect(f.fert).toBeCloseTo(v - CROPS.bugdoy.hunger, 2); const b = beda(newFarm()), w = b.fields[0].fert; reap(b, 0); expect(b.fields[0].fert).toBeGreaterThan(w + 0.1); });
});
describe('kun yakuni', () => {
  it("mukofot qilingan ishga qarab beriladi va faqat bir marta olinadi", () => {
    const fm = rich(); expect(prize(fm).total).toBe(0); for (const t of ['plow', 'leveler', 'planter'] as ToolId[]) sweep(fm, 0, t); const a = prize(fm); expect(a.total).toBeGreaterThan(15); expect(a.rows.map(q => q.name)).toEqual(['Yer haydaldi', 'Yer tekislandi', "Urug' ekildi"]);
    fm.water = 100; pour(fm, 0, 'drip'); wait(fm, 90); reap(fm, 0); const b = prize(fm); expect(b.total).toBeGreaterThan(a.total * 1.5); expect(b.stars).toBe(3); expect(b.bonus).toBeGreaterThan(0); const c = fm.coins; expect(claim(fm)).toBe(b.total); expect(fm.coins).toBe(c + b.total); expect(fm.log).toEqual(newLog()); expect(fm.day).toBe(2); expect(prize(fm).total).toBe(0);
  });
});
describe('almashlab ekish va yomg\'ir', () => {
  it("bir xil ekinni qayta ekish tuproqni ko'proq charchatadi", () => { const run = (prev: CropId | undefined) => { const fm = rich(); fm.fields[0].prev = prev; fm.fields[0].s.fill(1); fm.seed = 'bugdoy'; sweep(fm, 0, 'planter'); return fm.fields[0].fert; }; expect(run('bugdoy')).toBeCloseTo(run('paxta') - RULES.sameCrop, 2); });
  it("o'rilgan yoki haydalgan dala oldingi ekinni eslab qoladi", () => { const fm = beda(newFarm()); fm.tool = 'mower'; const d = FIELDS[0]; work(fm, d.x + 6, d.z + 6, 0, 3.5); expect(fm.fields[0].prev).toBe('beda'); });
  it("bedani haydab, o'rniga paxta ekish mumkin", () => { const fm = beda(rich()); fm.seed = 'paxta'; const v = fm.fields[0].fert; for (const x of ['plow', 'leveler', 'planter'] as ToolId[]) sweep(fm, 0, x); expect(fm.fields[0].c.every(c => c === 'paxta')).toBe(true); expect(fm.fields[0].prev).toBe('beda'); expect(fm.fields[0].fert).toBeGreaterThan(v + 0.08); wait(fm, 100); expect(info(fm, 0).state).toBe('ripe'); expect(reap(fm, 0)).toBeGreaterThan(10); });
  it("paxta va kungaboqar hayvonga berilmaydi", () => { const fm = newFarm(); fm.feed.sheep = 0; fm.cart = ['paxta', 'kungaboqar']; expect(giveFeed(fm, 'sheep')).toBe(0); fm.cart = ['makka']; expect(giveFeed(fm, 'sheep')).toBe(1); });
  it("yomg'ir faqat olingan yerlarni namlaydi va suvni to'ldiradi", () => { const fm = newFarm(); fm.water = 0; for (let i = 0; i < 20; i++) rainOn(fm, 1, 1); expect(fm.water).toBeCloseTo(12, 1); fm.fields.forEach((f, k) => expect(fm.wet[k] > 0.6).toBe(f.own)); });
});
describe('saqlash', () => {
  it("ixcham yoziladi va to'liq tiklanadi", () => {
    const fm = newFarm(); fm.fields.forEach(f => { f.own = true; }); sweep(fm, 0, 'plow'); fm.fields[0].fert = 0.41; fm.fields[5].bug.fill(-1); fm.fields[5].bug[3] = 7; fm.fields[5].hit = 0.31; fm.fields[6].s.fill(5); fm.coins = 777; fm.up = ['drip'];
    const text = JSON.stringify({ fm: pack(fm) }), back = upgrade(JSON.parse(text).fm); expect(text.length).toBeLessThan(110000); expect(text.length).toBeLessThan(JSON.stringify(fm).length / 2.7);
    expect(back.coins).toBe(777); expect(back.up).toEqual(['drip']); expect(back.bales.length).toBe(fm.bales.length); fm.fields.forEach((f, k) => { const b = back.fields[k]; expect(b.own).toBe(true); expect(b.s).toEqual(f.s); expect(b.look).toEqual(f.look); expect(b.bug).toEqual(f.bug); expect(b.hit).toBeCloseTo(f.hit, 2); expect(b.c).toEqual(f.c); expect(b.prev).toBe(f.prev); expect(b.fert).toBeCloseTo(f.fert, 2); b.g.forEach((g, i) => expect(Math.abs(g - f.g[i])).toBeLessThan(0.01)); b.dir.forEach((d, i) => expect(((d - Math.round(f.dir[i])) % 126 + 126) % 126).toBe(0)); });
  });
  it("bo'sh yer saqlanganda ham bo'sh qoladi", () => { const back = upgrade(JSON.parse(JSON.stringify(pack(newFarm())))); expect(back.fields[1].own).toBe(false); expect(back.fields[0].own).toBe(true); });
  it("har qanday bo'sh yer plug bilan tangasiz ochiladi va haydaladi", () => {
    const fm = newFarm(); fm.coins = 0; let n = 0;
    FIELDS.forEach((d, k) => { if (!d.wild) return; n++; expect(fm.fields[k].own).toBe(false); fm.tool = 'planter'; expect(claimLand(fm, k)).toBe(false); expect(before(fm, k, 'planter')).toBe('plow'); fm.tool = 'plow'; expect(useful(fm, k, 'plow')).toBe(true); expect(claimLand(fm, k)).toBe(true); sweep(fm, k, 'plow'); expect(fm.fields[k].s.filter(s => s === 3).length).toBeGreaterThan(fm.fields[k].s.length * 0.95); });
    expect(n).toBe(FIELDS.filter(d => !d.crop).length - 1); expect(fm.coins).toBe(0);
  });
  it("plug ulangan bo'lsa, yonidagi bo'sh yerga yo'l ko'rsatiladi", () => { const fm = newFarm(), d = FIELDS[1]; fm.tool = 'plow'; fm.fields[0].s.fill(2); fm.fields[0].g.fill(0.2); fm.wet[0] = 0.8; fm.x = d.x - 5; fm.z = d.z + 5; const t = nextTask(fm, STORAGE)!; expect(t.tool).toBe('plow'); expect(fieldAt(t.x, t.z)).toBe(1); });
});
describe("yo'llar va avtobus", () => {
  it("avtobus yo'nalishi uzluksiz, doim asfaltda va to'rtta bekatda to'xtaydi", () => {
    expect(HALTS.length).toBe(4); let p = route(0); for (let s = 0.5; s <= LOOP; s += 0.5) { const q = route(s); expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeLessThan(0.75); expect(onRoad(q.x, q.z, 0)).toBe(true); p = q; }
    for (const h of HALTS) { const q = route(h), b = BAYS.find(o => { const [u, v] = inBay(o, q.x, q.z); return Math.abs(u) < 3 && v > ROAD && v < ROAD + BAY.deep; }); expect(b).toBeTruthy(); }
  });
  it("bekat cho'ntagi asfalt, maydonchasi yo'l ustida emas va dalaga chiqmaydi", () => { for (const b of BAYS) for (let u = -BAY.plat; u <= BAY.plat; u += 1.9) { const [ax, az] = fromBay(b, u * 0.7, ROAD + 1.5), [px, pz] = fromBay(b, u, BAY.near + 0.4), [fx, fz] = fromBay(b, u, BAY.far); expect(onRoad(ax, az)).toBe(true); expect(onRoad(px, pz)).toBe(false); expect(FIELDS.some(d => fx > d.x && fx < d.x + d.w && fz > d.z && fz < d.z + d.h)).toBe(false); } });
});

describe('tuproq qarshiligi', () => {
  it("qurigan va juda ho'l yer og'irroq, haydalgani yengilroq", () => {
    const fm = newFarm(), k = FIELDS.findIndex(d => !d.crop), d = FIELDS[k], x = d.x + d.w / 2, z = d.z + d.h / 2; fm.fields[k].own = true; fm.tool = 'plow'; fm.fields[k].s.fill(0);
    const at = (w: number) => { fm.wet[k] = w; return heavy(fm, x, z); }; expect(at(0.05)).toBeGreaterThan(at(0.45)); expect(at(0.95)).toBeGreaterThan(at(0.45)); const hard = at(0.45); fm.fields[k].s.fill(3); expect(at(0.45)).toBeLessThan(hard);
  });
});

describe("sug'orish", () => {
  const ready = () => { const fm = newFarm(), k = FIELDS.findIndex(d => !d.crop); Object.assign(fm.fields[k], { own: true, hit: 9 }); fm.fields[k].s.fill(2); fm.fields[k].g.fill(0.1); fm.wet[k] = 0.1; fm.water = 100; return { fm, k }; };
  it("oddiy sug'orishda yer asta namlanadi, suv oqib turganda qayta quyilmaydi", () => {
    const { fm, k } = ready(); expect(pour(fm, k, 'classic')).toBe(true); expect(fm.wet[k]).toBeCloseTo(0.1); expect(pour(fm, k, 'classic')).toBe(false); expect(pour(fm, k, 'drip')).toBe(false); expect(needsWater(fm, k)).toBe(false);
    for (let t = 0; t < flowTime(k) / 2; t += 0.5) grow(fm, 0.5); expect(fm.wet[k]).toBeGreaterThan(0.35); expect(fm.wet[k]).toBeLessThan(0.5); for (let t = 0; t < flowTime(k) / 2 + 1; t += 0.5) grow(fm, 0.5); expect(fm.fields[k].flow).toBe(0); expect(fm.wet[k]).toBeGreaterThan(0.7);
  });
  it("suv oqib turganda o'yin yopilsa ham suv yo'qolmaydi", () => { const { fm, k } = ready(); pour(fm, k, 'classic'); const b = upgrade(JSON.parse(JSON.stringify(pack(fm)))); expect(b.wet[k]).toBeGreaterThan(0.7); expect(b.fields[k].flow).toBe(0); });
  it("avto sug'orish tomorqani o'zi tomchilatadi", () => { const { fm } = ready(), k = FIELDS.findIndex(d => d.crop === 'sabzi'); fm.fields[k].own = true; fm.fields[k].s.fill(2); fm.fields[k].g.fill(0.2); fm.wet.fill(0.6); fm.wet[k] = 0.1; expect(thirsty(fm)).toBe(-1); fm.up.push('auto'); expect(thirsty(fm)).toBe(k); });
});
describe('tuning', () => {
  it("har traktorning o'z tuningi bor, sotib olingani qoladi, zavod varianti bepul", () => {
    const fm = newFarm(); fm.coins = 1000; expect(fm.tune.length).toBe(TRACTORS.length); expect(fm.plates.length).toBe(TRACTORS.length);
    for (const p of PART_IDS) for (let o = 0; o < PARTS[p].opts.length; o++) { fm.coins = 1e8; if (!hasPart(fm, p, o)) { expect(buyPart(fm, p, o)).toBe(true); expect(fm.coins).toBeLessThan(1e8); } expect(hasPart(fm, p, o)).toBe(true); }
    fitPart(fm, 'tint', 2); expect(fm.tune[fm.tractor].tint).toBe(2); expect(fm.tune[(fm.tractor + 1) % TRACTORS.length].tint ?? 0).toBe(0);
    const b = upgrade(JSON.parse(JSON.stringify(pack(fm)))); expect(b.tune).toEqual(fm.tune); expect(b.plates).toEqual(fm.plates); expect(b.mods).toEqual(fm.mods);
  });
  it("tanga yetmasa sotilmaydi", () => { const fm = newFarm(); fm.coins = 1; expect(buyPart(fm, 'lamp', 4)).toBe(false); expect(fm.coins).toBe(1); expect(hasPart(fm, 'lamp', 4)).toBe(false); });
  it("tuningi yo'q eski saqlangan o'yin ochiladi", () => { const old = JSON.parse(JSON.stringify(pack(newFarm()))); delete old.tune; delete old.plates; delete old.mods; const b = upgrade(old); expect(b.tune.length).toBe(TRACTORS.length); expect(b.plates.every(p => /\d/.test(p.text))).toBe(true); });
  it("nomer faqat harf va raqamdan iborat, 10 belgidan oshmaydi", () => { expect(cleanPlate("01 a 777<b>aa zz")).toBe('01 A 777BA'); for (let i = 0; i < 60; i++) { const p = randomPlate(); expect(cleanPlate(p)).toBe(p); } });
});

describe('plug va ekin', () => {
  it("dalaning bir qismida ekin qolsa ham bo'sh joyi haydaladi, ekin ustida esa plug ko'tariladi", () => {
    const fm = newFarm(), k = FIELDS.findIndex(d => !d.crop), d = FIELDS[k], f = fm.fields[k]; f.own = true; f.s.fill(0); f.g.fill(0);
    for (let i = 0; i < f.s.length; i++) if (cellPos(k, i)[0] > d.x + d.w / 2) { f.s[i] = 2; f.g[i] = 0.6; } const z = d.z + d.h / 2;
    expect(useful(fm, k, 'plow')).toBe(false); expect(plowHere(fm, k, d.x + 5, z, 0, 2.5)).toBe(1); expect(plowHere(fm, k, d.x + d.w - 5, z, 0, 2.5)).toBe(-1); f.s.fill(3); expect(plowHere(fm, k, d.x + 5, z, 0, 2.5)).toBe(0);
  });
});

describe('maslahat', () => {
  it("haydab bo'lgach yerda o'ram yotsa ham avval tekislash, keyin ekish aytiladi", () => {
    const fm = newFarm(), k = 0, d = FIELDS[k]; fm.fields[k].own = true; fm.bales.push({ x: d.x - 4, z: d.z, a: 0, crop: 'bugdoy' } as never); fm.x = d.x + 10; fm.z = d.z + 10; fm.wet.fill(0.8);
    fm.fields[k].s.fill(3); fm.tool = 'plow'; expect(nextTask(fm, STORAGE)).toMatchObject({ tool: 'leveler', kind: 'work' });
    fm.fields[k].s.fill(1); fm.tool = 'leveler'; expect(nextTask(fm, STORAGE)).toMatchObject({ tool: 'planter', kind: 'work' });
  });
});
describe('promokod', () => {
  it("yozilishi har xil bo'lsa ham bir xil o'qiladi", () => { for (const s of ['FERMA-AB2C-3DEF', 'ferma ab2c 3def', 'AB2C3DEF', 'ferma–АB2С–3dЕf']) expect(cleanCode(s)).toBe('AB2C3DEF'); });
  it("noto'g'ri kod tanga bermaydi", async () => { expect((await redeem('', [])).ok).toBe(false); expect((await redeem('AB2C', [])).ok).toBe(false); expect((await redeem('22222222', [])).ok).toBe(false); });
});

describe('kalit naborlari', () => {
  it("eng yaxshisi ishlatiladi, ta'mir arzonlashadi, traktor sekinroq eskiradi", () => { const fm = newFarm(); expect(fixCost(fm)).toBe(RULES.fixCost); expect(wearRate(fm)).toBe(1); fm.coins = 1e9; let last = RULES.fixCost + 1, w = 1.1; for (let i = 0; i < 4; i++) { expect(buyKit(fm, i)).toBe(true); expect(buyKit(fm, i)).toBe(false); expect(bestKit(fm)).toBe(i); expect(fixCost(fm)).toBeLessThan(last); expect(wearRate(fm)).toBeLessThan(w); last = fixCost(fm); w = wearRate(fm); } expect(last).toBe(0); expect(upgrade(JSON.parse(JSON.stringify(pack(fm)))).kits).toEqual([0, 1, 2, 3]); });
});
describe('reyting', () => {
  it("ball faqat ishdan keladi, tangadan emas", () => { const fm = newFarm(); expect(score(fm)).toBe(0); fm.coins += 100000; expect(score(fm)).toBe(0); fm.log.plow = 100; fm.log.trees = 3; const s = score(fm); expect(s).toBeGreaterThan(0); claim(fm); expect(score(fm)).toBe(s); fm.log.trees = 2; expect(score(fm)).toBeGreaterThan(s); });
  it("darajalar va jadval to'g'ri", () => { LEVELS.forEach(([, s], i) => { expect(levelOf(s)).toBe(i); if (s) expect(levelOf(s - 1)).toBe(i - 1); }); expect(climb(250)).toBeCloseTo(0.5); const b = board(rivals(1), { name: 'Men', s: 1000, me: true }), i = b.findIndex(o => o.row.me); expect(b[i - 1].row.s).toBeGreaterThan(1000); expect(b[i + 1].row.s).toBeLessThan(1000); expect(b.map(o => o.place)).toEqual(b.map((_, k) => k + 1)); expect(cleanName('<b>Ali</b>‘😀 ')).toBe("bAlib' "); });
  it("onlayn: ball yuboriladi, ro'yxat o'qiladi, internet yo'q bo'lsa null", async () => {
    const was = globalThis.fetch, seen: string[] = []; globalThis.fetch = (async (u: string, o?: RequestInit) => { seen.push(`${o?.method ?? 'GET'} ${u} ${o?.body ?? ''}`); return { ok: true, json: async () => ({ abc: { n: 'Vali', s: 700 }, men: { n: 'Men', s: 5 }, xato: { n: 1 } }) }; }) as unknown as typeof fetch;
    const r = await fetchTop('https://x', { name: 'Men', s: 5, me: true }, 'men'); expect(r).toEqual([{ name: 'Vali', s: 700 }]); expect(seen[0]).toContain('PUT https://x/top/men.json'); globalThis.fetch = (async () => { throw new Error('tarmoq'); }) as unknown as typeof fetch; expect(await fetchTop('https://x', { name: 'Men', s: 5 }, 'men')).toBe(null); globalThis.fetch = was; });
});

describe("haqiqiy vaqt: o'yin yopiq turganda ham o'sadi", () => {
  const sown = (k = 0) => { const fm = rich(); for (const t of ['plow', 'leveler', 'planter'] as ToolId[]) sweep(fm, k, t); fm.fields[k].hit = 9; fm.water = 300; pour(fm, k); grow(fm, 20); return fm; };
  it("bir marta sug'orilgan ekin 4–5 soatda pishadi, ertaroq emas", () => {
    for (const c of ['beda', 'bugdoy', 'paxta', 'makka', 'kungaboqar'] as CropId[]) { const fm = rich(); fm.seed = c as 'beda'; for (const t of ['plow', 'leveler', 'planter'] as ToolId[]) sweep(fm, 0, t); fm.water = 300; pour(fm, 0); grow(fm, 20); away(fm, 3.7 * H); expect(info(fm, 0).state, c).toBe('grow'); away(fm, 1.7 * H); expect(info(fm, 0).state, c).toBe('ripe'); }
    for (const [c, d] of Object.entries(CROPS)) { expect(d.grow, c).toBeGreaterThanOrEqual(4 * H); expect(d.grow, c).toBeLessThanOrEqual(5 * H); }
  });
  it("yopiq o'tgan vaqt ochiq o'tgan vaqt bilan bir xil natija beradi", () => { const a = sown(), b = sown(); away(a, 3 * H); for (let i = 0; i < 3 * 60; i++) grow(b, 60, CALM, true); expect(info(a, 0).grown).toBeCloseTo(info(b, 0).grown, 2); expect(a.wet[0]).toBeCloseTo(b.wet[0], 2); });
  it("qaytganda nima pishgani aytiladi, uzoq vaqt va orqaga surilgan soat buzmaydi", () => {
    const fm = sown(), r = away(fm, 6 * H); expect(r.ripe).toContain(0); expect(r.wool).toBeGreaterThan(0); expect(away(fm, -500).sec).toBe(0); expect(away(fm, 1e9).sec).toBe(AWAY_MAX); expect(fm.fields.every(f => f.g.every(g => g >= 0 && g <= 1))).toBe(true); expect(fm.wet.every(w => w >= 0 && w <= 1)).toBe(true);
  });
  it("yo'qligida yangi zararkunanda tushmaydi", () => { const fm = sown(); fm.fields[0].hit = 0.2; away(fm, 3 * H); expect(pest(fm.fields[0])).toBe(0); });
  it("avto sug'orish yo'qligida ham ishlaydi", () => { const run = (up: boolean) => { const fm = rich(), k = K('sabzi'); if (up) fm.up = ['auto']; for (const t of ['digger', 'plow', 'leveler', 'planter'] as ToolId[]) sweep(fm, k, t); fm.wet[k] = 0.1; fm.water = 100; away(fm, 6 * H); return info(fm, k).grown; }; expect(run(false)).toBeLessThan(0.1); expect(run(true)).toBeGreaterThan(0.95); });
  it("eslatma vaqti haqiqiy pishish vaqtiga to'g'ri keladi", () => {
    const fm = sown(), s = soon(fm).find(o => o.k === 0)!; expect(s.kind).toBe('ripe'); expect(s.sec).toBeGreaterThan(4 * H); expect(s.sec).toBeLessThan(5.2 * H); away(fm, s.sec - 900); expect(info(fm, 0).state).toBe('grow'); away(fm, 1500); expect(info(fm, 0).state).toBe('ripe');
    const dry = rich(); for (const t of ['plow', 'leveler', 'planter'] as ToolId[]) sweep(dry, 0, t); dry.wet[0] = 0.1; expect(soon(dry).find(o => o.k === 0)).toMatchObject({ kind: 'water', sec: 0 });
  });
  it("birinchi dalani ekib bo'lgach keyingi yerga yo'l ko'rsatiladi", () => { const fm = sown(); fm.fields.forEach((f, k) => { if (isYard(k)) { f.g.fill(0.2); fm.wet[k] = 0.8; } }); fm.litter = []; const t = nextTask(fm, STORAGE)!; expect(t.tool).toBe('plow'); expect(FIELDS[fieldAt(t.x, t.z)].wild).toBe(true); });
  it("yangi o'yinchi darrov yuk olib, tanga topadi", () => { const fm = starter(newFarm()); expect(fm.bales.length).toBe(5); expect(nextTask(fm, STORAGE)).toMatchObject({ tool: 'cart', kind: 'bale' }); expect(worth(fm.bales.map(b => b.c))).toBeGreaterThanOrEqual(CROPS.bugdoy.seed * 3); });
  it("vaqt qisqa yoziladi", () => { expect(clock(4 * H + 125)).toBe('4:02 soat'); expect(clock(600)).toBe('10 daqiqa'); expect(clock(45)).toBe('45 soniya'); });
});
describe("kunlik sovg'a va topshiriqlar", () => {
  const D = 20800;
  it("har kuni bitta sovg'a, ketma-ket kirgan sari kattalashadi, yettinchisi eng katta", () => {
    const fm = newFarm(); let c = fm.coins; for (let i = 0; i < 7; i++) { expect(roll(fm, D + i)).toBe(true); expect(roll(fm, D + i)).toBe(false); expect(takeGift(fm)).toBe(GIFTS[i].coins); expect(takeGift(fm)).toBe(0); c += GIFTS[i].coins; expect(fm.coins).toBe(c); } expect(fm.saplings).toBe(8); roll(fm, D + 7); expect(giftOf(fm)).toBe(GIFTS[0]);
  });
  it("bir kun kirilmasa zanjir uzilmaydi, uzoqroq bo'lsa boshidan", () => { const fm = newFarm(); roll(fm, D); takeGift(fm); roll(fm, D + 2); expect(giftOf(fm)).toBe(GIFTS[1]); takeGift(fm); roll(fm, D + 9); expect(giftOf(fm)).toBe(GIFTS[0]); expect(roll(fm, D + 3)).toBe(false); });
  it("uchta topshiriq, bajarilganda bir marta mukofot beriladi, kun yakunida sanoq yo'qolmaydi", () => {
    for (let d = 0; d < 12; d++) { const fm = newFarm(); roll(fm, D + d); expect(fm.daily.list.length).toBe(3); expect(new Set(fm.daily.list.map(g => g.id)).size).toBe(3); }
    const fm = newFarm(); let d = D; do roll(fm, d++); while (!fm.daily.list.some(g => g.id === 'litter')); const i = fm.daily.list.findIndex(g => g.id === 'litter'), g = fm.daily.list[i]; fm.log.litter = 3; expect(have(fm, g)).toBe(3); expect(takeGoal(fm, i)).toBe(0); claim(fm); expect(fm.log.litter).toBe(0); expect(have(fm, g)).toBe(3); fm.log.litter = 4; expect(have(fm, g)).toBe(5); expect(waiting(fm)).toBe(2); const c = fm.coins; expect(takeGoal(fm, i)).toBe(GOALS.litter.coins); expect(takeGoal(fm, i)).toBe(0); expect(fm.coins).toBe(c + GOALS.litter.coins);
  });
  it("hafta maqsadi dushanbadan boshlanadi va bir marta beriladi", () => { const mon = today(new Date(2026, 11, 28, 9).getTime()); expect(weekOf(mon)).toBe(weekOf(mon - 1) + 1); const fm = newFarm(); fm.log.bales = 10; roll(fm, mon); fm.log.bales = 10 + WEEK.need; expect(total(fm, 'bales')).toBe(70); expect(takeWeek(fm)).toBe(WEEK.coins); expect(takeWeek(fm)).toBe(0); roll(fm, mon + 7); expect(takeWeek(fm)).toBe(0); });
});
describe('katta maqsadlar', () => {
  it("binolar foyda keltiradi", () => {
    const fm = rich(); fm.coins = 1e12; for (const u of ['bees', 'silo', 'wind', 'biogas', 'sexh'] as const) expect(buyUp(fm, u)).toBe(true); expect(income(fm)).toBe(19.4e6); expect(worth(['sabzi', 'sabzi'], fm)).toBe(CROPS.sabzi.price * 3); expect(worth(['bugdoy'], fm)).toBe(CROPS.bugdoy.price); fm.don = 600; fm.donSum = 600 * 3200; expect(sellDon(fm)).toBe(600 * 3200 * 2);
    fm.fields[0].fert = 0.2; fm.coins = 0; expect(away(fm, 10 * H).coins).toBe(194e6); expect(fm.fields[0].fert).toBeGreaterThan(0.8); expect(away(fm, 72 * H).coins).toBe(19.4e6 * 24);
  });
});
describe("xo'jalik nomi va yangi maydonlar", () => { it("saqlanadi, eski o'yinda bo'sh bo'ladi", () => { const fm = newFarm(); fm.name = 'Yashil olam'; roll(fm, 20800); fm.seen = 123; const b = upgrade(JSON.parse(JSON.stringify(pack(fm)))); expect(b.name).toBe('Yashil olam'); expect(b.daily).toEqual(fm.daily); expect(b.seen).toBe(123); const o = JSON.parse(JSON.stringify(pack(newFarm()))); delete o.name; delete o.daily; delete o.past; delete o.seen; const c = upgrade(o); expect(c.name).toBe(''); expect(c.daily.day).toBe(0); expect(c.past).toEqual(newLog()); }); });

describe('kombayn', () => {
  const ready = (): Farm => { const fm = newFarm(), k = FIELDS.findIndex(d => !d.crop), f = fm.fields[k]; f.own = true; f.s.fill(2); f.g.fill(1); f.c.fill('bugdoy'); fm.wet[k] = 0.6; return fm; };
  it("o'radi va shu zahoti o'ram qiladi, press kerak bo'lmaydi", () => {
    const a = ready(), b = ready(), k = a.fields.findIndex(f => f.s.every(v => v === 2) && f.own && f.c[0] === 'bugdoy'); b.up.push('comb');
    sweep(a, k, 'mower'); expect(a.bales.length).toBe(0); sweep(a, k, 'baler'); sweep(b, k, 'mower'); expect(b.bales.length).toBeGreaterThan(3); expect(Math.abs(b.bales.length - a.bales.length)).toBeLessThanOrEqual(2);
    expect(b.don).toBeCloseTo(a.don, 0); expect(b.fields[k].s.some(v => v === 5)).toBe(false); expect(b.fields[k].fert).toBeCloseTo(a.fields[k].fert, 2); expect(nextTask(b, STORAGE)?.kind).not.toBe('work');
  });
  it("faqat o'rgich o'rnida yuradi, boshqa vosita bilan o'z traktoringiz qoladi", () => { const fm = newFarm(); fm.tractor = 0; fm.tool = 'mower'; expect(rides(fm)).toBe(0); fm.up.push('comb'); expect(rides(fm)).toBe(COMBINE); fm.tool = 'cart'; expect(rides(fm)).toBe(0); expect(TRACTORS[COMBINE]).toBeUndefined(); });
});
describe('telefonga eslatma', () => {
  const NOON = new Date(2026, 11, 25, 12).getTime(), sown = (h: number): Farm => { const fm = newFarm(); fm.fields.forEach(f => { f.own = false; }); const k = FIELDS.findIndex(d => !d.crop), f = fm.fields[k]; f.own = true; f.s.fill(2); f.g.fill(0.9); f.c.fill('bugdoy'); fm.wet[k] = 0.9; f.drip = h * H; roll(fm, today(NOON)); return fm; };
  it("tunda bezovta qilmaydi", () => { const at = (h: number) => new Date(polite(new Date(2026, 11, 25, h, 30).getTime())); expect(at(23).getHours()).toBe(8); expect(at(23).getDate()).toBe(26); expect(at(3).getHours()).toBe(8); expect(at(3).getDate()).toBe(25); expect(at(15).getHours()).toBe(15); });
  it("hosil, sovg'a va uch kunlik eslatma: beshtadan oshmaydi, vaqt bo'yicha tartibda", () => {
    const fm = sown(8); fm.name = 'Yashil olam'; const l = notes(fm, NOON); expect(l.length).toBeGreaterThan(1); expect(l.length).toBeLessThanOrEqual(5); expect(l[0].text).toContain('pishdi'); expect(l[0].title).toBe('Yashil olam'); expect(l.every((n, i) => n.at > NOON && (!i || n.at > l[i - 1].at))).toBe(true); expect(l.some(n => n.text.includes("sovg'angiz"))).toBe(true); for (const n of l) { const h = new Date(n.at).getHours(); expect(h).toBeGreaterThanOrEqual(8); expect(h).toBeLessThan(22); }
  });
});

describe('salarka, jarima, pul', () => {
  it('yozuvi qisqa va tushunarli', () => { expect(som(15000)).toBe('15 ming'); expect(som(7.5e6)).toBe('7,5 mln'); expect(som(200e6)).toBe('200 mln'); expect(som(1493.6e6)).toBe('1,49 mlrd'); expect(som(999.9e6)).toBe('1 mlrd'); expect(som(999999)).toBe('1 mln'); expect(som(0)).toBe('0'); });
  it("sarf dvigatel kuchi va yukiga bog'liq, haqiqiyga yaqin", () => {
    const k = TRACTORS[0]; expect(thirst(k, 0)).toBeGreaterThan(1); expect(thirst(k, 0)).toBeLessThan(2.5); expect(thirst(k, 1, 0.8)).toBeGreaterThan(17); expect(thirst(k, 1, 0.8)).toBeLessThan(24);   // 110 ot kuchi: joyida 1–2,5, og'ir ishda 17–24 l/soat
    expect(thirst(TRACTORS[9], 0.8)).toBeGreaterThan(thirst(k, 0.8) * 4); expect(thirst(k, 0.5, 0.6, 1)).toBeGreaterThan(thirst(k, 0.5)); for (const t of TRACTORS) { const s = spec(t); expect(s.road, t.name).toBeGreaterThan(3); expect(s.road, t.name).toBeLessThan(75); }
    for (const t of TRACTORS) { const fm = newFarm(); fm.tractor = TRACTORS.indexOf(t); let s = 0; while (!burn(fm, 1, thirst(t, 0.85, 0.8), 4)) s++; expect(s / 60, t.name).toBeGreaterThan(15); expect(s / 60, t.name).toBeLessThan(75); expect(per100(fm)).toBeGreaterThan(5); expect(burn(fm, 1, 10)).toBe(false); }   // bir bak 15–75 daqiqa ishga yetadi
  });
  it("har mashinaning o'z baki bor, istalgan litr quyiladi, qo'shni faqat chorasizga beradi", () => {
    const fm = newFarm(); fm.tanks[0] = 0; fm.coins = 1e6; expect(neighbour(fm)).toBe(false); expect(buyFuel(fm, 17)).toBeCloseTo(17, 5); expect(fm.coins).toBe(1e6 - 17 * 15000); expect(litres(fm)).toBeCloseTo(17, 5); fm.tractor = 4; expect(tank(fm)).toBe(1); fm.tractor = 0;
    expect(buyFuel(fm, 999)).toBeCloseTo((1e6 - 17 * 15000) / 15000, 3); expect(fm.coins).toBeLessThan(2); fm.tanks[0] = 0; expect(neighbour(fm)).toBe(true); expect(litres(fm)).toBeCloseTo(RULES.gift, 5); expect(neighbour(fm)).toBe(false);
    fm.coins = 1e9; fm.tanks[0] = 0.5; buyFuel(fm, room(fm)); expect(tank(fm)).toBeCloseTo(1, 6); expect(room(fm)).toBe(0);
    const o = JSON.parse(JSON.stringify(pack(fm))); delete o.tanks; o.fuel = 0.3; o.tractor = 4; expect(upgrade(o).tanks[4]).toBe(0.3); expect(upgrade(o).tanks[0]).toBe(1);
  });
  it('jarima qarzga botirmaydi', () => { const fm = newFarm(); fm.coins = 100; expect(fine(fm)).toBe(100); expect(fm.coins).toBe(0); fm.coins = 1e6; expect(fine(fm)).toBe(RULES.fine); });
  it("bitta dala bug'doyi 25–55 mln so'm beradi, katta plug bir necha hosilga yetadi", () => {
    const fm = newFarm(), f = fm.fields[0]; f.s.fill(2); f.g.fill(1); f.c.fill('bugdoy'); fm.wet[0] = 0.6; sweep(fm, 0, 'mower'); sweep(fm, 0, 'baler'); const sum = worth(fm.bales.map(b => b.c), fm) + sellDon(fm); expect(sum).toBeGreaterThan(25e6); expect(sum).toBeLessThan(55e6);
  });
});
