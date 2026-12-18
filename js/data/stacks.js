// Stacklar ro'yxati. Kontent keyin to'ldiriladi: hozircha faqat Laravel'da bitta tayyor mavzu bor.
// topics[].ready === true bo'lgan mavzular ochiladi, qolganlari "Tez orada" holatida.

export const CATEGORIES = [
  { id: 'all', name: 'Barchasi' },
  { id: 'backend', name: 'Backend' },
  { id: 'data', name: "Ma'lumotlar" },
  { id: 'infra', name: 'Infratuzilma' },
  { id: 'quality', name: 'Sifat' },
  { id: 'process', name: 'Jarayon' },
];

const DARK_INK = '#111827';

export const STACKS = [
  { id: 'php', name: 'PHP', tag: '8.4+', mono: 'php', color: '#7377B8', category: 'backend',
    desc: "Tiplar, OOP, xotira, runtime va zamonaviy 8.4 imkoniyatlari.", topics: [] },
  { id: 'laravel', name: 'Laravel', tag: '12', mono: 'L', color: '#F05340', category: 'backend',
    desc: "Container, Eloquent, autentifikatsiya, navbat va ekotizim.",
    topics: [
      { id: 'eloquent-basics', title: "Eloquent: asosiy so'rovlar", level: 'Junior', minutes: 10 },
      { id: 'eloquent-n-plus-one', title: 'Eloquent: N+1 muammosi', level: 'Middle', minutes: 12, ready: true },
      { id: 'scopes-accessors', title: 'Scope va accessorlar', level: 'Middle', minutes: 10 },
      { id: 'queues-jobs', title: 'Queue va jobs', level: 'Senior', minutes: 15 },
    ] },
  { id: 'composer', name: 'Composer', tag: '2', mono: 'C', color: '#8A5A33', category: 'backend',
    desc: "Paket menejeri, PSR-4 autoload, versiyalash va optimizatsiya.", topics: [] },
  { id: 'sql', name: 'SQL', tag: '', mono: 'SQL', color: '#F59E0B', ink: DARK_INK, category: 'data',
    desc: "DDL, DML, JOIN, window funksiyalar va tranzaksiyalar.", topics: [] },
  { id: 'mysql', name: 'MySQL', tag: '8', mono: 'My', color: '#0E7490', category: 'data',
    desc: "InnoDB, indekslar, EXPLAIN va tranzaksiyalar.", topics: [] },
  { id: 'postgresql', name: 'PostgreSQL', tag: '16', mono: 'PG', color: '#336791', category: 'data',
    desc: "Indekslar, MVCC, tranzaksiyalar va so'rovlarni optimallashtirish.", topics: [] },
  { id: 'redis', name: 'Redis', tag: '7', mono: 'R', color: '#DC382D', category: 'data',
    desc: "Kesh, navbat, lock va tezlikni oshirish strategiyalari.", topics: [] },
  { id: 'git', name: 'Git', tag: '', mono: 'Git', color: '#F05033', category: 'process',
    desc: "Branch, merge, rebase va jamoaviy ishlash.", topics: [] },
  { id: 'gitlab', name: 'GitLab', tag: 'CI/CD', mono: 'GL', color: '#FC6D26', ink: DARK_INK, category: 'infra',
    desc: "Repository, merge request va CI/CD pipeline.", topics: [] },
  { id: 'github', name: 'GitHub', tag: 'Actions', mono: 'GH', color: '#6E5494', category: 'infra',
    desc: "Workflow'lar va avtomatik deploy.", topics: [] },
  { id: 'docker', name: 'Docker', tag: 'Compose', mono: 'DK', color: '#1D7FD1', category: 'infra',
    desc: "Konteynerlar, image, volume va tarmoq.", topics: [] },
  { id: 'nginx', name: 'Nginx', tag: '', mono: 'NX', color: '#009639', category: 'infra',
    desc: "Reverse proxy, FastCGI, HTTPS va xavfsizlik.", topics: [] },
  { id: 'php-fpm', name: 'PHP-FPM', tag: '', mono: 'FPM', color: '#5B5FC7', category: 'infra',
    desc: "Worker sozlash, OPcache va unumdorlik.", topics: [] },
  { id: 'linux', name: 'Linux', tag: 'Ubuntu', mono: 'LX', color: '#C2410C', category: 'infra',
    desc: "Server boshqaruvi, buyruqlar va bash.", topics: [] },
  { id: 'rabbitmq', name: 'RabbitMQ', tag: '3', mono: 'RQ', color: '#FF6600', ink: DARK_INK, category: 'backend',
    desc: "Xabarlar brokeri va event-driven arxitektura.", topics: [] },
  { id: 'horizon', name: 'Horizon', tag: 'Queues', mono: 'HZ', color: '#5B5BD6', category: 'backend',
    desc: "Laravel navbatlarini boshqarish va monitoring.", topics: [] },
  { id: 'pest', name: 'Pest', tag: '3', mono: 'Pe', color: '#E8890C', ink: DARK_INK, category: 'quality',
    desc: "Zamonaviy testlash va TDD.", topics: [] },
  { id: 'phpunit', name: 'PHPUnit', tag: '11', mono: 'PU', color: '#3C6E91', category: 'quality',
    desc: "Unit va integration testlar.", topics: [] },
  { id: 'phpstan', name: 'PHPStan', tag: 'Larastan', mono: 'St', color: '#4F5B93', category: 'quality',
    desc: "Statik tahlil va kod sifati.", topics: [] },
  { id: 'sentry', name: 'Sentry', tag: '', mono: 'Se', color: '#362D59', category: 'quality',
    desc: "Xatolarni kuzatish, log va monitoring.", topics: [] },
  { id: 'aws', name: 'AWS', tag: 'S3', mono: 'AWS', color: '#FF9900', ink: DARK_INK, category: 'infra',
    desc: "Bulut xizmatlari, S3, masshtablash va barqarorlik.", topics: [] },
  { id: 'api', name: 'API', tag: 'REST · OpenAPI', mono: 'API', color: '#0284C7', category: 'backend',
    desc: "API dizayni, REST, webhooklar va hujjatlashtirish.", topics: [] },
  { id: 'auth', name: 'Auth & Xavfsizlik', tag: 'OAuth 2.0 · JWT', mono: 'Au', color: '#DC2626', category: 'backend',
    desc: "Sanctum, OAuth, JWT va OWASP himoyasi.", topics: [] },
  { id: 'architecture', name: 'Arxitektura', tag: 'DDD · Clean', mono: 'AR', color: '#7C3AED', category: 'backend',
    desc: "DDD, Clean Architecture va tizim dizayni.", topics: [] },
  { id: 'team', name: 'Jamoa va jarayon', tag: 'Agile · Scrum', mono: 'JJ', color: '#0F766E', category: 'process',
    desc: "Agile, hujjatlashtirish, qaror qabul qilish va yetakchilik.", topics: [] },
];

// Logolar: Devicon (MIT), assets/logos/ ichida. Logosi yo'q stacklar harf belgisi bilan ko'rinadi.
const LOGO_FILES = {
  php: 'php.svg', laravel: 'laravel.svg', composer: 'composer.svg', mysql: 'mysql.svg', postgresql: 'postgresql.svg',
  redis: 'redis.svg', git: 'git.svg', gitlab: 'gitlab.svg', github: 'github.svg', docker: 'docker.svg', nginx: 'nginx-mark.svg',
  linux: 'linux.svg', rabbitmq: 'rabbitmq.svg', horizon: 'horizon.svg', pest: 'pest.svg', phpunit: 'phpunit.svg',
  phpstan: 'phpstan.png', sentry: 'sentry.svg', aws: 'amazonwebservices.svg',
};
// Yozuvli (keng) logolar doira ichida kengroq ko'rsatiladi
const WIDE_LOGOS = new Set(['phpunit', 'aws']);
for (const s of STACKS) {
  if (LOGO_FILES[s.id]) s.logo = `assets/logos/${LOGO_FILES[s.id]}`;
  if (WIDE_LOGOS.has(s.id)) s.logoWide = true;
}

// Kartalardagi oq belgilar: assets/logos/mono/ (Simple Icons CC0 va rasmiy logolarning oq varianti)
const MARK_FILES = {
  php: 'php.svg', laravel: 'laravel.svg', composer: 'composer.svg', mysql: 'mysql.svg', postgresql: 'postgresql.svg',
  redis: 'redis.svg', git: 'git.svg', gitlab: 'gitlab.svg', github: 'github.svg', docker: 'docker.svg', nginx: 'nginx.svg',
  linux: 'linux.svg', rabbitmq: 'rabbitmq.svg', horizon: 'horizon.svg', pest: 'pest.svg', phpunit: 'phpunit.svg',
  phpstan: 'phpstan.png', sentry: 'sentry.svg', aws: 'aws.svg',
};
const WIDE_MARKS = new Set(['phpunit', 'aws']);
for (const s of STACKS) {
  if (MARK_FILES[s.id]) s.mark = `assets/logos/mono/${MARK_FILES[s.id]}`;
  if (WIDE_MARKS.has(s.id)) s.markWide = true;
}

export const getStack = (id) => STACKS.find((s) => s.id === id);
export const topicKey = (stackId, topicId) => `${stackId}/${topicId}`;
