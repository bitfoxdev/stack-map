// Intervyu savollari. Hozircha bitta namuna savol.

export const INTERVIEW = [
  {
    id: 'laravel-n-plus-one',
    stackId: 'laravel',
    level: 'Middle',
    topic: 'laravel/eloquent-n-plus-one',
    q: "Eloquent'da N+1 muammosi nima va uni qanday aniqlaysiz?",
    answer: [
      "N+1 — bu asosiy ro'yxat uchun 1 ta so'rov, keyin har bir element uchun relationni olishga yana N ta so'rov ketishi. Odatda sikl ichida `$user->posts` kabi lazy loading sabab bo'ladi.",
      "Aniqlash: Laravel Debugbar yoki Telescope'da so'rovlar sonini ko'rish, `DB::enableQueryLog()` bilan loglash, yoki development'da `Model::preventLazyLoading()` yoqib, lazy loading'da exception olish.",
      "Tuzatish: `with()` bilan eager loading, olingan kolleksiyada `load()`, faqat son kerak bo'lsa `withCount()`.",
    ],
  },
];
