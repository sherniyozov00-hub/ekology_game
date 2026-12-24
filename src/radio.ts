// Magnitola: ashulalar public/music papkasida, ro'yxati src/songs.json da: [{ "file": "1.mp3", "name": "Ashula nomi" }].
// Fayl faqat ashula tanlanganda yuklanadi, shuning uchun o'yin ochilishi sekinlashmaydi.
import SONGS from './songs.json';
import { radioText } from './salon';
export interface Song { file: string; name: string }
export const songs = SONGS as Song[];
const KEY = 'toza-ferma-radio';
export class Radio {
  now = -1; private el: HTMLAudioElement | null = null; private quiet = false; private loud = 0.55;
  constructor() { try { const v = Number(localStorage.getItem(KEY) ?? -1); this.now = songs[v] ? v : -1; } catch { /* xotira yopiq */ } this.label(); }
  private label() { radioText(this.now < 0 ? 'RADIO' : songs[this.now].name.slice(0, 18), this.now >= 0); }
  /** −1 — o'chirish. Shu ashulaning o'zi qayta bosilsa ham to'xtaydi */
  pick(i: number) { this.now = i === this.now ? -1 : i; try { localStorage.setItem(KEY, String(this.now)); } catch { /* xotira yopiq */ } this.el?.pause(); this.el = null; this.label(); this.go(); }
  /** Brauzer ovozni faqat ekranga tegilgandan keyin yoqadi, shuning uchun birinchi bosishda ham chaqiriladi */
  go() {
    if (this.now < 0 || this.quiet) return; if (!this.el) { const s = songs[this.now], pack = (window as unknown as { __MUSIC?: Record<string, string> }).__MUSIC; this.el = new Audio(pack?.[s.file] ?? `./music/${encodeURIComponent(s.file)}`); this.el.loop = songs.length < 2; this.el.volume = this.loud; this.el.onended = () => { const n = (this.now + 1) % songs.length; this.now = -2; this.pick(n); }; }
    if (this.el.paused) void this.el.play().catch(() => { /* hali ekranga tegilmagan */ });
  }
  /** Ovoz o'chirilgan, pauza yoki ilova yashirilgan */
  hush(on: boolean) { if (on === this.quiet) return; this.quiet = on; if (on) this.el?.pause(); else this.go(); }
  /** Kabinada balandroq, tashqarida pastroq eshitiladi */
  place(cab: boolean) { const v = cab ? 0.6 : 0.34; if (Math.abs(v - this.loud) > 0.01) { this.loud = v; if (this.el) this.el.volume = v; } }
  get playing() { return !!this.el && !this.el.paused; }
}
