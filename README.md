# Toza ferma 3D

Three.js'dagi ferma simulyatori. Tog'lar o'ragan vodiyda traktor haydab yer yumshatasiz, ekasiz, beda va somonni press qilasiz, g'aramlaysiz, sotasiz, yangi yer olasiz, daraxt ekasiz. Yo'lda axlat tashlovchilar uchraydi: signal chalsangiz, ular yaxshilanib, axlatni o'zi terib beradi.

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
| Haydash | chapdagi joystik | WASD yoki strelkalar |
| Kamera | ekranni surish | sichqoncha bilan surish |
| Vosita almashtirish | o'ngdagi tugmalar | 1, 2, 3, 4 |
| Beda yoki bug'doy tanlash | seyalkani yana bir bosish | 2 |
| Nihol ekish / signal | tugmalar | T / H |
| Sotish, yer olish | sariq katta tugma | Space |

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `src/config.ts` | Narx, tezlik, dalalar joyi. Balans uchun shu fayl yetadi |
| `src/farm.ts` | Ferma qoidalari |
| `src/world.ts` | Tog'lar, daryo, yo'llar, qishloq, daraxtlar |
| `src/tractorModel.ts` | Traktor modeli (o'zimizniki, kod bilan yasalgan) |
| `src/actors.ts` | Haydash, aravalar, ekin, odamlar |
| `src/main.ts` | Ekran, boshqaruv, kamera, karta |
| `tools/pack.mjs` | Modellarni `public/models.glb` ga yig'adi |

Oldingi versiyalar: `ferma-2d` va `ecostan-v1` branchlarida.
