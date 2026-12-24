import type { Plugin } from 'vite';
// @media ekran o'lchamiga qaraydi, burilgan o'yinda esa eni bilan bo'yi almashgan. Shuning uchun har bir o'lcham qoidasi ikki marta yoziladi:
// oddiy holat uchun o'zi, burilgan holat (html.yon) uchun eni va bo'yi almashtirilgani. :where() ustunlikni o'zgartirmaydi.
export function twist(css: string): string {
  let out = '', i = 0;
  for (;;) {
    const m = css.indexOf('@media', i); if (m < 0) return out + css.slice(i); const o = css.indexOf('{', m), q = css.slice(m + 6, o).trim(); let d = 1, e = o + 1; while (d) { const c = css[e++]; if (c === '{') d++; else if (c === '}') d--; }
    out += css.slice(i, m); i = e; if (!/width|height|aspect/.test(q)) { out += css.slice(m, e); continue; }
    const body = css.slice(o + 1, e - 1), scope = (w: string) => body.replace(/([^{}]+)(\{[^{}]*\})/g, (_, s: string, r: string) => `${s.split(',').map(x => `${w} ${x.trim()}`).join(',')}${r}`);
    const swap = q.replace(/(min|max)-(width|height|aspect-ratio)/g, (_, a: string, b: string) => (b === 'aspect-ratio' ? `${a === 'max' ? 'min' : 'max'}-aspect-ratio` : `${a}-${b === 'width' ? 'height' : 'width'}`));
    out += `@media ${q}{${scope(':where(:root:not(.yon))')}}\n@media ${swap}{${scope(':where(:root.yon)')}}`;
  }
}
export const yonCss = (): Plugin => ({ name: 'yon-css', enforce: 'pre', transform(code, id) { return id.endsWith('src/style.css') ? twist(code) : null; } });
