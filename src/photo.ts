// Rasm rejimi: o'yin to'xtaydi, kamera traktor atrofida erkin aylanadi, quyosh vaqtini surib tanlasa bo'ladi. Olingan rasmga xo'jalik nomi yoziladi, keyin ulashiladi yoki saqlanadi.
import * as THREE from 'three';

interface Phone { rasm(jpg: string, share: boolean): boolean }
const phone = () => { const p = (window as unknown as { Eslatma?: Partial<Phone> }).Eslatma; return p?.rasm ? (p as Phone) : null; };
const I = (d: string, w = 2.4) => `<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
const SUN = I('<circle cx="12" cy="12" r="4.200"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400"/>'), MOON = I('<path d="M20 14.500A8.500 8.500 0 1 1 10.500 4a6.600 6.600 0 0 0 9.500 10.500z"/>');
const SHARE = I('<circle cx="6" cy="12" r="2.600"/><circle cx="17.500" cy="5.500" r="2.600"/><circle cx="17.500" cy="18.500" r="2.600"/><path d="M8.400 10.800l6.800-4M8.400 13.200l6.800 4"/>'), SAVE = I('<path d="M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14"/>');
interface Deps {
  app: HTMLElement; ground: (x: number, z: number) => number; name: () => string; beep: (...f: number[]) => void; note: (t: string) => void;
  /** Kuchaytirilgan aniqlikda bitta kadr chizadi va tuvalni beradi */ draw: () => HTMLCanvasElement; time: { get: () => number; set: (v: number) => void }; look: { yaw: number; pitch: number };
  /** Devor orqasiga o'tib ketgan kamerani beriga tortadi */ fit: (at: THREE.Vector3, x: number, z: number, gy: number) => void;
}
export class Photo {
  on = false; private far = 13; private was = 0; private ui: HTMLElement; private blob: Blob | null = null; private data = ''; private fingers = new Map<number, [number, number]>(); private gap = 0;
  constructor(private d: Deps) {
    d.app.insertAdjacentHTML('beforeend', `<div id="photo" hidden><div class="ph-sun">${SUN}<input type="range" min="0" max="100" value="30" aria-label="Kun vaqti">${MOON}</div><button class="ph-x" aria-label="Yopish">×</button><div class="ph-zoom"><button aria-label="Yaqinlashtirish">+</button><button aria-label="Uzoqlashtirish">−</button></div><button class="ph-shot" aria-label="Rasmga olish"><i></i></button><div class="ph-done" hidden><img alt="Olingan rasm"><div><button class="ph-share">${SHARE}Ulashish</button><button class="ph-save">${SAVE}Saqlash</button><button class="ph-back">Yana olish</button></div></div></div>`);
    const u = this.ui = d.app.querySelector('#photo')!, q = <T extends HTMLElement>(s: string) => u.querySelector(s) as T, sun = q<HTMLInputElement>('input');
    sun.oninput = () => d.time.set(this.clock(+sun.value)); q('.ph-x').onclick = () => this.close(); q('.ph-shot').onclick = () => void this.shoot(); q('.ph-back').onclick = () => { d.beep(440); q('.ph-done').hidden = true; };
    const [near, away] = [...u.querySelectorAll<HTMLElement>('.ph-zoom button')]; near.onclick = () => { d.beep(520); this.zoom(0.82); }; away.onclick = () => { d.beep(420); this.zoom(1.22); };
    q('.ph-share').onclick = () => void this.give(true); q('.ph-save').onclick = () => void this.give(false);
    addEventListener('wheel', e => { if (this.on) this.zoom(e.deltaY > 0 ? 1.1 : 0.91); }, { passive: true }); addEventListener('keydown', e => { if (!this.on) return; if (e.code === 'Escape') { if (!q('.ph-done').hidden) q('.ph-done').hidden = true; else this.close(); } else if ((e.code === 'Space' || e.code === 'Enter') && q('.ph-done').hidden) { e.preventDefault(); void this.shoot(); } e.stopImmediatePropagation(); }, true);
    // Ikki barmoq bilan yaqinlashtirish
    addEventListener('pointerdown', e => { if (this.on) { this.fingers.set(e.pointerId, [e.clientX, e.clientY]); this.gap = 0; } }); addEventListener('pointermove', e => { if (!this.on || !this.fingers.has(e.pointerId)) return; this.fingers.set(e.pointerId, [e.clientX, e.clientY]); if (this.fingers.size === 2) { const [a, b] = [...this.fingers.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (this.gap) this.zoom(this.gap / g); this.gap = g; } });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { this.fingers.delete((e as PointerEvent).pointerId); this.gap = 0; });
  }
  /** Surgich 0…100: tong — peshin — shom — tun. O'yinda kun 0…0,8, tun 0,8…1 */
  private clock(v: number) { return v < 72 ? 0.02 + v / 72 * 0.77 : 0.8 + (v - 72) / 28 * 0.12; }
  private zoom(k: number) { this.far = Math.max(4.2, Math.min(42, this.far * k)); }
  open() { this.on = true; this.far = 13; this.was = this.d.time.get(); this.d.look.yaw = 0.35; this.d.look.pitch = 0; const t = this.was, s = this.ui.querySelector('input')!; s.value = String(Math.round(t < 0.8 ? (t - 0.02) / 0.77 * 72 : 72 + (t - 0.8) / 0.12 * 28)); this.ui.hidden = false; (this.ui.querySelector('.ph-done') as HTMLElement).hidden = true; this.d.app.classList.add('snapping'); }
  /** true — nimadir yopildi */
  close(): boolean { if (!this.on) return false; this.on = false; this.d.time.set(this.was); this.ui.hidden = true; this.d.look.yaw = this.d.look.pitch = 0; this.d.app.classList.remove('snapping'); this.d.beep(440); return true; }
  /** Kamera (x, z) dagi mashina atrofida: yaw — aylana bo'ylab, pitch — balandlik */
  aim(cam: THREE.PerspectiveCamera, x: number, z: number, a0: number) {
    const a = a0 + this.d.look.yaw, el = Math.max(-0.03, Math.min(1.25, 0.24 + this.d.look.pitch * 1.25)), gy = this.d.ground(x, z), R = this.far, px = x - Math.sin(a) * Math.cos(el) * R, pz = z - Math.cos(a) * Math.cos(el) * R, y = Math.max(gy + 1.3 + Math.sin(el) * R, this.d.ground(px, pz) + 0.55); cam.position.set(px, y, pz); this.d.fit(cam.position, x, z, gy); cam.lookAt(x, gy + 1.35 + Math.min(1.2, R * 0.03), z);
  }
  private async shoot() {
    this.d.beep(900, 1300); const src = this.d.draw(), W = Math.min(1920, src.width), H = Math.round(W * src.height / src.width), cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.width = W; cv.height = H; c.imageSmoothingQuality = 'high'; c.drawImage(src, 0, 0, W, H);
    // Pastki burchakda xo'jalik nomi va o'yin nomi
    const u = H / 1080, x = 44 * u, y = H - 46 * u, g = c.createLinearGradient(0, H - 250 * u, 0, H); g.addColorStop(0, '#0000'); g.addColorStop(1, '#0009'); c.fillStyle = g; c.fillRect(0, H - 250 * u, W, 250 * u); c.textBaseline = 'alphabetic'; c.shadowColor = '#0008'; c.shadowBlur = 10 * u; c.fillStyle = '#fff'; const farm = this.d.name(); c.font = `700 ${58 * u}px Rubik, sans-serif`; if (farm && farm !== 'Toza ferma') { c.fillText(farm, x, y - 46 * u); c.font = `500 ${34 * u}px Rubik, sans-serif`; c.fillStyle = '#c9f2a8'; } c.fillText("Toza ferma", x, y);
    const f = this.ui.querySelector('.ph-done') as HTMLElement; this.d.app.classList.add('flash'); setTimeout(() => this.d.app.classList.remove('flash'), 260);
    this.data = cv.toDataURL('image/jpeg', 0.93); this.blob = await (await fetch(this.data)).blob(); f.querySelector('img')!.src = this.data; f.hidden = false;
  }
  private async give(share: boolean) {
    if (!this.blob) return; this.d.beep(620, 820); const p = phone(), file = new File([this.blob], 'Toza-ferma.jpg', { type: 'image/jpeg' });
    if (p) { this.d.note(p.rasm(this.data.slice(this.data.indexOf(',') + 1), share) ? (share ? '' : 'Rasm galereyaga saqlandi') : 'Rasm saqlanmadi: telefon ruxsat bermadi'); return; }
    // Claude ichida ochilgan sahifada fayl shu oynaning o'z saqlash oynasi orqali beriladi
    const host = (window as unknown as { claude?: { use(n: string): Promise<{ save(f: { filename: string; data: Blob }): Promise<unknown> } | null> } }).claude;
    if (host) { try { const d = await host.use('downloads'); if (d) { await d.save({ filename: 'Toza-ferma.jpg', data: this.blob }); this.d.note('Rasm saqlandi'); } else this.d.note('Bu yerda saqlab bo\'lmaydi, ilovada sinang'); } catch { /* bekor qildi */ } return; }
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }, can = !!nav.canShare?.({ files: [file] }), apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    // iPhone sahifasida "Saqlash" ham ulashish oynasi orqali bo'ladi: u yerda "Rasmni saqlash" bor
    if (can && (share || apple)) { try { await nav.share({ files: [file] }); } catch { /* bekor qildi */ } return; }
    const a = document.createElement('a'); a.href = this.data; a.download = 'Toza-ferma.jpg'; a.click(); this.d.note('Rasm yuklab olindi');
  }
}
