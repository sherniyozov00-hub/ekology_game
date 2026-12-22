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
| Vositani tushirish va ko'tarish | tormoz yonidagi qizil richag | F |
| Signal | rul o'rtasi | H |
| Kabina yoki tashqi ko'rinish | rul tugmasi | C |
| Kamera | ekranni surish | sichqoncha bilan surish |
| Vosita almashtirish | vosita tugmasi yoki yuqoridagi maslahatni bosish | 1–6 |
| Urug' tanlash | seyalka ulanganda chiqadigan qator | 3 |
| Nihol ekish | daraxt tugmasi | T |
| Sotish, yer olish, ta'mirlash | sariq katta tugma | Space |
| Katta karta va manzil qo'yish | kichik kartani bosish | M yoki kichik kartani bosish |

## Do'kon

O'yin har doim garaj ichidan boshlanadi: traktor va vosita shu yerda tanlanadi. Bor traktor va vositalar ochiq, yo'qlari qulf bilan turadi va tangaga olinadi. O'yin ichida uychali tugma do'konga qaytaradi. Narx va kuchlar `src/config.ts` dagi `TRACTORS`, `BIGGER` va `UPS` da.

"Ferma" bo'limida qurilmalar bor: kuchli nasos (suv zaxirasi 300), tomchilatish (suv ikki baravar kam ketadi), avto sug'orish va quyosh paneli.

## Suv

Daryodagi to'g'ondan magistral kanal boshlanadi va hovuzga boradi. Nasos stansiyalari daryodan suv olib, beton lotoklarga beradi. Tomorqada purkagichlar, katta dalalarda suv to'plari, daryo ortidagi ikki dalada esa dalani bosib o'tadigan yomg'irlatgich mashina ishlaydi. Kanal, lotok, nasos va yo'llarning joyi `src/map.ts` da.

## Dalada ishlash tartibi

1. **Plug** yerni ag'darib shudgor qiladi.
2. **Borona** kesaklarni maydalab, yerni tekislaydi.
3. **Seyalka** urug' sepadi. Tomorqada pushta oladi.
4. Hosil pishgach **press** yoki **yig'gich** ishlaydi.

Vosita faqat richag bilan tushirilganda ishlaydi va aynan traktor yurgan yo'lda iz qoldiradi. Yo'lda uni ko'tarib yurish kerak: tushirilgan holda traktor sekinlashadi va tezroq eskiradi. G'ildiraklar ham yumshoq tuproqda iz qoldiradi.

## Yerlar

- **Katta dalalar:** bug'doy, beda, paxta, makkajo'xori, kungaboqar. Press bilan yig'iladi. Urug' seyalka ulanganda chiqadigan qatordan tanlanadi.
- **Almashlab ekish:** bir ekin ketma-ket ekilsa yer charchaydi (20% sekin), boshqasi ekilsa 10%, bedadan keyin esa 25% tez o'sadi. Beda o'zi qayta o'sadi, uni istalgan payt plug bilan haydab, o'rniga boshqa ekin ekish mumkin.
- **Tomorqa:** sabzi, kartoshka, piyoz, gul, olma, nihol, pomidor, tarvuz, qovun, karam. Har birining o'z yeri, panjarasi va taxta belgisi bor, yig'gich bilan yig'iladi va yashikka tushadi. Nihol yeri ekish uchun bepul nihol beradi.
- **Qo'yxona va otxona:** beda yoki somon o'ramini aravada yo'ldagi oq halqaga olib borsangiz, oxur to'ladi. To'q qo'ylar jun beradi, to'q otlarning go'ngi esa hosilni 25% tezlatadi.
- **Holat paneli:** yerga yaqinlashsangiz, chap tepada ekin nomi, o'sishi va qolgan vaqti chiqadi. Suv quyilsa, ekin 2 baravar tez o'sadi.
- **Garaj:** traktor kiradi, domkratda ko'tarilib ta'mirlanadi, rangi almashtiriladi. Yonidagi ayvonda ulanmagan aravalar turadi.

## Vaqt va ob-havo

Bir kun 9 daqiqa: tong, kun, oqshom, tun. Tunda traktor va ko'cha chiroqlari yonadi. Vaqti-vaqti bilan yomg'ir yog'adi: hamma yerni bepul sug'oradi va suv zaxirasini to'ldiradi, keyin kamalak chiqadi. Hammasi `src/weather.ts` da.

## Ovozlar

`src/sounds` dagi ovozlar haqiqiy yozuv (faqat `lift`, gidravlika ovozi, kompyuterda yasalgan). O'zingiz yozgan ovozni shu nom bilan `.mp3` qilib almashtirsangiz, o'yin uni ishlatadi.

| Fayl | Nima |
|---|---|
| `idle`, `run` | dvigatel: joyida turgani va gaz bosilgani (aylanma, uzunligi `src/sound.ts` dagi `LENGTH` da) |
| `horn` | signal |
| `lift` | vositani ko'tarish va tushirish |
| `hitch`, `clang`, `door` | arava ulanishi, zarba, yuk tushishi |
| `sheep1`–`sheep3`, `neigh`, `snort1`, `snort2` | qo'y va ot |
| `rooster`, `hen`, `cow`, `dog`, `birds` | qishloq va tabiat |
| `tyres`, `water`, `coin` | g'ildirak shovqini, suv, tanga |
| `rain`, `thunder`, `night` | yomg'ir, momaqaldiroq, tungi chigirtkalar |

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `src/config.ts` | Narx, tezlik, dalalar joyi. Balans uchun shu fayl yetadi |
| `src/farm.ts` | Ferma qoidalari |
| `src/physics.ts` | Traktor fizikasi: dvigatel kuchi, tishlashish, osma, to'qnashuv, dumaloq presslar |
| `src/world.ts` | Tog'lar, daryo, yo'llar, qishloq, daraxtlar joylashuvi |
| `src/map.ts` | Yo'llar, kanallar, bazalar, qishloqlar joylashuvi |
| `src/irrigation.ts` | To'g'on, kanal, lotok, nasos, purkagich va yomg'irlatgich mashina |
| `src/water.ts` | Suv yuzasi: to'lqin, osmon aksi, ko'pik |
| `src/life.ts` | Qushlar, o'rdaklar, kapalaklar, yaltiroqqo'ng'izlar |
| `src/weather.ts` | Kun va tun, yomg'ir, kamalak, chiroqlar |
| `src/soil.ts` | Tuproq: har bir vositaning izi, rang va balandlik kartasi |
| `src/streets.ts` | Ko'chalar: asfalt, chorraha, yo'lak, belgilar, chiroqlar |
| `src/shop.ts` | Garajdagi tanlov va xarid |
| `src/farmyard.ts` | Qo'yxona, otxona, hayvonlar, pichan g'aramlari |
| `src/sound.ts` | Ovozlar: dvigatel aralashmasi, masofa va yo'nalish |
| `src/trees.ts` | Terak, chinor, majnuntol, o'rik, archa, buta va o't: kod bilan o'stiriladi |
| `src/plants.ts` | Ekinlar, yashiklar, yer belgilari |
| `src/garage.ts` | Garaj, asboblar, domkratlar, ayvon |
| `src/tractorModel.ts` | Traktor modeli (o'zimizniki, kod bilan yasalgan) |
| `src/actors.ts` | Traktor va aravalar ko'rinishi, ekin, presslar, chang |
| `src/main.ts` | Ekran, boshqaruv, kamera, karta |
| `tools/pack.mjs` | Modellarni `public/models.glb` ga yig'adi |
| `tools/animals.py`, `tools/extra.mjs` | Ot, qo'y va Klass modelini tayyorlab, `models.glb` ga qo'shadi (`pack.mjs` dan keyin, shu tartibda) |
| `tools/sounds.py` | Yozuvlardan o'yin ovozlarini tayyorlaydi |

Oldingi versiyalar: `ferma-2d` va `ecostan-v1` branchlarida.
