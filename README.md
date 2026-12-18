# Stack Map

Senior PHP / Laravel dasturchilar uchun texnologiyalar xaritasi: stacklar, mavzular, intervyu savollari va testlar.

Oddiy statik sayt: HTML + CSS + JavaScript (ES modules), build kerak emas. Firebase (Google Auth + Firestore) CDN orqali ulanadi. Sahifalar hash routing bilan ishlaydi (`#/stacks`, `#/login`), shuning uchun Vercel'da qo'shimcha sozlama kerak emas.

## Ishga tushirish (lokal)

ES modules `file://` orqali ishlamaydi, kichik server kerak. Papka ichida:

```bash
npx serve .
# yoki
python -m http.server 5173
```

Keyin brauzerda `http://localhost:5173` (yoki `serve` ko'rsatgan manzil).

Firebase sozlanmagan bo'lsa ham sayt ishlaydi: mehmon rejimida progress brauzerda (localStorage) saqlanadi.

## Fayllar

```
index.html              asosiy sahifa (header, footer, app konteyneri)
css/styles.css          dizayn tokenlari (dark / light) va barcha stillar
js/app.js               router va sahifalar
js/store.js             Google Auth + Firestore, mehmon rejimi (localStorage)
js/utils.js             yordamchilar, PHP kod rangi
js/firebase-config.js   Firebase sozlamalari (to'ldirish kerak)
js/data/stacks.js       25 ta stack va ularning mavzulari ro'yxati
js/data/topics.js       mavzu matnlari
js/data/quizzes.js      mavzu testlari
js/data/interview.js    intervyu savollari
firestore.rules         Firestore xavfsizlik qoidalari
assets/                 hero rasmi, favicon
```

## Sahifalar

| Manzil | Sahifa |
| --- | --- |
| `#/` | Bosh sahifa |
| `#/stacks` | Stacklar (qidiruv, kategoriya filtri) |
| `#/stacks/laravel` | Stack sahifasi, mavzular ro'yxati |
| `#/stacks/laravel/eloquent-n-plus-one` | Mavzu sahifasi (namuna) |
| `#/quiz/laravel/eloquent-n-plus-one` | Mavzu testi (A–D, Enter) |
| `#/quiz/mistakes` | Xatolarni takrorlash |
| `#/tests` | Testlar, natijalar, xatolar |
| `#/interview` | Intervyu savollari |
| `#/login` | Google bilan kirish |
| `#/profile` | Profil, progress, chiqish |

Dark / light: header'dagi tugma, tanlov brauzerda eslab qolinadi.

---

## 1. Login — Google Auth

- Kirish faqat **Google hisobi** orqali (Firebase Authentication, Google provider).
- "Mehmon sifatida davom etish": progress brauzerda saqlanadi, Google bilan kirgandan keyin Firestore'ga ko'chiriladi.
- Kirgandan keyin header'da Google avatari, profil sahifasida "Chiqish".

**Sozlash**
1. [Firebase Console](https://console.firebase.google.com) → yangi loyiha.
2. Project settings → Your apps → **Web app** qo'shing, konfiguratsiyani `js/firebase-config.js` ga ko'chiring.
3. Authentication → Sign-in method → **Google** ni yoqing.
4. Authentication → Settings → **Authorized domains** ga `mystackmap.vercel.app` ni qo'shing (`localhost` odatda bor).

## 2. Baza va statistika — Firestore

Har bir foydalanuvchi faqat o'z hujjatlarini o'qiydi va yozadi (`firestore.rules`).

```
users/{uid}
  name, email, photoURL, createdAt, lastLoginAt

users/{uid}/progress/{stackId__topicId}
  topicKey, stackId, status ("started" | "done"), updatedAt

users/{uid}/attempts/{attemptId}
  quizKey, title, total, correct, questionIds[], wrongQuestionIds[], startedAt, finishedAt
```

- Mavzu ochilganda `started`, "Tugatdim" bosilganda `done`.
- Har bir test urinishi saqlanadi; oxirgi javobi xato bo'lgan savollar "Xatolarim" bo'limiga tushadi.

**Sozlash**
1. Firestore Database → **Create database** (production mode).
2. Rules bo'limiga `firestore.rules` mazmunini qo'ying va **Publish** qiling.

## 3. Stacklar va kontent

25 ta stack `js/data/stacks.js` da. Hozircha bitta tayyor mavzu:

- Laravel → **Eloquent: N+1 muammosi** (Middle, ~12 daqiqa)
- 5 ta test savoli, 1 ta intervyu savoli

Boshqa mavzular ro'yxatda "Tez orada" bo'lib turadi.

**Yangi mavzu qo'shish**
1. `js/data/stacks.js` — stackning `topics` ro'yxatiga mavzu qo'shing va `ready: true` qiling.
2. `js/data/topics.js` — `'<stackId>/<topicId>'` kaliti bilan matn va kod bo'limlari.
3. `js/data/quizzes.js` — shu kalit bilan savollar (har biriga noyob `id`).
4. `js/data/interview.js` — kerak bo'lsa intervyu savoli.

## Deploy (Vercel)

Papkani Git repo qilib Vercel'ga ulang: Framework — **Other**, build command bo'sh, output directory — `.` (root).

## Keyingi qadamlar

1. Firebase loyihasini yaratib, `js/firebase-config.js` ni to'ldirish
2. Kontentni to'ldirish (mavzular, testlar, intervyu savollari)
3. Kontent ko'paygach, uni JSON/Markdown fayllarga yoki Firestore'ga ko'chirishni ko'rib chiqish
