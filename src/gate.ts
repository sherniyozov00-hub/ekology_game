// Ferma darvozasi: katta yo'ldan hovliga kiraverishdagi yog'och arka, ustida o'yinchi qo'ygan xo'jalik nomi yoziladi.
import * as THREE from 'three';
import { STORAGE } from './config';
import { box, group, joined, solid, type Model } from './models';
const X = STORAGE.x, Z = -9.6, HALF = 6.6, WOOD = 0x7a5230, DARK = 0x5d3d22, STONE = 0x9a948a;
export class Gate {
  private cv = document.createElement('canvas'); private map: THREE.CanvasTexture; private last = '';
  constructor(scene: THREE.Scene, wall: (x: number, z: number, w: number, d: number) => unknown) {
    this.cv.width = 1024; this.cv.height = 224; this.map = new THREE.CanvasTexture(this.cv); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 8;
    const p: Model = []; for (const s of [-1, 1]) {
      const x = s * HALF; p.push(box(1.05, 0.9, 1.05, STONE, x, 0.45, 0), box(1.2, 0.14, 1.2, 0xb5afa4, x, 0.95, 0), box(0.44, 5.1, 0.44, WOOD, x, 3.4, 0), box(0.62, 0.16, 0.62, DARK, x, 5.98, 0)); wall(X + x, Z, 0.55, 0.55);
      const brace = box(0.2, 2, 0.2, DARK); brace.geo.rotateZ(s * 0.78).translate(x - s * 0.78, 5.0, 0); p.push(brace);
      // Ustun yonida kungaboqar gullari
      for (const [u, h, r] of [[0.8, 1.7, 0.2], [1.05, 1.35, 0.17], [-0.72, 1.45, 0.18]]) { p.push(solid(new THREE.CylinderGeometry(0.025, 0.03, h, 6), 0x4c7a2c, x + s * u, h / 2, 0.5)); for (let i = 0; i < 10; i++) { const g = new THREE.BoxGeometry(r * 0.42, r * 0.9, 0.02).translate(0, r * 1.05, 0).rotateZ(i * 0.628); p.push(solid(g, 0xf5b81e, x + s * u, h, 0.54)); } p.push(solid(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.05, 14).rotateX(Math.PI / 2), 0x5a3a1c, x + s * u, h, 0.55)); for (const q of [0.45, 0.7]) p.push(solid(new THREE.SphereGeometry(0.16, 6, 4).scale(1.3, 0.25, 0.7), 0x5b8a34, x + s * u + 0.12, h * q, 0.5)); }
    }
    p.push(box(HALF * 2 + 1.6, 0.34, 0.36, WOOD, 0, 5.75, 0), box(HALF * 2 + 1.1, 0.22, 0.26, DARK, 0, 4.05, 0)); for (const s of [-1, 1]) { const r = box(HALF + 1.5, 0.12, 1.3, 0xa3462f); r.geo.rotateZ(-s * 0.13).translate(s * (HALF / 2 + 0.35), 6.42, 0); p.push(r); } p.push(box(0.4, 0.2, 1.4, 0x7c3021, 0, 6.88, 0), box(9.4, 1.72, 0.16, DARK, 0, 4.9, 0));
    const g = group(joined(p)); g.position.set(X, 0, Z); const mat = new THREE.MeshLambertMaterial({ map: this.map }); for (const s of [0, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(9.1, 1.99 * 0.8), mat); o.position.set(0, 4.9, s ? -0.09 : 0.09); o.rotation.y = s * Math.PI; g.add(o); } scene.add(g);
  }
  write(name: string) {
    if (name === this.last) return; this.last = name; const c = this.cv.getContext('2d')!, W = 1024, H = 224; c.fillStyle = '#1f5a38'; c.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${i % 2 ? '0,20,8' : '120,190,130'},.05)`; c.fillRect(0, (i * 37) % H, W, 1 + i % 3); } c.strokeStyle = '#ffd34a'; c.lineWidth = 8; c.strokeRect(12, 12, W - 24, H - 24); c.lineWidth = 2; c.strokeRect(24, 24, W - 48, H - 48);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff8e4'; let size = 108; c.font = `700 ${size}px Rubik, sans-serif`; const w = c.measureText(name).width; if (w > W - 300) { size *= (W - 300) / w; c.font = `700 ${size}px Rubik, sans-serif`; } c.fillText(name, W / 2, 92); c.fillStyle = '#ffd34a'; c.font = '700 44px Rubik, sans-serif'; c.fillText("fermer xo'jaligi", W / 2, 172);
    // Ikki chetida niholcha
    for (const s of [-1, 1]) { const x = W / 2 + s * 424, y = 158; c.strokeStyle = '#8fd15a'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 4, y - 34, x, y - 62); c.stroke(); c.fillStyle = '#a5e06c'; for (const [q, h, l] of [[-1, 58, 40], [1, 46, 44]]) { c.beginPath(); c.moveTo(x, y - h); c.quadraticCurveTo(x + q * l * 0.2, y - h - 34, x + q * l, y - h - 26); c.quadraticCurveTo(x + q * l * 0.8, y - h + 6, x, y - h); c.fill(); } }
    this.map.needsUpdate = true;
  }
}
