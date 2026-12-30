// Har kadrda sahnadagi 1700 ta qismning joyi qayta hisoblanardi, holbuki ularning ko'pi qimirlamaydi yoki ko'rinmaydi. Bu yerda faqat o'zgargani hisoblanadi: telefon protsessori bo'shaydi.
import * as THREE from 'three';

type Node = THREE.Object3D & { _was?: Float64Array; _home?: THREE.Object3D | null };
const own = THREE.Object3D.prototype.updateMatrixWorld;
/** Oxirgi hisobdan beri joyi, burilishi yoki o'lchami o'zgardimi */
function moved(o: Node): boolean {
  const p = o.position, q = o.quaternion, s = o.scale, w = o._was;
  if (w && o._home === o.parent && w[0] === p.x && w[1] === p.y && w[2] === p.z && w[3] === q.x && w[4] === q.y && w[5] === q.z && w[6] === q.w && w[7] === s.x && w[8] === s.y && w[9] === s.z) return false;
  const a = w ?? (o._was = new Float64Array(10)); a[0] = p.x; a[1] = p.y; a[2] = p.z; a[3] = q.x; a[4] = q.y; a[5] = q.z; a[6] = q.w; a[7] = s.x; a[8] = s.y; a[9] = s.z; o._home = o.parent; return true;
}
function walk(o: Node, force: boolean): void {
  if (!o.visible) { o._home = undefined; return; }   // yashirin: qaytadan ko'ringanda o'zi va bolalari albatta hisoblanadi
  if (o.updateMatrixWorld !== own) { o.updateMatrixWorld(force); return; }   // kamera va shunga o'xshashlarning o'z hisobi bor
  if (o.matrixAutoUpdate) { if (moved(o)) o.updateMatrix(); } else if (o._home !== o.parent) { o._home = o.parent; o.matrixWorldNeedsUpdate = true; }
  if (o.matrixWorldNeedsUpdate || force) { if (o.matrixWorldAutoUpdate) { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); } o.matrixWorldNeedsUpdate = false; force = true; }
  const c = o.children as Node[]; for (let i = 0; i < c.length; i++) walk(c[i], force);
}
/** Sahnaning umumiy hisobini tejamkoriga almashtiradi */
export function settle(scene: THREE.Scene): void { scene.updateMatrixWorld = (force = false) => { scene.matrixWorldNeedsUpdate = false; const c = scene.children as Node[]; for (let i = 0; i < c.length; i++) walk(c[i], force); }; }
