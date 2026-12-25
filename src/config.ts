// O'yin raqamlari: narx, vaqt, dalalar va binolar joyi. Masofa metrda, +x sharq, +z janub.
export type CropId = 'sabzi' | 'kartoshka' | 'piyoz' | 'gul' | 'olma' | 'nihol' | 'pomidor' | 'tarvuz' | 'qovun' | 'karam' | 'jun' | FieldCrop;
/** Katta dalaga ekiladiganlar */
export type FieldCrop = 'bugdoy' | 'beda' | 'paxta' | 'makka' | 'kungaboqar';
export const SEEDS: FieldCrop[] = ['bugdoy', 'beda', 'paxta', 'makka', 'kungaboqar'];
export type ToolId = 'plow' | 'harrow' | 'leveler' | 'planter' | 'sprayer' | 'mower' | 'baler' | 'digger' | 'picker' | 'cart';

/** Haqiqiy vaqt: ekinlar 4–5 soatda pishadi, o'yin yopiq turganda ham o'sadi */
export const H = 3600;
/** seed — 100 kg urug' narxi (bir katakka 1 kg ketadi); grow — pishish vaqti, soniya; hunger — hosil tuproqdan qancha kuch oladi; feed — hayvonlar yeydi; don — o'rilganda har katakdan necha kg don chiqadi; by — qaysi vosita yig'adi; per — nechta katakdan bitta press yoki yashik chiqadi; again — yig'ilgach qayta o'sadi */
export interface CropDef { seed: number; hunger: number; name: string; grow: number; price: number; by: 'baler' | 'digger' | 'picker'; per: number; don?: number; again?: boolean; feed?: boolean; tint: number }
export const CROPS: Record<CropId, CropDef> = {
  beda: { seed: 6, hunger: -0.14, name: 'Beda', grow: 4 * H, price: 8, by: 'baler', per: 22, again: true, feed: true, tint: 0x9fd35a },
  bugdoy: { seed: 8, hunger: 0.13, name: "Bug'doy", grow: 4.5 * H, price: 12, by: 'baler', per: 22, don: 12, feed: true, tint: 0xffe08a },
  paxta: { seed: 14, hunger: 0.2, name: 'Paxta', grow: 4.75 * H, price: 24, by: 'baler', per: 22, tint: 0xf6f4ee },
  makka: { seed: 10, hunger: 0.16, name: "Makkajo'xori", grow: 4.75 * H, price: 14, by: 'baler', per: 20, don: 18, feed: true, tint: 0xe9d24a },
  kungaboqar: { seed: 11, hunger: 0.16, name: 'Kungaboqar', grow: 4.75 * H, price: 13, by: 'baler', per: 22, don: 22, tint: 0xf5b81e },
  sabzi: { seed: 8, hunger: 0.1, name: 'Sabzi', grow: 4 * H, price: 10, by: 'digger', per: 10, tint: 0xff8a2a },
  kartoshka: { seed: 10, hunger: 0.12, name: 'Kartoshka', grow: 4.5 * H, price: 12, by: 'digger', per: 10, tint: 0xd9b27a },
  piyoz: { seed: 9, hunger: 0.1, name: 'Piyoz', grow: 4.25 * H, price: 11, by: 'digger', per: 10, tint: 0xd98a4a },
  gul: { seed: 12, hunger: 0.06, name: 'Gullar', grow: 4 * H, price: 16, by: 'digger', per: 10, again: true, tint: 0xff6fa0 },
  olma: { seed: 0, hunger: 0.05, name: 'Olma', grow: 4.75 * H, price: 18, by: 'picker', per: 3, again: true, tint: 0xe5342a },
  pomidor: { seed: 11, hunger: 0.12, name: 'Pomidor', grow: 4.5 * H, price: 14, by: 'digger', per: 10, tint: 0xe8402f },
  tarvuz: { seed: 14, hunger: 0.13, name: 'Tarvuz', grow: 4.75 * H, price: 22, by: 'digger', per: 10, tint: 0x2f7d3a },
  qovun: { seed: 13, hunger: 0.12, name: 'Qovun', grow: 4.75 * H, price: 20, by: 'digger', per: 10, tint: 0xf2c53d },
  karam: { seed: 10, hunger: 0.12, name: 'Karam', grow: 4.5 * H, price: 12, by: 'digger', per: 10, tint: 0xa9d06a },
  jun: { seed: 0, hunger: 0, name: 'Jun', grow: 4 * H, price: 26, by: 'digger', per: 1, tint: 0xf4efe2 },   // qo'ylardan olinadi
  nihol: { seed: 6, hunger: 0.06, name: 'Nihollar', grow: 4 * H, price: 0, by: 'digger', per: 7, tint: 0x6cc04a }, // sotilmaydi: ekish uchun nihol beradi
};
/** half — yarim eni (m), speed — ish paytidagi eng katta tezlik (m/s) */
export const TOOLS: Record<ToolId, { name: string; hint: string; half: number; speed: number }> = {
  plow: { name: 'Plug', hint: 'Yerni haydang', half: 2.5, speed: 5.5 },
  harrow: { name: 'Borona', hint: 'Boronalang', half: 3.5, speed: 7.5 },
  leveler: { name: 'Dlinnabaza', hint: 'Yerni tekislang', half: 3.2, speed: 7 },
  planter: { name: 'Selka', hint: "Urug' eking", half: 3.5, speed: 6.5 },
  sprayer: { name: 'Purkagich', hint: 'Dori seping', half: 6, speed: 7.5 },
  mower: { name: "O'rgich", hint: "Ekinni o'ring", half: 3.5, speed: 6 },
  baler: { name: 'Press', hint: 'Press qiling', half: 3.5, speed: 7.5 },
  digger: { name: "Yig'gich", hint: "Hosilni yig'ing", half: 3.5, speed: 6 },
  picker: { name: 'Olma tergich', hint: 'Olmani tering', half: 3.4, speed: 4.5 },
  cart: { name: 'Arava', hint: 'Aravaga yuklang', half: 0, speed: 99 },
};
/** x, z — shimoli-g'arbiy burchak; w, h — metr; cw, ch — katak o'lchami; crop — shu yerning doimiy ekini */
/** wild — bo'sh yer: plug bilan kirilsa, o'zingizniki bo'ladi; lone — to'rt tomoni terakzor */
/** jet — sug'orish quroli turgan tomon; rig — dalani bosib o'tadigan yomg'irlatgich mashina */
export interface FieldDef { x: number; z: number; w: number; h: number; wild?: boolean; lone?: boolean; crop?: CropId; cw?: number; ch?: number; jet?: 'n' | 's' | 'e' | 'w'; rig?: boolean }
const yard = (col: number, row: number, crop: CropId, o: Partial<FieldDef> = {}): FieldDef => ({ x: col ? -90 : -122, z: 26 + row * 20, w: 24, h: 12, crop, ...o });
export const FIELDS: FieldDef[] = [
  { x: 12, z: -44, w: 40, h: 30 },
  { x: 18, z: 14, w: 34, h: 30, wild: true },
  { x: -48, z: 14, w: 30, h: 30, wild: true },
  { x: 66, z: -44, w: 40, h: 30, wild: true },
  { x: 66, z: 14, w: 40, h: 30, wild: true, lone: true },
  // Tomorqa: har bir ekinning o'z yeri
  yard(1, 0, 'sabzi'), yard(0, 0, 'kartoshka'), yard(1, 1, 'gul'), yard(0, 1, 'piyoz'), yard(1, 2, 'olma', { cw: 4, ch: 6 }), yard(0, 2, 'nihol'),
  yard(1, 3, 'pomidor'), yard(0, 3, 'tarvuz'), yard(1, 4, 'qovun'), yard(0, 4, 'karam'),
  // Kengaygan karta: janubi-g'arb, janub, shimol va daryo ortidagi katta dalalar
  { x: -118, z: 134, w: 52, h: 40, wild: true, lone: true, jet: 'n' }, { x: -196, z: 134, w: 64, h: 40, wild: true, lone: true, jet: 'n' }, { x: -118, z: 184, w: 52, h: 36, wild: true, lone: true, jet: 's' }, { x: -190, z: 184, w: 58, h: 36, wild: true, lone: true, jet: 's' },
  { x: 30, z: 132, w: 58, h: 42, wild: true, lone: true, jet: 'n' }, { x: 30, z: 184, w: 58, h: 36, wild: true, lone: true, jet: 's' }, { x: -58, z: -214, w: 42, h: 44, wild: true, lone: true, jet: 's' }, { x: -138, z: -214, w: 64, h: 44, wild: true, lone: true, jet: 's' },
  { x: 22, z: -214, w: 54, h: 44, wild: true, lone: true, jet: 's' }, { x: 88, z: -214, w: 38, h: 44, wild: true, lone: true, jet: 's' }, { x: 182, z: 44, w: 62, h: 46, wild: true, lone: true, rig: true }, { x: 182, z: 122, w: 62, h: 46, wild: true, lone: true, rig: true },
];
/** Tomorqa — doimiy ekini bor kichik yer, qolgani katta dala */
export const isYard = (k: number) => !!FIELDS[k].crop;
export const LANE = { x: -94, z0: 4, z1: 128, rows: [42, 62, 82, 102] };
export const STORAGE = { x: -26, z: -20, r: 10 };
/** Somonxona: o'rtasi ikki tomondan ochiq yo'lak, chapida o'ramlar, o'ngida yashiklar taxlanadi */
export const BARN = { x: -26, z: -38, w: 22, h: 13 };
export const atStore = (x: number, z: number) => Math.abs(x - BARN.x) < BARN.w / 2 && z > BARN.z - BARN.h / 2 - 3 && z < BARN.z + BARN.h / 2 + 6;
export const MARKET = { x: 188, z: -9, r: 12 };
/** Garaj sharqqa ochiq, ayvon janubga ochiq */
export const GARAGE = { x: -72, z: -44, w: 14, h: 16 };
/** Garaj yonidagi zal: boshqa traktorlar shu yerda turadi */
export const HALL = { x: -72, z: -28, w: 14, h: 16 };
/** O'yin doim shu yerdan, garaj ichidan boshlanadi */
export const START = { x: -68.7, z: -47.6, a: Math.PI / 2 };
/** Qo'yxona va otxona: qo'ra chegarasi, bino va pichan tushiriladigan joy */
export interface Pen { name: string; x0: number; z0: number; x1: number; z1: number; barn: { x: number; z: number; w: number; h: number }; drop: { x: number; z: number }; count: number }
export type Beast = 'sheep' | 'horse';
export const PENS: Record<Beast, Pen> = {
  sheep: { name: "Qo'yxona", x0: -148, z0: -37, x1: -126, z1: -13, barn: { x: -137, z: -41.5, w: 22, h: 9 }, drop: { x: -118, z: -20 }, count: 10 },
  horse: { name: 'Otxona', x0: -111, z0: -40, x1: -89, z1: -21, barn: { x: -100, z: -44, w: 22, h: 8 }, drop: { x: -118, z: -37 }, count: 4 },
};
export const HAY = { x: -118, z0: -60, z1: -4 };   // qo'ralar orasidagi yo'l
/** Bosh ayvon: sakkiz bo'lma, vositalar shu yerda turadi. Boshqa bazalarda ayvon SHED_W enida va bo'sh */
export const AYVON = { x: -86.25, z: -72, w: 50, h: 13 }, SHED_W = 37.5, BAY_W = 6.25;
export const VALLEY = 400;          // tog'lar shu radiusdan boshlanadi
export const RULES = {
  coins: 20,
  // Suv: zaxira tugaydi va sotib olinadi. Oddiy sug'orish tez, tomchilatish kam suv oladi, lekin sekinroq
  water: 100, pumpWater: 300, pumpEvery: 12, waterPack: 50, waterPrice: 10, waterYard: 15, waterField: 30, dripShare: 0.4, dripTime: 6 * H, dripSlow: 0.92, dryIn: 7.5 * H, full: 0.86,   // full — oddiy sug'orishdan keyingi namlik: bitta sug'orish butun mavsumga yetadi
 
  seeds: { bugdoy: 300 } as Partial<Record<CropId, number>>, seedPack: 100,
  fert: 0.72, sameCrop: 0.07, manure: 0.35, manurePrice: 12, dungTime: 1 * H, dungMax: 5,   // tuproq kuchi 0…1: hosil oladi, beda va go'ng qaytaradi
  // Zararkunanda: o'sayotgan ekinga tushadi, tarqaladi, o'sishni sekinlashtiradi. Dori — litr, bir katakka 1 litr
  bugAt: [0.18, 0.42], bugYard: 0.4, bugSpread: 0.2 / 260, bugGrow: 0.22 / 260, bugHarm: 0.65, sprayPack: 300, bioPrice: 9, chemPrice: 4, chemNature: 0.05, chemFert: 0.1, donPrice: 60,   // donPrice: necha kg don 1 tanga
  cartLoad: 8, pickRadius: 6,
  feedBale: 0.25, feedTime: 10 * H, woolTime: 2 * H, woolMax: 6,   // bitta o'ram ozuqaning choragi; to'la oxur 10 soatga yetadi
  storage: 72, marketBonus: 1.5,
  treeCost: 10, treeGrow: 4 * H, rest: 0.1 / H, chemGone: 0.4 / (12 * H),
  litterStart: 9, litterMax: 12, litterCoins: 3, litterRadius: 4.5, litterEvery: 30,
  wearPerMeter: 1 / 9000, wearPerHit: 0.012, fixCost: 10,
};
/** Do'kondagi traktorlar: kuch, tezlik, burilish va tishlashish — birinchisiga nisbatan */
export interface TractorDef { name: string; price: number; about: string; power: number; top: number; turn: number; grip: number; paint: number }
/** Kombayn alohida sotib olinadi (UPS.comb) va o'rgich o'rnida yuradi, shuning uchun traktorlar ro'yxatida yo'q */
export const COMBINE = 10, HARVESTER: TractorDef = { name: 'Xirmon', price: 0, about: '', power: 2.6, top: 0.95, turn: 1, grip: 1.45, paint: 0 };
export const TRACTORS: TractorDef[] = [
  { name: 'Karvon', price: 0, about: 'Ishonchli, har ishga yaraydi', power: 1, top: 1, turn: 1, grip: 1, paint: 0 },
  { name: 'Chaqmoq', price: 300, about: 'Yengil va juda tez', power: 1.2, top: 1.35, turn: 1.15, grip: 1.05, paint: 3 },
  { name: 'Polvon', price: 700, about: "Qo'sh g'ildirak, og'ir ishga", power: 1.7, top: 1.12, turn: 1, grip: 1.25, paint: 2 },
  { name: 'Alpomish', price: 1500, about: "Zanjirli, eng kuchlisi", power: 2.4, top: 1.2, turn: 1.08, grip: 1.6, paint: 1 },
  { name: 'Klass Arion 631', price: 0, about: "O'rta kuchli, hamma ishga", power: 1.15, top: 1.08, turn: 1.03, grip: 1.1, paint: 6 },
  { name: 'Zahmat', price: 150, about: "Eski maktab: sodda va chidamli", power: 0.95, top: 0.96, turn: 1.12, grip: 0.98, paint: 2 },
  { name: 'Paxtakor', price: 450, about: "Uch g'ildirakli, joyida buriladi", power: 0.9, top: 1.05, turn: 1.3, grip: 0.95, paint: 4 },
  { name: 'Tulpor', price: 3000, about: "Eng zamonaviysi: tez va kuchli", power: 2, top: 1.42, turn: 1.15, grip: 1.35, paint: 0 },
  { name: "Bo'ron", price: 6000, about: "Gigant: olti g'ildirak, katta kuch", power: 2.8, top: 1.2, turn: 0.95, grip: 1.55, paint: 5 },
  { name: 'Temirtan', price: 9000, about: "Butun zanjirli, loyda ham botmaydi", power: 3, top: 0.95, turn: 1.05, grip: 1.9, paint: 1 },
];
/** Vositalarning katta turi: keng ishlaydi, arava esa ko'proq oladi */
export const BIGGER: Record<ToolId, { name: string; price: number; half: number; about: string }> = {
  plow: { name: 'Katta plug', price: 170, half: 3.5, about: "14 korpusli, 7 metr kenglikda haydaydi" },
  harrow: { name: 'Keng borona', price: 150, half: 5, about: '10 metr kenglikda yumshatadi' },
  leveler: { name: 'Keng dlinnabaza', price: 190, half: 4.6, about: '9 metr kenglikda tekislaydi' },
  planter: { name: 'Keng selka', price: 180, half: 5, about: '10 metr kenglikda ekadi' },
  sprayer: { name: 'Keng purkagich', price: 160, half: 8, about: '16 metr kenglikka dori sepadi' },
  mower: { name: "Keng o'rgich", price: 250, half: 5, about: "10 metr kenglikda o'radi" },
  baler: { name: 'Katta press', price: 260, half: 5, about: '10 metr kenglikda presslaydi' },
  digger: { name: "Keng yig'gich", price: 240, half: 5, about: "10 metr kenglikda yig'adi" },
  picker: { name: 'Katta olma tergich', price: 180, half: 5, about: "Ikki qatorni birdan teradi" },
  cart: { name: 'Katta arava', price: 200, half: 0, about: '14 ta press yoki yashik sig\'adi' },
};
export const BIG_CART = 14;
/** Ferma uchun qurilmalar: bir marta sotib olinadi */
/** earn — soatiga necha tanga keltiradi */
export type UpId = 'pump' | 'drip' | 'auto' | 'solar' | 'bees' | 'silo' | 'comb' | 'wind' | 'biogas' | 'sexh';
export const UPS: Record<UpId, { name: string; price: number; about: string; earn?: number; /** kartadagi qisqa nomi */ card?: string }> = {
  pump: { name: 'Nasos', price: 250, about: "Suv zaxirasi 300 ga chiqadi va o'zi asta to'lib turadi" },
  drip: { name: 'Aqlli tomchilatish', price: 350, about: "Tomchilatib sug'orilganda ham ekin tez o'sadi" },
  auto: { name: "Avto sug'orish", price: 500, about: "Tomorqani o'zi sug'orib turadi" },
  solar: { name: 'Quyosh paneli', price: 600, about: 'Toza energiya: soatiga 8 tanga', earn: 8 },
  // Katta maqsadlar: xaritada ko'rinadi
  bees: { name: 'Asalarichilik', price: 5000, about: "Arilar gulni changlatadi: hosil 10% ko'p, soatiga 12 tanga asal", earn: 12 },
  silo: { name: "Don ombori", price: 9000, about: 'Don ikki barobar qimmatga sotiladi' },
  comb: { name: 'Xirmon kombayni', card: 'Kombayn', price: 12000, about: "O'zi o'radi, o'zi press qiladi. O'rgich tanlansa, shunga o'tirasiz" },
  wind: { name: 'Shamol turbinasi', card: 'Turbina', price: 15000, about: 'Shamoldan tok: soatiga 45 tanga', earn: 45 },
  biogas: { name: 'Biogaz stansiyasi', card: 'Biogaz', price: 25000, about: "Go'ng va poya isrof bo'lmaydi: yer kuchini o'zi tiklaydi, soatiga 40 tanga", earn: 40 },
  sexh: { name: 'Qayta ishlash sexi', card: 'Sex', price: 45000, about: "Sabzavot va meva 1,5 barobar qimmatga sotiladi" },
};
/** Kalit naborlari: eng kattasi ishlatiladi. fix — ta'mir narxi, wear — eskirish tezligi */
export const KITS = [
  { name: 'Kichik nabor', price: 80, about: "24 ta kalit va atvyorka", fix: 8, wear: 0.9 },
  { name: 'Usta nabori', price: 250, about: "82 ta: golovkalar, treshotka", fix: 6, wear: 0.78 },
  { name: 'Katta nabor', price: 700, about: "150 ta, ikki qavatli quti", fix: 3, wear: 0.64 },
  { name: 'Usta shkafi', price: 1800, about: "Elektr kalit bilan, ta'mir bepul", fix: 0, wear: 0.5 },
];
export const KIT_AT = { x: -68, z: -51.25 };
export const PAINTS = [0x0f9aa0, 0xc8321f, 0x2460b8, 0xe8811a, 0xe9b41c, 0x414a53, 0x9dbe23];
/** Simyog'ochlar: yo'l kirishlarini to'smasligi uchun ba'zilari surilgan */
export const POLES_EW = [-390, -360, -330, -300, -270, -232, -200, -172, -146, -108, -84, -56, -28, 30, 68, 98, 122, 180, 210, 240, 282, 312, 342, 372], POLES_NS = [-390, -360, -330, -300, -270, -246, -212, -180, -162, -134, -104, -78, -44, 53, 90, 124, 152, 180, 208, 250, 280, 310, 340, 370];
export const riverX = (z: number) => 150 + Math.sin(z / 60) * 10;
