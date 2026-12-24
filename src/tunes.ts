// Tuning ro'yxati: nima bor, qancha turadi. Shakllari tuning.ts da.
export type PartId = 'plate' | 'tint' | 'lamp' | 'bar' | 'beacon' | 'guard' | 'pipe' | 'rim' | 'wrap' | 'flag' | 'neon' | 'horn' | 'helm' | 'seat' | 'dash' | 'mat' | 'knob' | 'glow' | 'flag' | 'charm';
export type Tune = Partial<Record<PartId, number>>;
interface Opt { name: string; price: number; c?: number }
/** Birinchi variant doim zavod holati. c — tugmadagi va qismdagi rang */
export const PARTS: Record<PartId, { name: string; opts: Opt[] }> = {
  plate: { name: 'Nomer', opts: [{ name: 'Nomersiz', price: 0, c: 0x6b5a46 }, { name: 'Oq', price: 0, c: 0xf6f7f4 }, { name: 'Sariq', price: 15, c: 0xffcf33 }, { name: 'Yashil', price: 15, c: 0x2f9e4f }, { name: 'Qora', price: 25, c: 0x1b1f22 }] },
  tint: { name: 'Tonirovka', opts: [{ name: 'Zavod', price: 0, c: 0x9fd0de }, { name: 'Yengil', price: 15, c: 0x5b7480 }, { name: "To'q", price: 30, c: 0x2a3338 }, { name: 'Qop-qora', price: 50, c: 0x0b0d0f }, { name: "Ko'zgu", price: 80, c: 0xd5e2ea }, { name: 'Xameleon', price: 90, c: 0x5a55d6 }] },
  lamp: { name: 'Faralar', opts: [{ name: 'Zavod', price: 0, c: 0xfff3c4 }, { name: 'LED', price: 40, c: 0xf4f9ff }, { name: 'Sariq', price: 25, c: 0xffc23a }, { name: 'Ksenon', price: 60, c: 0xa9cdff }, { name: 'Halqali', price: 90, c: 0xffffff }] },
  bar: { name: 'Tom chirog\'i', opts: [{ name: "Yo'q", price: 0 }, { name: 'LED balka', price: 50, c: 0xf4f9ff }, { name: "To'rt fara", price: 70, c: 0xfff3c4 }, { name: 'Old va orqa', price: 110, c: 0xf4f9ff }] },
  beacon: { name: 'Mayoq', opts: [{ name: "Yo'q", price: 0 }, { name: 'Bitta', price: 20, c: 0xff9a1f }, { name: 'Ikkita', price: 35, c: 0xff9a1f }, { name: 'Yashil', price: 35, c: 0x35e06a }] },
  guard: { name: 'Old himoya', opts: [{ name: "Yo'q", price: 0 }, { name: 'Qora quvur', price: 45, c: 0x2a2f34 }, { name: 'Xrom quvur', price: 75, c: 0xdfe6ea }, { name: 'Yuk toshlari', price: 60, c: 0xd13a2b }] },
  pipe: { name: 'Tutun quvuri', opts: [{ name: 'Zavod', price: 0, c: 0x3a4047 }, { name: 'Xrom', price: 40, c: 0xdfe6ea }, { name: "Qo'sh xrom", price: 70, c: 0xdfe6ea }, { name: 'Toza filtr', price: 60, c: 0x4fb14a }] },
  rim: { name: 'Disklar', opts: [{ name: 'Zavod', price: 0, c: 0xf3eee0 }, { name: 'Qora', price: 40, c: 0x22262a }, { name: 'Xrom', price: 80, c: 0xe4ebef }, { name: 'Oltin', price: 90, c: 0xe2ac35 }, { name: 'Qizil', price: 40, c: 0xd22f25 }, { name: "Ko'k", price: 40, c: 0x2b6fd0 }] },
  wrap: { name: 'Naqsh', opts: [{ name: "Yo'q", price: 0 }, { name: 'Sport', price: 35 }, { name: 'Atlas', price: 60 }, { name: 'Olov', price: 50 }, { name: 'Barglar', price: 40 }] },
  neon: { name: 'Ostki nur', opts: [{ name: "Yo'q", price: 0 }, { name: 'Yashil', price: 60, c: 0x35ff7a }, { name: "Ko'k", price: 60, c: 0x35a8ff }, { name: 'Binafsha', price: 60, c: 0xb44dff }, { name: 'Oltin', price: 60, c: 0xffb52e }] },
  horn: { name: 'Signal', opts: [{ name: 'Zavod', price: 0 }, { name: 'Yuk mashinasi', price: 20 }, { name: "Qo'sh ovoz", price: 25 }, { name: 'Kuychi', price: 40 }] },
  // Salon ichi
  helm: { name: 'Rul', opts: [{ name: 'Zavod', price: 0, c: 0x23282c }, { name: 'Sport', price: 90, c: 0xc62420 }, { name: "Yong'oq", price: 120, c: 0x7a4423 }, { name: 'Oq charm', price: 110, c: 0xece6d8 }, { name: 'Atlas', price: 70, c: 0xc81e4a }] },
  seat: { name: "O'rindiq", opts: [{ name: 'Zavod', price: 0 }, { name: 'Qora charm', price: 140 }, { name: 'Sport', price: 160 }, { name: 'Atlas', price: 90 }, { name: "Po'stak", price: 120 }] },
  dash: { name: 'Panel', opts: [{ name: 'Zavod', price: 0 }, { name: "Yong'oq", price: 100 }, { name: 'Karbon', price: 130 }, { name: 'Atlas', price: 80 }, { name: 'Oq charm', price: 110 }] },
  mat: { name: 'Gilamcha', opts: [{ name: 'Rezina', price: 0 }, { name: 'Gilam', price: 40 }, { name: "Ko'rpacha", price: 40 }, { name: 'Atlas', price: 40 }] },
  knob: { name: 'Richag', opts: [{ name: 'Zavod', price: 0, c: 0x23282c }, { name: 'Xrom', price: 30, c: 0xeef3f5 }, { name: 'Billur gul', price: 50, c: 0xd7263d }, { name: "Do'ppi", price: 45, c: 0x15181a }] },
  glow: { name: 'Salon nuri', opts: [{ name: "Yo'q", price: 0 }, { name: 'Yashil', price: 60, c: 0x35ff7a }, { name: "Ko'k", price: 60, c: 0x35a8ff }, { name: 'Binafsha', price: 60, c: 0xb44dff }, { name: 'Oltin', price: 60, c: 0xffb52e }, { name: 'Qizil', price: 60, c: 0xff3b30 }] },
  flag: { name: 'Bayroqcha', opts: [{ name: "Yo'q", price: 0 }, { name: "O'zbekiston", price: 15 }, { name: 'Yashil barg', price: 15 }] },
  charm: { name: 'Taqinchoq', opts: [{ name: "Yo'q", price: 0 }, { name: 'Archa', price: 10, c: 0x3aa845 }, { name: "Ko'z munchoq", price: 10, c: 0x2468c8 }, { name: "Do'ppi", price: 20, c: 0x1c1f22 }] },
};
/** Salon ichidagi qismlar: do'konda alohida bo'lim, kamera kabina ichiga kiradi */
export const INNER: PartId[] = ['helm', 'seat', 'dash', 'mat', 'knob', 'glow', 'flag', 'charm'];
export const PART_IDS = Object.keys(PARTS) as PartId[], OUTER = PART_IDS.filter(p => !INNER.includes(p));
/** Nomer turadigan joylar: bitta traktorda bir nechtasi bo'lishi mumkin */
export const PLACES = [['Old', 1], ['Orqa', 2], ['Yon', 4], ['Tom', 8]] as const;
export interface Plate { text: string; at: number }
export const cleanPlate = (s: string) => s.toUpperCase().replace(/[‘’ʻʼ`]/g, "'").replace(/[^A-Z0-9' -]/g, '').replace(/\s+/g, ' ').slice(0, 10);
export const randomPlate = (r = Math.random): string => { const L = 'ABCDEFGHJKLMNPQRSTUVXYZ', q = (s: string) => s[Math.floor(r() * s.length)], REG = ['01', '10', '20', '25', '30', '40', '50', '60', '70', '75', '80', '85', '90', '95']; return `${REG[Math.floor(r() * REG.length)]} ${Array.from({ length: 3 }, () => q('0123456789')).join('')} ${q(L)}${q(L)}${q(L)}`; };
