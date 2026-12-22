// O'yin ochilganda yuz minglab uchburchak suriladi va buriladi. three buni har nuqta uchun bir necha funksiya bilan qiladi,
// bu yerda o'sha hisob to'g'ridan-to'g'ri massivda bajariladi. Natija bir xil, telefonda ochilish tezlashadi.
import * as THREE from 'three';
const B = THREE.BufferAttribute.prototype, plain = (a: THREE.BufferAttribute) => a.itemSize === 3 && !a.normalized && a.array instanceof Float32Array;
const m4 = B.applyMatrix4, nm = B.applyNormalMatrix, box = THREE.Box3.prototype.setFromBufferAttribute;
B.applyMatrix4 = function (this: THREE.BufferAttribute, m: THREE.Matrix4) {
  if (!plain(this)) return m4.call(this, m) as never;
  const p = this.array as Float32Array, e = m.elements, flat = e[3] === 0 && e[7] === 0 && e[11] === 0 && e[15] === 1;
  for (let i = 0; i + 2 < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], w = flat ? 1 : 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]); p[i] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; p[i + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; p[i + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w; }
  return this as never;
};
B.applyNormalMatrix = function (this: THREE.BufferAttribute, m: THREE.Matrix3) {
  if (!plain(this)) return nm.call(this, m) as never;
  const p = this.array as Float32Array, e = m.elements;
  for (let i = 0; i + 2 < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], a = e[0] * x + e[3] * y + e[6] * z, b = e[1] * x + e[4] * y + e[7] * z, c = e[2] * x + e[5] * y + e[8] * z, k = 1 / (Math.sqrt(a * a + b * b + c * c) || 1); p[i] = a * k; p[i + 1] = b * k; p[i + 2] = c * k; }
  return this as never;
};
THREE.Box3.prototype.setFromBufferAttribute = function (this: THREE.Box3, a: THREE.BufferAttribute) {
  if (!(a as { isBufferAttribute?: boolean }).isBufferAttribute || !plain(a)) return box.call(this, a);
  const p = a.array as Float32Array; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i + 2 < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  this.min.set(x0, y0, z0); this.max.set(x1, y1, z1); return this;
};
