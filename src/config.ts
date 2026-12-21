// O'yin raqamlari shu yerda: narx, vaqt, tezlik va darajalar.
export type CropId = 'hay' | 'flower' | 'wheat' | 'tomato' | 'melon' | 'watermelon';
export type ToolId = 'tree' | 'fence' | 'camera' | 'bin' | 'dog';
export type FoeId = 'litter' | 'smoke' | 'chem';
export type CardId = CropId | ToolId;
export type Bale = 'beda' | 'somon';

/** sell — qo'lda terilganda tushadigan tanga; bale — traktor press qiladi; regrow — o'rilgach qayta o'sadi */
export const CROPS: Record<CropId, { name: string; cost: number; sell: number; time: number; level: number; bale?: Bale; regrow?: boolean }> = {
  hay: { name: 'Beda', cost: 0, sell: 0, time: 13, level: 1, bale: 'beda', regrow: true },
  flower: { name: 'Gul', cost: 2, sell: 6, time: 9, level: 1 },
  wheat: { name: "Bug'doy", cost: 3, sell: 4, time: 14, level: 2, bale: 'somon' },
  tomato: { name: 'Pomidor', cost: 4, sell: 11, time: 12, level: 3 },
  melon: { name: 'Qovun', cost: 6, sell: 17, time: 16, level: 5 },
  watermelon: { name: 'Tarvuz', cost: 9, sell: 27, time: 22, level: 7 },
};
export const TOOLS: Record<ToolId, { name: string; cost: number; level: number }> = {
  tree: { name: 'Nihol', cost: 15, level: 2 },
  fence: { name: "To'siq", cost: 10, level: 3 },
  camera: { name: 'Kamera', cost: 40, level: 4 },
  bin: { name: 'Quti', cost: 35, level: 5 },
  dog: { name: "Qo'riqchi it", cost: 80, level: 6 },
};
export const BALE_PRICE: Record<Bale, number> = { beda: 7, somon: 10 };
/** Chorraha to'rt karta yerga bo'ladi: 0 — hovli, 1 — boshlang'ich yer, 2 va 3 — sotib olinadi */
export const LAND_PRICE = [0, 0, 80, 220];

export const FOES: Record<FoeId, { name: string; speed: number; taps: number; fine: number }> = {
  litter: { name: 'Axlat tashlovchi', speed: 0.8, taps: 3, fine: 6 },
  smoke: { name: 'Tutun', speed: 0.6, taps: 5, fine: 0 },
  chem: { name: "Zahar to'kuvchi", speed: 0.55, taps: 6, fine: 12 },
};
/** Axlat turlari: har biri o'z rangli idishiga tushadi */
export const WASTE = ['plastic', 'paper', 'glass', 'organic'] as const;

/** Tabiat ballari shu songa yetganda keyingi daraja ochiladi */
export const LEVELS = [0, 14, 40, 80, 130, 195, 275, 370, 480, 610, 760, 930];
export const XP = { harvest: 1, bale: 1, clean: 2, helper: 3, plant: 4, grown: 8, recycle: 5, land: 15 };

export const RULES = {
  coins: 6,
  firstFoeAfter: 5,   // shuncha hosildan keyin birinchi buzg'unchi keladi
  dirtTaps: { litter: 2, chem: 4 },
  cropDies: 16,       // iflos yerda ekin necha soniyada quriydi
  dumpTime: 1.5,
  smokeStay: 12,
  chemSpread: 12,
  fenceTime: 5,
  beeBoost: 0.3,
  treeGrows: 30,
  treeBoost: 0.03, treeBoostMax: 0.3, // har bir katta daraxt hamma ekinni tezlashtiradi
  cameraRadius: 1.6, treeRadius: 1.6, binRadius: 1.5, dogRadius: 2.3,
  binSize: 4,
  dogRest: 9,
  helpTime: 1.4,
  recycle: 5,
  recycleCoins: 12,
  compost: 0.35,      // organik idish to'lsa, hamma ekin shuncha o'sadi
  tractorSpeed: 3.4, tractorLoad: 4, pressTime: 0.35, unloadTime: 0.16,
  storage: 12,
  truckSpeed: 4.2, truckLoad: 8,
};
export const foeEvery = (level: number) => Math.max(3.8, 14 - level * 1.35);
export const foeList = (level: number): FoeId[] =>
  level < 4 ? ['litter'] : level < 6 ? ['litter', 'smoke', 'litter'] : ['litter', 'chem', 'litter', 'smoke'];
