import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { settle } from '../src/settle';

/** Tejamkor hisob three.js'ning o'zi bergan natija bilan har doim bir xil bo'lishi kerak */
describe('joylashuv hisobi', () => {
  it("tasodifiy harakat, yashirish va ko'chirishlarda ham aniq", () => {
    let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, scene = new THREE.Scene(), all: THREE.Object3D[] = []; settle(scene);
    for (let i = 0; i < 120; i++) { const o = new THREE.Object3D(); (i < 12 || r() < 0.3 ? scene : all[Math.floor(r() * all.length)]).add(o); o.position.set(r() * 9, r() * 9, r() * 9); if (r() < 0.12) { o.updateMatrix(); o.matrixAutoUpdate = false; } all.push(o); }
    const cam = new THREE.PerspectiveCamera(); all[3].add(cam); const m = new THREE.Matrix4();
    /** Ko'rinib turgan qismning haqiqiy joyi: tepadan pastga ko'paytirib chiqiladi */
    const real = (o: THREE.Object3D): THREE.Matrix4 => { const l = o.matrixAutoUpdate ? new THREE.Matrix4().compose(o.position, o.quaternion, o.scale) : o.matrix.clone(); return o.parent && o.parent !== scene ? real(o.parent).multiply(l) : l; }, shown = (o: THREE.Object3D): boolean => o.visible && (!o.parent || shown(o.parent)), under = (o: THREE.Object3D, p: THREE.Object3D): boolean => !!o.parent && (o.parent === p || under(o.parent, p));
    for (let t = 0; t < 400; t++) {
      for (let k = 0; k < 5; k++) { const o = all[Math.floor(r() * all.length)], q = r(); if (q < 0.45) o.position.x += r(); else if (q < 0.6) o.rotation.y += r(); else if (q < 0.7) o.scale.setScalar(0.5 + r()); else if (q < 0.9) o.visible = !o.visible; else if (q < 0.95) o.getWorldPosition(new THREE.Vector3()); else { const p = all[Math.floor(r() * all.length)]; if (p !== o && !under(p, o)) p.add(o); } }
      scene.updateMatrixWorld(); for (const o of [...all, cam]) if (shown(o)) { const a = o.matrixWorld.elements, b = m.copy(real(o)).elements; for (let i = 0; i < 16; i++) expect(Math.abs(a[i] - b[i])).toBeLessThan(1e-6 * (1 + Math.abs(b[i])) * 50); }
    }
  });
});
