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
| Burish | chapdagi rul (kabinada traktorning o'z ruli) | A, D yoki chap-o'ng strelka |
| Gaz, tormoz va orqaga | o'ngdagi pedallar | W, S yoki strelkalar |
| Signal | rul o'rtasi | H |
| Kabina yoki tashqi ko'rinish | rul tugmasi | C |
| Kamera | ekranni surish | sichqoncha bilan surish |
| Vosita almashtirish | vosita tugmasi yoki yuqoridagi maslahatni bosish | 1–5 |
| Beda yoki bug'doy tanlash | seyalkani yana bir bosish | 2 |
| Nihol ekish | daraxt tugmasi | T |
| Sotish, yer olish, ta'mirlash | sariq katta tugma | Space |

## Do'kon

O'yin do'kondan boshlanadi. Bor traktor va vositalar ochiq, yo'qlari qulf bilan turadi va tangaga olinadi. O'yin ichida uychali tugma do'konga qaytaradi. Narx va kuchlar `src/config.ts` dagi `TRACTORS` va `BIGGER` da.

## Yerlar

- **Katta dalalar:** beda va bug'doy. Press bilan yig'iladi.
- **Tomorqa:** sabzi, kartoshka, piyoz, gul, olma, nihol, pomidor, tarvuz, qovun, karam. Har birining o'z yeri, panjarasi va taxta belgisi bor, yig'gich bilan yig'iladi va yashikka tushadi. Nihol yeri ekish uchun bepul nihol beradi.
- **Holat paneli:** yerga yaqinlashsangiz, chap tepada ekin nomi, o'sishi va qolgan vaqti chiqadi. Suv quyilsa, ekin 2 baravar tez o'sadi.
- **Garaj:** traktor kiradi, domkratda ko'tarilib ta'mirlanadi, rangi almashtiriladi. Yonidagi ayvonda ulanmagan aravalar turadi.

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `src/config.ts` | Narx, tezlik, dalalar joyi. Balans uchun shu fayl yetadi |
| `src/farm.ts` | Ferma qoidalari |
| `src/physics.ts` | Traktor fizikasi: dvigatel kuchi, tishlashish, osma, to'qnashuv, dumaloq presslar |
| `src/world.ts` | Tog'lar, daryo, yo'llar, qishloq, daraxtlar joylashuvi |
| `src/streets.ts` | Ko'chalar: asfalt, chorraha, yo'lak, belgilar, chiroqlar |
| `src/shop.ts` | O'yin oldidagi do'kon |
| `src/trees.ts` | Terak, chinor, majnuntol, o'rik, archa, buta va o't: kod bilan o'stiriladi |
| `src/plants.ts` | Ekinlar, yashiklar, yer belgilari |
| `src/garage.ts` | Garaj, asboblar, domkratlar, ayvon |
| `src/tractorModel.ts` | Traktor modeli (o'zimizniki, kod bilan yasalgan) |
| `src/actors.ts` | Traktor va aravalar ko'rinishi, ekin, presslar, chang |
| `src/main.ts` | Ekran, boshqaruv, kamera, karta |
| `tools/pack.mjs` | Modellarni `public/models.glb` ga yig'adi |

Oldingi versiyalar: `ferma-2d` va `ecostan-v1` branchlarida.
