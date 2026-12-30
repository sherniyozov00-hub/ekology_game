// @ts-nocheck — kalit fayli faqat o`z kompyuterda bor, githubda bu test o`tkazib yuboriladi
import { expect, it, vi } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { redeem } from '../src/promo';
const F = 'android/kalit/promokod.txt';
it.skipIf(!existsSync(F))("kod kriptografiya bor joyda ham, yo'q joyda ham bir xil ishlaydi", async () => {
  const L = readFileSync(F, 'utf8').trim().split('\n').map(l => l.split(' ')); const a = await redeem(L[2][0], []); expect(a.ok && a.coins).toBe(Number(L[2][1])); expect((await redeem(L[2][0], [a.ok ? a.id : ''])).ok).toBe(false);
  vi.stubGlobal('crypto', {}); const t = Date.now(), b = await redeem(L[2][0].toLowerCase(), []); expect(b).toEqual(a); console.log('sekin yol', Date.now() - t, 'ms'); vi.unstubAllGlobals();
}, 60000);
