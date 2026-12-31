# Toza ferma 3D

Three.js'dagi ferma simulyatori. Tog'lar o'ragan vodiyda traktor bilan yerni shudgor qilasiz, tekislaysiz, urug' ekasiz, sug'orasiz, zararkunandaga dori sepasiz, ekinni o'rasiz, somonni press qilib somonxonaga olib borasiz, sotasiz, bo'sh yerlarni ochasiz, daraxt ekasiz. Yo'l bo'yidagi axlatni terib, tabiatni tozalaysiz.

## Ishga tushirish

```bash
npm install
npm run dev      # brauzerda ochish
npm test         # ferma qoidalari testlari
npm run build    # dist papkasi: index.html va models.glb
```

## Vaqt: ekinlar 4–5 soatda pishadi

O'sish haqiqiy soat bo'yicha yuradi va o'yin yopiq turganda ham davom etadi (ko'pi bilan 72 soat). Birinchi dalani ekib, keyingisiga o'tiladi. Qolgan vaqt dala panelida, kartada va "Bugun" oynasida ko'rinadi. Muddatlar `CROPS` dagi `grow` da, yopiq turgan vaqt hisobi `src/farm.ts` dagi `away` da. Yo'g'ida yangi zararkunanda tushmaydi, lekin bor bo'lsa tarqaladi.

Yangi o'yinchi kutib qolmaydi: hovlida beshta tayyor o'ram turadi, arava ulangan, tomorqadagi ekinlar pishgan bo'ladi.

## Bugun: sovg'a va topshiriqlar

`src/daily.ts`. 7 kunlik sovg'a, har kuni uchta topshiriq, hafta maqsadi. Bir kun qoldirilsa, sovg'a qatori uzilmaydi. Oyna yangi kunda garajda o'zi ochiladi, keyin ☰ menyusidagi "Bugun" dan kiriladi, olinmagan mukofot bo'lsa qizil nuqta chiqadi.

## Telefonga eslatma

`src/remind.ts` va `android/java/.../Eslatma.java`. Faqat Android ilovada: hosil pishganda, ekin suv so'raganda, ertangi sovg'a haqida va uch kun kirilmasa. Beshtadan oshmaydi, 22:00 dan 8:00 gacha kelmaydi. Xabarni telefonning o'zi chiqaradi, internet va server kerak emas. iPhone sahifasida yopiq turganda xabar kelmaydi: u yerda buning uchun server kerak.

## Xo'jalik nomi

Birinchi ochilishda so'raladi, garajda nom bosilsa o'zgaradi. Nom garajda, hovli darvozasidagi peshtoqda (`src/gate.ts`), telefon xabarida va reytingda chiqadi.

## Boshqaruv

| Amal | Telefon | Kompyuter |
|---|---|---|
| Burish | chapdagi rul (kabinada traktorning o'z ruli) | A, D yoki chap-o'ng strelka |
| Gaz, tormoz va orqaga | o'ngdagi pedallar | W, S yoki strelkalar |
| Vositani tushirish va ko'tarish | tormoz yonidagi qizil richag | F |
| Signal | rul o'rtasi | H |
| Kabina yoki tashqi ko'rinish | xarita yonidagi rul tugmasi | C |
| Menyu: bugun, garaj, karta, ashula, reyting, orqa oyna, ovoz | ☰ tugmasi | Esc yopadi |
| Orqa ko'rinish oynasi | menyudagi "Orqa oyna" (kabinada doim ishlaydi, orqaga yurganda o'zi ochiladi) | B |
| Kamera | ekranni surish | sichqoncha bilan surish, g'ildirakda yaqinlashtirish |
| Vosita almashtirish | vosita tugmasi yoki yuqoridagi maslahatni bosish | 1–9 va 0, ro'yxati Q, maslahat Enter |
| Urug' tanlash va olish | selka ulanganda vosita tugmasini yana bosish | 4 (ikki marta) |
| Sug'orish | chap paneldagi ko'k tugma, keyin tomchilatib yoki oddiy | G, keyin 1 yoki 2 |
| Suv sotib olish | tepadagi suv belgisi | sichqoncha |
| Nihol ekish | daraxt tugmasi: traktor to'xtaganda, yonida bo'sh joy bo'lsa chiqadi | T |
| Sotish, urug' olish, ta'mirlash | sariq katta tugma | Probel |
| Garaj | barmoq | strelkalar, Enter — olish, probel — o'ynash |
| Oynani yopish | × | Esc |
| Rasm rejimi | ☰ menyusidagi "Rasm" | probel — rasmga olish, Esc — yopish |
| Katta karta va manzil qo'yish | kichik kartani bosish | M yoki kichik kartani bosish |

## Yashil vodiy: ekologik qism

Qoidalari `src/eko.ts` da, ko'rinishi `src/ekoview.ts` da, testlari `test/eko.test.ts` da. Vodiy boshida bemor: daryo loyqa, to'rtta axlatxona, uchta taqir yer bor.

- Chiqindi arava bilan yuklanadi va qayta ishlash joyiga (`RECYCLE`) topshiriladi. Boshqa yuk bilan aralashmaydi, sotilmaydi.
- Taqir yerda 9 ta nihol joyi bor. Traktor yonidan o'tsa, nihol o'zi ekiladi.
- Birinchi sotuvdan keyin har 10–16 daqiqada quruq o't yonadi. Purkagich o'chiradi, yomg'ir ham.
- Tabiat holati suv, yer, havo va hayotning o'rtachasi (`health`). U daryo rangi, osmon, o't, qush va laylaklarda ko'rinadi.

## Tezlik va to'qnashuv

Tezliklar `src/physics.ts` dagi `GROUND` va `src/config.ts` dagi `TOOLS`, `TRACTORS` da: oddiy traktor asfaltda 31 km/soat, plug bilan 10 km/soat atrofida yuradi. Vositaning haqiqiy cheti `src/outline.ts` da, yo'lda yig'iladigan qanotlari `src/wings.ts` da. Traktor ham, vosita ham to'siq ichiga kira olmaydi, tiqilib qolsa "Chiqarib qo'yish" tugmasi chiqadi.

## Do'kon

O'yin har doim garaj ichidan boshlanadi: traktor va vosita shu yerda tanlanadi. Bor traktor va vositalar ochiq, yo'qlari qulf bilan turadi va so'mga olinadi. O'yin ichida ☰ menyusidagi "Garaj" do'konga qaytaradi. Narx va kuchlar `src/config.ts` dagi `TRACTORS`, `BIGGER` va `UPS` da.

"Ferma" bo'limida qurilmalar bor: kuchli nasos (suv zaxirasi 300, o'zi sekin to'ladi), aqlli tomchilatish (ekin sekinlashmaydi), avto sug'orish va quyosh paneli. Katta maqsadlar ham shu yerda (`src/builds.ts`), tanlansa kamera xaritadagi joyini ko'rsatadi:

| Nomi | Narxi | Foydasi |
|---|---|---|
| Asalarichilik | 300 mln | hosil 10% ko'p, soatiga 2,4 mln |
| Don ombori | 1,5 mlrd | don ikki barobar qimmatga sotiladi |
| Xirmon kombayni | 2,17 mlrd | o'zi o'radi, o'zi press qiladi |
| Shamol turbinasi | 3 mlrd | soatiga 9 mln |
| Biogaz stansiyasi | 5 mlrd | tuproq kuchi o'zi tiklanadi, soatiga 8 mln |
| Qayta ishlash sexi | 9 mlrd | sabzavot va meva 1,5 barobar qimmatga sotiladi |

Kombayn olinsa, o'rgich tanlanganda o'yinchi kombaynga o'tiradi, boshqa vositada esa o'z traktori qoladi (`rides`, `src/farm.ts`).

## Kompyuterda

O'yin havolasi kompyuter brauzerida ham ochiladi: tugmalar ustida harflari ko'rinadi (`src/pc.ts`), boshqa oynaga o'tilsa o'yin to'xtab turadi. Internetsiz nusxasi: `npx vite build && node tools/kompyuter.mjs`, natija `build/Toza-ferma-kompyuter.html`, ikki marta bosib ochiladi.

## iPhone

O'yin havola orqali ochiladi: https://sherniyozov00-hub.github.io/ekology_game/. Safari'da "Ulashish", keyin "Bosh ekranga qo'shish" bosilsa, ilovadek to'liq ekranda va internetsiz ishlaydi. Sahifani yangilash: `npx vite build && node tools/sahifa.mjs`, keyin `build/sahifa` ichidagilar `gh-pages` shoxiga qo'yiladi.

## Pul va narxlar

O'yinda pul so'mda. Narxlar O'zbekiston bozoridagi 2026-yil narxlariga yaqin olingan va hammasi `src/config.ts` da turadi.

| Narsa | O'yindagi narxi | Qayerdan olingan |
|---|---|---|
| Kichik traktorlar (Zahmat, Paxtakor, Chaqmoq) | 78,8 – 227 mln | agro-market.uz: TTZ mini traktor, MTZ-80, MTZ-82.1 |
| O'rta va katta traktorlar | 340 mln – 1,49 mlrd | glotr.uz, agrobaza.uz: Belarus 80X va 1221.3, Zoomlion, Case Puma 210 |
| Plug: oddiy va katta | 150 va 200 mln | loyiha egasi aytgan narx, glotr.uz dagi Plug 4 3+1 ga yaqin |
| Borona, selka, press | 90 – 260 mln | glotr.uz, OLX, prom.uz, agro-market.uz |
| Purkagich, arava | 16,5 – 95 mln | zavodzkt.uz, prom.uz |
| Kombayn | 2,17 mlrd | agro-market.uz: Case IH |
| Bug'doy, makka doni | 3 200 va 2 800 so'm/kg | OLX e'lonlari |
| Sabzavot | kilosi 2 200 – 6 500 so'm hisobidan | yuz.uz, ulgurji narxlar, 2026-yil noyabr |
| Salarka | 1 litri 15 000 so'm | loyiha egasi aytgan narx (gazeta.uz, sentabr). Yil oxirida zapravkalarda 16 700 – 18 500 |
| Benzin (muravey) | 1 litri 13 500 so'm | AI-92, 2026-yil oxiri |
| Muravey, Muravey Maxi | 32 va 54 mln | ishlatilgan Lochin e'lonlari 15 – 35 mln, yangisi qimmatroq |
| Sigir | 25 mln | OLX: g'unajin 25 mln, 2026-yil yozi |
| Sut, tuxum | litri 9 000, donasi 1 400 so'm hisobidan | taxminiy |
| Jarima | 440 000 so'm | 1 BHM (2026-yil 1-sentabrdan) |

Eski o'yinlar o'zi so'mga o'tadi: 1 tanga — 200 000 so'm.

## Yoqilg'i

Traktorlar salarka, muraveylar benzin yoqadi. Har birining o'z baki bor. Sarf dvigatel kuchi, tezlik, yuk, ulangan vosita va eskirishdan hisoblanadi (`thirst`, `src/farm.ts`), ekranda **litr/soat** va **litr/100 km** bo'lib ko'rinadi. Karvon yo'lda soatiga taxminan 15 litr, shudgorda 14 litr yoqadi, bitta bak 15 dan 75 daqiqagacha o'yinga yetadi. O'yindagi soat haqiqiysidan 10 barobar tez o'tadi (`RULES.pace`).

Xarita yonidagi halqa bakni ko'rsatadi, 15% dan kam qolsa qizarib uradi. Halqa bosilsa, litr tanlanadi va mashina turgan joyida kanistrdan quyiladi. Yoqilg'i yo'lda tugasa ham shunday. Zapravkada (bozor yo'li, Toza qishloq va janubiy baza) kolonkadan tezroq quyiladi, yonida moyka bor. Pul ham bo'lmasa, qo'shni 10 litr bepul beradi. Shoxobcha `src/zapravka.ts` da.

## Yo'l, to'siq va jarima

Yo'l eni 13 metr, ikki qator. Aylanma yo'lning tashqi tomonida, burchaklarda, ko'prik va tunnel oldida temir to'siq bor: undan o'tib bo'lmaydi. To'siq, yo'l belgisi yoki avtobusga urilsa, traktor to'xtaydi, jarima yoziladi va traktor eskiradi. Ketma-ket urilishda jarima 5 soniyada bir marta (`RULES.fine`, `RULES.fineEvery`).

## Yashil tashabbuslar fabrikasi

Asosiy yo'lning g'arbida, qo'yxona yonidagi oynali pavilyon. Traktor bilan ichiga kirib, narigi tomonidan chiqsa bo'ladi. Ichida tanlov g'oliblarining 12 ta harakatlanadigan maketi va qolgan g'oliblar taxtasi bor. To'xtab "Ko'rish" bosilsa yoki ☰ menyudan "Ko'rgazma" tanlansa, kamera maketdan maketga o'tadi.

Ro'yxat `src/winners.ts` da: nomi, bir gaplik izohi va (rozi bo'lsa) muallifi. Loyihalar yashiltashabbus.uz saytidan olingan, maketlar o'yin uchun kod bilan yasalgan. Fond nomi va loyihalarni e'lon qilishdan oldin fondning roziligi kerak.

## Promokod

Pul yonidagi **+** bosiladi (garajda ham, o'yinda ham, suv oynasidan ham kiriladi), kod yoziladi, «Olish» bosiladi. Kod telefonning o'zida tekshiriladi: server ham, internet ham kerak emas. Pul yetmagan narsani olmoqchi bo'lganda ham shu oyna o'zi ochiladi. Bitta o'yinda har kod bir marta ishlaydi. O'yin yangidan boshlansa, kodlar yana ishlaydi. Summalar: 200 mln dan 20 mlrd so'mgacha.

Kodlarning o'zi repozitoriyda yo'q: ular `android/kalit/promokod.txt` da (git'ga tushmaydi), o'yinda esa faqat teskari ochilmaydigan izi turadi (`src/promo.json`). Yangi kodlar: `promokod.txt` ni tahrirlab, `node tools/promokod.mjs`.

## Traktorlar va muraveylar

O'n xil traktor bor: `src/tractorModel.ts` va `src/fleet.ts`. **Muravey** va **Muravey Maxi** (`src/muravey.ts`) uch g'ildirakli yuk mototsikllari: vosita ulanmaydi, o'z kuzovida 4 va 6 ta yuk tashiydi, traktordan tez va tejamli. Do'kondagi rasmlar `python3 tools/pics.py` bilan yangilanadi.

GPS yo'naltirgich ("Ferma" bo'limida) dalada keyingi qatorni ko'k chiziq bilan ko'rsatadi va rulni shu chiziqda ushlab turadi. Gaz pedali ikki marta tez bosilsa, qulflanadi (`src/gps.ts`).

## Hayvonlar

`src/farmyard.ts`, narxlari `STOCK` da (`src/config.ts`). Hammasi pichan yoki somon yeydi, och qolsa mahsulot bermaydi.

| Joyi | Nima beradi |
|---|---|
| Qo'yxona | jun |
| Otxona | go'ng, tuproqni kuchaytiradi |
| Molxona | sut: bitta sigir 2 soatda to'rtta bidon. Sigir 25 mln, 8 tagacha |
| Tovuqxona | tuxum: 10 ta tovuq 1,5 soatda bitta taglik. 10 tasi 1 mln, 40 tagacha |

Tayyor idishlar qo'ra yonida turadi, aravada bozorga yoki somonxonaga olib boriladi. Sigir, tovuq va xo'roz modellari `tools/mol.py` va `tools/mol.mjs` bilan yasalgan.

## Ekinlar ko'rinishi

`src/ekin.ts`. Har bir ekin avval batafsil 3D qilib yasaladi (poya, barg, boshoq, gul), 40 ta chiroq bilan soyasi hisoblanadi va rasmga olinadi: `python3 tools/ekin.py` yoki bittasini `python3 tools/ekin.py bugdoy` (sahnasi `tools/ekin.html`, natijasi `src/nature/e_*.webp`). O'yinda shu rasmlardan yengil shakl teriladi: traktor yaqinidagi tuplar to'liq, uzoqdagilari yengil chiziladi. Shamolda dala bo'ylab to'lqin yuradi, lola har qatorda boshqa rangda ochiladi.

Uzoqdagi binolarning ko'zga ko'rinmaydigan mayda qismlari chizilmaydi (`detail`, `src/models.ts`). O'yin telefon ko'targan tiniqlikni eslab qoladi va keyingi safar shundan boshlaydi.

## Rasm rejimi

☰ menyusidagi "Rasm" (`src/photo.ts`): o'yin to'xtaydi, kamera traktor atrofida aylanadi (surish, ikki barmoq yoki g'ildirak), yuqoridagi surgich bilan tong, peshin, shom yoki tun tanlanadi. Olingan rasmga xo'jalik nomi yoziladi. Android ilovada u "Pictures/Toza ferma" ga saqlanadi va ulashish oynasi ochiladi, brauzerda yuklab olinadi yoki ulashiladi.

## Yangi yil archasi

`src/bayram.ts`: hovlida faqat 20-dekabrdan 14-yanvargacha turadi, sana telefondan olinadi. Kechasi chiroqlari miltillaydi.

## Bozor va buyurtmalar

`src/orders.ts`. Narxlar har kuni o'zgaradi va hamma telefonda bir xil bo'ladi. Maktab, do'kon, bog'cha va oshxona hosilga buyurtma beradi: manziliga yetkazilsa, bozordan 35–80% ko'p to'laydi. Ro'yxat ☰ menyusidagi "Bozor" da.

## Yuk tashish

Bozor oynasida har kuni to'rtta yuk tashish ishi chiqadi (`src/haul.ts`): yukni bir joydan olib, ikkinchisiga eltib berasiz, haqi 1,5–9 mln so'm, yo'l uzunligi va yuk soniga qarab. Yuk mijozniki: uni sotib, omborga tushirib yoki hayvonga berib bo'lmaydi. Hosil pishishini kutmasdan pul ishlash yo'li, kuniga to'rttadan ortiq emas.

## Salon

`src/salon.ts`: panel, tirik spidometr va aylanish o'lchagich, magnitola, richaglar, o'rindiq. Tuning bo'limlari: rul, o'rindiq, panel, gilamcha, richag, salon nuri, bayroqcha, taqinchoq. Bayroqcha o'ng tepa burchakdagi tutqichga o'rnatiladi.

## Kalit naborlari

To'rt xil (`KITS`, `src/config.ts`): ta'mir arzonlashadi, traktor sekinroq eskiradi. Eng yaxshisi garajdagi stolda turadi.

## Ashulalar

mp3 fayllar `public/music` ga qo'yiladi, ro'yxati `src/songs.json` da: `[{ "file": "1.mp3", "name": "Ashula nomi" }]`. Bu yerga faqat egasidan ruxsat olingan ashulalar qo'yiladi. O'yinchi esa menyudagi "Ashula" orqali o'z qurilmasidagi faylni qo'shadi: u IndexedDB da, faqat shu qurilmada turadi (`src/radio.ts`).

## Ekran

Haydash paytida faqat rul, pedallar, vosita, xarita, salarka va pul ko'rinadi. Qolgani kerak bo'lganda chiqadi: suv — ekin suv so'raganda, tabiat ko'rsatkichi — o'zgarganda, tezlik — yurganda, nihol — to'xtaganda. Dala paneli yig'iq turadi, bosilsa datchiklar va o'sish bosqichlari ochiladi. Maslahat 9 soniyadan keyin rasmga aylanadi. Kompyuterda tugma harflari birinchi 40 soniya ko'rinadi, keyin menyudagi "Tugmalar" bilan yoqiladi.

## Reyting

Ball faqat qilingan ish uchun (`src/rating.ts`): promokod va xarid ball qo'shmaydi. Hozir jadvalda kompyuter raqiblar turadi va bu yozib qo'yilgan. Haqiqiy o'yinchilar uchun: Firebase Realtime Database oching, `tools/reyting-qoidalari.json` ni qoidalarga qo'ying, manzilini `src/online.json` ga yozing.

## Tuning

Do'kondagi "Tuning" bo'limi hamma traktorga ishlaydi. 20 dan ortiq qism bor. Ko'rinish uchun: nomer (matni o'zgaradi), tonirovka, faralar, ish chiroqlari, tom chirog'i, mayoq, old himoya, panjara, soyabon, tom usti, loy to'sgich, ko'zgu, tutun quvuri, disklar, naqsh, ostki nur, signal. Foydasi bori: motor (kuch yoki tejash), qo'shimcha bak, balonlar (loy yoki yo'l uchun), quyosh paneli. Olingan qism hamma traktorga taqiladi, "Zavod" tanlansa asl holiga qaytadi. Ro'yxat va narxlar `src/tunes.ts` da, qismlarning o'zi `src/tuning.ts` da.

Kabina oynalari haqiqatan orqani ko'rsatadi (`src/mirror.ts`): orqaga qaragan kamera soniyasiga 15 marta kichik rasm chizadi. Yomg'irda laboyga tomchi tushadi, dvornik artadi.

## Fizika

`src/physics.ts`. Traktor o'zidan o'zi qimirlamaydi: gaz bosilmasa qiyalikda ham turadi, ustida to'siq yoki vosita paydo bo'lsa otilib ketmaydi, tormozdan keyin yarim soniya turib, keyin orqaga yuradi, daladan chiqqanda tezligi asta oshadi. Tuproq qarshiligi namlikka bog'liq: qurib qotgan va juda ho'l yer og'ir, haydalgani yengil. Yig'ilgan don, press kamerasi va dori idishi og'irlik qo'shadi.

## Suv

Daryodagi to'g'ondan magistral kanal boshlanadi va hovuzga boradi. Nasos stansiyalari daryodan suv olib, beton lotoklarga beradi. Tomorqada purkagichlar, katta dalalarda suv to'plari, daryo ortidagi ikki dalada esa dalani bosib o'tadigan yomg'irlatgich mashina ishlaydi. Kanal, lotok, nasos va yo'llarning joyi `src/map.ts` da.

## Dalada ishlash tartibi

1. **Plug** yerni ag'darib shudgor qiladi: to'q rangli, kesakli jo'yaklar paydo bo'ladi.
2. **Dlinnabaza** shudgorni tekislaydi: yer silliq va och rangga kiradi. Tekislanmagan yerga selka ekmaydi.
3. **Selka** urug' sepadi. Urug' qopdan kamayadi, tugasa sotib olinadi. Tomorqada pushta oladi.
4. **Suv.** Ekilgan yer darrov sug'oriladi, suvsiz urug' unmaydi.
5. Avval **niholcha** chiqadi, keyin ekin o'sadi. O'sayotganda **zararkunanda** tushishi mumkin: barglar sarg'ayadi, qo'ng'izlar ko'rinadi va hosil kamayadi.
6. **Purkagich** dori sepadi. Tabiiy dori qimmatroq, lekin tabiatga zarar qilmaydi. Kimyoviy dori arzon, ammo tabiat va tuproq kuchini kamaytiradi.
7. **O'rgich** pishgan ekinni o'radi: don bunkerga tushadi, orqada poya uyumi qoladi. Don somonxona yoki bozorga borganda sotiladi.
8. **Press** uyumni yig'ib, o'ram qiladi. O'rilmagan ekinda press ishlamaydi.
9. **Arava** o'ramlarni yuklaydi. **Somonxona** ichidan yurib o'tsangiz, o'ramlar o'zi taxlanadi.

Tomorqada hosilni **yig'gich**, olmani **olma tergich** oladi.

**Borona** shart emas: shudgor yoki o'rilgan poyadan keyin yursangiz, hosil ko'payadi.

Dalaning bir qismida ekin qolgan bo'lsa ham, plug bo'sh joyida o'zi tushadi, ekin ustiga kelsa o'zi ko'tariladi. O'rgich o'tloqdagi o'tni ham o'radi (vositani richag bilan tushiring).

**Hamma yer haydaladi.** Bo'sh dalalar bepul: plug bilan kirib, hayday boshlasangiz, o'sha dala sizniki bo'ladi. Dala tashqarisidagi o'tloqda ham plug, borona va dlinnabaza iz qoldiradi, buning uchun vositani richag bilan tushirasiz. O'tloqqa ekib bo'lmaydi, u yerdagi iz o'yin yopilganda saqlanmaydi. Bu qism `src/soil.ts` dagi `Furrow` da.

Vosita dalaga kirganda, unga ish bo'lsa, o'zi tushadi va daladan chiqqanda o'zi ko'tariladi. Richag bilan qo'lda ham boshqariladi. Navbati kelmagan vosita ulansa, tepada "Avval: ..." degan yozuv chiqadi. Vosita faqat tushirilganda ishlaydi va aynan traktor yurgan yo'lda iz qoldiradi. Yo'lda uni ko'tarib yurish kerak: tushirilgan holda traktor sekinlashadi va tezroq eskiradi. G'ildiraklar ham yumshoq tuproqda iz qoldiradi.

## Yerlar

- **Katta dalalar:** bug'doy, beda, paxta, makkajo'xori, kungaboqar. O'rgich bilan o'riladi, keyin press qilinadi. Urug' selka ulanganda chiqadigan qatordan tanlanadi.
- **Almashlab ekish:** har bir hosil tuproq kuchini oladi, bir ekin ketma-ket ekilsa yer yana ham tez charchaydi. Beda aksincha tuproqni boyitadi. Beda o'zi qayta o'sadi, uni istalgan payt haydab, o'rniga boshqa ekin ekish mumkin.
- **Tomorqa:** sabzi, kartoshka, piyoz, gul, olma, nihol, pomidor, tarvuz, qovun, karam. Har birining o'z yeri, panjarasi va taxta belgisi bor, yig'gich (olma esa olma tergich) bilan yig'iladi va yashikka tushadi. Nihol yeri ekish uchun bepul nihol beradi.
- **Qo'yxona va otxona:** beda yoki somon o'ramini aravada yo'ldagi oq halqaga olib borsangiz, oxur to'ladi. To'q qo'ylar jun beradi, to'q otlardan go'ng chiqadi, u tuproqqa bepul o'g'it bo'ladi (go'ng bo'lmasa, o'g'it 3,5 mln so'm).
- **Holat paneli:** yerga yaqinlashsangiz, chap tepada ekin nomi, o'sishi, qolgan vaqti, kutilayotgan hosil va datchik ko'rsatkichlari chiqadi.
- **Garaj:** traktor kiradi, domkratda ko'tarilib ta'mirlanadi, rangi almashtiriladi. Yonidagi ayvonda ulanmagan vositalar turadi, bo'sh joylariga traktorni qo'yish mumkin.
- **Somonxona:** garaj oldidagi qizil bino, ikki tomoni ochiq. Chapda o'ramlar, o'ngda yashiklar taxlanadi. Ayvon, garaj va somonxona ichiga kirib, to'xtab turish mumkin.

## Urug' va suv

- O'yin boshida 300 kg bug'doy urug'i va 100 birlik suv bepul beriladi. Katta dalaga 300 kg atrofida urug' ketadi. Urug' 100 kg lik qopda sotiladi, narxi `CROPS` dagi `seed`.
- **Oddiy sug'orish:** katta dalaga 30 suv. Suv bir chetdan narigi chetga 9–13 soniyada yetadi, yer shu iz bo'ylab qorayadi. **Tomchilatish:** 12 suv, 6 soat davom etadi, ekin sal sekinroq o'sadi.
- Suv tugasa, 50 birligi 300 ming so'mga olinadi. Yomg'ir ham zaxiraga ozroq qo'shadi.

## Tasvir sifati

`src/look.ts` da: uzoq soyalar xaritasi, daraxt va devor tagidagi mayin qorong'ilik, asfalt, tuproq, suvoq donadorligi, tom cherepitsasi, osmon va bulutlar, bo'yoqdagi aks. Garajdagi **HD** tugmasi tiniqlikni tanlaydi: Tejamkor, Avto (qurilma ko'targanicha o'zi oshiradi yoki pasaytiradi), Eng tiniq.

## Dalalar

Traktor dalada sharqdan g'arbga qatnaydi, shuning uchun har dalaning ikki boshida kamida 7 metr bo'sh joy qoldirilgan: vosita eng chetki qatorgacha yetadi. Datchik va suv to'plari shimol yoki janub tomonda turadi. Yangi dala qo'shsangiz (`FIELDS`), shu qoidani saqlang.

## Bekatlar va avtobus

Yettita bekatning joyi `src/map.ts` dagi `BAYS` da. Har birida yo'ldan ajralgan to'xtash cho'ntagi, baland maydoncha, quyosh panelli tom, skameyka, jadval va chiqindi qutilari bor. Ikkita elektr avtobus (`src/bus.ts`) aylanma yo'nalishda yuradi, to'rtta bekatga kirib to'xtaydi, oldida traktor tursa kutadi.

## Datchiklar

Har bir olingan yer yonida stansiya turadi: shamolga qarab buriladigan parrak, aylanadigan qalpoqchalar, shamol qopi (katta dalalarda), namlik va tuproq ustunlari, jonli ekran. Issiq va shamol yerni tez quritadi. Namlik, tuproq kuchi va ob-havo hosil foiziga ta'sir qiladi: yaxshi qaralgan yer ko'proq o'ram beradi.

## Kun yakuni

Har kuni kechqurun yoki garajga qaytganda qilingan ishlar sanaladi: haydash, tekislash, ekish, sug'orish, tejalgan suv, hosil, axlat, daraxt. Hosil sifatiga qarab 1–3 yulduz va qo'shimcha pul beriladi. Hisob `src/farm.ts` dagi `prize` da. Garajdagi aylana tugma o'yinni boshidan boshlaydi.

## Vaqt va ob-havo

Bir kun 9 daqiqa: tong, kun, oqshom, tun. Tunda traktor va ko'cha chiroqlari yonadi. Vaqti-vaqti bilan yomg'ir yog'adi: yer, asfalt, o't va traktor ho'l bo'ladi, ko'lmak yig'iladi, g'ildirakdan suv va loy sachraydi, keyin kamalak chiqadi va asta quriydi. Yomg'ir qachon kelishi menyuda yozilgan, tunda "Tong ottirish" tugmasi chiqadi. Hammasi `src/weather.ts` da.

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
| `tyres`, `water`, `coin` | g'ildirak shovqini, suv, pul |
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
| `src/look.ts` | Tasvir: soyalar, donadorlik, osmon, aks, rang |
| `src/bus.ts` | Elektr avtobus va uning yo'nalishi |
| `src/sensors.ts` | Dala datchiklari: parrak, shamol qopi, ustunlar, ekran |
| `src/soil.ts` | Tuproq: har bir vositaning izi, rang va balandlik kartasi |
| `src/streets.ts` | Ko'chalar: asfalt, chorraha, yo'lak, belgilar, chiroqlar |
| `src/shop.ts` | Garajdagi tanlov va xarid |
| `src/daily.ts` | Kunlik sovg'a, topshiriqlar, hafta maqsadi |
| `src/remind.ts` | Telefonga eslatma ro'yxati |
| `src/builds.ts` | Xaritadagi katta binolar |
| `src/gate.ts` | Xo'jalik nomi yozilgan darvoza |
| `src/farmyard.ts` | Qo'yxona, otxona, molxona, tovuqxona, hayvonlar, pichan g'aramlari |
| `src/muravey.ts`, `src/zapravka.ts` | Yuk mototsikllari va haydovchi; yoqilg'i shoxobchasi, moyka |
| `src/orders.ts`, `src/gps.ts` | Kunlik narx va buyurtmalar; dalada yo'naltirgich |
| `src/lawn.ts`, `src/rain.ts` | Zich maysa; yomg'ir tomchilari |
| `src/sound.ts` | Ovozlar: dvigatel aralashmasi, masofa va yo'nalish |
| `src/trees.ts` | Terak, chinor, majnuntol, o'rik, archa, buta va o't: kod bilan o'stiriladi, barg va po'stlog'i haqiqiy suratdan |
| `src/relief.ts` | Yer va tog' rangi: o'tloq, quruq joy, tuproq, qoya, qor |
| `src/nature.ts`, `src/nature/` | Barg, po'stloq, o't va tuproq suratlari (`tools/nature.py` tayyorlaydi) |
| `src/fabrika.ts`, `src/winners.ts` | Yashil tashabbuslar fabrikasi: zal, maketlar, ro'yxat |
| `src/som.ts` | Pulni qisqa yozish |
| `src/plants.ts` | Ekinlar, yashiklar, yer belgilari |
| `src/garage.ts` | Garaj, asboblar, domkratlar, ayvon |
| `src/tractorModel.ts` | Traktor modeli (o'zimizniki, kod bilan yasalgan) |
| `src/implements.ts` | Plug, borona, selka, purkagich, o'rgich, press, yig'gich, olma tergich, arava: kod bilan yasalgan |
| `src/village.ts` | Qishloq uylari, darvoza, ishkom, bozor rastalari, somonxona |
| `src/noise.ts` | Rasmlar uchun tez shovqin |
| `src/actors.ts` | Traktor va aravalar ko'rinishi, ekin, presslar, chang |
| `src/main.ts` | Ekran, boshqaruv, kamera, karta |
| `tools/pack.mjs` | Modellarni `public/models.glb` ga yig'adi |
| `tools/animals.py`, `tools/extra.mjs` | Ot, qo'y va Klass modelini tayyorlab, `models.glb` ga qo'shadi (`pack.mjs` dan keyin, shu tartibda) |
| `tools/mol.py`, `tools/mol.mjs` | Sigir, tovuq va xo'rozni yasab, `models.glb` ga qo'shadi |
| `tools/trim.mjs` | Ishlatilmaydigan modellarni `models.glb` dan olib tashlaydi |
| `tools/sounds.py` | Yozuvlardan o'yin ovozlarini tayyorlaydi |

Oldingi versiyalar: `ferma-2d` va `ecostan-v1` branchlarida.

## iPhone va iPad ilovasi (App Store)

`ios/` papkasida Xcode loyihasi bor: o'yin fayllari ilovaning ichida turadi, internetsiz ochiladi, eslatma va rasm saqlash telefonning o'zi orqali ishlaydi. Ferma holati ilova yopilganda alohida faylga ham nusxalanadi.

```
npx vite build && node tools/ios.mjs      # build/ios: tayyor loyiha
```

Loyihani Mac'da Xcode ochadi (`TozaFerma.xcodeproj`). Bosqichlar `ios/OQING.txt` da. Bu loyiha Mac'da hali yig'ib ko'rilmagan. iPhone ilovasida promokod oynasi yo'q (App Store qoidasi 3.1.1), o'rniga "Pul topish" oynasi chiqadi.

## Android ilovasi (APK)

`./tools/apk.sh 1.0` buyrug'i o'yinni yig'ib, `build/Toza-ferma-1.0.apk` faylini chiqaradi. Gradle ham, internet ham kerak emas, faqat Ubuntu paketlari: `aapt apksigner zipalign dalvik-exchange libandroid-23-java` va JDK.

- `android/java/.../Main.java`: o'yinni to'liq ekranli WebView ichida ochadi, fayllar APK ichidan o'qiladi. Yotiq holat, ekran o'chmaydi, kamera o'yig'idan tugmalar chetda turadi, "orqaga" ikki marta bosilganda chiqadi.
- `android/java/.../Eslatma.java`: eslatmalarni vaqtida chiqaradi, telefon o'chib yonsa qayta qo'yadi. Android 13 dan boshlab ruxsat o'yin ichida so'raladi.
- Android 7 va undan yangi telefonlar uchun. Google Play'dagi "Android System WebView" yangi bo'lishi kerak.
- Imzo kaliti `android/kalit/` da turadi va GitHub'ga qo'yilmaydi. Yangi versiya eskisining ustiga o'rnatilishi uchun har doim shu kalit kerak.

## Tayyor rasmlar va ochilish tezligi

Tugma rasmlari va uzoqdagi daraxtlarning yon rasmi `src/pics.json` da tayyor turadi, shuning uchun o'yin ochilganda qayta chizilmaydi. Traktor, vosita yoki daraxt ko'rinishi o'zgarsa, ularni yangilang: `npx vite build && npx vite preview --port 4199`, boshqa oynada `python3 tools/pics.py`, keyin yana `npx vite build`.
