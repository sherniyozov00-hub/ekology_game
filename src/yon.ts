// Telefon tik ushlansa yoki ekrani qulflangan bo'lsa ham o'yin yotiq turadi: butun #app chorak aylanaga buriladi.
// Shunda bosilgan nuqta ham burilgan bo'ladi, shuning uchun boshqaruv koordinatani faqat xy() va box() orqali oladi.
let on = false;
export function turnScreen(app: HTMLElement) {
  const root = document.documentElement, touch = matchMedia('(pointer: coarse)');
  const fit = () => {
    if (document.activeElement instanceof HTMLInputElement) return;   // klaviatura ochilganda ekran o'lchami o'zgaradi, o'yin burilib ketmasin
    const w = root.clientWidth, h = window.innerHeight; on = (touch.matches || location.hash.includes('yon')) && w < h && w <= 600; root.classList.toggle('yon', on);
    app.style.cssText = on ? `position:fixed;left:0;top:0;width:${h}px;height:${w}px;transform-origin:0 0;transform:translateX(${w}px) rotate(90deg)` : '';
  };
  fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => { fit(); setTimeout(fit, 350); }); new ResizeObserver(fit).observe(root);
  // Burilgan ro'yxatni brauzer o'zi to'g'ri surolmaydi: barmoq ortidan shu yerda suriladi, qo'yib yuborilsa sekinlab to'xtaydi
  let row: HTMLElement | null = null, id = -1, last = [0, 0], gone = 0, fast = 0, tall = false;
  const step = (d: number) => { if (row) if (tall) row.scrollTop -= d; else row.scrollLeft -= d; };
  app.addEventListener('pointerdown', e => { if (!on || id >= 0) return; const q = (e.target as Element).closest<HTMLElement>('.sh-row, .s-box'); row = q; if (!q) return; tall = q.className === 's-box'; id = e.pointerId; last = xy(e.clientX, e.clientY); gone = fast = 0; }, true);
  addEventListener('pointermove', e => { if (e.pointerId !== id) return; const q = xy(e.clientX, e.clientY), d = tall ? q[1] - last[1] : q[0] - last[0]; last = q; gone += Math.abs(d); fast = d; if (gone > 6) step(d); });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if ((e as PointerEvent).pointerId !== id) return; id = -1; if (gone < 7) return; const glide = () => { if (id >= 0 || Math.abs(fast) < 0.4) return; step(fast); fast *= 0.94; requestAnimationFrame(glide); }; glide(); });
  // Surib bo'lgach barmoq ostidagi karta tasodifan tanlanib qolmaydi
  addEventListener('click', e => { if (on && gone > 8 && (e.target as Element).closest?.('.sh-row')) { e.stopPropagation(); e.preventDefault(); } gone = 0; }, true);
  // iPhone'da ikki barmoq (rul va gaz) sahifani kattalashtirib yubormasin
  for (const t of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
}
/** Ekrandagi nuqta o'yin ichida qayerga to'g'ri keladi */
export const xy = (x: number, y: number): [number, number] => (on ? [y, document.documentElement.clientWidth - x] : [x, y]);
/** Elementning o'yin ichidagi joyi */
export function box(e: Element) { const q = e.getBoundingClientRect(); if (!on) return { left: q.left, top: q.top, width: q.width, height: q.height }; const [left, top] = xy(q.right, q.top); return { left, top, width: q.height, height: q.width }; }
