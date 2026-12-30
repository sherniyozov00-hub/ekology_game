// Garaj (asboblar, domkratlar, dastgoh) va aravalar turadigan ayvon.
import { gable } from './village';
import * as THREE from 'three';
import { AYVON, GARAGE, HALL, BARN, BAY_W, SHED_W, STATIONS } from './config';
import { BASES, inFab, type Base } from './map';
import { bake, box, group, solid, type Model, type Part, stack } from './models';
import { wheel } from './tractorModel';

const cyl = (r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0, r2 = r) => solid(new THREE.CylinderGeometry(r, r2, h, 14).rotateX(rx).rotateZ(rz), c, x, y, z);
const STEEL = 0xaab4bb, DARK = 0x2b3035, RED = 0xc93326, WOOD = 0xb98650;
const at = (m: Part[], x: number, y: number, z: number, ry = 0, rz = 0, s = 1): Part[] => m.map(p => ({ ...p, geo: p.geo.clone().scale(s, s, s).rotateZ(rz).rotateY(ry).translate(x, y, z) }));

/* ---------- Asboblar: devorga osiladigan holatda, z — devordan tashqariga ---------- */
/** Gayka kaliti: bir uchi ochiq, bir uchi halqa */
function spanner(L: number, c = STEEL): Part[] {
  const jaw = new THREE.TorusGeometry(L * 0.1, L * 0.042, 6, 14, Math.PI * 1.45).rotateZ(Math.PI * 0.78);
  return [box(L * 0.085, L * 0.72, 0.022, c), solid(jaw, c, 0, L * 0.45, 0), solid(new THREE.TorusGeometry(L * 0.075, L * 0.036, 6, 14), c, 0, -L * 0.43, 0)];
}
const hammer = (): Part[] => [box(0.05, 0.44, 0.04, WOOD, 0, -0.06, 0), box(0.2, 0.09, 0.08, DARK, 0.01, 0.18, 0)];
const driver = (c: number): Part[] => [cyl(0.028, 0.16, c, 0, 0.12, 0), cyl(0.009, 0.24, STEEL, 0, -0.08, 0)];
const pliers = (): Part[] => [...[-1, 1].map(s => ({ ...box(0.03, 0.26, 0.03, RED), geo: box(0.03, 0.26, 0.03, RED).geo.rotateZ(s * 0.2).translate(s * 0.045, -0.1, 0) })), box(0.07, 0.12, 0.03, STEEL, 0, 0.08, 0)];
const saw = (): Part[] => [box(0.56, 0.1, 0.012, STEEL, 0.1, 0, 0), box(0.14, 0.18, 0.04, WOOD, -0.24, 0, 0)];
/** Balon kaliti: xoch shaklida */
const cross = (): Part[] => [cyl(0.018, 0.62, STEEL, 0, 0, 0, 0, 0.78), cyl(0.018, 0.62, STEEL, 0, 0, 0, 0, -0.78), ...[0.78, 2.35, 3.92, 5.5].map(a => cyl(0.034, 0.07, DARK, -Math.sin(a) * 0.3, Math.cos(a) * 0.3, 0, 0, a))];

/* ---------- Domkratlar ---------- */
/** Aravachali domkrat */
export function trolleyJack(): Part[] {
  const arm = box(0.18, 0.1, 0.95, RED); arm.geo.rotateX(-0.3).translate(0, 0.3, 0.05); const bar = cyl(0.028, 1.25, DARK, 0, 0, 0); bar.geo.rotateX(-0.75).translate(0, 0.72, -1.02);
  return [box(0.1, 0.16, 1.25, RED, -0.2, 0.17, 0), box(0.1, 0.16, 1.25, RED, 0.2, 0.17, 0), box(0.5, 0.1, 0.16, 0x9c241a, 0, 0.18, -0.55), arm, cyl(0.12, 0.06, STEEL, 0, 0.47, 0.46), bar, cyl(0.04, 0.26, 0x15181a, 0, 1.24, -1.5, -0.75),
    ...[-0.27, 0.27].flatMap(x => [cyl(0.1, 0.09, DARK, x, 0.1, 0.5, 0, Math.PI / 2), cyl(0.07, 0.08, DARK, x, 0.07, -0.55, 0, Math.PI / 2)])];
}
/** Uch oyoqli tirgak */
export const jackStand = (): Part[] => { const p: Part[] = [cyl(0.05, 0.42, STEEL, 0, 0.42, 0), box(0.2, 0.05, 0.09, STEEL, 0, 0.64, 0)]; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78, l = box(0.05, 0.52, 0.05, 0xf0b51e); l.geo.rotateZ(0.42).rotateY(-a).translate(Math.cos(a) * 0.11, 0.24, Math.sin(a) * 0.11); p.push(l); } p.push(cyl(0.085, 0.2, 0xf0b51e, 0, 0.42, 0)); return p; };
const barrel = (c: number): Part[] => [cyl(0.32, 0.95, c, 0, 0.48, 0), ...[0.06, 0.34, 0.62, 0.9].map(y => cyl(0.335, 0.035, 0x1f2428, 0, y, 0)), cyl(0.05, 0.05, STEEL, 0.15, 0.98, 0)];

/** Hammasi (0,0) markazda, ochiq tomoni +x */
function inside(): Part[] {
  const { w, h } = GARAGE, X = -w / 2, Z = h / 2, p: Part[] = [];
  // Devorlar: taxta va tunuka
  p.push(box(0.2, 4.7, h, 0xd9cdb4, X, 2.35, 0), box(w, 4.7, 0.2, 0xd2c5aa, 0, 2.35, -Z), box(w, 4.7, 0.2, 0xd2c5aa, 0, 2.35, Z));
  for (let z = -Z + 0.6; z < Z; z += 1.2) p.push(box(0.04, 4.6, 0.06, 0xbcae92, X + 0.12, 2.35, z)); for (let x = X + 0.6; x < -X; x += 1.2) for (const s of [-1, 1]) p.push(box(0.06, 4.6, 0.04, 0xbcae92, x, 2.35, s * (Z - 0.12)));
  p.push(box(0.03, 1.1, h - 0.3, 0x3f7f86, X + 0.12, 0.55, 0)); for (const s of [-1, 1]) p.push(box(w - 0.3, 1.1, 0.03, 0x3f7f86, 0, 0.55, s * (Z - 0.12)));
  // Pol, sariq chiziqlar, moy dog'lari
  p.push(box(w, 0.08, h, 0x9ba0a2, 0, 0.05, 0)); for (const z of [-6.6, -0.6]) p.push(box(w - 2.6, 0.012, 0.12, 0xf0b51e, 0.6, 0.096, z)); p.push(box(0.12, 0.012, 6, 0xf0b51e, X + 1.9, 0.096, -3.6));
  for (const [x, z, r] of [[1, -3.4, 0.8], [2.4, -4.4, 0.4], [-1, 4, 0.5]]) p.push(cyl(r, 0.008, 0x74797b, x, 0.097, z));
  // Old ustunlar, to'sin, lavha
  for (const z of [-Z, -0.3 + 0.3, Z]) p.push(box(0.34, 4.7, 0.34, 0x7a5230, -X, 2.35, z)); p.push(box(0.3, 0.4, h + 0.3, 0x7a5230, -X, 4.72, 0));
  // Kalitlar devori
  p.push(box(0.06, 2, 7.4, 0x5d8f55, X + 0.18, 2.75, 1.4)); for (const y of [1.78, 3.72]) p.push(box(0.09, 0.07, 7.5, 0x3c6338, X + 0.19, y, 1.4));
  const hang = (m: Part[], y: number, z: number, tilt = 0) => p.push(...at(m, X + 0.26, y, z, Math.PI / 2, tilt), cyl(0.012, 0.09, DARK, X + 0.24, y + 0.2, z, 0, Math.PI / 2));
  for (let i = 0; i < 10; i++) hang(spanner(0.94 - i * 0.055), 3.18, 4.75 - i * 0.44); for (let i = 0; i < 8; i++) hang(spanner(0.52 - i * 0.03, 0xc9d2d8), 2.28, 4.8 - i * 0.27);
  hang(hammer(), 2.3, 2.35); hang(hammer(), 2.3, 2); hang(pliers(), 2.3, 1.62); hang(pliers(), 2.3, 1.34); [RED, 0xf0b51e, 0x2b72b8, 0x43a04a, 0xe8811a].forEach((c, i) => hang(driver(c), 2.32, 1 - i * 0.2)); hang(saw(), 2.32, -0.6); hang(cross(), 3.1, -0.3); hang(cross(), 3.1, -1.15); hang(saw(), 2.05, -1.5);
  // Dastgoh, tiskhi, asboblar qutisi
  p.push(box(1, 0.1, 6.6, WOOD, X + 0.7, 1.02, 1.6), box(0.9, 0.06, 6.2, 0x9a6a3c, X + 0.7, 0.35, 1.6)); for (const z of [-1.5, 1.6, 4.7]) for (const x of [0.32, 1.1]) p.push(box(0.1, 1, 0.1, 0x7a5230, X + x, 0.5, z));
  p.push(box(0.26, 0.2, 0.22, 0x2b72b8, X + 0.95, 1.17, 3.9), box(0.12, 0.2, 0.3, 0x2b72b8, X + 1.12, 1.28, 3.9), box(0.1, 0.2, 0.3, STEEL, X + 0.92, 1.28, 3.9), cyl(0.02, 0.36, STEEL, X + 1.26, 1.24, 3.9));
  p.push(box(0.36, 0.26, 0.7, RED, X + 0.62, 1.2, 0.4), box(0.05, 0.05, 0.4, DARK, X + 0.62, 1.4, 0.4), box(0.3, 0.2, 0.3, 0x43a04a, X + 0.5, 1.17, -0.7), cyl(0.07, 0.24, 0xf0b51e, X + 0.5, 1.19, 2.3), cyl(0.07, 0.24, 0x2b72b8, X + 0.5, 1.19, 2.55), cyl(0.09, 0.05, STEEL, X + 0.8, 1.1, 1.5));
  p.push(...at(spanner(0.5), X + 0.85, 1.09, 2.95, 0.6, 0));
  // Tortmali shkaf
  p.push(box(0.75, 1.35, 1.2, RED, X + 0.55, 0.78, 6.1)); for (let i = 0; i < 5; i++) p.push(box(0.03, 0.2, 1.08, 0xdf4a3c, X + 0.94, 0.3 + i * 0.25, 6.1), box(0.05, 0.03, 0.7, STEEL, X + 0.97, 0.36 + i * 0.25, 6.1));
  // Domkratlar va tirgaklar
  p.push(...at(trolleyJack(), 0.5, 0.09, 6.95, 1.5), ...[[2.2, 6.8], [2.8, 6.8], [2.2, 7.35], [2.8, 7.35]].flatMap(([x, z]) => at(jackStand(), x, 0.09, z)));
  // Shinalar, bochkalar, kompressor, motor ko'targich
  p.push(...at(barrel(0x2b72b8), X + 0.7, 0.09, -7.3), ...at(barrel(0xc93326), X + 1.45, 0.09, -7.35), ...at(barrel(0x4a5158), X + 0.65, 0.09, -6.55));
  p.push(cyl(0.36, 1.3, 0x2b72b8, 4.6, 0.62, 7, Math.PI / 2, Math.PI / 2), box(0.5, 0.4, 0.4, DARK, 4.4, 1.15, 7), cyl(0.16, 0.12, STEEL, 4.85, 1.15, 7, Math.PI / 2), cyl(0.1, 0.08, DARK, 4.1, 0.16, 6.7, Math.PI / 2), cyl(0.1, 0.08, DARK, 5.1, 0.16, 6.7, Math.PI / 2));
  const boom = box(0.14, 0.16, 2.4, 0xe8811a); boom.geo.rotateX(-0.28).translate(-3, 2.6, 5); p.push(box(0.16, 2.3, 0.16, 0xe8811a, -3, 1.25, 6.1), box(0.12, 0.12, 2, 0xe8811a, -3.5, 0.2, 5.4), box(0.12, 0.12, 2, 0xe8811a, -2.5, 0.2, 5.4), box(1.1, 0.12, 0.14, 0xe8811a, -3, 0.2, 6.3), boom, cyl(0.014, 0.9, DARK, -3, 2.4, 3.95), box(0.1, 0.14, 0.1, RED, -3, 1.94, 3.95), box(0.6, 0.5, 0.75, 0x6a7279, -3, 1.55, 3.95), cyl(0.12, 0.6, 0x4a5158, -3, 1.9, 3.95, Math.PI / 2));
  // Narvon, o't o'chirgich, shlang
  for (const s of [-1, 1]) p.push(box(0.05, 3.4, 0.07, WOOD, 3 + s * 0.24, 1.75, -Z + 0.32)); for (let i = 0; i < 9; i++) p.push(box(0.5, 0.045, 0.05, WOOD, 3, 0.35 + i * 0.36, -Z + 0.32));
  p.push(cyl(0.1, 0.45, 0xe23d2c, 5.6, 1.4, -Z + 0.25), solid(new THREE.TorusGeometry(0.34, 0.07, 8, 20), 0xe8811a, 0.5, 2.1, -Z + 0.2), solid(new THREE.TorusGeometry(0.24, 0.06, 8, 20), 0xe8811a, 0.5, 2.1, -Z + 0.24));
  return p;
}
const lampMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const merged = (p: Part[]): Model => [{ geo: stack(p.map(q => q.geo)), mat: p[0].mat, name: 'plain' }];
/** Yog'och lavhadagi yozuv */
export function board(text: string, w: number, h: number) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); const c = cv.getContext('2d')!; c.fillStyle = '#7a5230'; c.fillRect(0, 0, 512, cv.height); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${i % 2 ? '40,22,8' : '190,140,90'},${0.08 + (i * 7 % 5) * 0.03})`; c.fillRect(0, (i * 37) % cv.height, 512, 1 + i % 3); } c.strokeStyle = '#3f2712'; c.lineWidth = 9; c.strokeRect(5, 5, 502, cv.height - 10); c.fillStyle = '#fff1d2'; c.textAlign = 'center'; c.font = `700 ${Math.round(cv.height * 0.62)}px Rubik, sans-serif`; c.fillText(text, 256, cv.height * 0.72, 470); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t })); }
function sign() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const c = cv.getContext('2d')!; c.fillStyle = '#1f5a60'; c.fillRect(0, 0, 512, 96); c.strokeStyle = '#ffc42e'; c.lineWidth = 7; c.strokeRect(6, 6, 500, 84);
  c.fillStyle = '#fff6df'; c.font = '700 58px Rubik, sans-serif'; c.textAlign = 'center'; c.fillText('GARAJ', 256, 69); for (const s of [-1, 1]) { c.save(); c.translate(256 + s * 176, 48); c.rotate(s * 0.7); c.strokeStyle = '#ffc42e'; c.lineWidth = 11; c.beginPath(); c.moveTo(0, 24); c.lineTo(0, -12); c.stroke(); c.lineWidth = 9; c.beginPath(); c.arc(0, -22, 12, Math.PI * 0.72, Math.PI * 2.28); c.stroke(); c.restore(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.2).rotateY(Math.PI / 2), new THREE.MeshLambertMaterial({ map: t }));
}
type Wall = (x: number, z: number, w: number, d: number) => void;
const HOME: Base = { x: GARAGE.x, z: GARAGE.z, rot: 0, hall: true, shed: [AYVON.x - GARAGE.x, AYVON.z - GARAGE.z] };
/** Baza ichidagi nuqtani kartaga o'tkazadi */
const spot = (b: Base, x: number, z: number): [number, number] => { const C = Math.cos(b.rot), S = Math.sin(b.rot); return [b.x + x * C + z * S, b.z - x * S + z * C]; };
type Box4 = [number, number, number, number];
const area = (b: Base, x: number, z: number, w: number, h: number): Box4 => { const [cx, cz] = spot(b, x, z), t = Math.abs(Math.sin(b.rot)) > 0.5, W = (t ? h : w) / 2, H = (t ? w : h) / 2; return [cx - W, cz - H, cx + W, cz + H]; };
const GARAGES: Box4[] = [HOME, ...BASES].map(b => area(b, 0, 0, GARAGE.w, GARAGE.h)), ROOFS: Box4[] = [...GARAGES, ...[HOME, ...BASES].flatMap(b => [...(b.hall ? [area(b, 0, 16, HALL.w, HALL.h)] : []), ...(b.shed ? [area(b, ...b.shed, b === HOME ? AYVON.w : SHED_W, AYVON.h)] : [])]), [BARN.x - BARN.w / 2, BARN.z - BARN.h / 2, BARN.x + BARN.w / 2, BARN.z + BARN.h / 2]];
const CANOPY: Box4[] = [];
for (const s of STATIONS) if (!s.small) { const C = Math.cos(s.rot), S = Math.sin(s.rot), x = s.x + 1.2 * S, z = s.z + 1.2 * C, w = Math.abs(C) > 0.5 ? 7.3 : 4.3, h = Math.abs(C) > 0.5 ? 4.3 : 7.3; CANOPY.push([x - w, z - h, x + w, z + h]); } ROOFS.push(...CANOPY);   // zapravka soyaboni
const within = (l: Box4[], x: number, z: number, m: number) => l.find(([a, b, c, d]) => x > a - m && z > b - m && x < c + m && z < d + m);
/** Hamma bazalar: bosh garaj va kartaning narigi tomonidagilari */
export function buildGarages(scene: THREE.Scene, wall: Wall) { for (const b of BASES) buildBase(scene, wall, b, false); return buildBase(scene, wall, HOME, true); }
function buildBase(scene0: THREE.Scene, wall0: Wall, B: Base, main: boolean) {
  const scene = new THREE.Group(), turned = Math.abs(Math.sin(B.rot)) > 0.5; scene.position.set(B.x, 0, B.z); scene.rotation.y = B.rot; scene0.add(scene);
  const wall: Wall = (x, z, w, d) => { const [a, b] = spot(B, x, z); wall0(a, b, turned ? d : w, turned ? w : d); };
  const g = new THREE.Group(), { w, h } = GARAGE; g.add(group(merged(inside())));
  const roof: Part[] = []; for (const s of [-1, 1]) { const r = box(w + 1.6, 0.14, h / 2 + 1, s < 0 ? 0x8f3b2a : 0xa3462f); r.geo.rotateX(s * 0.24).translate(0.3, 5.85, s * (h / 4 + 0.15)); roof.push(r); }
  for (const x of [-w / 2, 0, w / 2]) { roof.push(box(0.2, 0.24, h, 0x7a5230, x, 4.8, 0), box(0.2, 1.7, 0.2, 0x7a5230, x, 5.7, 0)); for (const s of [-1, 1]) { const k = box(0.16, 0.18, h / 2 + 0.3, 0x7a5230); k.geo.rotateX(s * 0.24).translate(x, 5.68, s * (h / 4 + 0.05)); roof.push(k); } } roof.push(...outside(w, h, -1)); g.add(group(merged(roof)));
  g.add(group(merged([gable(h, 1.86, 0.12, 0xd9cdb4, -w / 2, 4.8), gable(h - 0.5, 1.75, 0.08, 0xc9b48c, w / 2 - 0.05, 4.92)])));
  // Uzun lampalar
  const lamps = merged([[-3.6, -3.6], [2.4, -3.6], [-3.6, 3.8], [2.4, 3.8]].map(([x, z]) => box(2.2, 0.07, 0.2, 0xfffbe6, x, 4.55, z)))[0]; g.add(new THREE.Mesh(lamps.geo, lampMat));
  for (const [x, z, y, flat, R] of [[-5.9, 7.25, 0.42, 1, 0.98], [-5.9, 7.25, 1.05, 1, 0.98], [-4.2, 7.3, 0.36, 1, 0.7], [-4.2, 7.3, 0.86, 1, 0.7], [-4.2, 7.3, 1.36, 1, 0.7], [0.4, -7.55, 1.05, 0, 0.98]] as number[][]) { const o = group(wheel(R, R > 0.8 ? 0.62 : 0.48, 18, 1)); o.position.set(x, y, z); if (flat) o.rotation.z = Math.PI / 2; else o.rotation.set(0.16, Math.PI / 2, 0, 'XYZ'); g.add(o); }
  const s = sign(); s.position.set(w / 2 + 0.2, 4.75, 0); g.add(s); scene.add(g);
  const X = 0, Z = 0; wall(X - w / 2, Z, 0.15, h / 2); wall(X, Z - h / 2, w / 2, 0.15); wall(X, Z + h / 2, w / 2, 0.15); wall(X + w / 2, Z, 0.2, 0.2);
  wall(X - w / 2 + 0.7, Z + 2.4, 0.6, 4.4); wall(X - 5, Z + 7, 1.9, 0.9); wall(X - 3, Z + 5, 0.9, 1.4); wall(X + 4.6, Z + 7, 0.8, 0.5); wall(X - 6, Z - 7, 0.9, 0.7); wall(X + 0.4, Z - 7.6, 1, 0.3); wall(X + 0.5, Z + 6.95, 0.9, 0.4); wall(X + 2.5, Z + 7.1, 0.6, 0.5); if (main) wall(X + 4, Z - 7.25, 0.6, 0.4);   // asboblar devor tagida: ikkala joyga ham traktor sig'adi

  if (B.hall) { hall(scene, main); const H = { x: 0, z: 16, w: HALL.w, h: HALL.h }; wall(H.x - H.w / 2, H.z, 0.15, H.h / 2); wall(H.x, H.z + H.h / 2, H.w / 2, 0.15); if (main) for (let i = 0; i < 4; i++) wall(H.x + 0.6, H.z - H.h / 2 + (i + 0.5) * H.h / 4, 2.9, 1.2); else wall(H.x - H.w / 2 + 1.6, H.z, 1.5, H.h / 2 - 0.6); for (const k of [0, 1]) wall(H.x + H.w / 2, H.z + k * H.h / 2, 0.2, 0.2); }
  /* Ayvon: old tomoni ochiq, ichkarisida aravalar qatori */
  if (!B.shed) { bake(scene); return { slot: (): [number, number] => [B.x, B.z] }; }
  const a: Part[] = [], A = { x: B.shed[0], z: B.shed[1], w: main ? AYVON.w : SHED_W, h: AYVON.h }, bay = BAY_W, N = Math.round(A.w / bay); a.push(box(A.w, 0.08, A.h, 0xb9ad95, 0, 0.04, 0));
  for (let i = 0; i <= N; i++) { const x = -A.w / 2 + i * bay; a.push(box(0.3, 5.2, 0.3, 0x7a5230, x, 2.6, A.h / 2 - 0.2), box(0.3, 4.2, 0.3, 0x7a5230, x, 2.1, -A.h / 2 + 0.2)); const k = box(0.18, 0.24, A.h + 0.6, 0x7a5230); k.geo.rotateX(-0.078).translate(x, 4.75, 0); a.push(k); if (i < N) a.push(box(0.1, 0.012, A.h - 6, 0xf4f1e6, x + bay, 0.09, 2.6)); }
  a.push(box(A.w + 0.4, 0.26, 0.26, 0x7a5230, 0, 5.2, A.h / 2 - 0.2), box(A.w, 3.6, 0.1, 0xc19a68, 0, 1.8, -A.h / 2 + 0.05)); for (let x = -A.w / 2 + 0.5; x < A.w / 2; x += 1) a.push(box(0.05, 3.6, 0.06, 0xa07c4e, x, 1.8, -A.h / 2 + 0.12));
  const top = box(A.w + 1.4, 0.12, A.h + 1.4, 0x3c86ae); top.geo.rotateX(-0.078).translate(0, 4.95, 0); a.push(top);
  const y = group(merged(a)); y.position.set(A.x, 0, A.z); scene.add(y);
  wall(A.x, A.z - A.h / 2, A.w / 2, 0.15); for (let i = 0; i <= N; i++) wall(A.x - A.w / 2 + i * bay, A.z + A.h / 2 - 0.2, 0.16, 0.16);   // ichi bo'sh: traktor istalgan bo'lmaga kirib to'xtaydi, vosita turgan joyni showParked to'sadi
  bake(scene); return { slot: (i: number): [number, number] => spot(B, A.x - A.w / 2 + bay * (i + 0.5), A.z - A.h / 2) };
}
/** Bino tashqarisi: beton poydevor, orqa va yon derazalar, tarnov va suv quvuri. s — ochiq yon tomoni (z) */
function outside(w: number, h: number, s: 1 | -1): Part[] {
  const X = w / 2, Z = h / 2, p: Part[] = [box(0.16, 0.55, h + 0.16, 0x85827b, -X - 0.12, 0.27, 0), box(w + 0.2, 0.55, 0.16, 0x85827b, 0, 0.27, s * (Z + 0.12))], FR = 0xe9e4d6, GL = 0x33495a;
  const win = (x: number, z: number, side: boolean) => { const b = (a: number, y: number, t: number, c: number, o: number, u = 0, v = 0) => p.push(side ? box(a, y, t, c, x + u, 3.05 + v, z + s * o) : box(t, y, a, c, x - o, 3.05 + v, z + u)); b(2.1, 1.16, 0.08, FR, 0.04); b(1.86, 0.92, 0.08, GL, 0.07); for (const u of [-0.31, 0.31]) b(0.06, 0.92, 0.05, FR, 0.11, u); b(2.3, 0.08, 0.24, 0xcfc9ba, 0.12, 0, -0.62); };
  for (const z of [-Z * 0.6, 0, Z * 0.6]) win(-X - 0.1, z, false); for (const x of [-X * 0.5, X * 0.45]) win(x, s * (Z + 0.1), true);
  const e = s * (Z + 0.64); p.push(box(w + 1.7, 0.13, 0.16, FR, 0.3, 4.74, e)); for (const x of [-X - 0.16, X - 0.1]) { p.push(cyl(0.055, 4.2, FR, x, 2.45, s * (Z + 0.2))); const k = cyl(0.055, 0.6, FR, 0, 0, 0); k.geo.rotateX(s * 0.95).translate(x, 4.62, s * (Z + 0.42)); p.push(k); const q = cyl(0.055, 0.34, FR, 0, 0, 0); q.geo.rotateX(-s * 0.9).translate(x, 0.27, s * (Z + 0.31)); p.push(q); } return p;
}
/** Traktorlar zali: garajga yopishgan, to'rtta joyi bor */
function hall(scene: THREE.Object3D, main: boolean) {
  const { w, h } = HALL, X = w / 2, Z = h / 2, p: Part[] = [box(w, 0.08, h, 0x9ba0a2, 0, 0.05, 0), box(0.2, 4.7, h, 0xd9cdb4, -X, 2.35, 0), box(w, 4.7, 0.2, 0xd2c5aa, 0, 2.35, Z), box(0.03, 1.1, h - 0.3, 0x3f7f86, -X + 0.12, 0.55, 0), box(w - 0.3, 1.1, 0.03, 0x3f7f86, 0, 0.55, Z - 0.12)];
  for (let i = 0; i <= 4; i++) p.push(box(w - 1.6, 0.012, 0.12, 0xf0b51e, 0.6, 0.096, -Z + i * h / 4)); for (const z of [0, Z]) p.push(box(0.34, 4.7, 0.34, 0x7a5230, X, 2.35, z)); p.push(box(0.3, 0.4, h + 0.3, 0x7a5230, X, 4.72, 0));
  for (const s of [-1, 1]) { const r = box(w + 1.6, 0.14, h / 2 + 1, s < 0 ? 0x8f3b2a : 0xa3462f); r.geo.rotateX(s * 0.24).translate(0.3, 5.85, s * (h / 4 + 0.15)); p.push(r); } for (const x of [-X, 0, X]) p.push(box(0.2, 0.24, h, 0x7a5230, x, 4.8, 0), box(0.2, 1.7, 0.2, 0x7a5230, x, 5.7, 0));
  p.push(gable(h, 1.86, 0.12, 0xd9cdb4, -X, 4.8), gable(h - 0.5, 1.75, 0.08, 0xc9b48c, X - 0.05, 4.92), ...outside(w, h, 1));
  if (!main) { // boshqa bazalarda omborcha: qoplar, yashiklar, moy bochkalari
    for (let k = 0; k < 4; k++) { const z = -5.6 + k * 2.3; p.push(box(1.7, 0.14, 1.7, 0x8a5c33, -X + 1.5, 0.16, z)); for (let y = 0; y < 3; y++) for (let q = 0; q < 2; q++) p.push(box(1.5, 0.3, 0.72, y % 2 ? 0xcbb185 : 0xbfa372, -X + 1.5 + (y % 2) * 0.06, 0.4 + y * 0.31, z - 0.38 + q * 0.76)); }
    for (let k = 0; k < 5; k++) p.push(...at(barrel([0x2b72b8, 0xc93326, 0x4a5158, 0x43a04a, 0xf0b51e][k]), -X + 0.8 + (k % 2) * 0.75, 0.09, 4.2 + Math.floor(k / 2) * 0.8)); p.push(...at(trolleyJack(), 3.6, 0.09, 6.4, 0.4));
  }
  const g = new THREE.Group(); g.position.set(0, 0, 16); g.add(group(merged(p))); const lamps = merged([-6, -2, 2, 6].map(z => box(2.4, 0.07, 0.2, 0xfffbe6, 1, 4.55, z)))[0]; g.add(new THREE.Mesh(lamps.geo, lampMat)); const s = board(main ? 'TRAKTORLAR' : 'OMBOR', 6.4, 1.1); s.rotation.y = Math.PI / 2; s.position.set(X + 0.2, 4.75, 0); g.add(s); scene.add(g);
}
/** Tom ostida kamera pastga tushadi */
export const roofed = (x: number, z: number, m = 0) => !!within(ROOFS, x, z, m) || inFab(x, z, m);
/** Zapravka soyaboni: kamera uning ustida qolib, traktorni to'sib qo'ymasin */
export const canopy = (x: number, z: number, m = 0) => !!within(CANOPY, x, z, m);
export const inGarage = (x: number, z: number) => !!within(GARAGES, x, z, 0);
/** Traktor turgan garajning chegaralari: kamera devordan chiqib ketmasligi uchun */
export const garageBox = (x: number, z: number) => within(GARAGES, x, z, 0);
