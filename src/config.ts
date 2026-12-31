// O'yin raqamlari: narx, vaqt, dalalar va binolar joyi. Masofa metrda, +x sharq, +z janub.
export type CropId = 'sabzi' | 'kartoshka' | 'piyoz' | 'gul' | 'olma' | 'nihol' | 'pomidor' | 'tarvuz' | 'qovun' | 'karam' | Produce | FieldCrop;
/** Hayvonlardan olinadigan mahsulotlar */
/** chiqindi — axlatxonadan yig'iladigan yuk: sotilmaydi, qayta ishlashga topshiriladi */
export type Produce = 'jun' | 'sut' | 'tuxum' | 'chiqindi';
export const PRODUCE: Produce[] = ['jun', 'sut', 'tuxum'];
/** Katta dalaga ekiladiganlar */
export type FieldCrop = 'bugdoy' | 'beda' | 'paxta' | 'makka' | 'kungaboqar';
export const SEEDS: FieldCrop[] = ['bugdoy', 'beda', 'paxta', 'makka', 'kungaboqar'];
export type ToolId = 'plow' | 'harrow' | 'leveler' | 'planter' | 'sprayer' | 'mower' | 'baler' | 'digger' | 'picker' | 'cart';

/** Haqiqiy vaqt: ekinlar 4–5 soatda pishadi, o'yin yopiq turganda ham o'sadi */
export const H = 3600;
/** Hamma narx so'mda: O'zbekiston bozoridagi 2026-yil narxlariga yaqin (manbalari README da). seed — 100 kg urug' narxi (bir katakka 1 kg ketadi); price — bitta press yoki konteyner; grow — pishish vaqti, soniya; hunger — hosil tuproqdan qancha kuch oladi; feed — hayvonlar yeydi; don — o'rilganda har katakdan necha kg don chiqadi; by — qaysi vosita yig'adi; per — nechta katakdan bitta press yoki yashik chiqadi; again — yig'ilgach qayta o'sadi */
export interface CropDef { seed: number; hunger: number; name: string; grow: number; price: number; by: 'baler' | 'digger' | 'picker'; per: number; don?: number; /** 1 kg donining narxi, so'm */ kg?: number; again?: boolean; feed?: boolean; tint: number }
export const CROPS: Record<CropId, CropDef> = {
  beda: { seed: 1200000, hunger: -0.14, name: 'Beda', grow: 4 * H, price: 1100000, by: 'baler', per: 22, again: true, feed: true, tint: 0x9fd35a },
  bugdoy: { seed: 650000, hunger: 0.13, name: "Bug'doy", grow: 4.5 * H, price: 400000, by: 'baler', per: 22, don: 36, kg: 3200, feed: true, tint: 0xffe08a },
  paxta: { seed: 1400000, hunger: 0.2, name: 'Paxta', grow: 4.75 * H, price: 4400000, by: 'baler', per: 22, tint: 0xf6f4ee },
  makka: { seed: 900000, hunger: 0.16, name: "Makkajo'xori", grow: 4.75 * H, price: 350000, by: 'baler', per: 20, don: 48, kg: 2800, feed: true, tint: 0xe9d24a },
  kungaboqar: { seed: 1100000, hunger: 0.16, name: 'Kungaboqar', grow: 4.75 * H, price: 300000, by: 'baler', per: 22, don: 17, kg: 8000, tint: 0xf5b81e },
  sabzi: { seed: 900000, hunger: 0.1, name: 'Sabzi', grow: 4 * H, price: 1600000, by: 'digger', per: 16, tint: 0xff8a2a },
  kartoshka: { seed: 2600000, hunger: 0.12, name: 'Kartoshka', grow: 4.5 * H, price: 2600000, by: 'digger', per: 16, tint: 0xd9b27a },
  piyoz: { seed: 1200000, hunger: 0.1, name: 'Piyoz', grow: 4.25 * H, price: 1900000, by: 'digger', per: 16, tint: 0xd98a4a },
  gul: { seed: 2400000, hunger: 0.06, name: 'Gullar', grow: 4 * H, price: 2100000, by: 'digger', per: 16, again: true, tint: 0xff6fa0 },
  olma: { seed: 0, hunger: 0.05, name: 'Olma', grow: 4.75 * H, price: 3200000, by: 'picker', per: 2, again: true, tint: 0xe5342a },
  pomidor: { seed: 1800000, hunger: 0.12, name: 'Pomidor', grow: 4.5 * H, price: 2700000, by: 'digger', per: 16, tint: 0xe8402f },
  tarvuz: { seed: 1600000, hunger: 0.13, name: 'Tarvuz', grow: 4.75 * H, price: 1800000, by: 'digger', per: 16, tint: 0x2f7d3a },
  qovun: { seed: 1600000, hunger: 0.12, name: 'Qovun', grow: 4.75 * H, price: 2200000, by: 'digger', per: 16, tint: 0xf2c53d },
  karam: { seed: 900000, hunger: 0.12, name: 'Karam', grow: 4.5 * H, price: 1500000, by: 'digger', per: 16, tint: 0xa9d06a },
  jun: { seed: 0, hunger: 0, name: 'Jun', grow: 4 * H, price: 1200000, by: 'digger', per: 1, tint: 0xf4efe2 },   // qo'ylardan olinadi
  sut: { seed: 0, hunger: 0, name: 'Sut', grow: 4 * H, price: 1440000, by: 'digger', per: 1, tint: 0xffffff },   // to'rtta 40 litrli bidon, litri 9 ming so'mdan
  tuxum: { seed: 0, hunger: 0, name: 'Tuxum', grow: 4 * H, price: 500000, by: 'digger', per: 1, tint: 0xf1d9b8 },   // 12 fleyka, 360 dona
  chiqindi: { seed: 0, hunger: 0, name: 'Chiqindi', grow: 4 * H, price: 0, by: 'digger', per: 1, tint: 0x3b4248 },
  nihol: { seed: 800000, hunger: 0.06, name: 'Nihollar', grow: 4 * H, price: 0, by: 'digger', per: 16, tint: 0x6cc04a }, // sotilmaydi: ekish uchun nihol beradi
};
/** half — yarim eni (m), speed — ish paytidagi eng katta tezlik (m/s) */
/** half — yarim ish kengligi, metr; speed — ish tezligi, m/s: plug 10, borona 13, dlinnabaza va selka 11, o'rgich 9, yig'gich 8 km/soat atrofida */
export const TOOLS: Record<ToolId, { name: string; hint: string; half: number; speed: number }> = {
  plow: { name: 'Plug', hint: 'Yerni haydang', half: 2.5, speed: 2.7 },
  harrow: { name: 'Borona', hint: 'Boronalang', half: 3.5, speed: 3.6 },
  leveler: { name: 'Dlinnabaza', hint: 'Yerni tekislang', half: 3.2, speed: 3.1 },
  planter: { name: 'Selka', hint: "Urug' eking", half: 3.5, speed: 3.1 },
  sprayer: { name: 'Purkagich', hint: 'Dori seping', half: 6, speed: 3.7 },
  mower: { name: "O'rgich", hint: "Ekinni o'ring", half: 3.5, speed: 2.5 },
  baler: { name: 'Press', hint: 'Press qiling', half: 3.5, speed: 3.3 },
  digger: { name: "Yig'gich", hint: "Hosilni yig'ing", half: 3.5, speed: 2.3 },
  picker: { name: 'Olma tergich', hint: 'Olmani tering', half: 3.8, speed: 1.8 },
  cart: { name: 'Arava', hint: 'Aravaga yuklang', half: 0, speed: 99 },
};
/** x, z — shimoli-g'arbiy burchak; w, h — metr; cw, ch — katak o'lchami; crop — shu yerning doimiy ekini */
/** wild — bo'sh yer: plug bilan kirilsa, o'zingizniki bo'ladi; lone — to'rt tomoni terakzor */
/** jet — sug'orish quroli turgan tomon; rig — dalani bosib o'tadigan yomg'irlatgich mashina */
export interface FieldDef { x: number; z: number; w: number; h: number; wild?: boolean; lone?: boolean; crop?: CropId; cw?: number; ch?: number; jet?: 'n' | 's' | 'e' | 'w'; rig?: boolean }
/** Tomorqa yerlari: 30 × 30 metr, to'rt ustun. Yo'lak bo'ylab oralari 11 metr, qatorlar orasi 9,5 metr, panjarasiz: vosita bilan bemalol buriladi */
const YARD_X = [-85.5, -126.5, -164.5, -205.5], YARD = 30, yard = (col: number, row: number, crop: CropId, o: Partial<FieldDef> = {}): FieldDef => ({ x: YARD_X[col], z: 22 + row * 39.5, w: YARD, h: YARD, crop, ...o });
export const FIELDS: FieldDef[] = [
  { x: 14, z: -46.5, w: 40, h: 30 },
  { x: 18, z: 16.5, w: 34, h: 30, wild: true },
  { x: -44, z: 16.5, w: 26, h: 30, wild: true },
  { x: 66, z: -46.5, w: 40, h: 30, wild: true },
  { x: 66, z: 16.5, w: 40, h: 30, wild: true, lone: true },
  // Tomorqa: har bir ekinning o'z yeri
  yard(0, 0, 'sabzi'), yard(1, 0, 'kartoshka'), yard(0, 1, 'gul'), yard(1, 1, 'piyoz'), yard(0, 2, 'olma', { cw: 7.5, ch: 7.5 }), yard(1, 2, 'nihol'),
  yard(2, 0, 'pomidor'), yard(3, 0, 'tarvuz'), yard(2, 1, 'qovun'), yard(3, 1, 'karam'),
  // Kengaygan karta: janubi-g'arb, janub, shimol va daryo ortidagi katta dalalar
  { x: -118, z: 138, w: 52, h: 36, ch: 1.8, wild: true, lone: true, jet: 'n' }, { x: -196, z: 138, w: 64, h: 36, ch: 1.8, wild: true, lone: true, jet: 'n' }, { x: -118, z: 184, w: 52, h: 36, wild: true, lone: true, jet: 's' }, { x: -190, z: 184, w: 58, h: 36, wild: true, lone: true, jet: 's' },
  { x: 30, z: 132, w: 58, h: 42, wild: true, lone: true, jet: 'n' }, { x: 30, z: 184, w: 58, h: 36, wild: true, lone: true, jet: 's' }, { x: -58, z: -214, w: 42, h: 44, wild: true, lone: true, jet: 's' }, { x: -138, z: -214, w: 64, h: 44, wild: true, lone: true, jet: 's' },
  { x: 22, z: -214, w: 54, h: 44, wild: true, lone: true, jet: 's' }, { x: 88, z: -214, w: 38, h: 44, wild: true, lone: true, jet: 's' }, { x: 182, z: 44, w: 62, h: 46, wild: true, lone: true, rig: true }, { x: 182, z: 122, w: 62, h: 46, wild: true, lone: true, rig: true },
];
/** Tomorqa — doimiy ekini bor kichik yer, qolgani katta dala */
export const isYard = (k: number) => !!FIELDS[k].crop;
export const LANE = { x: -91, x2: -170, z0: 6.5, z1: 133.7, rows: [56.75, 96.25] };
/** Yer yo'lakning g'arbida bo'lsa, yo'lak uning sharqida */
export const laneEast = (d: FieldDef) => [LANE.x, LANE.x2].some(x => x > d.x + d.w && x - d.x - d.w < 8);
export const STORAGE = { x: -26, z: -20, r: 10 };
/** Somonxona: o'rtasi ikki tomondan ochiq yo'lak, chapida o'ramlar, o'ngida yashiklar taxlanadi */
export const BARN = { x: -26, z: -38, w: 22, h: 13 };
export const atStore = (x: number, z: number) => Math.abs(x - BARN.x) < BARN.w / 2 && z > BARN.z - BARN.h / 2 - 3 && z < BARN.z + BARN.h / 2 + 6;
export const MARKET = { x: 188, z: -11.5, r: 12 };
/** Garaj sharqqa ochiq, ayvon janubga ochiq */
export const GARAGE = { x: -72, z: -44, w: 14, h: 16 };
/** Garaj yonidagi zal: boshqa traktorlar shu yerda turadi */
export const HALL = { x: -72, z: -28, w: 14, h: 16 };
/** O'yin doim shu yerdan, garaj ichidan boshlanadi */
export const START = { x: -68.7, z: -47.6, a: Math.PI / 2 };
/** Qo'yxona va otxona: qo'ra chegarasi, bino va pichan tushiriladigan joy */
export interface Pen { name: string; x0: number; z0: number; x1: number; z1: number; barn: { x: number; z: number; w: number; h: number }; drop: { x: number; z: number }; count: number }
export type Beast = 'sheep' | 'horse' | 'cow' | 'hen';
export const BEASTS: Beast[] = ['sheep', 'horse', 'cow', 'hen'];
/** Sotib olib ko'paytiriladigan hayvonlar: pack — bir olishda nechta, made — bittasi (tovuqda bir to'plam) shuncha soniyada bitta idish beradi, max — olib ketilmagan idishlar chegarasi */
export type Stock = 'cow' | 'hen';
export const STOCK: Record<Stock, { price: number; pack: number; from: number; to: number; gives: Produce; made: number; max: number; one: string }> = {
  cow: { price: 25e6, pack: 1, from: 1, to: 8, gives: 'sut', made: 2 * H, max: 6, one: 'Sigir' },
  hen: { price: 1e6, pack: 10, from: 10, to: 40, gives: 'tuxum', made: 1.5 * H, max: 5, one: 'Tovuq' },
};
export const PENS: Record<Beast, Pen> = {
  sheep: { name: "Qo'yxona", x0: -148, z0: -37, x1: -126, z1: -13, barn: { x: -137, z: -41.5, w: 22, h: 9 }, drop: { x: -118, z: -20 }, count: 10 },
  horse: { name: 'Otxona', x0: -111, z0: -40, x1: -89, z1: -21, barn: { x: -100, z: -44, w: 22, h: 8 }, drop: { x: -118, z: -37 }, count: 4 },
  cow: { name: 'Molxona', x0: -154, z0: -62, x1: -128, z1: -49, barn: { x: -141, z: -66.5, w: 26, h: 9 }, drop: { x: -118, z: -54 }, count: 8 },
  hen: { name: 'Tovuqxona', x0: -110, z0: -18.4, x1: -90, z1: -8.6, barn: { x: -93.6, z: -15.4, w: 5, h: 3.6 }, drop: { x: -118, z: -10 }, count: 20 },
};
/** Yoqilg'i shoxobchalari: r — shu masofada to'xtasa, bak to'ldiriladi */
export const STATIONS: { x: number; z: number; r: number; rot: number; small?: boolean }[] = [{ x: 119, z: -22, r: 13, rot: 0 }, { x: 22, z: -134, r: 13, rot: -Math.PI / 2 }, { x: 111, z: 98, r: 11, rot: Math.PI / 2, small: true }];
export const HAY = { x: -118, z0: -60, z1: -6.5 };   // qo'ralar orasidagi yo'l
/** Bosh ayvon: sakkiz bo'lma, vositalar shu yerda turadi. Boshqa bazalarda ayvon SHED_W enida va bo'sh */
export const AYVON = { x: -86.25, z: -72, w: 50, h: 13 }, SHED_W = 37.5, BAY_W = 6.25;
export const VALLEY = 400;          // tog'lar shu radiusdan boshlanadi
export const RULES = {
  coins: 5e6,
  // Suv: zaxira tugaydi va sotib olinadi. Oddiy sug'orish tez, tomchilatish kam suv oladi, lekin sekinroq
  water: 100, pumpWater: 300, pumpEvery: 12, waterPack: 50, waterPrice: 300000, waterYard: 15, waterField: 30, dripShare: 0.4, dripTime: 6 * H, dripSlow: 0.92, dryIn: 7.5 * H, full: 0.86,   // full — oddiy sug'orishdan keyingi namlik: bitta sug'orish butun mavsumga yetadi
 
  seeds: { bugdoy: 300 } as Partial<Record<CropId, number>>, seedPack: 100,
  fert: 0.72, sameCrop: 0.07, manure: 0.35, manurePrice: 3.5e6, dungTime: 1 * H, dungMax: 5,   // tuproq kuchi 0…1: hosil oladi, beda va go'ng qaytaradi
  // Zararkunanda: o'sayotgan ekinga tushadi, tarqaladi, o'sishni sekinlashtiradi. Dori — litr, bir katakka 1 litr
  bugAt: [0.18, 0.42], bugYard: 0.4, bugSpread: 0.2 / 260, bugGrow: 0.22 / 260, bugHarm: 0.65, sprayPack: 300, bioPrice: 2.4e6, chemPrice: 1.1e6, chemNature: 0.05, chemFert: 0.1, donMin: 60,   // donMin: shuncha kg dan boshlab don sotiladi
  cartLoad: 8, pickRadius: 6,
  feedBale: 0.25, feedTime: 10 * H, woolTime: 2 * H, woolMax: 6,   // bitta o'ram ozuqaning choragi; to'la oxur 10 soatga yetadi
  storage: 72, marketBonus: 1.5,
  treeCost: 150000, treeGrow: 4 * H, rest: 0.1 / H, chemGone: 0.4 / (12 * H),
  litterStart: 9, litterMax: 12, litterCoins: 50000, litterRadius: 4.5, litterEvery: 30,
  wearPerMeter: 1 / 9000, wearPerHit: 0.012, fineWear: 0.02, fixCost: 4e6,
  // Yoqilg'i: salarka va benzin litri. Sarf dvigatel kuchi va yukidan hisoblanadi (thirst, src/farm.ts). pace — o'yindagi soat haqiqiysidan shuncha barobar tez o'tadi
  fuel: 15000, petrol: 13500, pace: 8, low: 0.15, gift: 10,
  // Quyish tezligi, litr/soniya: kanistrdan va zapravkada
  pourSpot: 9, pourPump: 22,
  // Yuvish: zapravkadagi moyka
  wash: 60000,
  // Yo'l belgisi, ustuncha yoki to'siqqa urilsa: bitta bazaviy hisoblash miqdori
  fine: 440000, fineEvery: 5,
};
/** Do'kondagi traktorlar: kuch, tezlik, burilish va tishlashish — birinchisiga nisbatan */
export interface TractorDef { /** dvigatel kuchi, ot kuchi: yoqilg'i sarfi shundan chiqadi */ hp: number; /** muravey: uch g'ildirakli yuk mototsikli, nechta press yoki yashik sig'adi */ moto?: number; name: string; price: number; about: string; /** salarka baki, litr */ tank: number; power: number; top: number; turn: number; grip: number; paint: number }
export const TRACTORS: TractorDef[] = [
  { hp: 110, tank: 130, name: 'Karvon', price: 0, about: 'Ishonchli, har ishga yaraydi', power: 1, top: 1, turn: 1, grip: 1, paint: 0 },
  { hp: 90, tank: 130, name: 'Chaqmoq', price: 227e6, about: 'Yengil va juda tez', power: 1.2, top: 1.14, turn: 1.15, grip: 1.05, paint: 3 },
  { hp: 130, tank: 160, name: 'Polvon', price: 340e6, about: "Qo'sh g'ildirak, og'ir ishga", power: 1.7, top: 1.05, turn: 1, grip: 1.25, paint: 2 },
  { hp: 240, tank: 260, name: 'Alpomish', price: 550e6, about: "Zanjirli, eng kuchlisi", power: 2.4, top: 1.08, turn: 1.08, grip: 1.6, paint: 1 },
  { hp: 165, tank: 200, name: 'Klass Arion 631', price: 0, about: "O'rta kuchli, hamma ishga", power: 1.15, top: 1.1, turn: 1.03, grip: 1.1, paint: 6 },
  { hp: 60, tank: 70, name: 'Zahmat', price: 78.8e6, about: "Eski maktab: sodda va chidamli", power: 0.95, top: 0.93, turn: 1.12, grip: 0.98, paint: 2 },
  { hp: 80, tank: 90, name: 'Paxtakor', price: 115.9e6, about: "Uch g'ildirakli, joyida buriladi", power: 0.9, top: 0.98, turn: 1.3, grip: 0.95, paint: 4 },
  { hp: 200, tank: 300, name: 'Tulpor', price: 740e6, about: "Eng zamonaviysi: tez va kuchli", power: 2, top: 1.22, turn: 1.15, grip: 1.35, paint: 0 },
  { hp: 420, tank: 410, name: "Bo'ron", price: 1493.6e6, about: "Gigant: olti g'ildirak, katta kuch", power: 2.8, top: 1.1, turn: 0.95, grip: 1.55, paint: 5 },
  { hp: 620, tank: 600, name: 'Temirtan', price: 3200e6, about: "Butun zanjirli, loyda ham botmaydi", power: 3, top: 0.9, turn: 1.05, grip: 1.9, paint: 1 },
  // Yuk mototsikllari: vosita ulanmaydi, o'z kuzovida yuk tashiydi. moto — nechta press yoki yashik sig'adi
  { hp: 17, moto: 4, tank: 14, name: 'Muravey', price: 32e6, about: "Tez va tejamkor, 4 ta yuk oladi", power: 1, top: 1, turn: 1.3, grip: 1, paint: 2 },
  { hp: 26, moto: 6, tank: 22, name: 'Muravey Maxi', price: 54e6, about: "Soyabonli, qo'sh balonli, 6 ta yuk", power: 1.15, top: 0.95, turn: 1.15, grip: 1.05, paint: 1 },
];
/** Kombayn alohida sotib olinadi (UPS.comb) va o'rgich o'rnida yuradi, shuning uchun traktorlar ro'yxatida yo'q */
export const COMBINE = TRACTORS.length, HARVESTER: TractorDef = { hp: 330, tank: 500, name: 'Xirmon', price: 0, about: '', power: 2.6, top: 0.76, turn: 1, grip: 1.45, paint: 0 };
/** Valdan aylanadigan vositalar dvigateldan qo'shimcha quvvat oladi, kVt */
export const PTO: Partial<Record<ToolId, number>> = { baler: 22, mower: 26, digger: 18, planter: 6, sprayer: 9, picker: 8 };
/** Vositalarning katta turi: keng ishlaydi, arava esa ko'proq oladi */
export const BIGGER: Record<ToolId, { name: string; /** oddiy turining bozordagi narxi: u o'yinchida boshidan bor */ small: number; price: number; half: number; about: string }> = {
  plow: { name: 'Katta plug', small: 150000000, price: 200000000, half: 3.5, about: "14 korpusli, 7 metr kenglikda haydaydi" },
  harrow: { name: 'Keng borona', small: 90000000, price: 175000000, half: 5, about: '10 metr kenglikda yumshatadi' },
  leveler: { name: 'Keng dlinnabaza', small: 65000000, price: 110000000, half: 4.6, about: '9 metr kenglikda tekislaydi' },
  planter: { name: 'Keng selka', small: 125000000, price: 165000000, half: 5, about: '10 metr kenglikda ekadi' },
  sprayer: { name: 'Keng purkagich', small: 16500000, price: 53400000, half: 8, about: '16 metr kenglikka dori sepadi' },
  mower: { name: "Keng o'rgich", small: 85000000, price: 150000000, half: 5, about: "10 metr kenglikda o'radi" },
  baler: { name: 'Katta press', small: 100300000, price: 260000000, half: 5, about: '10 metr kenglikda presslaydi' },
  digger: { name: "Keng yig'gich", small: 120000000, price: 240000000, half: 5, about: "10 metr kenglikda yig'adi" },
  picker: { name: 'Katta olma tergich', small: 90000000, price: 180000000, half: 5, about: "Ikki qatorni birdan teradi" },
  cart: { name: 'Katta arava', small: 65000000, price: 95000000, half: 0, about: '14 ta press yoki yashik sig\'adi' },
};
export const BIG_CART = 14;
/** Ferma uchun qurilmalar: bir marta sotib olinadi */
/** earn — soatiga necha so'm keltiradi */
export type UpId = 'gps' | 'pump' | 'drip' | 'auto' | 'solar' | 'bees' | 'silo' | 'comb' | 'wind' | 'biogas' | 'sexh';
export const UPS: Record<UpId, { name: string; price: number; about: string; earn?: number; /** kartadagi qisqa nomi */ card?: string }> = {
  gps: { name: "GPS yo'naltirgich", card: 'GPS', price: 38000000, about: "Dalada rulni o'zi ushlaydi: qatorlar to'g'ri chiqadi, orada joy qolmaydi" },
  pump: { name: 'Nasos', price: 45000000, about: "Suv zaxirasi 300 ga chiqadi va o'zi asta to'lib turadi" },
  drip: { name: 'Aqlli tomchilatish', price: 70000000, about: "Tomchilatib sug'orilganda ham ekin tez o'sadi" },
  auto: { name: "Avto sug'orish", price: 100000000, about: "Tomorqani o'zi sug'orib turadi" },
  solar: { name: 'Quyosh paneli', price: 120000000, about: 'Toza energiya: soatiga 1,6 mln so\'m', earn: 1.6e6 },
  // Katta maqsadlar: xaritada ko'rinadi
  bees: { name: 'Asalarichilik', price: 300000000, about: "Arilar gulni changlatadi: hosil 10% ko'p, soatiga 2,4 mln so'mlik asal", earn: 2.4e6 },
  silo: { name: "Don ombori", price: 1500000000, about: 'Don ikki barobar qimmatga sotiladi' },
  comb: { name: 'Xirmon kombayni', card: 'Kombayn', price: 2165000000, about: "O'zi o'radi, o'zi press qiladi. O'rgich tanlansa, shunga o'tirasiz" },
  wind: { name: 'Shamol turbinasi', card: 'Turbina', price: 3000000000, about: 'Shamoldan tok: soatiga 9 mln so\'m', earn: 9e6 },
  biogas: { name: 'Biogaz stansiyasi', card: 'Biogaz', price: 5000000000, about: "Go'ng va poya isrof bo'lmaydi: yer kuchini o'zi tiklaydi, soatiga 8 mln so'm", earn: 8e6 },
  sexh: { name: 'Qayta ishlash sexi', card: 'Sex', price: 9000000000, about: "Sabzavot va meva 1,5 barobar qimmatga sotiladi" },
};
/** Kalit naborlari: eng kattasi ishlatiladi. fix — ta'mir narxi, wear — eskirish tezligi */
export const KITS = [
  { name: 'Kichik nabor', price: 1.2e6, about: "24 ta kalit va atvyorka", fix: 3.2e6, wear: 0.9 },
  { name: 'Usta nabori', price: 4.5e6, about: "82 ta: golovkalar, treshotka", fix: 2.4e6, wear: 0.78 },
  { name: 'Katta nabor', price: 14e6, about: "150 ta, ikki qavatli quti", fix: 1.2e6, wear: 0.64 },
  { name: 'Usta shkafi', price: 38e6, about: "Elektr kalit bilan, ta'mir bepul", fix: 0, wear: 0.5 },
];
export const KIT_AT = { x: -68, z: -51.25 };
export const PAINTS = [0x0f9aa0, 0xc8321f, 0x2460b8, 0xe8811a, 0xe9b41c, 0x414a53, 0x9dbe23];
/** Simyog'ochlar: yo'l kirishlarini to'smasligi uchun ba'zilari surilgan */
export const POLES_EW = [-390, -360, -330, -300, -270, -232, -200, -180, -146, -108, -84, -56, -28, 30, 68, 98, 122, 180, 210, 240, 282, 312, 342, 372], POLES_NS = [-390, -360, -330, -300, -270, -246, -212, -180, -162, -134, -104, -78, -44, 53, 90, 124, 152, 180, 208, 250, 280, 310, 340, 370];
export const riverX = (z: number) => 150 + Math.sin(z / 60) * 10;
