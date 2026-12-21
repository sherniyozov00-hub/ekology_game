// Kataklar rasmi: hammasi SVG, 48×48. Yorug'lik chap tepadan tushadi.
import type { Tile } from './engine';

export const NAMES: Record<Tile, string> = {
  river: 'Daryo', forest: "O'rmon", mountain: "Tog'", steppe: 'Dasht', desert: "Cho'l",
  wind: 'Shamol tegirmoni', solar: 'Quyosh paneli', pump: 'Nasos', canal: 'Kanal', city: 'Shahar', factory: 'Zavod',
};

const GROUND: Record<Tile, [string, string]> = {
  river: ['#8fc46a', '#6fa54f'], forest: ['#4f9a4c', '#3a7a3c'], mountain: ['#a9b18c', '#858d6b'],
  steppe: ['#c3d670', '#a0b551'], desert: ['#f0c46c', '#d49c44'],
  wind: ['#d3dd8f', '#aebb68'], solar: ['#e9d59a', '#c7af6c'], pump: ['#b9cfd2', '#8fabb0'],
  canal: ['#c9bfa8', '#a1967d'], city: ['#e6cfae', '#c0a57f'], factory: ['#bfb8b4', '#958d89'],
};

const tree = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-1.5" y="6" width="3" height="6" fill="#6b4526"/><path d="M0-10 8 7H-8Z" fill="#1f5f35"/><path d="M0-10 0 7H-8Z" fill="#2f7f45"/></g>`;

const ART: Record<Tile, string> = {
  river: '', canal: '',
  forest: tree(14, 18) + tree(34, 16, 1.05) + tree(24, 31, 1.15) + tree(39, 35, .75) + tree(9, 36, .75),
  mountain: `<path d="M3 41 19 11 27 25 33 17 46 41Z" fill="#7d838c"/><path d="M19 11 27 25 33 17 46 41H25Z" fill="#5c626d"/><path d="M19 11 13 22l5-2 3 3 3-3Z" fill="#fff"/><path d="M33 17l-3.5 4.5 4 .5 3.5 2Z" fill="#fff"/>`,
  steppe: [[11, 17], [30, 13], [37, 30], [18, 35], [26, 24]].map(([x, y]) => `<path d="M${x} ${y + 5}q-1-5-4-7m4 7q0-6 1-9m-1 9q2-5 5-6" stroke="#6f8a2c" stroke-width="1.8" fill="none" stroke-linecap="round"/>`).join(''),
  desert: `<path d="M0 22Q12 11 25 20T48 17V48H0Z" fill="#e3ad52"/><path d="M0 35Q15 23 30 32T48 30V48H0Z" fill="#cf9440"/><path d="M34 27v-11m0 6h-4v-4m4 7h4v-5" stroke="#4f8048" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  wind: `<ellipse cx="25" cy="42" rx="9" ry="3" fill="#00000026"/><path d="M22.5 41 23.5 19h2L27.5 41Z" fill="#fff"/><path d="M25 19h.5l2 22H25Z" fill="#cdd8dc"/><g class="spin"><path d="M24.5 18 22 3l3.5-1 1 16ZM24 17l12.5 9-2 3L23 19ZM25 19l-14 6-1.5-3L24 16Z" fill="#fff" stroke="#8da3a8" stroke-width=".7"/></g><circle cx="24.5" cy="18" r="2.5" fill="#e8553a"/>`,
  solar: `<path d="M22 32h4v9h-4z" fill="#6e6a5c"/><ellipse cx="24" cy="42" rx="10" ry="2.5" fill="#00000026"/><path d="M12 10H42L36 33H5Z" fill="#1c4f8c"/><path d="M12 10H27L20 33H5Z" fill="#2c6db5"/><path d="M22 10 15.5 33M32 10 26 33M10 18H40M7.5 25.500H38" stroke="#bcdcf5" stroke-width="1.2"/><path d="M12 10H42L36 33H5Z" fill="none" stroke="#f4f7f8" stroke-width="1.8"/>`,
  pump: `<ellipse cx="24" cy="41" rx="15" ry="3" fill="#00000026"/><rect x="10" y="17" width="25" height="23" rx="4" fill="#e8883a"/><path d="M10 31h25v5a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4Z" fill="#c26a24"/><path d="M35 23h7v13" stroke="#48636a" stroke-width="5" fill="none"/><circle cx="22" cy="27" r="7" fill="#fff"/><path d="M22 27l4-4" stroke="#d63f2e" stroke-width="2" stroke-linecap="round"/><path d="M16 17v-7h11v7" fill="#48636a"/>`,
  city: `<path d="M4 41V22l7-6 7 6v19Z" fill="#f6ead4"/><path d="M2.5 23 11 14.5 19.5 23Z" fill="#c8482f"/><path d="M18 41V13h14v28Z" fill="#fff6e6"/><path d="M25 13h7v28h-7Z" fill="#e2d2b4"/><path d="M18 13a7 8 0 0 1 14 0Z" fill="#1c8f97"/><path d="M25 5V1" stroke="#1c8f97" stroke-width="1.5"/><path d="M32 41V25h12v16Z" fill="#ecd8b6"/><path d="M31 25h14l-3-5h-8Z" fill="#a53a26"/><path d="M8 27h5v5H8zM21 18h3v5h-3zM27 18h3v5h-3zM21 27h3v5h-3zM27 27h3v5h-3zM35 29h3v4h-3zM40 29h2v4h-2z" fill="#3c6675"/>`,
  factory: `<g fill="#6b6472"><circle cx="13" cy="7" r="4"/><circle cx="19" cy="4.5" r="3.5"/><circle cx="25" cy="7" r="3"/></g><path d="M9 41 11 12h6l1.5 29Z" fill="#dfe0de"/><path d="M10.7 17h6.500l.3 5h-7.100Z" fill="#d6432f"/><path d="M18 41V24l9 5v-5l9 5v-5l9 5v12Z" fill="#a4583c"/><path d="M4 32h16v9H4Z" fill="#7d3f2b"/><path d="M23 33h5v4h-5zM32 33h5v4h-5zM40 33h3v4h-3z" fill="#ffd66b"/>`,
};

/** links: qaysi tomonda daryo/kanal bor — [tepa, o'ng, past, chap] */
function water(t: 'river' | 'canal', links: boolean[]): string {
  const ends = [[24, -1], [49, 24], [24, 49], [-1, 24]];
  const arms = links.map((on, i) => (on ? `M24 24 ${ends[i][0]} ${ends[i][1]}` : '')).join('');
  if (t === 'canal') {
    const d = arms || 'M8 24H40';
    return `<path d="${d}" stroke="#7a715d" stroke-width="24"/><path d="${d}" stroke="#ede4cf" stroke-width="20"/><path d="${d}" stroke="#2f9fd6" stroke-width="13" stroke-linejoin="round"/><circle cx="24" cy="24" r="6.5" fill="#2f9fd6"/><path d="${d}" stroke="#a8e0f7" stroke-width="1.5" stroke-dasharray="6 7"/>`;
  }
  const pond = arms ? '' : '<ellipse cx="24" cy="25" rx="17" ry="13" fill="#2b86c2"/><ellipse cx="24" cy="24" rx="14.5" ry="10.5" fill="#46b0e2"/>';
  const flow = arms && `<path d="${arms}" stroke="#2b86c2" stroke-width="25"/><circle cx="24" cy="24" r="12.5" fill="#2b86c2"/><path d="${arms}" stroke="#46b0e2" stroke-width="20"/><circle cx="24" cy="24" r="10" fill="#46b0e2"/>`;
  return `${pond}${flow}<path d="M15 21q4-3 8 0t8 0M19 28q4-3 8 0t7 0" stroke="#d3f1fc" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
}

export function tileSvg(t: Tile, links: boolean[] = [false, false, false, false]): string {
  const [g, edge] = GROUND[t];
  const art = t === 'river' || t === 'canal' ? water(t, links) : ART[t];
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" fill="${g}"/><path d="M0 45H48V48H0Z" fill="${edge}"/>${art}</svg>`;
}

const icon = (d: string) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICON = {
  water: icon('<path d="M12 2C8 8 5 11 5 15a7 7 0 0 0 14 0c0-4-3-7-7-13Z" fill="#3fa9e0"/>'),
  shield: icon('<path d="M12 2 4 5v7c0 5 4 8 8 10 4-2 8-5 8-10V5Z" fill="#4fa64b"/><path d="M12 6l4.5 9h-9Z" fill="#eaf6d8"/>'),
  energy: icon('<path d="M14 1 4 14h7l-2 9 11-14h-7Z" fill="#f7c52d"/>'),
  drought: icon('<circle cx="12" cy="12" r="6" fill="#ef7d2d"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M20 4l-2 2M6 18l-2 2" stroke="#ef7d2d" stroke-width="2"/>'),
  storm: icon('<path d="M3 5h18M5 10h14M8 15h9M11 20h4" stroke="#d99a35" stroke-width="3" stroke-linecap="round"/>'),
  smog: icon('<path d="M6 18a4.5 4.5 0 0 1 0-9 6 6 0 0 1 11-1 5 5 0 0 1 1 10Z" fill="#8b7f8f"/>'),
  heart: icon('<path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13Z" fill="#e5484d"/>'),
  money: icon('<circle cx="12" cy="12" r="10" fill="#f0b429"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#a87408" stroke-width="2"/>'),
  points: icon('<path d="M10 1h4l1 3 3-1 3 3-1 3 3 1v4l-3 1 1 3-3 3-3-1-1 3h-4l-1-3-3 1-3-3 1-3-3-1v-4l3-1-1-3 3-3 3 1Z" fill="#8494a0"/><circle cx="12" cy="12" r="4" fill="#fff"/>'),
  eco: icon('<circle cx="12" cy="12" r="11" fill="#3b8f45"/><path d="M6 17C6 9 11 6 18 6c0 8-4 12-10 10M6 18l7-7" fill="#d8f2b0" stroke="#24632d" stroke-width="1.2"/>'),
  rotate: icon('<path d="M19 12a7 7 0 1 1-2-5M17 2v5h-5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'),
  undo: icon('<path d="M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12h-4" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'),
  trash: icon('<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'),
};
