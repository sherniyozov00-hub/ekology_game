// Keng vositalar yo'lda yig'iladi: chetlari kesilib qanotga aylanadi va oshiq-moshiqda yuqoriga ko'tariladi. Plug esa traktor ortiga qator bo'lib buriladi.
import * as THREE from 'three';

/** Uchburchaklarni x = H tekisligida kesadi. side 0 — o'rtasi (|x| < H), 1 yoki −1 — shu tomondagi qanot */
export function slice(g0: THREE.BufferGeometry, H: number, side: -1 | 0 | 1): THREE.BufferGeometry | null {
  const g = g0.index ? g0.toNonIndexed() : g0, names = Object.keys(g.attributes), size = names.map(k => g.attributes[k].itemSize), W = size.reduce((a, b) => a + b, 0), n = g.attributes.position.count, at = names.indexOf('position'), px = size.slice(0, at).reduce((a, b) => a + b, 0), out: number[][] = names.map(() => []);
  const cuts = (g.userData.cuts as [number, number] | undefined) ?? [n, n], ends: number[] = [0, 0], read = (i: number) => { const v = new Array<number>(W); let o = 0; names.forEach((k, q) => { const a = g.attributes[k].array; for (let e = 0; e < size[q]; e++) v[o++] = a[i * size[q] + e]; }); return v; };
  const clip = (poly: number[][], lim: number, s: number) => { const r: number[][] = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], da = (a[px] - lim) * s, db = (b[px] - lim) * s; if (da >= 0) r.push(a); if (da * db < 0) { const t = da / (da - db); r.push(a.map((v, q) => v + (b[q] - v) * t)); } }); return r; };
  let made = 0; for (let i = 0; i < n; i += 3) {
    if (i === cuts[0]) ends[0] = made; if (i === cuts[1]) ends[1] = made; const x = [0, 1, 2].map(q => g.attributes.position.array[(i + q) * 3]), lo = Math.min(...x), hi = Math.max(...x);
    if (side === 0 ? lo >= H || hi <= -H : side > 0 ? hi <= H : lo >= -H) continue; let poly = [read(i), read(i + 1), read(i + 2)];
    if (side === 0) { if (hi > H) poly = clip(poly, H, -1); if (lo < -H) poly = clip(poly, -H, 1); } else if (side > 0 ? lo < H : hi > -H) poly = clip(poly, side * H, side);
    for (let q = 1; q + 1 < poly.length; q++) for (const v of [poly[0], poly[q], poly[q + 1]]) { let o = 0; size.forEach((w, k) => { for (let e = 0; e < w; e++) out[k].push(v[o++]); }); made++; }
  }
  if (cuts[0] >= n) ends[0] = made; if (cuts[1] >= n) ends[1] = made; if (!made) return null;
  const r = new THREE.BufferGeometry(); names.forEach((k, q) => r.setAttribute(k, new THREE.BufferAttribute(new Float32Array(out[q]), size[q], g.attributes[k].normalized))); if (g.userData.cuts) r.userData.cuts = ends; return r;
}
/** v ichidagi shakllardan |x| > H qismini ikki qanotga ajratadi. y — oshiq-moshiq balandligi. [chap, o'ng] qaytadi */
export function wings(v: THREE.Object3D, H: number, y: number): [THREE.Group, THREE.Group] {
  const pair = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * H, y, 0); return w; }) as [THREE.Group, THREE.Group], all: THREE.Mesh[] = []; v.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.name !== 'ost') all.push(m); });
  for (const m of all) { const p = m.geometry.attributes.position.array; let wide = false; for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i]) > H + 0.01) { wide = true; break; } if (!wide) continue;
    for (const k of [0, 1]) { const s = k ? 1 : -1, g = slice(m.geometry, H, s as 1 | -1); if (!g) continue; const o = new THREE.Mesh(g.translate(-s * H, 0, 0), m.material); o.position.set(0, m.position.y - y, m.position.z); o.castShadow = m.castShadow; o.receiveShadow = m.receiveShadow; Object.assign(o.userData, m.userData); pair[k].add(o); }
    const mid = slice(m.geometry, H, 0); if (mid) m.geometry = mid; else m.visible = false; }
  v.add(...pair); return pair;
}
