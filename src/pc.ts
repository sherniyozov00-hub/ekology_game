// Kompyuter: klaviatura, sichqoncha g'ildiragi, to'liq ekran va tugmalar ustidagi harflar.
// Telefonda hech narsa o'zgarmaydi: hammasi #app dagi `pc` belgisi bilan yoqiladi.

/** Tugma va uning ekranda ko'rinadigan harfi */
const CAPS: [string, string][] = [['#gas', 'W'], ['#brake', 'S'], ['#lift', 'F'], ['#now', 'Q'], ['#tree', 'T'], ['#back', 'B'], ['#view', 'C'], ['#act', 'Probel'], ['#hint', 'Enter'], ['#pour', 'G'], ['#dung', 'R'], ['#mapbox', 'M'], ['.sh-play', 'Probel']];
/** Bosilganda tugmaning o'zi bosilgandek ishlaydigan harflar */
const TAPS: Record<string, string> = { KeyQ: '#now', Tab: '#now', KeyT: '#tree', KeyB: '#back', KeyC: '#view', KeyV: '#view', KeyF: '#lift', KeyX: '#gps', KeyG: '#pour', KeyR: '#dung', Space: '#act', KeyE: '#act', Enter: '#hint', NumpadEnter: '#hint' };
const DRIVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

interface Host { app: HTMLElement; shopping(): boolean; sheet(): string; closeSheet(): void; shopKey(code: string): boolean; map(): void; horn(): void; mute(): void; zoom(k: number): void; pause(on: boolean): void; keys: Set<string>; wake(): void }

export function desktop(h: Host) {
  const { app, keys } = h, $ = (q: string) => app.querySelector<HTMLElement>(q), seen = (e: Element | null): e is HTMLElement => !!e && (e as HTMLElement).getClientRects().length > 0;
  const tap = (e: Element | null) => { if (!seen(e) && e?.id !== 'back') return false; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return true; };
  let pc = false, away = false;
  const mode = (on: boolean) => { if (on === pc) return; pc = on; app.classList.toggle('pc', on); if (!on) rest(false); };
  for (const [q, c] of CAPS) $(q)?.setAttribute('data-cap', c);
  app.querySelectorAll('#rack [data-t]').forEach((b, i) => b.setAttribute('data-cap', String((i + 1) % 10)));
  $('#stick')!.insertAdjacentHTML('beforeend', '<kbd>A</kbd><kbd>D</kbd>');
  /* Harflar birinchi marta 40 soniya ko'rinadi, keyin ekranni band qilmaydi. Menyudagi "Tugmalar" ularni qayta yoqadi */
  let caps = ''; try { caps = localStorage.getItem('toza-ferma-harflar') ?? ''; } catch { /* xotira yopiq */ }
  const letters = (on: boolean, keep = true) => { app.classList.toggle('caps', on); if (keep) { caps = on ? 'bor' : "yo'q"; try { localStorage.setItem('toza-ferma-harflar', caps); } catch { /* xotira yopiq */ } } };
  letters(caps !== "yo'q", false); let seenOnce = caps !== ''; const learn = () => { if (seenOnce || h.shopping()) return; seenOnce = true; setTimeout(() => { if (caps === '') letters(false); }, 40000); };
  $('#mb-caps')!.addEventListener('pointerdown', () => letters(!app.classList.contains('caps')));

  /* Boshqa oynaga o'tilsa o'yin to'xtab turadi, bosilsa davom etadi */
  app.insertAdjacentHTML('beforeend', '<button id="away" hidden><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 9v30l24-15z" fill="currentColor"/></svg><span>Davom etish uchun bosing</span></button>');
  function rest(on: boolean) { if (on === away) return; away = on; $('#away')!.hidden = !on; keys.clear(); h.pause(on); }
  addEventListener('blur', () => { if (pc && !h.shopping()) rest(true); }); addEventListener('focus', () => rest(false));
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') mode(false); else if (e.pointerType === 'mouse') mode(true); window.focus(); rest(false); }, true);
  // Sichqoncha bilan bosilgan tugmada fokus qolmaydi: keyin probel bosilsa, o'sha tugma qayta bosilib ketmaydi
  addEventListener('click', e => { if ((e as PointerEvent).pointerType === 'mouse' && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur(); });

  /* To'liq ekran */
  if (document.fullscreenEnabled) {
    const icon = $('#menubox .full svg')!.outerHTML, flip = () => { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => app.querySelectorAll('.full').forEach(b => b.remove())); };
    $('#sh-hd')!.insertAdjacentHTML('beforebegin', `<button class="full" aria-label="To'liq ekran" title="To'liq ekran">${icon}</button>`);
    app.querySelectorAll<HTMLElement>('.full').forEach(b => { b.onclick = flip; });
  } else app.querySelectorAll('.full').forEach(b => b.remove());

  /* G'ildirak: o'yinda kamera uzoqligi, garajda ro'yxat */
  addEventListener('wheel', e => {
    const t = e.target as Element, d = Math.max(-140, Math.min(140, e.deltaMode ? e.deltaY * 33 : e.deltaY)), row = t.closest?.('.sh-row'); if (e.ctrlKey) return;
    if (row) { row.scrollLeft += d || e.deltaX; e.preventDefault(); } else if (!h.shopping() && !h.sheet() && !t.closest?.('#atlas')) { h.zoom(Math.exp(d * 0.0014)); e.preventDefault(); }
  }, { passive: false });

  /** Ochiq oynada: raqam — kartani tanlash, Enter — asosiy tugma, Esc — yopish */
  function sheetKey(code: string, n: number) {
    const s = $('#sheet')!; if (code === 'Escape') { if (h.sheet() !== 'end') h.closeSheet(); return; }
    if (n > 0) { const c = s.querySelectorAll('.s-card')[n - 1]; if (c) tap(c.classList.contains('none') ? c.querySelector('button') : c); return; }
    if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') { if (h.sheet() === 'ask') return; tap(s.querySelector('footer .go') ?? (s.querySelector('.s-card') ? null : s.querySelector('footer button'))); }
  }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest?.('input')) return; const code = e.code, n = /^(Digit|Numpad)\d$/.test(code) ? Number(code.slice(-1)) : -1;
    if (DRIVE.has(code) || TAPS[code] || code === 'Escape') { mode(true); e.preventDefault(); } rest(false); h.wake();
    if (h.sheet()) { if (!e.repeat) sheetKey(code, n); return; }
    if (h.shopping()) { h.shopKey(code); return; }
    keys.add(code); learn(); if (e.repeat) return;
    const atlas = $('#atlas')!, rack = $('#rack')!;
    if (code === 'KeyM' || (code === 'Escape' && !atlas.hidden)) return h.map(); if (code === 'Escape') { rack.hidden = true; if (!$('#menubox')!.hidden) tap($('#more')); return; }
    if (code === 'KeyH') h.horn(); else if (code === 'KeyN') h.mute(); else if (code === 'Equal' || code === 'NumpadAdd') h.zoom(0.85); else if (code === 'Minus' || code === 'NumpadSubtract') h.zoom(1.18);
    else if (n >= 0) { const b = rack.querySelectorAll('[data-t]')[(n + 9) % 10]; b?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }
    else if (TAPS[code]) tap($(TAPS[code]));
  });
  addEventListener('keyup', e => keys.delete(e.code));
  mode(matchMedia('(hover: hover) and (pointer: fine)').matches); window.focus();
}
