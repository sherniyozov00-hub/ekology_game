// Traktor fizikasi. 3D kutubxonaga bog'liq emas, shuning uchun alohida test qilinadi.
// Birliklar: metr, soniya, kilogramm. a — burilish burchagi, oldinga yo'nalish (sin a, cos a).
export type Surface = 'road' | 'dirt' | 'grass' | 'soil';
export interface Hit { nx: number; nz: number; depth: number; /** yo'l to'sig'i yoki avtobus */ guard?: 'rail' | 'bus' }
export interface Env {
  height(x: number, z: number): number;   // yer balandligi, mayda notekisliklar bilan
  surface(x: number, z: number): Surface;
  hit(x: number, z: number, r: number): Hit | null;
  allowed(x: number, z: number): boolean;  // daryo va tik qoyalarga kirmaydi
  /** shu yo'lda yupqa to'siq kesib o'tildimi */
  crossed?(ax: number, az: number, bx: number, bz: number): boolean;
}
/** mount — uch nuqtali osma: vosita traktorga qattiq birikkan, sudralib yurmaydi */
/** work — ish bajaradigan joyi (pichog'i) o'qdan oldinroqda bo'lsa, tirkamadan shuncha metr */
/** body — vositaning haqiqiy cheti bo'ylab terilgan aylanalar: ko'rinib turgan qismi nimaga tegsa, o'sha to'siq. key — vosita almashganini bilish uchun */
/** full — vositaning ichi ham to'ldirilgan nuqtalari: ustiga ustun tushib qolmaganini tekshirish uchun */
export interface Rig { key?: string; full?: () => { x: number; z: number; r: number }[]; work?: number; mount?: boolean; mass: number; axle: number; drag: number; body: { x: number; z: number; r: number }[] }
export interface Pose { x: number; z: number; a: number }

const G = 9.81, MASS = 6400, POWER = 235e3, HITCH = 1.2;
/** roll — dumalash qarshiligi, grip — tishlashish, top — tezlik chegarasi, m/s. Oddiy traktorniki: asfaltda 31, dala yo'lida 21, o'tloqda 17, dalada 15 km/soat */
export const GROUND: Record<Surface, { roll: number; grip: number; top: number }> = {
  road: { roll: 0.018, grip: 0.85, top: 8.6 }, dirt: { roll: 0.035, grip: 0.65, top: 5.8 }, grass: { roll: 0.055, grip: 0.55, top: 4.7 }, soil: { roll: 0.09, grip: 0.45, top: 4.2 },
};
/** Orqaga yurish chegarasi, m/s */
const BACK = 2.8;
/** Mashinaning o'lchami: g'ildiraklar orasi, og'irligi, uchigacha masofa, yarim izi (old, orqa) va to'qnashuv aylanalari */
export interface Chassis { base: number; mass: number; /** tezlanishi, m/s² */ push: number; /** traktorga nisbatan tezligi */ quick: number; nose: number; front: number; rear: number; body: { x?: number; z: number; r: number }[] }
/** Traktor gavdasining cheti: orqa va old yarim eni, tumshug'i uzunligi va yarim eni. Har turning o'z o'lchami bor */
export function hull(rear: number, front: number, nose: number, tip: number): { x: number; z: number; r: number }[] {
  const r = 0.42, two = (x: number, z: number) => [-1, 1].map(s => ({ x: s * (x - r), z, r })); return [...[-0.6, 0, 0.65].flatMap(z => two(rear, z)), ...[1.35, 2.05, 2.8].flatMap(z => two(front, z)), ...(tip > 0.9 ? two(tip, nose - r) : []), { x: 0, z: nose - r, r }, { x: -0.34, z: -1.04, r }, { x: 0.34, z: -1.04, r }];
}
export const HULLS = [hull(1.34, 1.23, 3.99, 0.5), hull(1.29, 1.23, 3.98, 0.5), hull(1.99, 1.24, 4.07, 1.23), hull(1.41, 1.3, 4.17, 1.3), hull(1.34, 1.3, 4.49, 1.14), hull(1.26, 1.12, 3.82, 0.4), hull(1.26, 0.85, 3.46, 0.6), hull(1.38, 1.26, 4.27, 1.25), hull(2.14, 1.43, 4.14, 1.43), hull(1.32, 1.31, 3.79, 0.5)];
/** Kombayn: jatkasi va orqasi src/outline.ts da */
export const HARVEST = hull(1.86, 1.86, 3.96, 0.75);
export const TRACTOR: Chassis = { base: 2.78, mass: MASS, push: 1.75, quick: 1, nose: 3.4, front: 0.95, rear: 1, body: hull(1.34, 1.23, 3.99, 0.5) };
export const MOTO: Chassis[] = [{ base: 2.25, mass: 520, push: 2.4, quick: 1.35, nose: 2.6, front: 0.05, rear: 0.6, body: [{ z: -0.4, r: 0.78 }, { z: 0.6, r: 0.76 }, { z: 2.05, r: 0.46 }] }, { base: 2.7, mass: 760, push: 2.2, quick: 1.3, nose: 3.1, front: 0.05, rear: 0.68, body: [{ z: -0.7, r: 0.84 }, { z: 0.7, r: 0.82 }, { z: 2.4, r: 0.68 }] }];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
/** Qisilib qolganda sinaladigan mayda burilishlar: [traktor, tirkama] */
const WIGGLE: [number, number][] = [0, 0.004, -0.004, 0.012, -0.012].flatMap(a => [0, 0.006, -0.006, 0.018, -0.018].map(t => [a, t] as [number, number]));

export class Vehicle {
  v = 0; u = 0; w = 0;            // bo'ylama, yon tezlik va burilish tezligi
  steer = 0; trail = 0; gas = 0;
  y = 0; vy = 0; pitch = 0; vp = 0; roll = 0; vr = 0;   // osma holati
  cap = 99;                      // vosita yerga tushganda tezlik chegarasi
  /** slick — yomg'irda yo'l sirpanchiq: tishlashish shuncha ulushga kamayadi */
  /** g'ildirakka ketayotgan quvvat, kVt (uzatmadagi yo'qotish bilan): yoqilg'i sarfi shundan hisoblanadi */ pull = 0;
  car: Chassis = TRACTOR; tune = 1; power = 1; fast = 1; agile = 1; hold = 1; slick = 0; ax = 0;   // traktor turiga qarab o'zgaradi
   spin = 0; rpm = 0; gear = 1; bang = 0; surface: Surface = 'road';
  private ease = 99; private rest = 0; private was = 0; private side = 1; private peak = 0; private near = 0; /** Har aylana to'siqqa shuncha botib turishi mumkin: vosita devor yonida ulangan bo'lsa ham, undan faqat chiqib keta oladi, chuqurroq kira olmaydi */ private slack: number[] = []; private sunk: number[] = []; private tool = '';
  /** Vosita tuproqqa qanchalik botgani: 0…1. Yuk birdaniga emas, asta tushadi */ bite = 0;   // ishlash tezligidan chiqish, orqaga yurishdan oldingi tanaffus
  jam = 0; free = 0;             // qisilib qolish vaqti va undan chiqarib yuborish muddati
  wheels = [0, 0, 0, 0];          // g'ildirak ostidagi yer: old chap/o'ng, orqa chap/o'ng

  place(p: Pose, env: Env) {
    this.v = this.u = this.w = this.vy = this.vp = this.vr = this.gas = this.ax = this.rest = this.bite = 0; this.tool = ''; this.sunk = []; this.ease = 99; this.trail = p.a; this.settle(p, env); this.y = this.ground(); 
    this.pitch = this.slope(); this.roll = this.lean();
  }
  private settle(p: Pose, env: Env) {
    const s = Math.sin(p.a), c = Math.cos(p.a);
    const { base: B, front: F, rear: R } = this.car; [[F, B], [-F, B], [R, 0], [-R, 0]].forEach(([x, z], i) => { this.wheels[i] = env.height(p.x + s * z + c * x, p.z + c * z - s * x); });
  }
  private ground() { return (this.wheels[2] + this.wheels[3]) / 2; }
  private slope() { return Math.atan2((this.wheels[0] + this.wheels[1]) / 2 - this.ground(), this.car.base); }
  private lean() { const { front: F, rear: R } = this.car, back = Math.atan2(this.wheels[2] - this.wheels[3], R * 2); return F < 0.3 ? back : back * 0.7 + Math.atan2(this.wheels[0] - this.wheels[1], F * 2) * 0.3; }
  get speed() { return Math.hypot(this.v, this.u); }
  /** Arava o'qining joyi */
  axle(p: Pose, rig: Rig, at = rig.axle): [number, number] { return [p.x - Math.sin(p.a) * HITCH - Math.sin(this.trail) * at, p.z - Math.cos(p.a) * HITCH - Math.cos(this.trail) * at]; }

  /** Vosita tor joyda ulangan va biror narsaning ustiga tushib qolgan: undan chiqib olguncha ilinmaydi */ ghost = false;
  over(p: Pose, env: Env, rig: Rig): boolean { return this.depths(p, env, rig, rig.full?.() ?? rig.body).some(d => d > 0.08); }
  /** Vositaning har aylanasi to'siqqa necha metr botgani */
  private depths(p: Pose, env: Env, _rig: Rig, list = _rig.body): number[] {
    const S = Math.sin(this.trail), C = Math.cos(this.trail), hx = p.x - Math.sin(p.a) * HITCH, hz = p.z - Math.cos(p.a) * HITCH;
    return list.map(b => env.hit(hx + S * b.z + C * b.x, hz + C * b.z - S * b.x, b.r)?.depth ?? 0);
  }
  trunk(p: Pose, env: Env): number[] { const S = Math.sin(p.a), C = Math.cos(p.a); return this.car.body.map(b => env.hit(p.x + S * b.z + C * (b.x ?? 0), p.z + C * b.z - S * (b.x ?? 0), b.r)?.depth ?? 0); }
  step(p: Pose, env: Env, rig: Rig, gas: number, turn: number, dt: number, working: boolean) {
    const key = rig.key ?? String(rig.body.length), swap = key !== this.tool || this.slack.length !== rig.body.length; if (swap) { this.tool = key; this.slack = this.depths(p, env, rig); } if (swap || this.ghost) this.ghost = this.over(p, env, rig); if (this.sunk.length !== this.car.body.length) this.sunk = this.trunk(p, env);
    const n = Math.max(1, Math.ceil(dt / 0.012)); this.bang = this.struck = 0; this.what = undefined;
    for (let i = 0; i < n; i++) this.sub(p, env, rig, gas, turn, dt / n, working);
  }
  private sub(p: Pose, env: Env, rig: Rig, gas: number, turn: number, dt: number, working: boolean) {
    const was = { x: p.x, z: p.z, a: p.a, t: this.trail }, s = Math.sin(p.a), c = Math.cos(p.a), kind = env.surface(p.x, p.z), base = GROUND[kind], g = { roll: base.roll, grip: Math.min(0.98, base.grip * this.hold * (1 - this.slick)), top: base.top * this.fast * this.car.quick }, { base: BASE, mass, nose, body: BODY } = this.car, m = mass + rig.mass;
    this.surface = kind;
    // Pedal va rul bir zumda emas, yumshoq harakat qiladi
    this.gas += clamp(gas - this.gas, dt * 4.5);
    // Vosita tuproqda turganda keskin burilib bo'lmaydi: avval ko'tarish kerak
    const lock = 0.78 * (working ? (rig.mount ? 0.62 : 0.8) : 1) * Math.min(1.1, this.agile) / (1 + Math.max(0, Math.abs(this.v) - 2) * 0.11), want = turn * lock;
    this.steer += clamp(want - this.steer, dt * this.agile * (turn === 0 || Math.sign(want) !== Math.sign(this.steer) ? 3 : 2.3));

    this.bite += clamp((working ? 1 : 0) - this.bite, dt * 1.5); const tug = rig.drag * this.bite * (1 + 0.09 * Math.sin(p.x * 1.9 + p.z * 0.7) + 0.07 * Math.sin(p.z * 2.3 - p.x * 0.4));   // tuproq har joyda har xil qattiq
    /* Bo'ylama kuchlar: dvigatel, tormoz, qarshilik, qiyalik */
    const dir = Math.sign(this.v) || Math.sign(this.gas), braking = this.gas * this.v < -0.05, top = Math.min(this.ease, this.gas < 0 ? BACK : g.top);
    // Daladan chiqib vosita ko'tarilganda traktor otilib ketmaydi: tezlik chegarasi asta ko'tariladi
    if (this.cap < this.ease) this.ease = this.cap < 50 ? Math.max(this.cap, Math.min(this.ease, Math.abs(this.v) + 0.4)) : this.cap; else this.ease = this.ease > 30 ? 99 : Math.min(this.cap, Math.max(this.ease, Math.min(this.ease + dt * 1.2, Math.abs(this.v) + 1.2)));
    const grip = g.grip * m * G * 0.72;
    let f = 0;
    if (braking) f = -Math.sign(this.v) * Math.min(grip, m * 6.5) * Math.abs(this.gas);
    else if (this.gas) { const lim = Math.max(0, Math.min(1, (top - Math.abs(this.v)) / 1.2)); f = this.gas * Math.min(POWER * mass / MASS * this.tune * this.power / Math.max(2.4, Math.abs(this.v)), grip, m * (this.car.push * Math.sqrt(this.power) + G * g.roll) + tug) * lim; }
    this.spin = !braking && this.gas ? Math.max(0, Math.abs(f) / grip - 0.72) * (kind === 'road' ? 0.6 : 2.4) : 0;   // g'ildirak joyida aylanib ketishi
    let res = m * G * g.roll + (mass < 2000 ? 1.3 : 4.4) * this.v * this.v + tug;
    if (!this.gas) res += m * 1.15;                                    // gaz qo'yib yuborilsa dvigatel sekinlatadi
    if (Math.abs(this.v) > top) res += m * 2.2;
    let hill = -m * G * Math.sin(clamp(this.slope(), 0.7));
    // Tumshug'i yoki orqasi qirg'oqqa osilib qolgan traktor tik joydan ham o'zini tortib chiqara oladi
    if (hill * this.gas < 0 && Math.abs(hill) > Math.abs(f) * 0.5 && [nose, -nose].some(k => !env.allowed(p.x + s * k, p.z + c * k))) hill = -Math.sign(this.gas) * Math.abs(f) * 0.5;
    this.pull += (Math.max(0, f * this.v) / 850 - this.pull) * Math.min(1, dt * 2.5);
    const drive = f + hill, stop = res * dt / m;
    const before = this.v;
    this.v += drive / m * dt;
    if (Math.abs(this.v) <= stop && Math.abs(drive) <= res) this.v = 0; else this.v -= Math.sign(this.v || dir) * Math.min(stop, Math.abs(this.v));
    this.peak = before * this.gas < 0 ? Math.max(this.peak, Math.abs(before)) : 0;
    if (this.peak && Math.sign(this.v) !== Math.sign(before)) { this.v = 0; if (this.peak > 0.9) { this.rest = this.gas < 0 ? 0.55 : 0.2; this.was = Math.sign(this.gas); } this.peak = 0; }
    // Tormoz bosib to'xtagach, darrov orqaga ketib qolmaydi: bir lahza turadi. Pedal qo'yib yuborilsa, kutish bekor bo'ladi
    if (this.rest > 0) { if (Math.sign(this.gas) === this.was) { this.rest -= dt; this.v = 0; } else this.rest = 0; }
    // Gaz bosilmaganda qo'l tormozi ushlab turadi: traktor qiyalikda ham o'zidan o'zi yurib ketmaydi
    if (!this.gas && Math.abs(this.v) < 0.3 && Math.abs(hill) < g.grip * m * G) this.v = 0;
    this.ax += ((this.v - before) / dt - this.ax) * Math.min(1, dt * 9);

    /* Burilish: tishlashish yetmasa, traktor tashqariga sirpanadi */
    const ideal = -this.v * Math.tan(this.steer) / BASE, most = g.grip * G * 0.85 / Math.max(1, Math.abs(this.v)), target = clamp(ideal, most);
    this.w += (target - this.w) * Math.min(1, dt * (kind === 'road' ? 11 : 7));
    this.u += (ideal - target) * this.v * 0.35 * dt; this.u -= this.u * Math.min(1, dt * g.grip * 11);
    p.a = p.a + this.w * dt;
    let nx = p.x + (s * this.v + c * this.u) * dt, nz = p.z + (c * this.v - s * this.u) * dt;
    // Yo'nalish shu onda yangilangan tezlikdan olinadi: tumshug'i suvga tegib turgan traktor ham orqaga bemalol yuradi
    const go = Math.sign(this.v) || dir, end = (k: number): [number, number] => [p.x + s * nose * k, p.z + c * nose * k], wall = !env.allowed(nx + s * nose * go, nz + c * nose * go) || !env.allowed(nx, nz);
    // Ikki uchi ham suv yoki tik yonbag'irda qolgan bo'lsa, sayozroq tomonga sekin chiqib keta oladi: hech qayerda butunlay qamalib qolmaydi
    const trapped = wall && (!env.allowed(p.x, p.z) || !env.allowed(...end(-go))) && Math.abs(env.height(...end(go))) <= Math.abs(env.height(...end(-go)));
    if (trapped) this.v = clamp(this.v, 2.2);
    else if (wall) {
      // Karta cheti yoki suv: to'g'ri kelsa to'xtaydi, yonlab kelsa chet bo'ylab sirg'alib o'tadi
      const slide = Math.abs(this.v) > 0.4 ? [0.5, -0.5].find(q => { const S = Math.sin(p.a + q), C = Math.cos(p.a + q); const X = p.x + S * 4 * go, Z = p.z + C * 4 * go; return env.allowed(X, Z) && Math.abs(env.height(X, Z) - env.height(p.x, p.z)) < 0.55; }) : undefined;
      nx = p.x; nz = p.z; if (slide !== undefined) { p.a += Math.sign(slide) * dt * 1.1; this.v *= 1 - dt * 1.6; nx = p.x + Math.sin(p.a + slide) * this.v * dt; nz = p.z + Math.cos(p.a + slide) * this.v * dt; if (!env.allowed(nx, nz)) { nx = p.x; nz = p.z; } }
      else { this.bump(Math.abs(this.v)); this.v = Math.abs(this.v) > 1 ? this.v * -0.12 : 0; this.u = 0; } }
    p.x = nx; p.z = nz;

    /* Arava ulangan joyidan ergashadi */
    if (rig.mount) this.trail += clamp(wrap(p.a - this.trail), dt * 6);
    else { const lagging = Math.sin(wrap(p.a - this.trail));
    // Orqaga yurganda arava buklanib qolmasligi uchun ozgina yordam beriladi
    this.trail += (this.v >= 0 ? this.v : this.v * 0.3 + Math.abs(this.v) * 0.55) * lagging / rig.axle * dt;
    const bend = wrap(p.a - this.trail); if (Math.abs(bend) > 1.15) this.trail = p.a - Math.sign(bend) * 1.15; }

    /* ---------- To'qnashuv: traktor gavdasi va vositaning cheti bo'ylab terilgan nuqtalar ---------- */
    // Har tegish nuqtasi mashinani to'siqdan nariga suradi va buradi: vosita ustunga ilinsa, tirkama buriladi, tumshuq qiya tegsa, traktor to'g'rilanadi. Surish o'z tezligicha: turgan traktor otilib ketmaydi
    let touch = false; this.free = Math.max(0, this.free - dt); const give = this.speed * dt * 1.6 + (this.gas ? 0.009 : 0), mount = !!rig.mount;
    const fix = (h: Hit, over: number, ax: number, az: number, wa: number, tx = 0, tz = 0, wt = 0) => { const ja = h.nx * az - h.nz * ax, jt = h.nx * tz - h.nz * tx, L = Math.min(over, give) / (1 + wa * ja * ja + wt * jt * jt), turn = clamp(wa * ja * L, 0.03); p.x += h.nx * L; p.z += h.nz * L; p.a += turn; this.trail += mount ? turn : clamp(wt * jt * L, 0.03); };
    for (let pass = 0; pass < 3; pass++) {
      let any = false;
      for (let i = 0; i < BODY.length; i++) {
        const b = BODY[i], S = Math.sin(p.a), C = Math.cos(p.a), X = b.x ?? 0, ox = S * b.z + C * X, oz = C * b.z - S * X, h = env.hit(p.x + ox, p.z + oz, b.r); if (!h) continue; touch = true; if (h.depth <= this.sunk[i] + 0.004) continue; any = true; const back = b.z < 0.8;
        if (!pass) {
          const vx = S * this.v + C * this.u, vz = C * this.v - S * this.u, vn = vx * h.nx + vz * h.nz;
          if (vn < 0) {
            const ix = vx - h.nx * vn * 1.12, iz = vz - h.nz * vn * 1.12; this.bump(-vn); this.fault(h, -vn);
            this.v = ix * S + iz * C; this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), -vn * 0.4); this.u = ix * C - iz * S;
            this.w += (C * h.nx - S * h.nz) * (b.z - 0.9) * -vn * 0.05;   // zarba traktorni burib yuboradi
          }
          // Ustunga tiralib qolgan traktor gaz bosib turilsa, asta yonlab chiqib ketadi
          if (this.free && this.gas) { p.x -= h.nz * this.side * dt * 0.55; p.z += h.nx * this.side * dt * 0.55; }
          // Panjaraga qiya tegib gaz bosilsa, tumshuq devor bo'ylab o'zi to'g'rilanadi: traktor ishqalanib qolib ketmaydi. To'g'ri urilganda esa to'xtaydi
          const lat = C * h.nx - S * h.nz, along = S * h.nx + C * h.nz; if (this.gas > 0.3 ? !back : this.gas < -0.3 && back) if (Math.abs(lat) > 0.25) p.a += Math.sign(lat) * (back ? -1 : 1) * Math.min(1, Math.abs(along) * 4 + 0.15) * 0.8 * dt;
        }
        fix(h, h.depth - this.sunk[i], ox, oz, 0.3);
      }
      if (!this.ghost) for (let i = 0; i < rig.body.length; i++) {
        const b = rig.body[i], S = Math.sin(this.trail), C = Math.cos(this.trail), hx = -Math.sin(p.a) * HITCH, hz = -Math.cos(p.a) * HITCH, ox = S * b.z + C * b.x, oz = C * b.z - S * b.x, h = env.hit(p.x + hx + ox, p.z + hz + oz, b.r); if (!h) continue; touch = true; if (h.depth <= this.slack[i] + 0.004) continue; any = true;
        if (!pass) {
          const along = h.nx * S + h.nz * C, side = h.nx * C - h.nz * S, vn = this.v * along; if (vn < -0.02) { this.bump(-vn * 0.7); this.fault(h, -vn); this.v -= along * vn * 1.05; } if (mount) this.w *= 0.5;
          // Tirgakka ilingan vosita gaz bosilsa sekin burilib, yonidan o'tib ketadi
          if (this.gas && this.speed < 0.6 && (this.free || Math.abs(side) > 0.12)) { const t = (Math.sign(side) || 1) * Math.sign(b.z || 1) * dt * 0.3; this.trail += t; if (mount) p.a += t; }
        }
        if (mount) fix(h, h.depth - this.slack[i], hx + ox, hz + oz, 0.25); else fix(h, h.depth - this.slack[i], hx, hz, 0.3, ox, oz, 0.25);
      }
      if (!any) break;
    }
    /* Yakuniy tekshiruv: na traktor, na vosita to'siq ichiga kira oladi, panjaradan ham oshib o'tmaydi. Kirib qoladigan bo'lsa, avval burilishsiz, keyin yurishsiz sinab ko'riladi. Bo'lmasa, gaz bosib turilsa, sal-pal burilib chiqadigan yo'l qidiriladi */
    if (touch) {
      const now = { x: p.x, z: p.z, a: p.a, t: this.trail }, over = (x: number, z: number, a: number) => !!env.crossed && BODY.some(b => !b.x && env.crossed!(was.x + Math.sin(was.a) * b.z, was.z + Math.cos(was.a) * b.z, x + Math.sin(a) * b.z, z + Math.cos(a) * b.z));
      const bad = () => this.trunk(p, env).some((d, i) => d > this.sunk[i] + 0.05) || (!this.ghost && this.depths(p, env, rig).some((d, i) => d > this.slack[i] + 0.04)) || over(p.x, p.z, p.a), put = (x: number, z: number, a: number, t: number) => { p.x = x; p.z = z; p.a = a; this.trail = t; return !bad(); };
      if (bad()) {
        const go = this.speed, dir = Math.sign(this.gas), step = Math.min(0.006, Math.max(go, 0.3) * dt), S = Math.sin(was.a) * dir * step, C = Math.cos(was.a) * dir * step; if (go > 0.8) this.bump(go * 0.6);
        if (put(now.x, now.z, was.a, was.t)) this.w = 0;
        else if (put(was.x, was.z, now.a, now.t)) this.v = this.u = 0;
        else if (dir && WIGGLE.some(([a, t]) => put(was.x + S, was.z + C, was.a + a, was.t + (mount ? a : t)))) { this.v = clamp(this.v, 0.35); this.u = this.w = 0; }
        else { put(was.x, was.z, was.a, was.t); this.v = this.u = this.w = 0; }
      }
      const body = this.trunk(p, env), deep = this.depths(p, env, rig); for (let i = 0; i < body.length; i++) this.sunk[i] = Math.min(this.sunk[i], body[i]); for (let i = 0; i < deep.length; i++) this.slack[i] = Math.min(this.slack[i], deep[i]);
    } else { this.slack.fill(0); this.sunk.fill(0); }
    this.near = touch ? 0.35 : Math.max(0, this.near - dt); if (this.near && Math.abs(this.gas) > 0.5 && this.speed < 0.45) this.jam += dt; else this.jam = Math.max(0, this.jam - dt * 0.5);
    if (this.jam > 1.4) { this.jam = 0; this.free = 4; for (const b of BODY) { const x = p.x + Math.sin(p.a) * b.z + Math.cos(p.a) * (b.x ?? 0), z = p.z + Math.cos(p.a) * b.z - Math.sin(p.a) * (b.x ?? 0), h = env.hit(x, z, b.r); if (h) { const dot = (-h.nz * Math.sin(p.a) + h.nx * Math.cos(p.a)) * this.gas; this.side = dot < -0.02 ? -1 : 1; break; } } }

    /* Dvigatel aylanishi va uzatmalar */
    const k = this.fast * this.car.quick, gears = [0, 2 * k, 3.9 * k, 6.2 * k, 9.2 * k], sp = Math.abs(this.v); if (sp > gears[this.gear] * 0.97 && this.gear < 4) this.gear++; else if (this.gear > 1 && sp < gears[this.gear - 1] * 0.82) this.gear--;
    const r = Math.max(0.12 + Math.abs(this.gas) * 0.12, sp / gears[this.gear]) + this.spin * 0.12 + Math.min(0.16, tug / 1.1e5); this.rpm += (Math.min(1.1, r) - this.rpm) * Math.min(1, dt * 7);

    /* Osma: gavda prujinada tebranadi, tormozda burnini egadi, burilishda yonboshlaydi */
    this.settle(p, env);
    const spring = (x: number, vel: number, to: number, k: number, d: number): [number, number] => { vel += ((to - x) * k - vel * d) * dt; return [x + vel * dt, vel]; };
    [this.y, this.vy] = spring(this.y, this.vy, (this.ground() * 0.62 + (this.wheels[0] + this.wheels[1]) * 0.19) - Math.sin(this.slope()) * BASE * 0.38, 210, 17);
    [this.pitch, this.vp] = spring(this.pitch, this.vp, this.slope() + clamp(this.ax * 0.011, 0.07) + (rig.mount && !working ? 0.012 : 0) + Math.min(0.022, tug / 9e5) * Math.min(1, Math.abs(this.v)), 120, 12);
    [this.roll, this.vr] = spring(this.roll, this.vr, this.lean() + clamp(this.v * this.w * 0.014, 0.09), 110, 10);
  }
  /** Yo'l to'sig'iga yoki avtobusga urilish: tezligi va nimaga */
  private fault(h: Hit, v: number) { if (h.guard && v > this.struck) { this.struck = v; this.what = h.guard; } }
  struck = 0; what: Hit['guard'];
  private bump(v: number) { if (v > 0.6) { this.bang = Math.max(this.bang, v); this.vp -= Math.sign(this.v) * Math.min(0.9, v * 0.12); this.vy += Math.min(0.8, v * 0.08); } }
}

/* ---------- Dumaloq press o'qiga ko'ndalang dumalaydi, yashik (box) faqat sirpanadi ---------- */
export interface Roller { x: number; z: number; rot: number; y?: number; vy?: number; vx?: number; vz?: number; turn?: number; box?: boolean }
export const BALE_R = 0.75;
export function stepBale(b: Roller, env: Env, dt: number, pushers: { x: number; z: number; r: number; vx: number; vz: number; load?: number }[]): boolean {
  b.vx ??= 0; b.vz ??= 0; b.vy ??= 0; b.turn ??= 0; b.y ??= env.height(b.x, b.z);
  for (const p of pushers) {
    const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 0.01, over = p.r + 0.8 - d; if (over <= 0) continue;
    const nx = dx / d, nz = dz / d, rel = (p.vx - b.vx) * nx + (p.vz - b.vz) * nz;
    b.x += nx * over; b.z += nz * over; if (rel > 0) { b.vx += nx * rel * 1.15; b.vz += nz * rel * 1.15; p.load = (p.load ?? 0) + rel * (b.box ? 180 : 340); }
  }
  const g = env.height(b.x, b.z), fx = Math.sin(b.rot), fz = Math.cos(b.rot);
  let roll = b.vx * fx + b.vz * fz, slip = b.vx * fz - b.vz * fx;
  const air = b.y > g + 0.02;
  if (air) b.vy -= G * dt; else { const e = 0.5, tilt = (env.height(b.x + fx * e, b.z + fz * e) - env.height(b.x - fx * e, b.z - fz * e)) / (2 * e); if (!b.box && Math.abs(tilt) > 0.09) roll -= tilt * G * 0.6 * dt; roll -= Math.sign(roll) * Math.min(Math.abs(roll), (b.box ? 6 : 1.1) * dt); slip -= Math.sign(slip) * Math.min(Math.abs(slip), 6 * dt); }
  b.y += b.vy * dt; if (b.y <= g) { b.y = g; b.vy = b.vy < -0.8 ? -b.vy * 0.28 : 0; }
  if (!b.box) b.turn += roll / BALE_R * dt; b.vx = fx * roll + fz * slip; b.vz = fz * roll - fx * slip;
  const x = b.x + b.vx * dt, z = b.z + b.vz * dt; if (env.allowed(x, z)) { b.x = x; b.z = z; } else b.vx = b.vz = 0;
  const h = env.hit(b.x, b.z, 0.8); if (h) { b.x += h.nx * h.depth; b.z += h.nz * h.depth; const vn = b.vx * h.nx + b.vz * h.nz; if (vn < 0) { b.vx -= h.nx * vn * 1.3; b.vz -= h.nz * vn * 1.3; } }
  return air || Math.abs(roll) + Math.abs(slip) > 0.01 || b.vy !== 0;
}
/** Presslar bir-birining ichiga kirib ketmaydi: turtilgani qo'shnisini ham suradi */
export function partBales(all: Roller[], live: Roller[]): boolean {
  let hit = false;
  for (const a of live) for (const b of all) {
    if (a === b || Math.abs(a.x - b.x) > 1.5 || Math.abs(a.z - b.z) > 1.5 || Math.abs((a.y ?? 0) - (b.y ?? 0)) > 1.2) continue;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), over = 1.5 - d; if (over <= 0.005) continue;
    const nx = d > 0.01 ? dx / d : 1, nz = d > 0.01 ? dz / d : 0, k = Math.min(over, 0.12) / 2, rel = ((a.vx ?? 0) - (b.vx ?? 0)) * nx + ((a.vz ?? 0) - (b.vz ?? 0)) * nz;
    a.x -= nx * k; a.z -= nz * k; b.x += nx * k; b.z += nz * k; hit = true;
    if (rel > 0) { const j = rel * 0.6; a.vx = (a.vx ?? 0) - nx * j; a.vz = (a.vz ?? 0) - nz * j; b.vx = (b.vx ?? 0) + nx * j; b.vz = (b.vz ?? 0) + nz * j; }
  }
  return hit;
}
