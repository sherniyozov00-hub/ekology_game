// Magnitola. Ashula ikki joydan keladi:
//  1) o'yinning o'zidagi fayllar: public/music papkasi, ro'yxati src/songs.json da: [{ "file": "1.mp3", "name": "Ashula nomi" }];
//  2) o'yinchi o'z telefonidan tanlagan fayllar. Ular shu qurilma xotirasida (IndexedDB) turadi, internetga yuborilmaydi.
// Fayl faqat ashula tanlanganda o'qiladi, shuning uchun o'yin ochilishi sekinlashmaydi.
import SONGS from './songs.json';
import { radioText } from './salon';
export interface Song { id: string; name: string; own?: boolean }
interface Kept { id: string; name: string; type: string; data: ArrayBuffer }
const KEY = 'toza-ferma-radio', MOST = 30, HEAVY = 60e6, built = (SONGS as { file: string; name: string }[]).map(o => ({ id: `o:${o.file}`, name: o.name }));
/** Fayl nomidan ashula nomi: "Ashulachi_-_Nomi (320).mp3" → "Ashulachi - Nomi" */
export const songName = (file: string) => file.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[_+]+/g, ' ').replace(/[\[(]?\b\d{2,3}\s?(kbps|kbit)?[\])]\s*$/i, '').replace(/\s+/g, ' ').trim().slice(0, 46) || 'Ashula';

const ask = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let base: Promise<IDBDatabase> | null = null;
const open = () => base ??= new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('toza-ferma-ashula', 1); r.onupgradeneeded = () => { r.result.createObjectStore('nom', { keyPath: 'id' }); r.result.createObjectStore('fayl', { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('band')); });
const done = (t: IDBTransaction) => new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); });

export class Radio {
  list: Song[] = [...built]; now = ''; private el: HTMLAudioElement | null = null; private url = ''; private quiet = false; private loud = 0.55; private held = new Map<string, Blob>(); private turn = 0;
  /** Ro'yxat yoki chalinish holati o'zgardi */
  onchange: () => void = () => { /* */ };
  constructor() { this.label(); void this.recall(); }
  private async recall() {
    try { const db = await open(), own = await ask(db.transaction('nom').objectStore('nom').getAll()) as Song[]; this.list = [...built, ...own.map(o => ({ id: o.id, name: o.name, own: true }))]; } catch { /* xotira yopiq: faqat o'yindagi ashulalar */ }
    try { const v = localStorage.getItem(KEY) ?? ''; if (!this.now && this.list.some(s => s.id === v)) this.now = v; } catch { /* xotira yopiq */ } this.label(); this.onchange();
  }
  private label() { const s = this.list.find(o => o.id === this.now); radioText(s ? s.name.slice(0, 18) : 'RADIO', !!s); }
  private drop() { this.turn++; this.el?.pause(); if (this.el) this.el.onended = this.el.onerror = null; this.el = null; if (this.url) URL.revokeObjectURL(this.url); this.url = ''; }
  /** Bo'sh nom — o'chirish. Chalinayotgan ashula qayta bosilsa ham to'xtaydi */
  pick(id: string) { this.now = id === this.now ? '' : id; try { localStorage.setItem(KEY, this.now); } catch { /* xotira yopiq */ } this.drop(); this.label(); this.go(); this.onchange(); }
  private next() { const i = this.list.findIndex(s => s.id === this.now), n = this.list[(i + 1) % this.list.length]; if (!n) return; this.now = ''; this.pick(n.id); }
  private async source(id: string): Promise<string> {
    if (id.startsWith('o:')) { const f = id.slice(2), pack = (window as unknown as { __MUSIC?: Record<string, string> }).__MUSIC; return pack?.[f] ?? `./music/${encodeURIComponent(f)}`; }
    let b = this.held.get(id); if (!b) { const o = await ask((await open()).transaction('fayl').objectStore('fayl').get(id)) as Kept | undefined; if (!o) throw new Error("fayl yo'q"); b = new Blob([o.data], { type: o.type || 'audio/mpeg' }); }
    return URL.createObjectURL(b);
  }
  /** Brauzer ovozni faqat ekranga tegilgandan keyin yoqadi, shuning uchun birinchi bosishda ham chaqiriladi */
  go() {
    if (!this.now || this.quiet) return; const id = this.now;
    if (!this.el) { const a = this.el = new Audio(), t = this.turn; a.loop = this.list.length < 2; a.volume = this.loud; a.onended = () => this.next(); a.onerror = () => { if (this.el === a && a.src) this.fail(id); }; void this.source(id).then(u => { if (t !== this.turn) { if (u.startsWith('blob:')) URL.revokeObjectURL(u); return; } if (u.startsWith('blob:')) this.url = u; a.src = u; if (!this.quiet) void a.play().catch(() => { /* hali ekranga tegilmagan */ }); }, () => this.fail(id)); return; }
    if (this.el.paused && this.el.src) void this.el.play().catch(() => { /* hali ekranga tegilmagan */ });
  }
  /** Ochilmaydigan fayl: ashula o'chiriladi va ro'yxatda aytiladi */
  bad = ''; private fail(id: string) { this.bad = id; if (this.now === id) { this.now = ''; this.drop(); this.label(); } this.onchange(); }
  /** Telefondan tanlangan fayllarni qo'shadi. Javob — nima bo'lgani haqida qisqa gap (bo'sh — hammasi joyida) */
  async add(files: File[]): Promise<string> {
    let say = '', first = '';
    for (const f of files) {
      if (this.list.filter(s => s.own).length >= MOST) { say = `Ko'pi bilan ${MOST} ta ashula turadi`; break; }
      if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i.test(f.name)) { say = "Bu ashula fayli emas"; continue; } if (f.size > HEAVY) { say = 'Fayl juda katta'; continue; }
      const s: Song = { id: `m:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: songName(f.name), own: true };
      try { const data = await f.arrayBuffer(), t = (await open()).transaction(['nom', 'fayl'], 'readwrite'), end = done(t); t.objectStore('nom').put({ id: s.id, name: s.name }); t.objectStore('fayl').put({ id: s.id, name: s.name, type: f.type, data } satisfies Kept); await end; } catch { this.held.set(s.id, f); say = "Joy yetmadi: ashula o'yin yopilguncha turadi"; }
      this.list.push(s); first ||= s.id;
    }
    if (first) { this.bad = ''; this.now = ''; this.pick(first); } return say;
  }
  async remove(id: string) { if (this.now === id) this.pick(id); this.list = this.list.filter(s => s.id !== id || !s.own); this.held.delete(id); this.onchange(); try { const t = (await open()).transaction(['nom', 'fayl'], 'readwrite'), end = done(t); t.objectStore('nom').delete(id); t.objectStore('fayl').delete(id); await end; } catch { /* xotira yopiq */ } }
  /** Ovoz o'chirilgan, pauza yoki ilova yashirilgan */
  hush(on: boolean) { if (on === this.quiet) return; this.quiet = on; if (on) this.el?.pause(); else this.go(); }
  /** Kabinada balandroq, tashqarida pastroq eshitiladi */
  place(cab: boolean) { const v = cab ? 0.6 : 0.34; if (Math.abs(v - this.loud) > 0.01) { this.loud = v; if (this.el) this.el.volume = v; } }
  get playing() { return !!this.el && !this.el.paused; }
}
