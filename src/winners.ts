// "Yashil tashabbuslar" tanlovlari g'oliblari. Manba: yashiltashabbus.uz. Yangi loyiha qo'shish yoki matnni o'zgartirish uchun faqat shu fayl tahrirlanadi.
// Mualliflar ismi yozilmagan: ayrim g'oliblar voyaga yetmagan, ismi faqat o'zi va fond rozi bo'lsa qo'shiladi (who).
export type StandId = 'biogaz' | 'airvolt' | 'agropilot' | 'suv' | 'aqua' | 'aral' | 'lacmus' | 'sarbah' | 'seed' | 'wind' | 'city' | 'bin';
export interface Winner { name: string; text: string; who?: string }
/** Zaldagi asosiy o'n ikkita ko'rgazma: har birining harakatlanadigan maketi bor. Tartibi: kirishdan ichkariga, navbat bilan chap va o'ng */
export const STANDS: (Winner & { id: StandId })[] = [
  { id: 'biogaz', name: 'Biogaz qurilmasi', text: "Go'ng va o'simlik qoldig'idan gaz, issiqlik va o'g'it olinadi" },
  { id: 'airvolt', name: 'AirVolt', text: "O'tayotgan mashinalar shamolidan elektr oladigan turbina" },
  { id: 'agropilot', name: 'AgroPilot', text: "Issiqxonani sun'iy intellekt va datchiklar boshqaradi" },
  { id: 'suv', name: 'Aqlli suv tejovchi', text: "Suv sarfini o'lchaydi, ortiqcha oqsa o'zi yopib, telefonga xabar beradi" },
  { id: 'aqua', name: 'Aqua AI', text: "Ishlatilgan suvni tozalab, qayta ishlatishga beradi" },
  { id: 'aral', name: 'Aral-18', text: "Kichik gibrid traktor: quyosh panelli tomi bor. Mo'ynoq" },
  { id: 'lacmus', name: 'Lacmus Eco', text: "Kamera tashlangan axlatni o'zi taniydi va xabar beradi" },
  { id: 'sarbah', name: 'SarBah Eco Agro Cluster', text: "Baliq, parranda, qo'ziqorin va ko'kat bir-birini oziqlantiradi" },
  { id: 'seed', name: 'SeedBombs', text: "Urug'li loy sharcha: tashlangan joyida o'zi unib chiqadi" },
  { id: 'wind', name: 'WindFlower Energy', text: "Gulga o'xshagan kichik shamol turbinalari" },
  { id: 'city', name: "Toshkent o'pkalari", text: "Shahar ichida daraxtzorlar: havo tozalanadi, yozda salqin bo'ladi" },
  { id: 'bin', name: 'EcoBin', text: "Quti to'lsa, o'zi mashina chaqiradi" },
];
/** Orqa devordagi "G'oliblar" taxtasi */
export const MORE: Winner[] = [
  { name: 'Hydroguard', text: 'suvni asrash' }, { name: 'Tomchi Kelajak', text: 'suvni tejash' }, { name: 'GreenTech Horizons', text: 'yashil texnologiya' }, { name: 'EcoStan', text: "eko ta'lim" }, { name: 'ECOCUPS', text: "bir martalik idish o'rniga" }, { name: 'Smart Umbrella', text: 'aqlli soyabon' },
  { name: 'Ekodars', text: 'bolalarga saralash darsi' }, { name: "Aqlli Ko'chat", text: "ko'chat parvarishi" }, { name: 'Green Land', text: 'daraxtlar hisobi' }, { name: 'Yashil Maktab', text: 'maktab hovlisi' }, { name: 'Piyodachi', text: 'piyoda yurish' }, { name: 'EcoHelp', text: 'eko yordam' }, { name: 'Mobil eko teatr', text: 'sahnada ekologiya' }, { name: 'Xavfsiz boshpana', text: 'qarovsiz hayvonlar uchun' }, { name: 'EcoEducation', text: 'akvaponika, Orol' },
];
