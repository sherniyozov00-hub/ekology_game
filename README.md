# Toza ferma

Ferma simulyatori: yer ekasiz, traktor bilan beda va somonni press qilasiz, g'aramxonadan sotasiz, pulga daraxt ekib, fermani kengaytirasiz. Yo'lda axlat tashlovchi, tutun va zahar to'kuvchilar uchraydi. O'yin ekologik madaniyatni matnsiz, harakat orqali o'rgatadi.

## Ishga tushirish

```bash
npm install
npm run dev      # brauzerda ochish
npm test         # o'yin qoidalari testlari
npm run build    # dist/index.html, bitta tayyor fayl
```

## O'yin nimani o'rgatadi

| O'yindagi narsa | Ma'nosi |
|---|---|
| Ushlangan odam yaxshilanib, axlat teradi | Odam jazodan ko'ra yaxshi odat bilan o'zgaradi |
| Axlat 4 rangli idishga tushadi, idish to'lsa foyda beradi | Saralash foydali |
| Organik idish to'lsa, hamma ekin o'sadi | Kompost |
| Daraxt tutunni yutadi va hosilni tezlashtiradi | Daraxt ekish hammaga foyda |
| Yer ifloslansa, ferma xiralashadi, ekin quriydi | Ifloslanish oqibati |

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `src/config.ts` | Narx, vaqt, tezlik, darajalar. Balans uchun shu fayl yetadi |
| `src/engine.ts` | O'yin qoidalari: ekin, traktor, sotish, buzg'unchilar |
| `src/art.ts` | Barcha rasmlar (SVG) |
| `src/main.ts` | Ekran, boshqaruv, tovush |
| `test/engine.test.ts` | Qoidalar testlari |

Oldingi jumboq versiyasi (Ecostan) `ecostan-v1` branchida.
