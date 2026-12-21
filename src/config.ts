// O'yin raqamlari: narx, vaqt, tezlik, dalalar va binolar joyi. Masofa metrda, +x sharq, +z janub.
export type CropId = 'beda' | 'bugdoy';
export type ToolId = 'harrow' | 'planter' | 'baler' | 'cart';

export const CROPS: Record<CropId, { name: string; bale: string; grow: number; price: number }> = {
  beda: { name: 'Beda', bale: 'beda pressi', grow: 40, price: 8 },      // o'rilgach qayta o'sadi
  bugdoy: { name: "Bug'doy", bale: 'somon pressi', grow: 50, price: 13 }, // har safar yer yumshatib, qayta ekiladi
};
export const TOOLS: Record<ToolId, { name: string; hint: string; half: number }> = {
  harrow: { name: 'Borona', hint: 'Yerni yumshating', half: 3.5 },
  planter: { name: 'Seyalka', hint: "Urug' eking", half: 3.5 },
  baler: { name: 'Press', hint: 'Press qiling', half: 3.5 },
  cart: { name: 'Arava', hint: "Presslarni yig'ing", half: 0 },
};
export const CELL = 2;
export interface FieldDef { x: number; z: number; w: number; h: number; price: number }
/** x, z — shimoli-g'arbiy burchak; w, h — metr */
export const FIELDS: FieldDef[] = [
  { x: 12, z: -44, w: 40, h: 30, price: 0 },
  { x: 12, z: 14, w: 40, h: 30, price: 120 },
  { x: -52, z: 14, w: 40, h: 30, price: 260 },
  { x: 66, z: -44, w: 40, h: 30, price: 420 },
  { x: 66, z: 14, w: 40, h: 30, price: 600 },
];
export const STORAGE = { x: -26, z: -20, r: 10 };
export const MARKET = { x: 188, z: -9, r: 12 };
export const VALLEY = 236;          // tog'lar shu radiusdan boshlanadi
export const RULES = {
  coins: 20,
  roadSpeed: 15, landSpeed: 10, workSpeed: 9.5, reverse: 4,
  cellsPerBale: 22,
  cartLoad: 8, pickRadius: 6,
  storage: 36, marketBonus: 1.5,
  treeCost: 10, treeGrow: 45,
  litterStart: 9, litterMax: 12, litterCoins: 3, litterRadius: 4.5,
  people: 3, dropEvery: 34, hornRadius: 20, helperCleans: 3,
};
export const riverX = (z: number) => 150 + Math.sin(z / 60) * 10;
