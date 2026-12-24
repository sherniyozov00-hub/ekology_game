// Reyting: ball faqat qilingan ish uchun beriladi. Promokod, reklama yoki sotib olingan narsa ball qo'shmaydi.
import { prize, type Farm } from './farm';
import online from './online.json';
export const LEVELS: [string, number][] = [['Shogird', 0], ['Dehqon', 500], ["Bog'bon", 2000], ['Fermer', 6000], ['Usta fermer', 15000], ['Agronom', 40000], ['Yer qahramoni', 100000]];
export const score = (fm: Farm) => Math.round((fm.rate + prize(fm).total) * 10);
export const levelOf = (s: number) => { let i = 0; while (i < LEVELS.length - 1 && s >= LEVELS[i + 1][1]) i++; return i; };
/** Keyingi darajagacha bosib o'tilgan yo'l: 0..1 */
export const climb = (s: number) => { const i = levelOf(s); return i === LEVELS.length - 1 ? 1 : (s - LEVELS[i][1]) / (LEVELS[i + 1][1] - LEVELS[i][1]); };
export const cleanName = (s: string) => s.replace(/[‘’ʻʼ`]/g, "'").replace(/[^\p{L}\p{N}' -]/gu, '').replace(/\s+/g, ' ').slice(0, 14);
export const someName = () => `Fermer ${1000 + Math.floor(Math.random() * 9000)}`;
export interface Row { name: string; s: number; me?: boolean; bot?: boolean }
/** Kompyuter raqiblar: har kuni ozgina oldinga siljiydi. Ro'yxatda kompyuter ekani ko'rsatiladi */
const RIVALS: [string, number, number][] = [['Dala burguti', 128000, 420], ['Oltin boshoq', 91000, 380], ['Tong shabadasi', 64000, 330], ["Yashil vodiy", 43000, 290], ['Zilol buloq', 29000, 250], ["Bog' sohibi", 19500, 210], ['Quyoshli dala', 13000, 180], ['Chinor ostida', 8600, 150], ['Beda xirmoni', 5400, 120], ["Lolaqizg'aldoq", 3200, 95], ['Paxta gul', 1800, 70], ['Yosh nihol', 900, 45], ['Erta bahor', 380, 25], ['Birinchi egat', 120, 12]];
export const rivals = (day: number): Row[] => RIVALS.map(([name, s, k]) => ({ name, s: s + k * (day - 1), bot: true }));
export const board = (list: Row[], me: Row): { row: Row; place: number }[] => [...list, me].sort((a, b) => b.s - a.s || (a.me ? -1 : 1)).map((row, i) => ({ row, place: i + 1 }));
/** Onlayn jadval: src/online.json ga Firebase Realtime Database manzili yozilsa yoqiladi (qoidalari tools/reyting-qoidalari.json) */
export const live = () => online.url.replace(/\/+$/, '');
const ID = 'toza-ferma-id';
export function myId(): string { try { const o = localStorage.getItem(ID); if (o) return o; const n = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 20); localStorage.setItem(ID, n); return n; } catch { return ''; } }
export async function fetchTop(url: string, me: Row, id = myId()): Promise<Row[] | null> {
  try {
    const wait = () => AbortSignal.timeout(6000); if (id && me.s > 0) await fetch(`${url}/top/${id}.json`, { method: 'PUT', body: JSON.stringify({ n: me.name, s: me.s, t: { '.sv': 'timestamp' } }), signal: wait() });
    const r = await fetch(`${url}/top.json?orderBy="s"&limitToLast=100`, { signal: wait() }); if (!r.ok) return null; const j = (await r.json() ?? {}) as Record<string, { n?: unknown; s?: unknown }>;
    return Object.entries(j).filter(([k, v]) => k !== id && typeof v?.s === 'number').map(([, v]) => ({ name: cleanName(String(v.n ?? '')) || 'Fermer', s: Math.floor(v.s as number) }));
  } catch { return null; }
}
