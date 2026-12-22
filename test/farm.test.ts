import { describe, expect, it } from 'vitest';
import { isYard, CROPS, FIELDS, STORAGE, RULES, type CropId, type ToolId } from '../src/config';
import { buyTool, buyTractor, buyUp, rainOn, thirsty, waterCost, waterMax, giveFeed, growBoost, under, cellAt, halfOf, info, loadMax, pour, useTool, cellPos, fieldAt, grow, nature, newFarm, nextTask, pack, upgrade, work, type Farm } from '../src/farm';

/** Yerni boshidan oxirigacha yo'l-yo'l qilib o'tadi */
const sweep = (fm: Farm, k: number, tool: ToolId) => { fm.tool = tool; const d = FIELDS[k], before = fm.bales.length; for (let z = d.z + 3; z < d.z + d.h + 2; z += 6) for (let x = d.x - 1; x <= d.x + d.w + 1; x += 0.4) work(fm, x, z, Math.PI / 2, 3.5); return fm.bales.length - before; };
const K = (c: string) => FIELDS.findIndex(f => f.crop === c);

describe('katta dala', () => {
  it("pishgan beda press bo'ladi va qayta o'sadi", () => {
    const fm = newFarm(), n = fm.fields[0].s.length; expect(sweep(fm, 0, 'baler')).toBe(Math.floor(n / CROPS.beda.per));
    expect(fm.fields[0].s.every(s => s === 2)).toBe(true); grow(fm, CROPS.beda.grow * 1.3); expect(fm.fields[0].g.every(g => g === 1)).toBe(true);
  });
  it("plug, borona, seyalka, press: bug'doydan somon chiqadi", () => {
    const fm = newFarm(); fm.fields[1].own = true; sweep(fm, 1, 'planter'); expect(fm.fields[1].s.every(s => s === 0)).toBe(true);
    sweep(fm, 1, 'harrow'); expect(fm.fields[1].s.every(s => s === 0)).toBe(true); sweep(fm, 1, 'plow'); expect(fm.fields[1].s.every(s => s === 3)).toBe(true); sweep(fm, 1, 'planter'); expect(fm.fields[1].s.every(s => s === 3)).toBe(true);
    sweep(fm, 1, 'harrow'); sweep(fm, 1, 'planter'); expect(fm.fields[1].s.every(s => s === 2)).toBe(true); expect(sweep(fm, 1, 'baler')).toBe(0);
    grow(fm, CROPS.bugdoy.grow * 1.3); expect(sweep(fm, 1, 'baler')).toBeGreaterThan(8); expect(fm.bales.at(-1)!.c).toBe('bugdoy');
  });
  it("sotib olinmagan yerda ishlab bo'lmaydi", () => { const fm = newFarm(); sweep(fm, 1, 'plow'); expect(fm.fields[1].s.every(s => s === 0)).toBe(true); });
});
describe('tomorqa', () => {
  it("har bir ekinning o'z yeri bor va ular ustma-ust tushmaydi", () => {
    for (const c of ['sabzi', 'kartoshka', 'piyoz', 'gul', 'olma', 'nihol', 'pomidor', 'tarvuz', 'qovun', 'karam']) expect(isYard(K(c)), c).toBe(true);
    FIELDS.forEach((a, i) => FIELDS.forEach((b, j) => { if (i < j) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.z + a.h <= b.z || b.z + b.h <= a.z).toBe(true); }));
  });
  it("sabzi yashikka yig'iladi, so'ng yana yumshatib ekiladi", () => {
    const fm = newFarm(), k = K('sabzi'); expect(sweep(fm, k, 'baler')).toBe(0); expect(sweep(fm, k, 'digger')).toBe(7); expect(fm.bales.every(b => b.box && b.c === 'sabzi')).toBe(true);
    expect(fm.fields[k].s.every(s => s === 0)).toBe(true); sweep(fm, k, 'plow'); sweep(fm, k, 'harrow'); sweep(fm, k, 'planter'); expect(fm.fields[k].c.every(c => c === 'sabzi')).toBe(true);
  });
  it("olma bog'i haydab tashlanmaydi, hosili qayta pishadi", () => {
    const fm = newFarm(), k = K('olma'); expect(fm.fields[k].s).toHaveLength(12); expect(sweep(fm, k, 'digger')).toBe(4); sweep(fm, k, 'plow'); expect(fm.fields[k].s.every(s => s === 2)).toBe(true);
  });
  it('nihol yeri ekish uchun nihol beradi', () => { const fm = newFarm(), k = K('nihol'); fm.fields[k].g.fill(1); expect(sweep(fm, k, 'digger')).toBe(0); expect(fm.saplings).toBe(10); });
  it('katak joyi teskarisiga ham mos', () => { FIELDS.forEach((_, k) => { const [x, z] = cellPos(k, 7); expect(fieldAt(x, z)).toBe(k); expect(cellAt(k, x, z)).toBe(7); }); });
});
describe('maslahat, tabiat, saqlash', () => {
  it("press → arava → g'aramxona tartibida yetaklaydi", () => {
    const fm = newFarm(); expect(nextTask(fm, STORAGE)).toMatchObject({ tool: 'baler' }); sweep(fm, 0, 'baler'); expect(nextTask(fm, STORAGE)).toMatchObject({ tool: 'cart', kind: 'bale' });
    fm.cart = Array(RULES.cartLoad).fill('beda'); expect(nextTask(fm, STORAGE)).toMatchObject({ kind: 'store' });
  });
  it("axlat tabiatni kamaytiradi, daraxt oshiradi", () => { const fm = newFarm(), a = nature(fm); fm.litter = [{ x: 0, z: 0, rot: 0 }]; expect(nature(fm)).toBeLessThan(a); fm.litter = []; fm.trees = [{ x: 0, z: 0, g: 1, kind: 0 }]; expect(nature(fm)).toBeGreaterThan(a); });
  it("eski saqlangan o'yin yo'qolmaydi, yangi yerlar qo'shiladi", () => {
    const now = newFarm(), old = { coins: 345, fields: now.fields.slice(0, 5).map(f => ({ ...f, own: true })), bales: [], cart: [], store: [], trees: [], litter: [], tool: 'cart' as const }, fm = upgrade(old);
    expect(fm.coins).toBe(345); expect(fm.fields).toHaveLength(FIELDS.length); expect(fm.fields[4].own).toBe(true); expect(fm.saplings).toBe(0); expect(fm.fields[K('gul')].own).toBe(true);
  });
});
describe("do'kon", () => {
  it("tanga yetmasa qulf ochilmaydi, yetsa ochiladi va tanga kamayadi", () => {
    const fm = newFarm(); expect(buyTractor(fm, 1)).toBe(false); expect(fm.garage).toEqual([0, 4]); fm.coins = 350; expect(buyTractor(fm, 1)).toBe(true); expect(fm.coins).toBe(50); expect(fm.tractor).toBe(1); expect(buyTractor(fm, 1)).toBe(false); expect(fm.coins).toBe(50);
  });
  it("katta vosita keng ishlaydi va kichigiga qaytsa bo'ladi", () => {
    const fm = newFarm(); expect(useTool(fm, 'harrow', true)).toBe(false); fm.coins = 1000; buyTool(fm, 'harrow'); buyTool(fm, 'cart'); expect(halfOf(fm, 'harrow')).toBe(5); expect(loadMax(fm)).toBe(14); useTool(fm, 'harrow', false); expect(halfOf(fm, 'harrow')).toBe(3.5); expect(fm.big).toContain('harrow');
  });
  it("tanlangan rang eski o'yindan o'tadi", () => { expect(upgrade({ paint: 4 }).paints[0]).toBe(4); });
});
describe("suv va holat", () => {
  it("sug'orilgan yer tezroq o'sadi, suv tugasa quyib bo'lmaydi", () => {
    const a = newFarm(), b = newFarm(), k = K('piyoz'); expect(pour(a, k)).toBe(true); expect(a.water).toBe(85); expect(pour(a, k)).toBe(false); grow(a, 5); grow(b, 5); expect(info(a, k).grown).toBeGreaterThan(info(b, k).grown); a.water = 3; a.wet[k] = 0; expect(pour(a, k)).toBe(false);
  });
  it("panel holatni to'g'ri aytadi", () => { const fm = newFarm(), k = K('sabzi'); expect(info(fm, k)).toMatchObject({ crop: 'sabzi', state: 'ripe', stage: 4 }); sweep(fm, k, 'digger'); expect(info(fm, k).state).toBe('empty'); sweep(fm, k, 'plow'); expect(info(fm, k).state).toBe('plowed'); sweep(fm, k, 'harrow'); expect(info(fm, k).state).toBe('tilled'); sweep(fm, k, 'planter'); expect(info(fm, k)).toMatchObject({ state: 'grow', stage: 0 }); });
});
describe("qo'yxona va otxona", () => {
  it("pichan ozuqa bo'ladi, sabzi aravada qoladi", () => { const fm = newFarm(); fm.feed.sheep = 0; fm.cart = ['beda', 'sabzi', 'bugdoy', 'beda']; expect(giveFeed(fm, 'sheep')).toBe(3); expect(fm.cart).toEqual(['sabzi']); expect(fm.feed.sheep).toBe(0.75); });
  it("to'q qo'ylar jun beradi, och qo'ylar bermaydi", () => { const fm = newFarm(); fm.feed.sheep = 1; fm.wool = 0; for (let i = 0; i < 80; i++) grow(fm, 1); expect(fm.bales.filter(b => b.c === 'jun')).toHaveLength(1); fm.feed.sheep = 0; fm.wool = 0; for (let i = 0; i < 80; i++) grow(fm, 1); expect(fm.bales).toHaveLength(1); });
  it("boqilgan otlar hosilni tezlatadi", () => { const fm = newFarm(); fm.feed.horse = 0; const a = growBoost(fm); fm.feed.horse = 1; expect(growBoost(fm)).toBeGreaterThan(a); });
  it("o'yin doim garajdan boshlanadi", () => { expect(upgrade({ x: 50, z: 50, a: 1 })).toMatchObject({ x: newFarm().x, z: newFarm().z, a: Math.PI / 2 }); });
});
describe('tuproq izi', () => {
  it("har bir vosita o'z ko'rinishini va yo'nalishini qoldiradi", () => {
    const fm = newFarm(), k = K('sabzi'), f = fm.fields[k]; sweep(fm, k, 'digger'); expect(new Set(f.look)).toEqual(new Set([5])); sweep(fm, k, 'plow'); expect(new Set(f.look)).toEqual(new Set([3])); expect(f.dir[0]).toBe(31); sweep(fm, k, 'harrow'); expect(new Set(f.look)).toEqual(new Set([1])); sweep(fm, k, 'planter'); expect(new Set(f.look)).toEqual(new Set([2]));
  });
  it("yetilayotgan ekin plug ostida qolmaydi", () => { const fm = newFarm(), k = K('kartoshka'); sweep(fm, k, 'plow'); expect(fm.fields[k].s.every(s => s === 2)).toBe(true); expect(under(fm, k, cellPos(k, 20)[0], cellPos(k, 20)[1], 3, 'plow')).toHaveLength(0); });
  it("keyingi ish tartib bilan aytiladi: plug, borona, seyalka", () => { const fm = newFarm(), k = K('sabzi'), next = () => nextTask({ ...fm, fields: fm.fields.map((f, i) => (i === k ? f : { ...f, own: false })), bales: [], litter: [] }, STORAGE)?.tool; sweep(fm, k, 'digger'); expect(next()).toBe('plow'); sweep(fm, k, 'plow'); expect(next()).toBe('harrow'); sweep(fm, k, 'harrow'); expect(next()).toBe('planter'); });
  it("eski saqlangan dalaga ko'rinish qo'shiladi", () => { const a = newFarm(), b = JSON.parse(JSON.stringify(a)); for (const f of b.fields) { delete f.look; delete f.dir; } expect(upgrade(b).fields.map(f => f.look[0])).toEqual(a.fields.map(f => f.look[0])); });
});
describe('qurilmalar', () => {
  it("nasos zaxirani oshiradi, tomchilatish suvni tejaydi, quyosh paneli tanga beradi", () => {
    const fm = newFarm(), k = K('piyoz'), a = waterCost(fm, k); fm.coins = 2000; expect(buyUp(fm, 'pump')).toBe(true); expect(buyUp(fm, 'pump')).toBe(false); expect(waterMax(fm)).toBe(RULES.pumpWater); for (let i = 0; i < 400; i++) grow(fm, 1); expect(fm.water).toBe(300); buyUp(fm, 'drip'); expect(waterCost(fm, k)).toBe(Math.round(a / 2)); buyUp(fm, 'solar'); const c = fm.coins; for (let i = 0; i < 41; i++) grow(fm, 1); expect(fm.coins).toBe(c + 2);
  });
  it("avto sug'orish faqat o'sayotgan quruq tomorqani tanlaydi", () => { const fm = newFarm(); expect(thirsty(fm)).toBe(-1); fm.up = ['auto']; const k = thirsty(fm); expect(isYard(k)).toBe(true); expect(pour(fm, k)).toBe(true); expect(thirsty(fm)).not.toBe(k); });
});
describe('almashlab ekish va yomg\'ir', () => {
  it("bir xil ekin sekinroq, bedadan keyingi ekin tezroq o'sadi", () => {
    const run = (prev: CropId | undefined) => { const fm = newFarm(), f = fm.fields[0]; f.prev = prev; f.s.fill(2); f.g.fill(0); f.c.fill('bugdoy'); for (let i = 0; i < 10; i++) grow(fm, 1); return f.g[0]; };
    const a = run(undefined); expect(run('bugdoy')).toBeCloseTo(a * RULES.sameCrop, 4); expect(run('beda')).toBeCloseTo(a * RULES.afterBeda, 4); expect(run('paxta')).toBeCloseTo(a * RULES.newCrop, 4);
  });
  it("o'rilgan yoki haydalgan dala oldingi ekinni eslab qoladi", () => { const fm = newFarm(); fm.tool = 'baler'; const d = FIELDS[0]; work(fm, d.x + 6, d.z + 6, 0, 3.5); expect(fm.fields[0].prev).toBe('beda'); });
  it("bedani haydab, o'rniga paxta ekish mumkin, u tezroq o'sadi", () => { const fm = newFarm(); fm.seed = 'paxta'; for (const x of ['plow', 'harrow', 'planter'] as ToolId[]) sweep(fm, 0, x); expect(fm.fields[0].c.every(c => c === 'paxta')).toBe(true); expect(fm.fields[0].prev).toBe('beda'); for (let i = 0; i < 80; i++) grow(fm, 1); expect(info(fm, 0).state).toBe('ripe'); expect(sweep(fm, 0, 'baler')).toBeGreaterThan(10); });
  it("paxta va kungaboqar hayvonga berilmaydi", () => { const fm = newFarm(); fm.feed.sheep = 0; fm.cart = ['paxta', 'kungaboqar']; expect(giveFeed(fm, 'sheep')).toBe(0); fm.cart = ['makka']; expect(giveFeed(fm, 'sheep')).toBe(1); });
  it("yomg'ir faqat olingan yerlarni namlaydi va suvni to'ldiradi", () => { const fm = newFarm(); fm.water = 0; for (let i = 0; i < 20; i++) rainOn(fm, 1, 1); expect(fm.water).toBeGreaterThan(40); fm.fields.forEach((f, k) => expect(fm.wet[k] > 0.9).toBe(f.own)); });
});
describe('saqlash', () => {
  it("ixcham yoziladi va to'liq tiklanadi", () => {
    const fm = newFarm(); fm.fields.forEach(f => { f.own = true; }); fm.tool = 'baler'; sweep(fm, 0, 'baler'); fm.tool = 'plow'; sweep(fm, 0, 'plow'); fm.coins = 777; fm.up = ['drip'];
    const text = JSON.stringify({ fm: pack(fm) }), back = upgrade(JSON.parse(text).fm); expect(text.length).toBeLessThan(110000); expect(text.length).toBeLessThan(JSON.stringify(fm).length / 3);
    expect(back.coins).toBe(777); expect(back.up).toEqual(['drip']); expect(back.bales.length).toBe(fm.bales.length); fm.fields.forEach((f, k) => { const b = back.fields[k]; expect(b.own).toBe(true); expect(b.s).toEqual(f.s); expect(b.look).toEqual(f.look); expect(b.c).toEqual(f.c); expect(b.prev).toBe(f.prev); b.g.forEach((g, i) => expect(Math.abs(g - f.g[i])).toBeLessThan(0.01)); b.dir.forEach((d, i) => expect(((d - Math.round(f.dir[i])) % 126 + 126) % 126).toBe(0)); });
  });
  it("sotib olinmagan yer sotuvda qoladi", () => { const back = upgrade(JSON.parse(JSON.stringify(pack(newFarm())))); expect(back.fields[1].own).toBe(false); expect(back.fields[0].own).toBe(true); });
});
