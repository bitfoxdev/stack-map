// Mavzu kontenti. Kalit: "<stackId>/<topicId>".
// Matnda `backtick` ichidagi qism inline kod bo'lib chiqadi.

export const TOPICS = {
  'laravel/eloquent-n-plus-one': {
    intro: "Relationlarni sikl ichida yuklasangiz, har bir element uchun alohida so'rov ketadi. Bu mavzu uni qanday aniqlash va `with()` bilan tuzatishni ko'rsatadi.",
    sections: [
      {
        title: 'Muammo',
        text: "Quyidagi kod har bir `$user` uchun `posts` ni alohida so'rov bilan oladi. 100 ta foydalanuvchi bo'lsa, 1 + 100 = 101 ta so'rov ketadi.",
        file: 'UserController.php',
        code: `$users = User::all();

foreach ($users as $user) {
    echo $user->posts->count(); // har safar yangi so'rov
}`,
      },
      {
        title: 'Yechim: eager loading',
        text: "Relationni `with()` bilan oldindan yuklang. Laravel barcha foydalanuvchilar uchun postlarni bitta qo'shimcha so'rovda oladi: jami 2 ta so'rov.",
        file: 'UserController.php',
        code: `$users = User::with('posts')->get();

foreach ($users as $user) {
    echo $user->posts->count(); // qo'shimcha so'rov yo'q
}`,
      },
      {
        title: "Kolleksiya allaqachon olingan bo'lsa",
        text: "Modellar olingandan keyin ham `load()` bilan relationni bitta so'rovda yuklash mumkin.",
        file: 'UserController.php',
        code: `$users = User::all();

$users->load('posts');`,
      },
      {
        title: "Faqat son kerak bo'lsa",
        text: "Postlarning o'zi emas, faqat soni kerak bo'lsa, `withCount()` har bir modelga `posts_count` ustunini qo'shadi.",
        file: 'UserController.php',
        code: `$users = User::withCount('posts')->get();

foreach ($users as $user) {
    echo $user->posts_count;
}`,
      },
      {
        title: "Development'da oldini olish",
        text: "`Model::preventLazyLoading()` lazy loading bo'lganda exception chiqaradi. Uni production bo'lmagan muhitda yoqing.",
        file: 'AppServiceProvider.php',
        code: `// AppServiceProvider::boot()
Model::preventLazyLoading(! app()->isProduction());`,
      },
    ],
    note: "So'rovlar sonini doim tekshiring: Laravel Debugbar yoki `DB::enableQueryLog()` yordam beradi.",
  },
};
