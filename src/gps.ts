// GPS yo'naltirgich: dalani vosita eniga teng yo'laklarga bo'ladi va traktorni eng yaqin yo'lakda to'g'ri olib boradi.
import { FIELDS } from './config';

export interface Pass { k: number; ns: boolean; /** yo'lak o'qi: ns bo'lsa x, aks holda z */ at: number; n: number; of: number }
/** Yo'laklar orasi teng: birinchisi bir chetdan, oxirgisi narigi chetdan o'tadi, oralarida ochiq joy qolmaydi */
export function passes(size: number, half: number): number[] { const w = half * 1.94, n = Math.max(1, Math.ceil(size / w - 0.02)); return n === 1 ? [size / 2] : Array.from({ length: n }, (_, i) => half * 0.97 + i * (size - w) / (n - 1)); }
/** Traktor turgan joy va yo'nalishga mos yo'lak. Avvalgi yo'lakdan uzoqlashmagan bo'lsa, o'sha qoladi. Dalaga ko'ndalang turgan bo'lsa — null */
export function choose(k: number, x: number, z: number, a: number, half: number, was: Pass | null): Pass | null {
  const d = FIELDS[k], S = Math.sin(a), C = Math.cos(a), ns = Math.abs(C) > Math.abs(S); if (Math.max(Math.abs(C), Math.abs(S)) < 0.8) return was && was.k === k ? was : null;
  const lo = ns ? d.x : d.z, size = ns ? d.w : d.h, cur = ns ? x : z; if (was && was.k === k && was.ns === ns && Math.abs(cur - was.at) < half * 1.02) return was;
  const list = passes(size, half); let n = 0; list.forEach((v, i) => { if (Math.abs(lo + v - cur) < Math.abs(lo + list[n] - cur)) n = i; }); return { k, ns, at: lo + list[n], n, of: list.length };
}
/** Rul burchagi −1…1: besh metrcha oldindagi nuqtaga qaratadi */
export function follow(p: Pass, x: number, z: number, a: number, v: number): number {
  const dir = Math.sign(p.ns ? Math.cos(a) : Math.sin(a)) || 1, L = 3 + Math.abs(v) * 0.75, to = p.ns ? Math.atan2(p.at - x, dir * L) : Math.atan2(dir * L, p.at - z), e = Math.atan2(Math.sin(to - a), Math.cos(to - a)); return Math.max(-1, Math.min(1, -e * 2.3));
}
