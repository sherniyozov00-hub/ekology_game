# Toza ferma 3D

Three.js'dagi ferma simulyatori. Tog'lar o'ragan vodiyda traktor haydab yer yumshatasiz, ekasiz, beda va somonni press qilasiz, g'aramlaysiz, sotasiz, yangi yer olasiz, daraxt ekasiz. Yo'l bo'yidagi axlatni terib, tabiatni tozalaysiz.

## Ishga tushirish

```bash
npm install
npm run dev      # brauzerda ochish
npm test         # ferma qoidalari testlari
npm run build    # dist papkasi: index.html va models.glb
```

## Boshqaruv

| Amal | Telefon | Kompyuter |
|---|---|---|
| Haydash | chapdagi aylana: 4 tomon va ular orasidagi qiyshiq yo'nalishlar | WASD yoki strelkalar |
| Signal | aylana o'rtasi | H |
| Kabina yoki tashqi ko'rinish | rul tugmasi | C |
| Kamera | ekranni surish | sichqoncha bilan surish |
| Vosita almashtirish | o'ngdagi tugmalar | 1, 2, 3, 4 |
| Beda yoki bug'doy tanlash | seyalkani yana bir bosish | 2 |
| Nihol ekish | daraxt tugmasi | T |
| Sotish, yer olish | sariq katta tugma | Space |

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `src/config.ts` | Narx, tezlik, dalalar joyi. Balans uchun shu fayl yetadi |
| `src/farm.ts` | Ferma qoidalari |
| `src/physics.ts` | Traktor fizikasi: dvigatel kuchi, tishlashish, osma, to'qnashuv, dumaloq presslar |
| `src/world.ts` | Tog'lar, daryo, yo'llar, qishloq, daraxtlar joylashuvi |
| `src/trees.ts` | Terak, chinor, majnuntol, o'rik, archa, buta va o't: kod bilan o'stiriladi |
| `src/tractorModel.ts` | Traktor modeli (o'zimizniki, kod bilan yasalgan) |
| `src/actors.ts` | Traktor va aravalar ko'rinishi, ekin, presslar, chang |
| `src/main.ts` | Ekran, boshqaruv, kamera, karta |
| `tools/pack.mjs` | Modellarni `public/models.glb` ga yig'adi |

Oldingi versiyalar: `ferma-2d` va `ecostan-v1` branchlarida.
