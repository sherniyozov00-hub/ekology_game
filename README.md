# Ecostan

Ekologik strategiya-jumboq. O'yinchi figuralarni 8×8 maydonga joylab ekotizim quradi, keyin hudud qurg'oqchilik, qum bo'roni va smogga dosh berishi kerak.

## Ishga tushirish

```bash
npm install
npm run dev      # brauzerda ochish
npm test         # o'yin qoidalari testlari
npm run build    # dist/index.html, bitta tayyor fayl
```

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `src/config.ts` | Balans raqamlari va hududlar. O'yinni sozlash uchun shu fayl yetadi |
| `src/engine.ts` | O'yin qoidalari: koloda, sinergiyalar, ofatlar, mukofot |
| `src/tiles.ts` | Kataklar va belgilar rasmi (SVG) |
| `src/main.ts` | Ekranlar va boshqaruv |
| `test/engine.test.ts` | Qoidalar testlari |

## Hujjatda ochiq qolgan joylar: vaqtincha qarorlar

- 1-faza koloda tugaganda yoki o'yinchi "Sinovni boshlash"ni bosganda tugaydi.
- Sinergiya atrofdagi 8 ta katakka ta'sir qiladi. Daryolar faqat yon tomondan ulanadi.
- Havo qalqoni "Tozalash"ga berilgan energiyadan hosil bo'ladi.
- Energiya har bosqich oldidan alohida taqsimlanadi: nasos, bo'ron, so'ng ishlab chiqarish va tozalash.
- Bo'ron kuchi butun maydon kataklari soniga bog'liq. U yuqoridan pastga yuradi, har bir ustun alohida hisoblanadi.
- Barcha raqamlar boshlang'ich taxmin, o'ynab ko'rib to'g'rilanadi.

## Keyingi qadam

Capacitor orqali Android ilovasi.
