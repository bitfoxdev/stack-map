// Mavzu testlari. answer: to'g'ri variant indeksi (0 = A).

export const QUIZZES = {
  'laravel/eloquent-n-plus-one': [
    {
      id: 'n1-q1',
      q: "`User::all()` dan keyin sikl ichida har bir `$user->posts` ga murojaat qilinsa, 100 ta foydalanuvchida nechta so'rov ketadi?",
      options: ['1', '2', '100', '101'],
      answer: 3,
      explain: "1 ta so'rov foydalanuvchilar uchun va har bir foydalanuvchining postlari uchun 100 ta: jami 101.",
    },
    {
      id: 'n1-q2',
      q: "Relationni oldindan yuklab, N+1 ni oldini oladigan metod qaysi?",
      options: ['`with()`', '`pluck()`', '`first()`', '`toArray()`'],
      answer: 0,
      explain: "`with('posts')` relationni eager load qiladi: postlar bitta qo'shimcha so'rovda olinadi.",
    },
    {
      id: 'n1-q3',
      q: "Kolleksiya allaqachon olingan bo'lsa, relationni keyin bitta so'rovda qanday yuklaysiz?",
      options: ["`$users->load('posts')`", '`$users->refresh()`', '`$users->fresh()`', "`$users->each->posts`"],
      answer: 0,
      explain: "`load()` mavjud kolleksiyaga relationni eager load qiladi (lazy eager loading).",
    },
    {
      id: 'n1-q4',
      q: "Development muhitida lazy loading bo'lganda exception chiqarish uchun nima ishlatiladi?",
      options: ['`Model::preventLazyLoading()`', '`DB::disableQueryLog()`', '`Model::unguard()`', "`config('database.lazy')`"],
      answer: 0,
      explain: "`Model::preventLazyLoading(! app()->isProduction())` odatda `AppServiceProvider::boot()` ichida yoziladi.",
    },
    {
      id: 'n1-q5',
      q: "Har bir foydalanuvchining faqat postlar soni kerak. Eng samarali usul qaysi?",
      options: [
        "`User::withCount('posts')`",
        "`User::with('posts')` va keyin `->count()`",
        "Sikl ichida `$user->posts()->count()`",
        '`User::all()` va keyin `->count()`',
      ],
      answer: 0,
      explain: "`withCount()` sonni SQL'da hisoblaydi va `posts_count` ustunini qo'shadi, postlarning o'zini yuklamaydi.",
    },
  ],
};
