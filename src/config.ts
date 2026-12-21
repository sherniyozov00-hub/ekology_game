// O'yin raqamlari: narx, vaqt, dalalar va binolar joyi. Masofa metrda, +x sharq, +z janub.
export type CropId = 'beda' | 'bugdoy' | 'sabzi' | 'kartoshka' | 'piyoz' | 'gul' | 'olma' | 'nihol';
export type ToolId = 'harrow' | 'planter' | 'baler' | 'digger' | 'cart';

/** by — qaysi vosita yig'adi; per — nechta katakdan bitta press yoki yashik chiqadi; again — yig'ilgach qayta o'sadi */
export interface CropDef { name: string; grow: number; price: number; by: 'baler' | 'digger'; per: number; again?: boolean; tint: number }
export const CROPS: Record<CropId, CropDef> = {
  beda: { name: 'Beda', grow: 40, price: 8, by: 'baler', per: 22, again: true, tint: 0x9fd35a },
  bugdoy: { name: "Bug'doy", grow: 50, price: 13, by: 'baler', per: 22, tint: 0xffe08a },
  sabzi: { name: 'Sabzi', grow: 45, price: 10, by: 'digger', per: 12, tint: 0xff8a2a },
  kartoshka: { name: 'Kartoshka', grow: 55, price: 12, by: 'digger', per: 12, tint: 0xd9b27a },
  piyoz: { name: 'Piyoz', grow: 50, price: 11, by: 'digger', per: 12, tint: 0xd98a4a },
  gul: { name: 'Gullar', grow: 45, price: 16, by: 'digger', per: 12, again: true, tint: 0xff6fa0 },
  olma: { name: 'Olma', grow: 60, price: 18, by: 'digger', per: 3, again: true, tint: 0xe5342a },
  nihol: { name: 'Nihollar', grow: 60, price: 0, by: 'digger', per: 8, tint: 0x6cc04a }, // sotilmaydi: ekish uchun nihol beradi
};
export const TOOLS: Record<ToolId, { name: string; hint: string; half: number }> = {
  harrow: { name: 'Borona', hint: 'Yerni yumshating', half: 3.5 },
  planter: { name: 'Seyalka', hint: "Urug' eking", half: 3.5 },
  baler: { name: 'Press', hint: 'Press qiling', half: 3.5 },
  digger: { name: "Yig'gich", hint: "Hosilni yig'ing", half: 3.5 },
  cart: { name: 'Arava', hint: 'Aravaga yuklang', half: 0 },
};
/** x, z — shimoli-g'arbiy burchak; w, h — metr; cw, ch — katak o'lchami; crop — shu yerning doimiy ekini */
export interface FieldDef { x: number; z: number; w: number; h: number; price: number; crop?: CropId; cw?: number; ch?: number }
const yard = (col: number, row: number, crop: CropId, o: Partial<FieldDef> = {}): FieldDef => ({ x: col ? -90 : -126, z: 26 + row * 20, w: 28, h: 12, price: 0, crop, ...o });
export const FIELDS: FieldDef[] = [
  { x: 12, z: -44, w: 40, h: 30, price: 0 },
  { x: 12, z: 14, w: 40, h: 30, price: 120 },
  { x: -52, z: 14, w: 40, h: 30, price: 260 },
  { x: 66, z: -44, w: 40, h: 30, price: 420 },
  { x: 66, z: 14, w: 40, h: 30, price: 600 },
  // Tomorqa: har bir ekinning o'z yeri
  yard(1, 0, 'sabzi'), yard(0, 0, 'kartoshka'), yard(1, 1, 'gul'), yard(0, 1, 'piyoz'), yard(1, 2, 'olma', { cw: 28 / 6, ch: 6 }), yard(0, 2, 'nihol'),
];
export const BIG = 5; // birinchi beshta — katta dala, qolgani tomorqa
export const LANE = { x: -94, z0: 4, z1: 82, rows: [42, 62] };
export const STORAGE = { x: -26, z: -20, r: 10 };
export const MARKET = { x: 188, z: -9, r: 12 };
/** Garaj sharqqa ochiq, ayvon janubga ochiq */
export const GARAGE = { x: -72, z: -44, w: 14, h: 16 };
export const AYVON = { x: -80, z: -64, w: 30, h: 13 };
export const VALLEY = 236;          // tog'lar shu radiusdan boshlanadi
export const RULES = {
  coins: 20,
  cartLoad: 8, pickRadius: 6,
  storage: 36, marketBonus: 1.5,
  treeCost: 10, treeGrow: 45,
  litterStart: 9, litterMax: 12, litterCoins: 3, litterRadius: 4.5, litterEvery: 30,
  wearPerMeter: 1 / 9000, wearPerHit: 0.012, fixCost: 10,
};
export const PAINTS = [0x0f9aa0, 0xc8321f, 0x2460b8, 0xe8811a, 0xe9b41c, 0x414a53];
export const riverX = (z: number) => 150 + Math.sin(z / 60) * 10;
