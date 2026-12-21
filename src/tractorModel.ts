// O'zimizning zamonaviy traktorimiz: to'liq kod bilan yasalgan. Orqa o'q z = 0 da, old tomoni +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { solid, type Model, type Part } from './models';

const PAINT = 0xffffff, PAINT2 = 0xb2b9ba, DARK = 0x24282c, STEEL = 0x596069, LIGHT = 0xeceee8, RIM = 0xf3eee0, AMBER = 0xff9a1f;
export const paint = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x9aa7ad, shininess: 70, color: 0x0f9aa0 });
const trim = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x777777, shininess: 50 });
const dull = new THREE.MeshLambertMaterial({ vertexColors: true });
const lamp = new THREE.MeshBasicMaterial({ vertexColors: true });
export const glass = new THREE.MeshPhongMaterial({ color: 0x4f7f92, specular: 0xffffff, shininess: 140, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });

const box = (w: number, h: number, d: number, c: number, x = 0, y = 0, z = 0) => solid(new THREE.BoxGeometry(w, h, d), c, x, y, z);
/** Yon ko'rinish chizig'ini [z, y] eni bo'yicha cho'zadi, qirralari yumaloqlanadi */
function side(pts: [number, number][], width: number, c: number, bevel = 0.05, x = 0): Part {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 6 });
  return solid(g.translate(0, 0, -(width - bevel * 2) / 2).rotateY(-Math.PI / 2), c, x);
}
const rod = (r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0) => solid(new THREE.CylinderGeometry(r, r, h, 12).rotateX(rx).rotateZ(rz), c, x, y, z);
const one = (p: Part[], mat: THREE.Material): Part => ({ geo: mergeGeometries(p.map(q => q.geo)), mat, name: 'traktor' });
const lathe = (pts: [number, number][], c: number, seg = 32) => solid(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg).rotateZ(Math.PI / 2), c);

/** G'ildirak: markazi (0,0,0), o'qi x bo'ylab, tashqi tomoni out (+1 yoki −1) */
export function wheel(R: number, W: number, lugs: number, out: number): Model {
  const h = W / 2, tyre: Part[] = [lathe([[R * 0.6, -h * 0.82], [R * 0.72, -h], [R * 0.9, -h * 0.98], [R * 0.96, -h * 0.8], [R * 0.965, 0], [R * 0.96, h * 0.8], [R * 0.9, h * 0.98], [R * 0.72, h], [R * 0.6, h * 0.82]], 0x1d2023, 40)];
  for (let i = 0; i < lugs; i++) for (const s of [-1, 1]) {
    const g = new THREE.BoxGeometry(W * 0.56, R * 0.075, R * 0.085).rotateY(s * 0.62).translate(s * W * 0.235, R * 0.975, 0).rotateX((i + (s > 0 ? 0.5 : 0)) / lugs * Math.PI * 2);
    tyre.push(solid(g, 0x2a2e32));
  }
  const o = out, rim: Part[] = [lathe([[R * 0.61, -h * 0.8], [R * 0.57, -h * 0.5], [R * 0.57, h * 0.5], [R * 0.61, h * 0.8]], RIM), lathe([[0.001, 0.12], [R * 0.2, 0.12], [R * 0.24, 0.05], [R * 0.44, -0.03], [R * 0.57, 0.1]].map(([r, y]) => [r, -y * o * 1.4] as [number, number]), RIM, 28)];
  for (const p of rim) (p.geo.attributes.normal.array as Float32Array).forEach((_, i, a) => { if (i % 3 === 0 && Math.sign(a[i]) !== o && Math.abs(a[i]) > 0.5) { a[i] *= -1; a[i + 1] *= -1; a[i + 2] *= -1; } });
  rim.push(rod(R * 0.13, 0.16, STEEL, o * 0.2, 0, 0, 0, Math.PI / 2));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; rim.push(rod(R * 0.024, 0.05, STEEL, o * 0.17, Math.cos(a) * R * 0.17, Math.sin(a) * R * 0.17, 0, Math.PI / 2)); }
  const rimMat = RIMMAT; return [one(tyre, dull), one(rim, rimMat)];
}
const RIMMAT = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x777777, shininess: 40, side: THREE.DoubleSide });

export const WHEELS = { rear: { R: 0.98, W: 0.62, x: 1.0, z: 0, lugs: 20 }, front: { R: 0.7, W: 0.48, x: 0.95, z: 2.78, lugs: 17 } };

export function tractorBody(): Model {
  const P: Part[] = [], W: Part[] = [], D: Part[] = [], L: Part[] = [], G: THREE.BufferGeometry[] = [];
  // Rama, uzatma qutisi, old o'q
  D.push(side([[-0.75, 0.62], [-0.75, 1.25], [0.9, 1.3], [3.3, 1.12], [3.42, 0.75], [2.2, 0.62]], 0.62, DARK, 0.04));
  D.push(rod(0.17, 1.6, STEEL, 0, 0.98, 0, 0, Math.PI / 2), box(1.5, 0.2, 0.26, STEEL, 0, 0.7, 2.78), rod(0.11, 1.7, DARK, 0, 0.7, 2.78, 0, Math.PI / 2));
  for (const s of [-1, 1]) {
    D.push(side([[0.95, 0.62], [0.95, 1.18], [1.95, 1.18], [2.02, 0.7], [1.85, 0.58]], 0.3, s > 0 ? DARK : 0x33393f, 0.05, s * 0.5));   // bak va akkumulyator
    for (let i = 0; i < 3; i++) D.push(box(0.36, 0.045, 0.36, STEEL, s * 0.86, 0.5 + i * 0.29, 0.98 - i * 0.03));                      // zinapoya
    D.push(box(0.04, 0.75, 0.05, DARK, s * 1.03, 0.8, 1.14));
  }
  // Kapot: oldga qarab qiyalagan, burni yumaloq
  P.push(side([[1.12, 1.28], [1.12, 2.0], [1.6, 2.02], [2.5, 1.94], [3.15, 1.78], [3.42, 1.62], [3.52, 1.36], [3.46, 1.06], [2.95, 1.02], [2.2, 1.2]], 0.92, PAINT, 0.13));
  P.push(side([[1.3, 2.0], [1.7, 2.055], [2.7, 1.96], [3.05, 1.83], [2.6, 1.86], [1.7, 1.95]], 0.36, PAINT2, 0.03));
  for (const s of [-1, 1]) {
    D.push(side([[1.55, 1.36], [1.62, 1.72], [2.55, 1.66], [2.86, 1.3], [2.3, 1.3]], 0.03, 0x1a1d20, 0.005, s * 0.462));                // yon panjara
    for (let i = 0; i < 6; i++) D.push(box(0.02, 0.24, 0.035, STEEL, s * 0.482, 1.51, 1.76 + i * 0.13));
    W.push(side([[2.62, 1.66], [2.98, 1.6], [3.3, 1.28], [3.16, 1.25], [2.86, 1.52]], 0.03, LIGHT, 0.006, s * 0.463));                 // bezak chizig'i
    L.push(side([[3.28, 1.58], [3.44, 1.5], [3.5, 1.36], [3.42, 1.38], [3.3, 1.48]], 0.12, 0xfdfbe8, 0.02, s * 0.385));                 // faralar
    L.push(box(0.16, 0.06, 0.03, 0xfff3c4, s * 0.24, 1.2, 3.5));
  }
  D.push(box(0.56, 0.4, 0.05, 0x16181a, 0, 1.38, 3.505)); for (let i = 0; i < 5; i++) D.push(box(0.54, 0.018, 0.03, STEEL, 0, 1.24 + i * 0.07, 3.535));
  // Old yuk va tirgak
  D.push(side([[3.4, 0.62], [3.4, 1.0], [3.86, 1.0], [3.95, 0.9], [3.95, 0.66], [3.85, 0.58]], 1.0, 0x343a40, 0.06), box(0.5, 0.1, 0.02, LIGHT, 0, 0.82, 3.955));
  // Kabina: pol, ustunlar, oynalar, tom
  D.push(side([[-0.55, 1.22], [-0.55, 1.42], [1.12, 1.42], [1.16, 1.25]], 1.5, DARK, 0.04));
  const A = { fz: 1.12, fzt: 0.84, bz: -0.55, bzt: -0.62, y0: 1.42, y1: 2.86, x0: 0.76, x1: 0.68 };
  const post = (x0: number, z0: number, x1: number, z1: number, t = 0.075) => { const a = new THREE.Vector3(x0, A.y0, z0), b = new THREE.Vector3(x1, A.y1, z1), d = b.clone().sub(a), g = new THREE.BoxGeometry(t, d.length(), t).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); D.push(solid(g, 0x181b1e, (x0 + x1) / 2, (A.y0 + A.y1) / 2, (z0 + z1) / 2)); };
  for (const s of [-1, 1]) { post(s * A.x0, A.fz, s * A.x1, A.fzt); post(s * A.x0, A.bz, s * A.x1, A.bzt, 0.1); post(s * A.x0, 0.12, s * A.x1, 0.06, 0.05); }
  const quad = (...v: number[][]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([v[0], v[1], v[2], v[0], v[2], v[3]].flat(), 3)); g.computeVertexNormals(); G.push(g); };
  quad([-A.x0, A.y0, A.fz], [A.x0, A.y0, A.fz], [A.x1, A.y1, A.fzt], [-A.x1, A.y1, A.fzt]); quad([A.x0, 1.9, A.bz], [-A.x0, 1.9, A.bz], [-A.x1, A.y1, A.bzt], [A.x1, A.y1, A.bzt]);
  for (const s of [-1, 1]) quad([s * A.x0, A.y0, A.fz], [s * A.x0, A.y0, A.bz], [s * A.x1, A.y1, A.bzt], [s * A.x1, A.y1, A.fzt]);
  P.push(side([[-0.55, 1.42], [-0.58, 1.9], [-0.5, 1.9], [-0.45, 1.42]], 1.5, PAINT2, 0.02));
  W.push(side([[-0.82, 2.86], [-0.84, 2.98], [-0.7, 3.09], [0.7, 3.1], [1.02, 3.0], [1.08, 2.9], [0.98, 2.85]], 1.62, LIGHT, 0.08));
  P.push(side([[-0.5, 3.09], [-0.4, 3.15], [0.4, 3.15], [0.52, 3.09]], 0.9, PAINT, 0.03));
  for (const s of [-1, 1]) for (const x of [0.32, 0.6]) { L.push(box(0.17, 0.075, 0.03, 0xfdfbe8, s * x, 2.94, 1.075)); L.push(box(0.17, 0.075, 0.03, 0xfdfbe8, s * x, 2.94, -0.845)); }
  L.push(rod(0.07, 0.14, AMBER, -0.6, 3.17, -0.45)); D.push(rod(0.08, 0.04, DARK, -0.6, 3.1, -0.45));
  // Orqa qanotlar g'ildirakni yopib turadi
  for (const s of [-1, 1]) {
    const arc = (r: number, a: number, b: number, n = 10): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [Math.cos(t) * r, 0.98 + Math.sin(t) * r]; });
    P.push(side([...arc(1.16, 0.32, 2.62), ...arc(1.07, 2.62, 0.32)], 0.6, PAINT, 0.03, s * 1.02)); D.push(side([...arc(1.18, 0.34, 2.6), ...arc(1.1, 2.6, 0.34)], 0.05, DARK, 0.01, s * 1.34));
    P.push(side([[-0.5, 1.4], [-0.75, 1.75], [-0.4, 2.06], [0.25, 2.06], [0.75, 1.7], [0.95, 1.4]], 0.1, PAINT2, 0.03, s * 0.75));
    L.push(box(0.16, 0.1, 0.04, 0xe8301f, s * 1.1, 1.62, -1.02), box(0.1, 0.1, 0.04, AMBER, s * 1.26, 1.62, -1.0));
    // Old qanotlar, ko'zgular
    const f = (r: number, a: number, b: number): [number, number][] => Array.from({ length: 9 }, (_, i) => { const t = a + (b - a) * i / 8; return [2.78 + Math.cos(t) * r, 0.7 + Math.sin(t) * r]; });
    P.push(side([...f(0.82, 0.75, 2.75), ...f(0.77, 2.75, 0.75)], 0.44, PAINT, 0.015, s * 0.97)); D.push(box(0.35, 0.05, 0.05, DARK, s * 0.62, 1.1, 2.78));
    D.push(rod(0.018, 0.5, DARK, s * 0.98, 2.62, 1.0, 0, Math.PI / 2), box(0.05, 0.42, 0.24, DARK, s * 1.22, 2.42, 1.0)); L.push(box(0.2, 0.36, 0.01, 0xa9d3e6, s * 1.19, 2.42, 0.985));
  }
  // Tutun quvuri kabina ustuni yonida
  D.push(rod(0.055, 1.2, 0x3a4047, -0.86, 2.05, 1.16), rod(0.04, 0.42, STEEL, -0.86, 2.8, 1.16), rod(0.045, 0.14, 0x16181a, -0.86, 3.04, 1.13, 0.5));
  // Kabina ichi: o'rindiq, old panel, o'ng qo'l tirgagi, richaglar
  D.push(side([[-0.36, 1.68], [-0.4, 1.82], [0.18, 1.84], [0.22, 1.7]], 0.52, 0x30363c, 0.05), side([[-0.3, 1.8], [-0.42, 2.26], [-0.32, 2.28], [-0.2, 1.84]], 0.46, 0x30363c, 0.05), box(0.24, 0.34, 0.3, DARK, 0, 1.56, -0.08));
  D.push(side([[0.72, 1.42], [0.7, 1.86], [0.8, 1.98], [1.02, 1.9], [1.06, 1.42]], 0.62, 0x2a2f34, 0.05), rod(0.035, 0.42, 0x15181a, 0, 1.94, 0.66, 0.85));
  D.push(side([[-0.4, 1.95], [-0.4, 2.02], [0.34, 2.05], [0.4, 1.99], [0.3, 1.94]], 0.2, 0x3a4147, 0.03, -0.42), box(0.16, 0.5, 0.4, 0x2a2f34, -0.46, 1.68, -0.1));
  D.push(rod(0.014, 0.16, STEEL, -0.42, 2.11, 0.2, 0.2), rod(0.026, 0.07, 0xe23d2c, -0.42, 2.2, 0.22, 0.2), rod(0.012, 0.1, STEEL, -0.36, 2.08, 0.05), rod(0.02, 0.05, 0xffc42e, -0.36, 2.14, 0.05), rod(0.012, 0.1, STEEL, -0.48, 2.08, 0.05), rod(0.02, 0.05, 0x43b04a, -0.48, 2.14, 0.05));
  D.push(box(0.34, 0.22, 0.03, 0x15181a, -0.42, 2.34, 0.5), rod(0.012, 0.32, 0x15181a, -0.42, 2.17, 0.5)); // ekran ramkasi
  D.push(box(1.36, 0.05, 1.42, 0x3a4046, 0, 2.83, 0.12));
  // Orqa osma
  D.push(box(0.5, 0.1, 0.35, STEEL, 0, 0.72, -0.98), rod(0.05, 0.3, STEEL, 0, 0.78, -1.12)); for (const s of [-1, 1]) D.push(solid(new THREE.BoxGeometry(0.07, 0.07, 0.75).rotateX(0.12), 0x343a40, s * 0.36, 0.78, -0.95), rod(0.035, 0.6, STEEL, s * 0.36, 1.08, -0.86));
  const gl = mergeGeometries(G);
  return [one(P, paint), one(W, trim), one(D, dull), one(L, lamp), { geo: gl, mat: glass, name: 'oyna' }];
}

/** Rul alohida: buralganda aylanadi */
export function steeringWheel(): Model {
  const p = [solid(new THREE.TorusGeometry(0.23, 0.02, 8, 32), 0x191c1f), solid(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14).rotateX(Math.PI / 2), 0x2a2f34)];
  for (const a of [0, 2.1, 4.2]) p.push(solid(new THREE.BoxGeometry(0.034, 0.22, 0.014).translate(0, 0.115, 0).rotateZ(a + Math.PI), 0x2a2f34));
  p.push(solid(new THREE.SphereGeometry(0.024, 10, 8), 0x0d0f10, -0.18, 0.145, -0.035)); return [one(p, dull)];
}
/** Haydovchi: kabina ichidan qaralganda yashiriladi */
export function driver(): Model {
  const p = [box(0.42, 0.52, 0.26, 0xf28a2e, 0, 2.08, -0.12), solid(new THREE.IcosahedronGeometry(0.15, 2), 0xe8b48a, 0, 2.5, -0.08), solid(new THREE.CylinderGeometry(0.155, 0.165, 0.1, 14), 0xf4f1e6, 0, 2.6, -0.09), solid(new THREE.CylinderGeometry(0.25, 0.25, 0.02, 16), 0xf4f1e6, 0, 2.56, -0.07)];
  for (const s of [-1, 1]) p.push(solid(new THREE.BoxGeometry(0.1, 0.1, 0.52).rotateX(0.18), 0xf28a2e, s * 0.24, 2.12, 0.28), box(0.15, 0.14, 0.52, 0x34506e, s * 0.12, 1.86, 0.2));
  return [one(p, dull)];
}
