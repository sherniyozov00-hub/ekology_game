import { expect, it } from 'vitest';
import { festive } from '../src/bayram';
it('Yangi yil archasi faqat 20-dekabrdan 14-yanvargacha turadi', () => {
  for (const d of ['2026-12-20', '2026-12-31', '2027-01-01', '2027-01-14']) expect(festive(new Date(`${d}T12:00:00`)), d).toBe(true);
  for (const d of ['2026-12-19', '2027-01-15', '2027-03-21', '2026-11-25']) expect(festive(new Date(`${d}T12:00:00`)), d).toBe(false);
});
