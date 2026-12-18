import * as store from './store.js';
import { STACKS, CATEGORIES, getStack, topicKey } from './data/stacks.js';
import { TOPICS } from './data/topics.js';
import { QUIZZES } from './data/quizzes.js';
import { INTERVIEW } from './data/interview.js';
import { esc, rich, codeWindow, formatDate, pct, toast, ICONS } from './utils.js';

const app = document.getElementById('app');
const topbar = document.getElementById('topbar');
let currentView = null;

/* ---------- yordamchilar ---------- */

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [p, qs = ''] = raw.split('?');
  return { path: p.replace(/\/+$/, '') || '/', query: new URLSearchParams(qs) };
}

const getTheme = () => (document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
function setTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem('sm-theme', t); } catch (e) { /* storage yopiq */ }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#F3F8FF' : '#0A1426');
  renderHeader();
  if (document.body.classList.contains('is-auth')) { render(); app.querySelector('[data-action="theme"]')?.focus(); return; }
  topbar.querySelector('[data-action="theme"]')?.focus();
}

const initials = (u) => (u.displayName || u.email || '?').trim().charAt(0).toUpperCase();
const allQuestions = () => Object.entries(QUIZZES).flatMap(([key, qs]) => {
  const m = topicMeta(key);
  return qs.map((q) => ({ ...q, key, stackId: m?.stack.id || key.split('/')[0], level: q.level || m?.topic.level || 'Middle' }));
});

function topicMeta(key) {
  const [sid, tid] = key.split('/');
  const stack = getStack(sid);
  const topic = stack?.topics.find((t) => t.id === tid);
  return stack && topic ? { stack, topic } : null;
}
const quizTitle = (key) => (key === 'custom' ? customQuiz?.title || 'Test'
  : key === 'mistakes' ? 'Xatolarim' : topicMeta(key)?.topic.title || key);

function stackProgress(s) {
  const p = store.getData().progress;
  const total = s.topics.length;
  const done = s.topics.filter((t) => p[topicKey(s.id, t.id)]?.status === 'done').length;
  return { done, total, pct: pct(done, total) };
}

function bestScore(attempts) {
  return attempts.length ? Math.max(...attempts.map((a) => pct(a.correct, a.total))) : null;
}

function onWriteError(err) {
  console.error(err);
  toast("Saqlab bo'lmadi. Internet yoki Firebase sozlamalarini tekshiring.");
}

function progressBar(value, label) {
  return `<div class="progress" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"><span style="width:${value}%"></span></div>`;
}

function logoMarkup(s) {
  if (s.logo) return `<img src="${s.logo}" alt=""${s.logoWide ? ' class="wide"' : ''} loading="lazy">`;
  if (RM_ICONS[s.id]) return RM_ICONS[s.id].replace('<svg ', `<svg style="color:${s.color}" `);
  return '';
}

function stackTile(s, extra = '') {
  let mark;
  let ghost = '';
  if (s.mark) {
    mark = `<img class="tile-mark${s.markWide ? ' wide' : ''}" src="${s.mark}" alt="" loading="lazy">`;
    ghost = `<img class="tile-ghost" src="${s.mark}" alt="" loading="lazy">`;
  } else if (RM_ICONS[s.id]) {
    mark = RM_ICONS[s.id].replace('<svg ', '<svg class="tile-mark" ');
    ghost = RM_ICONS[s.id].replace('<svg ', '<svg class="tile-ghost" ');
  } else {
    mark = `<span class="tile-mono">${esc(s.mono)}</span>`;
  }
  return `<div class="stack-tile" style="--c:${s.color}${extra}" aria-hidden="true">${ghost}${mark}</div>`;
}

const BOOK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.5C4.5 4 7.5 4 12 6c4.5-2 7.5-2 10-.5V19c-2.5-1.5-5.5-1.5-10 .5-4.5-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/></svg>';
const ARROW_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

function stackCard(s) {
  const { done, total, pct: p } = stackProgress(s);
  return `<a class="stack-card" href="#/stacks/${s.id}" style="--c:${s.color}">
    ${stackTile(s)}
    <div class="stack-body">
      <div class="stack-title"><h3>${esc(s.name)}</h3>${s.tag ? `<span class="stack-tag mono">${esc(s.tag)}</span>` : ''}</div>
      <p class="stack-desc">${esc(s.desc)}</p>
      <div class="stack-foot">
        <span class="stack-count">${BOOK_ICON}${total ? `${total} mavzu` : 'Tez orada'}${done ? ` <span class="pct">· ${p}%</span>` : ''}</span>
        <span class="stack-go">${ARROW_ICON}</span>
      </div>
    </div>
  </a>`;
}

function attemptsList(attempts, limit = 10) {
  if (!attempts.length) {
    return `<p class="muted" style="margin:8px 0 0">Hali urinish yo'q. Birinchi testdan keyin natija shu yerda chiqadi.</p>`;
  }
  return `<div style="margin-top:8px">${attempts.slice(0, limit).map((a) => `
    <div class="list-row">
      <div><strong>${esc(a.title || quizTitle(a.quizKey))}</strong><div class="muted small">${esc(formatDate(a.finishedAt))}</div></div>
      <span class="mono">${a.correct} / ${a.total}</span>
    </div>`).join('')}</div>`;
}

/* ---------- header ---------- */

function renderHeader() {
  const { path } = parseHash();
  const u = store.getUser();
  const items = [['/', 'Bosh sahifa'], ['/stacks', 'Stacklar'], ['/interview', 'Intervyu'], ['/tests', 'Testlar']];
  const isActive = (h) => (h === '/' ? path === '/' : path === h || path.startsWith(h + '/') || (h === '/tests' && path.startsWith('/quiz')));
  const theme = getTheme();
  let account;
  if (!store.isAuthReady()) account = '<span class="avatar avatar-skeleton" aria-hidden="true"></span>';
  else if (u) account = `<a class="avatar" href="#/profile" aria-label="Profil">${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : esc(initials(u))}</a>`;
  else account = path === '/login' ? '' : '<a class="btn btn-primary btn-sm" href="#/login">Kirish</a>';

  topbar.innerHTML = `<div class="container topbar-inner">
    <a class="brand" href="#/"><span class="brand-mark" aria-hidden="true">S</span><span>Stack<span class="accent">Map</span></span></a>
    <nav class="nav" aria-label="Asosiy menyu">${items.map(([h, l]) => `<a href="#${h}"${isActive(h) ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
    <div class="topbar-actions">
      <button class="icon-btn" type="button" data-action="theme" aria-label="${theme === 'dark' ? "Yorug' mavzuga o'tish" : "Qorong'i mavzuga o'tish"}">${theme === 'dark' ? ICONS.sun : ICONS.moon}</button>
      ${account}
    </div>
  </div>`;
}

/* ---------- sahifalar ---------- */

const SVG_ATTR = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const RM_ICONS = {
  sql: `<svg ${SVG_ATTR}><ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>`,
  'php-fpm': `<svg ${SVG_ATTR}><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg>`,
  api: `<svg ${SVG_ATTR}><path d="M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0zM12 17v5"/></svg>`,
  auth: `<svg ${SVG_ATTR}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>`,
  architecture: `<svg ${SVG_ATTR}><path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/></svg>`,
  team: `<svg ${SVG_ATTR}><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.4 3.5 5.2"/></svg>`,
};

function nodeVisual(s) {
  if (s.logo) return `<img src="${s.logo}" alt=""${s.logoWide ? ' class="wide"' : ''} loading="lazy">`;
  if (RM_ICONS[s.id]) return RM_ICONS[s.id];
  return `<span class="rm-mono">${esc(s.mono)}</span>`;
}

// "Ilon" ko'rinishidagi yo'l xaritasi: qatorlar navbat bilan chapdan o'ngga va o'ngdan chapga
function roadmapHtml() {
  const COLS = 5;
  const rows = Math.ceil(STACKS.length / COLS);
  const prog = store.getData().progress;
  const nodes = STACKS.map((s, i) => {
    const r = Math.floor(i / COLS);
    const k = i % COLS;
    const c = r % 2 === 0 ? k + 1 : COLS - k;
    const sp = stackProgress(s);
    const state = sp.total && sp.done === sp.total ? 'done'
      : s.topics.some((t) => prog[topicKey(s.id, t.id)]) ? 'started' : '';
    const flag = i === 0 ? 'Boshlanish' : i === STACKS.length - 1 ? 'Maqsad' : '';
    const stateText = state === 'done' ? ', tugatilgan' : state === 'started' ? ', boshlangan' : '';
    return `<a class="rm-node${state ? ' is-' + state : ''}" href="#/stacks/${s.id}" style="--c:${c};--r:${r + 1}"
        aria-label="${esc(s.name)}, ${sp.total ? sp.total + ' mavzu' : 'tez orada'}${stateText}">
      ${flag ? `<span class="rm-flag mono" aria-hidden="true">${flag}</span>` : ''}
      <span class="rm-circle" aria-hidden="true">${nodeVisual(s)}</span>
      <span class="rm-text" aria-hidden="true"><span class="rm-name">${esc(s.name)}</span><span class="rm-meta">${sp.total ? `${sp.total} mavzu` : 'Tez orada'}</span></span>
    </a>`;
  }).join('');
  return `<nav class="roadmap" aria-label="Yo'l xaritasi"><svg class="rm-svg" aria-hidden="true" focusable="false"><path class="rm-track"/><path class="rm-dashline"/><path class="rm-comet"/></svg>${nodes}</nav>`;
}


// Xarita bo'ylab yuguradigan chiziq va yonib-o'chadigan tugunlar
let roadmapCtl = null;
function stopRoadmap() { roadmapCtl?.stop(); roadmapCtl = null; }

function startRoadmap() {
  const root = app.querySelector('.roadmap');
  if (!root) return null;
  const svg = root.querySelector('.rm-svg');
  const track = svg.querySelector('.rm-track');
  const dash = svg.querySelector('.rm-dashline');
  const comet = svg.querySelector('.rm-comet');
  const nodes = [...root.querySelectorAll('.rm-node')];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SPEED = 240;   // px / soniya
  const COMET = 150;   // yuguruvchi chiziq uzunligi
  let TRAIL = 480;     // tugun qancha masofa yonib turadi (telefonda qisqaroq)
  let dists = [];
  let total = 0;
  let head = 0;
  let last = 0;
  let raf = 0;
  let visible = true;
  let alive = true;

  function layout() {
    const rb = root.getBoundingClientRect();
    if (!rb.width) return;
    const pts = nodes.map((n) => {
      const c = n.querySelector('.rm-circle').getBoundingClientRect();
      return [c.left + c.width / 2 - rb.left, c.top + c.height / 2 - rb.top];
    });
    svg.setAttribute('width', rb.width);
    svg.setAttribute('height', rb.height);
    svg.setAttribute('viewBox', `0 0 ${rb.width} ${rb.height}`);
    // Telefonda xarita bitta ustun: tugunlar to'g'ri chiziq bilan ulanadi
    const vertical = getComputedStyle(root).display !== 'grid';
    TRAIL = vertical ? 240 : 480;
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    dists = [0];
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x, y] = pts[i];
      if (vertical || Math.abs(y - y0) < 1) {
        d += ` L${x} ${y}`;
      } else {
        const dir = x0 > rb.width / 2 ? 1 : -1;
        const k = Math.min(110, Math.abs(y - y0) * 0.75);
        d += ` C${x0 + dir * k} ${y0} ${x + dir * k} ${y} ${x} ${y}`;
      }
      track.setAttribute('d', d);
      dists.push(track.getTotalLength());
    }
    dash.setAttribute('d', d);
    comet.setAttribute('d', d);
    total = track.getTotalLength();
    comet.style.strokeDasharray = `${COMET} ${total + COMET}`;
    comet.style.strokeDashoffset = String(COMET - head);
  }

  function light(i, on) {
    const n = nodes[i];
    if (n._lit === on) return;
    n._lit = on;
    n.classList.toggle('lit', on);
  }

  function frame(now) {
    if (!alive) return;
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    head += (SPEED * dt) / 1000;
    if (head > total + TRAIL) head = 0;
    comet.style.strokeDashoffset = String(COMET - head);
    for (let i = 0; i < nodes.length; i++) {
      const delta = head - dists[i];
      light(i, delta >= 0 && delta < TRAIL);
    }
    raf = requestAnimationFrame(frame);
  }

  function play() {
    if (raf || !alive || reduce.matches || !visible) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }
  function pause() {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  function onReduceChange() {
    if (reduce.matches) {
      pause();
      comet.style.opacity = '0';
      nodes.forEach((n, i) => light(i, false));
    } else {
      comet.style.opacity = '';
      play();
    }
  }

  layout();
  onReduceChange();
  const ro = new ResizeObserver(() => layout());
  ro.observe(root);
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) play(); else pause();
  });
  io.observe(root);
  reduce.addEventListener('change', onReduceChange);
  document.fonts?.ready.then(() => alive && layout());

  return {
    stop() {
      alive = false;
      pause();
      ro.disconnect();
      io.disconnect();
      reduce.removeEventListener('change', onReduceChange);
    },
  };
}

function viewHome() {
  const plannedTopics = STACKS.reduce((n, s) => n + s.topics.length, 0);
  const faq = [
    ['Progress qayerda saqlanadi?', "Google bilan kirsangiz, progress va test natijalari Firebase'da hisobingizga bog'lanadi va har qurilmada ko'rinadi. Kirmasangiz, shu brauzerda saqlanadi; keyin kirganingizda hisobingizga ko'chiriladi."],
    ['Kirish shartmi?', "Yo'q. Mehmon sifatida ham mavzularni o'qish va test topshirish mumkin."],
    ['Qaysi darajalar bor?', "Junior, Middle va Senior. Har bir mavzu va savolda darajasi ko'rsatilgan."],
    ["Barcha darslar to'liqmi?", "Hozircha namuna sifatida bitta mavzu tayyor: Laravel → Eloquent: N+1 muammosi. Qolganlari bosqichma-bosqich qo'shiladi."],
  ];
  return {
    title: null,
    html: `<div class="container">
      <section class="hero">
        <div>
          <h1>Texnologiyalar xaritasi, bir joyda</h1>
          <p class="hero-lead">Darslar, kod misollari, intervyu savollari va testlar. Stackni tanlang va mavzularni belgilab boring.</p>
        </div>
        <div class="hero-visual"><img src="assets/hero.webp" width="1152" height="768" alt="Laptop va PHP, Laravel, Python, Nginx, PostgreSQL, Redis belgilari"></div>
      </section>

      <section class="stats" aria-label="Statistika">
        <div><strong>${STACKS.length}</strong><span>stack</span></div>
        <div><strong>${plannedTopics}</strong><span>mavzu</span></div>
        <div><strong>${allQuestions().length}</strong><span>test savoli</span></div>
        <div><strong>${INTERVIEW.length}</strong><span>intervyu savoli</span></div>
      </section>

      <section class="section">
        <div class="section-head">
          <div><h2>Yo'l xaritasi</h2><p>PHP'dan jamoa jarayonlarigacha: ${STACKS.length} bosqich. Bosqichni bosib, mavzularini oching.</p></div>
          <a class="link" href="#/stacks">Ro'yxat ko'rinishi →</a>
        </div>
        ${roadmapHtml()}
      </section>


      <section class="section">
        <div class="section-head"><div><h2>Qanday ishlaydi</h2><p>Uch qadam: tanlang, o'rganing, sinang.</p></div></div>
        <div class="grid-3">
          <div class="card step"><div class="step-num">1</div><h3>Stackni tanlang</h3><p>PHP, Laravel, Redis, Docker yoki boshqa texnologiya. Har stack o'z mavzularini jamlaydi.</p></div>
          <div class="card step"><div class="step-num">2</div><h3>Mavzuni o'rganing</h3><p>Tushuntirish, kod misollari va odatiy xatolar. O'qib bo'lgach "Tugatdim" deb belgilang.</p></div>
          <div class="card step"><div class="step-num">3</div><h3>Test va intervyu</h3><p>Mavzu testi va intervyu savollari bilimni mustahkamlaydi. Xatolar alohida yig'iladi.</p></div>
        </div>
      </section>

      <section class="section faq" style="padding-bottom:72px">
        <h2>Savol-javob</h2>
        ${faq.map(([q, a]) => `<details class="disclosure"><summary>${esc(q)}</summary><div class="disclosure-body"><p>${esc(a)}</p></div></details>`).join('')}
      </section>
    </div>`,
    mount() { roadmapCtl = startRoadmap(); },
  };
}

const stacksUI = { cat: 'all', q: '' };

function filteredStacks() {
  const q = stacksUI.q.trim().toLowerCase();
  return STACKS.filter((s) => (stacksUI.cat === 'all' || s.category === stacksUI.cat)
    && (!q || `${s.name} ${s.tag} ${s.desc}`.toLowerCase().includes(q)));
}
function stacksResults() {
  const list = filteredStacks();
  if (!list.length) {
    return `<div class="card empty"><h3>Hech narsa topilmadi</h3><p>Boshqa so'z bilan qidiring yoki filtrni "Barchasi"ga qaytaring.</p></div>`;
  }
  return `<div class="grid">${list.map(stackCard).join('')}</div><p class="result-line">Ko'rsatilgan: ${list.length} / ${STACKS.length} stack</p>`;
}
function stackPills() {
  return CATEGORIES.map((c) => {
    const n = c.id === 'all' ? STACKS.length : STACKS.filter((s) => s.category === c.id).length;
    return `<button type="button" class="pill" data-cat="${c.id}" aria-pressed="${stacksUI.cat === c.id}">${esc(c.name)}<span class="count">${n}</span></button>`;
  }).join('');
}

function viewStacks(ctx) {
  if (ctx.nav) { stacksUI.q = ctx.query.get('q') || ''; stacksUI.cat = 'all'; }
  return {
    title: 'Stacklar',
    html: `<div class="container">
      <div class="page-head">
        <div><h1>Stacklar</h1><p>Texnologiyani tanlang: unga bog'liq mavzular va progressingiz shu yerda.</p></div>
        <div class="searchbar searchbar-sm" role="search">
          <label class="sr-only" for="stack-q">Stack qidirish</label>
          <input id="stack-q" type="search" placeholder="Stack qidiring…" value="${esc(stacksUI.q)}" autocomplete="off">
        </div>
      </div>
      <div class="pills" role="group" aria-label="Kategoriya" id="stack-pills">${stackPills()}</div>
      <div class="page-body" style="margin-top:28px" id="stack-results" aria-live="polite">${stacksResults()}</div>
    </div>`,
    mount() {
      const input = app.querySelector('#stack-q');
      const results = app.querySelector('#stack-results');
      const pills = app.querySelector('#stack-pills');
      input.addEventListener('input', () => { stacksUI.q = input.value; results.innerHTML = stacksResults(); });
      pills.addEventListener('click', (e) => {
        const b = e.target.closest('[data-cat]');
        if (!b) return;
        stacksUI.cat = b.dataset.cat;
        pills.innerHTML = stackPills();
        pills.querySelector(`[data-cat="${stacksUI.cat}"]`)?.focus();
        results.innerHTML = stacksResults();
      });
    },
  };
}

function viewStack(ctx, id) {
  const s = getStack(id);
  if (!s) return viewNotFound();
  const { done, total, pct: p } = stackProgress(s);
  const prog = store.getData().progress;

  const rows = total ? s.topics.map((t) => {
    const key = topicKey(s.id, t.id);
    const meta = `${t.level} · ${t.minutes} daqiqa${QUIZZES[key] ? ` · ${QUIZZES[key].length} ta test` : ''}`;
    if (!t.ready) {
      return `<div class="topic-row soon"><div><h3>${esc(t.title)}</h3><div class="meta">${esc(meta)}</div></div><span class="chip chip-outline">Tez orada</span></div>`;
    }
    const st = prog[key]?.status;
    const status = st === 'done' ? '<span class="status-done">Tugatilgan ✓</span>'
      : st === 'started' ? '<span class="status-started">Boshlangan</span>'
      : '<span class="link">Boshlash →</span>';
    return `<a class="topic-row" href="#/stacks/${s.id}/${t.id}"><div><h3>${esc(t.title)}</h3><div class="meta">${esc(meta)}</div></div>${status}</a>`;
  }).join('') : `<div class="card empty">
      <h3>Mavzular tez orada qo'shiladi</h3>
      <p>Hozircha namuna sifatida Laravel stackida bitta mavzu tayyor.</p>
      <a class="btn btn-primary" style="margin-top:12px" href="#/stacks/laravel/eloquent-n-plus-one">Namuna mavzuni ochish</a>
    </div>`;

  return {
    title: s.name,
    html: `<div class="container page-body">
      <nav class="crumbs" aria-label="Yo'l" style="padding-top:32px"><a href="#/stacks">Stacklar</a><span aria-hidden="true">/</span><span aria-current="page">${esc(s.name)}</span></nav>
      <div class="stack-hero">
        ${stackTile(s)}
        <div>
          <h1 class="stack-name">${esc(s.name)}</h1>
          ${s.tag ? `<div class="chips" style="margin-top:8px"><span class="chip chip-outline mono">${esc(s.tag)}</span></div>` : ''}
          <p class="muted" style="margin:10px 0 0;font-size:17px">${esc(s.desc)}</p>
        </div>
      </div>
      <div class="stack-layout">
        <div><h2 class="block-title">Mavzular</h2>${rows}</div>
        <aside class="card">
          <div class="card-label">Progress</div>
          <div class="row" style="margin-top:8px"><strong style="font-size:30px">${p}%</strong><span class="mono muted small">${done} / ${total} mavzu</span></div>
          <div style="margin-top:14px">${progressBar(p, `${s.name} progressi`)}</div>
        </aside>
      </div>
    </div>`,
  };
}

function viewTopic(ctx, sid, tid) {
  const s = getStack(sid);
  const t = s?.topics.find((x) => x.id === tid);
  const key = topicKey(sid, tid);
  const content = TOPICS[key];
  if (!s || !t || !t.ready || !content) return viewNotFound();

  const st = store.getData().progress[key]?.status;
  const sp = stackProgress(s);
  const quiz = QUIZZES[key];
  const iv = INTERVIEW.find((x) => x.topic === key);
  const ready = s.topics.filter((x) => x.ready);
  const idx = ready.findIndex((x) => x.id === tid);
  const prev = ready[idx - 1];

  const topicLinks = s.topics.map((x) => {
    const k = topicKey(s.id, x.id);
    if (x.id === tid) return `<span class="current" aria-current="page">${esc(x.title)}<span class="mono small">hozir</span></span>`;
    if (!x.ready) return `<span class="soon">${esc(x.title)}<span class="small">tez orada</span></span>`;
    const done = store.getData().progress[k]?.status === 'done';
    return `<a href="#/stacks/${s.id}/${x.id}">${esc(x.title)}${done ? '<span class="status-done">✓</span>' : ''}</a>`;
  }).join('');

  return {
    title: t.title,
    html: `<div class="container"><div class="topic-layout">
      <article class="topic-main">
        <div>
          <nav class="crumbs" aria-label="Yo'l"><a href="#/stacks">Stacklar</a><span aria-hidden="true">/</span><a href="#/stacks/${s.id}">${esc(s.name)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(t.title)}</span></nav>
          <div class="chips" style="margin-top:20px">
            <span class="chip chip-accent">${esc(s.name)}</span>
            <span class="chip chip-outline">${esc(t.level)}</span>
            <span class="chip chip-outline">${t.minutes} daqiqa</span>
          </div>
          <h1>${esc(t.title)}</h1>
          <p class="topic-intro">${rich(content.intro)}</p>
        </div>

        ${content.sections.map((sec) => `<section class="card topic-section">
          <h2>${esc(sec.title)}</h2>
          <p>${rich(sec.text)}</p>
          ${sec.code ? codeWindow(sec.code, sec.file) : ''}
        </section>`).join('')}

        ${content.note ? `<aside class="note"><div class="note-icon" aria-hidden="true">!</div><div><strong>Eslatma</strong><p>${rich(content.note)}</p></div></aside>` : ''}

        <div class="topic-foot">
          <div class="pager">${prev
            ? `<a href="#/stacks/${s.id}/${prev.id}"><small>Oldingi mavzu</small><strong>← ${esc(prev.title)}</strong></a>`
            : `<a href="#/stacks/${s.id}"><small>Stack</small><strong>← ${esc(s.name)} mavzulari</strong></a>`}</div>
          <div class="actions">
            ${iv ? '<a class="btn btn-outline" href="#/interview">Intervyu savoli</a>' : ''}
            <button type="button" class="btn ${st === 'done' ? 'btn-outline' : 'btn-primary'}" data-action="toggleDone" aria-pressed="${st === 'done'}">${st === 'done' ? 'Tugatildi ✓' : 'Tugatdim ✓'}</button>
          </div>
        </div>
      </article>

      <aside class="topic-aside">
        <div class="card">
          <div class="card-label">${esc(s.name)} progressi</div>
          <div class="row" style="margin-top:8px"><strong style="font-size:30px">${sp.pct}%</strong><span class="mono muted small">${sp.done} / ${sp.total} mavzu</span></div>
          <div style="margin-top:14px">${progressBar(sp.pct, `${s.name} progressi`)}</div>
        </div>
        <nav class="card" aria-label="Mavzular"><div class="card-label">Mavzular</div><div class="topic-list">${topicLinks}</div></nav>
        ${quiz ? `<div class="card">
          <h2 style="font-size:16px">Mavzu testi</h2>
          <p class="muted small" style="margin:6px 0 16px">${quiz.length} ta savol, har biridan keyin izoh.</p>
          <a class="btn btn-primary btn-block" href="#/quiz/${key}">Testni boshlash</a>
        </div>` : ''}
      </aside>
    </div></div>`,
    mount() {
      if (!st) store.setTopicStatus(key, s.id, 'started').catch(onWriteError);
    },
    actions: {
      async toggleDone() {
        const isDone = store.getData().progress[key]?.status === 'done';
        try {
          await store.setTopicStatus(key, s.id, isDone ? 'started' : 'done');
          toast(isDone ? 'Belgi olib tashlandi' : 'Mavzu tugatilgan deb belgilandi');
        } catch (e) { onWriteError(e); }
      },
    },
  };
}

/* ---------- test ---------- */

let quiz = null;

function buildQuestions(key) {
  if (key === 'custom') return customQuiz ? customQuiz.questions : [];
  if (key === 'mistakes') {
    const ids = store.mistakeIds();
    return allQuestions().filter((q) => ids.has(q.id));
  }
  return (QUIZZES[key] || []).map((q) => ({ ...q, key }));
}

function quizChoose(i) {
  if (!quiz || quiz.finished) return;
  const q = quiz.questions[quiz.index];
  if (quiz.answers[quiz.index] !== undefined || i < 0 || i >= q.options.length) return;
  quiz.answers[quiz.index] = i;
  render();
  app.querySelector('[data-action="next"]')?.focus();
}

function quizNext() {
  if (!quiz || quiz.finished || quiz.answers[quiz.index] === undefined) return;
  if (quiz.index < quiz.questions.length - 1) {
    quiz.index += 1;
    render();
    app.querySelector('.option')?.focus();
    return;
  }
  quiz.finished = true;
  if (!quiz.saved) {
    quiz.saved = true;
    const qs = quiz.questions;
    const wrong = qs.filter((q, i) => quiz.answers[i] !== q.answer).map((q) => q.id);
    store.addAttempt({
      quizKey: quiz.key === 'custom' ? customQuiz?.key || 'custom' : quiz.key,
      title: quizTitle(quiz.key),
      total: qs.length,
      correct: qs.length - wrong.length,
      questionIds: qs.map((q) => q.id),
      wrongQuestionIds: wrong,
      startedAt: quiz.startedAt,
      finishedAt: Date.now(),
    }).catch(onWriteError);
  }
  render();
  app.querySelector('#quiz-result')?.focus();
}

function viewQuiz(ctx, key) {
  if (key === 'custom' && !customQuiz) return { title: 'Test', html: '', mount() { location.replace('#/tests'); } };
  if (key !== 'mistakes' && key !== 'custom' && !QUIZZES[key]) return viewNotFound();
  if (ctx.nav || !quiz || quiz.key !== key) {
    quiz = { key, questions: buildQuestions(key), index: 0, answers: [], startedAt: Date.now(), finished: false, saved: false };
  }
  const meta = key === 'mistakes' ? null : topicMeta(key);
  const title = quizTitle(key);
  const back = meta
    ? `<a class="link" href="#/stacks/${meta.stack.id}/${meta.topic.id}">← Mavzuga qaytish</a>`
    : '<a class="link" href="#/tests">← Testlar</a>';
  const actions = {
    answer: (el) => quizChoose(Number(el.dataset.i)),
    next: quizNext,
    restart: () => { quiz = null; render(); app.querySelector('.option')?.focus(); },
  };

  if (!quiz.questions.length) {
    return {
      title,
      html: `<div class="container quiz">${back}
        <div class="card empty quiz-card"><h3>Xato qilingan savol yo'q</h3><p>Testlarda xato qilgan savollaringiz shu yerga yig'iladi.</p>
        <a class="btn btn-primary" style="margin-top:12px" href="#/tests">Testlarga o'tish</a></div></div>`,
    };
  }

  const n = quiz.questions.length;

  if (quiz.finished) {
    const wrongItems = quiz.questions.map((q, i) => ({ q, a: quiz.answers[i] })).filter((x) => x.a !== x.q.answer);
    const correct = n - wrongItems.length;
    const p = pct(correct, n);
    const msg = p === 100 ? "Ajoyib, hammasi to'g'ri!" : p >= 60 ? "Yaxshi natija. Xatolarni ko'rib chiqing." : "Mavzuni qayta o'qib, yana urinib ko'ring.";
    const guestNote = !store.getUser() && store.isConfigured()
      ? `<p class="muted small" style="margin:14px 0 0">Natija shu brauzerda saqlandi. <a class="link" href="#/login">Google bilan kirsangiz</a>, hisobingizga ko'chiriladi.</p>` : '';
    return {
      title,
      actions,
      html: `<div class="container quiz">${back}
        <div class="card quiz-card" style="text-align:center;padding:40px 24px">
          <div class="card-label">${esc(title)}</div>
          <h1 class="score" id="quiz-result" tabindex="-1" style="margin-top:12px">${correct} / ${n}</h1>
          <p class="muted" style="margin:12px 0 0">${p}% to'g'ri. ${msg}</p>
          <div class="row" style="justify-content:center;margin-top:22px">
            <button class="btn btn-primary" type="button" data-action="restart">Qayta topshirish</button>
            <a class="btn btn-outline" href="#/tests">Testlar</a>
          </div>
          ${guestNote}
        </div>
        ${wrongItems.length ? `<div class="card" style="margin-top:20px"><h2>Xato javoblar</h2>
          ${wrongItems.map(({ q }) => `<div class="review-item"><strong>${rich(q.q)}</strong>
            <p>To'g'ri javob: ${rich(q.options[q.answer])}</p><p>${rich(q.explain)}</p></div>`).join('')}
        </div>` : ''}
      </div>`,
    };
  }

  const q = quiz.questions[quiz.index];
  const ans = quiz.answers[quiz.index];
  const answered = ans !== undefined;
  const ok = answered && ans === q.answer;
  const last = quiz.index === n - 1;
  const options = q.options.map((o, i) => {
    let cls = '';
    let verdict = '';
    if (answered && i === q.answer) { cls = ' correct'; verdict = "To'g'ri javob"; }
    else if (answered && i === ans) { cls = ' wrong'; verdict = 'Sizning javobingiz'; }
    return `<button type="button" class="option${cls}" data-action="answer" data-i="${i}"${answered ? ' aria-disabled="true"' : ''}>
      <span class="key">${'ABCD'[i]}</span><span>${rich(o)}</span>${verdict ? `<span class="verdict">${verdict}</span>` : ''}</button>`;
  }).join('');

  return {
    title,
    actions,
    html: `<div class="container quiz">${back}
      <div class="quiz-top"><span class="chip chip-accent">${esc(title)}</span><span class="mono muted small">Savol ${quiz.index + 1} / ${n}</span></div>
      ${progressBar(pct(quiz.index + (answered ? 1 : 0), n), 'Test jarayoni')}
      <div class="card quiz-card">
        <h1 class="quiz-q" id="quiz-q">${rich(q.q)}</h1>
        <div class="options" role="group" aria-labelledby="quiz-q">${options}</div>
        ${answered ? `<div class="feedback ${ok ? 'ok' : 'bad'}" role="status"><strong>${ok ? "To'g'ri" : "Noto'g'ri"}</strong><p>${rich(q.explain)}</p></div>` : ''}
      </div>
      <div class="quiz-foot">
        <span class="muted">Javob: <kbd>A</kbd>–<kbd>D</kbd>, keyingisi: <kbd>Enter</kbd></span>
        <button class="btn btn-primary" type="button" data-action="next"${answered ? '' : ' disabled'}>${last ? "Natijani ko'rish" : 'Keyingi savol'} →</button>
      </div>
    </div>`,
    keydown(e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const map = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 };
      const k = e.key.toLowerCase();
      if (k in map) { e.preventDefault(); quizChoose(map[k]); }
      else if (e.key === 'Enter' && tag !== 'BUTTON' && tag !== 'A') { e.preventDefault(); quizNext(); }
    },
  };
}

/* ---------- testlar (sidebar bilan) ---------- */

const LEVELS = ['Junior', 'Middle', 'Senior'];
const testsUI = { mode: 'mixed', level: 'all', count: 10 };
let customQuiz = null;
const SIDE_ICONS = {
  mixed: `<svg ${SVG_ATTR}><path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/></svg>`,
  mistakes: `<svg ${SVG_ATTR}><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/></svg>`,
  play: `<svg ${SVG_ATTR}><path d="M7 5l12 7-12 7z"/></svg>`,
};

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function modePool(mode) {
  if (mode === 'mistakes') { const ids = store.mistakeIds(); return allQuestions().filter((q) => ids.has(q.id)); }
  if (mode.startsWith('stack:')) { const sid = mode.slice(6); return allQuestions().filter((q) => q.stackId === sid); }
  return allQuestions();
}
function modeTitle(mode) {
  if (mode === 'mistakes') return 'Xatolarim';
  if (mode === 'quick') return 'Tez test';
  if (mode.startsWith('stack:')) return `${getStack(mode.slice(6))?.name || ''} testlari`;
  return 'Aralash test';
}
function modeAttempts(mode, attempts) {
  if (mode === 'mixed') return attempts;
  if (mode === 'mistakes') return attempts.filter((a) => a.quizKey === 'mistakes');
  const sid = mode.slice(6);
  return attempts.filter((a) => a.quizKey === mode || (a.quizKey || '').startsWith(sid + '/'));
}
function startCustom(mode, questions) {
  customQuiz = { key: mode, title: modeTitle(mode), questions };
  quiz = null;
  location.hash = '#/quiz/custom';
}
function sideItem(action, field, value, label, count, active, icon) {
  return `<button type="button" class="side-item${active ? ' active' : ''}" data-action="${action}" data-field="${field}" data-value="${esc(value)}" aria-pressed="${active}"${count === 0 && !active ? ' disabled' : ''}>
    ${icon || ''}<span>${esc(label)}</span><span class="mono">${count}</span></button>`;
}
function segButton(field, value, label, count, active) {
  return `<button type="button" data-action="seg" data-field="${field}" data-value="${value}" aria-pressed="${active}"${count === 0 ? ' disabled' : ''}>${esc(label)}${count != null ? ` <span class="mono muted">${count}</span>` : ''}</button>`;
}
function focusAfterRender(sel) { app.querySelector(sel)?.focus(); }

function viewTests() {
  const d = store.getData();
  const all = allQuestions();
  const mistakes = store.mistakeIds();
  const stackIds = [...new Set(all.map((q) => q.stackId))];
  if (testsUI.mode.startsWith('stack:') && !stackIds.includes(testsUI.mode.slice(6))) testsUI.mode = 'mixed';
  const mode = testsUI.mode;
  const pool = modePool(mode);
  const byLevel = (l) => (l === 'all' ? pool : pool.filter((q) => q.level === l));
  if (testsUI.level !== 'all' && !byLevel(testsUI.level).length) testsUI.level = 'all';
  const filtered = byLevel(testsUI.level);
  const options = [5, 10, 15].filter((c) => c < filtered.length);
  const countVal = testsUI.count === 'all' || testsUI.count >= filtered.length ? 'all' : testsUI.count;
  const n = countVal === 'all' ? filtered.length : countVal;
  const atts = modeAttempts(mode, d.attempts);
  const best = bestScore(atts);
  const wrong = mode === 'mistakes' ? mistakes.size : pool.filter((q) => mistakes.has(q.id)).length;
  const sid = mode.startsWith('stack:') ? mode.slice(6) : null;
  const desc = mode === 'mistakes' ? "Oxirgi javobingiz xato bo'lgan savollar. To'g'ri topgach, ro'yxatdan chiqadi."
    : sid ? `${getStack(sid)?.name} bo'yicha ${pool.length} ta savol.`
    : `Barcha stacklardan ${all.length} ta savol aralash tartibda.`;

  const config = pool.length ? `<div class="card config">
      <h2>Testni sozlang</h2>
      <div class="config-row"><div class="config-label">Daraja</div>
        <div class="seg" role="group" aria-label="Daraja">${segButton('level', 'all', 'Barchasi', pool.length, testsUI.level === 'all')}${LEVELS.map((l) => segButton('level', l, l, byLevel(l).length, testsUI.level === l)).join('')}</div></div>
      <div class="config-row"><div class="config-label">Savollar soni</div>
        <div class="seg" role="group" aria-label="Savollar soni">${options.map((c) => segButton('count', String(c), `${c} ta`, null, countVal === c)).join('')}${segButton('count', 'all', 'Barchasi', filtered.length, countVal === 'all')}</div></div>
      <div class="config-foot">
        <span class="muted small">${n} ta savol tasodifiy tartibda. Javob: <kbd>A</kbd>–<kbd>D</kbd>, keyingisi: <kbd>Enter</kbd>.</span>
        <button type="button" class="btn btn-primary" data-action="start">${SIDE_ICONS.play} Testni boshlash <kbd>Enter</kbd></button>
      </div>
    </div>` : `<div class="card empty"><h3>${mode === 'mistakes' ? "Hozircha xato yo'q" : "Savollar yo'q"}</h3><p>${mode === 'mistakes' ? "Testlarda xato qilgan savollaringiz shu yerga yig'iladi." : "Bu bo'lim uchun savollar keyin qo'shiladi."}</p></div>`;

  return {
    title: 'Testlar',
    html: `<div class="container"><div class="side-layout">
      <aside class="side" aria-label="Test turlari">
        <button type="button" class="btn btn-primary btn-block side-quick" data-action="quick"${all.length ? '' : ' disabled'}>${SIDE_ICONS.play}<span>Tez test</span><span class="mono side-count">${Math.min(10, all.length)}</span></button>
        <div class="card side-card">
          ${sideItem('mode', 'mode', 'mixed', 'Aralash', all.length, mode === 'mixed', SIDE_ICONS.mixed)}
          ${sideItem('mode', 'mode', 'mistakes', 'Xatolarim', mistakes.size, mode === 'mistakes', SIDE_ICONS.mistakes)}
          <div class="side-title">Stacklar</div>
          ${stackIds.map((id) => { const s = getStack(id); return sideItem('mode', 'mode', 'stack:' + id, s.name, all.filter((q) => q.stackId === id).length, mode === 'stack:' + id, `<span class="side-logo">${logoMarkup(s)}</span>`); }).join('')}
          <p class="muted small side-note">Boshqa stacklar testlari kontent bilan birga qo'shiladi.</p>
        </div>
      </aside>
      <div class="side-main">
        <div><h1 class="side-h1">${esc(modeTitle(mode))}</h1><p class="muted" style="margin:8px 0 0;font-size:17px">${esc(desc)}</p></div>
        <div class="tiles">
          <div class="tile"><small>Testlar</small><strong>${pool.length}</strong></div>
          <div class="tile"><small>Eng yaxshi natija</small><strong>${best === null ? '—' : best + '%'}</strong></div>
          <div class="tile"><small>Urinishlar</small><strong>${atts.length}</strong></div>
          <div class="tile"><small>Xato qilinganlar</small><strong${wrong ? ' class="danger"' : ''}>${wrong}</strong></div>
        </div>
        ${config}
        <div class="card"><h2>Oxirgi urinishlar</h2>${attemptsList(atts)}</div>
      </div>
    </div></div>`,
    actions: {
      mode(el) { testsUI.mode = el.dataset.value; testsUI.level = 'all'; render(); focusAfterRender(`[data-action="mode"][data-value="${el.dataset.value}"]`); },
      seg(el) {
        const { field, value } = el.dataset;
        testsUI[field] = field === 'count' && value !== 'all' ? Number(value) : value;
        render();
        focusAfterRender(`[data-action="seg"][data-field="${field}"][data-value="${value}"]`);
      },
      start() { if (filtered.length) startCustom(mode, shuffle(filtered).slice(0, n)); },
      quick() { if (all.length) startCustom('quick', shuffle(all).slice(0, 10)); },
    },
    keydown(e) {
      if (e.key !== 'Enter' || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest('button, a, input, textarea, select, summary')) return;
      if (!filtered.length) return;
      e.preventDefault();
      startCustom(mode, shuffle(filtered).slice(0, n));
    },
  };
}

/* ---------- intervyu (sidebar bilan) ---------- */

const ivUI = { level: 'all', stack: 'all', q: '' };
function ivFiltered() {
  const q = ivUI.q.trim().toLowerCase();
  return INTERVIEW.filter((x) => (ivUI.level === 'all' || x.level === ivUI.level)
    && (ivUI.stack === 'all' || x.stackId === ivUI.stack)
    && (!q || x.q.toLowerCase().includes(q)));
}
function interviewList() {
  const list = ivFiltered();
  if (!list.length) return `<div class="card empty"><h3>Savol topilmadi</h3><p>Filtrni yoki qidiruvni o'zgartirib ko'ring.</p></div>`;
  return list.map((x) => {
    const s = getStack(x.stackId);
    const m = topicMeta(x.topic);
    return `<details class="disclosure">
      <summary><span><span class="chips" style="margin-bottom:10px"><span class="chip chip-accent">${esc(s?.name || '')}</span><span class="chip chip-outline">${esc(x.level)}</span></span><span style="display:block;font-size:18px;font-weight:800">${rich(x.q)}</span></span></summary>
      <div class="disclosure-body">${x.answer.map((p) => `<p>${rich(p)}</p>`).join('')}
        ${m ? `<a class="link" href="#/stacks/${m.stack.id}/${m.topic.id}">Mavzuni o'qish →</a>` : ''}</div>
    </details>`;
  }).join('') + `<p class="result-line">Ko'rsatilgan: ${list.length} / ${INTERVIEW.length} savol</p>`;
}

function viewInterview() {
  const stackIds = [...new Set(INTERVIEW.map((x) => x.stackId))];
  const lvlCount = (l) => INTERVIEW.filter((x) => (ivUI.stack === 'all' || x.stackId === ivUI.stack) && (l === 'all' || x.level === l)).length;
  const stCount = (sid) => INTERVIEW.filter((x) => (ivUI.level === 'all' || x.level === ivUI.level) && (sid === 'all' || x.stackId === sid)).length;
  return {
    title: 'Intervyu savollari',
    html: `<div class="container"><div class="side-layout">
      <aside class="side" aria-label="Filtrlar">
        <div class="card side-card">
          <div class="side-title" style="padding-top:6px">Daraja</div>
          ${['all', ...LEVELS].map((l) => sideItem('ivfilter', 'level', l, l === 'all' ? 'Barchasi' : l, lvlCount(l), ivUI.level === l)).join('')}
        </div>
        <div class="card side-card">
          <div class="side-title" style="padding-top:6px">Stack</div>
          ${sideItem('ivfilter', 'stack', 'all', 'Barchasi', stCount('all'), ivUI.stack === 'all', SIDE_ICONS.mixed)}
          ${stackIds.map((id) => { const s = getStack(id); return sideItem('ivfilter', 'stack', id, s.name, stCount(id), ivUI.stack === id, `<span class="side-logo">${logoMarkup(s)}</span>`); }).join('')}
          <p class="muted small side-note">Boshqa stacklar savollari kontent bilan birga qo'shiladi.</p>
        </div>
      </aside>
      <div class="side-main">
        <div class="row" style="align-items:flex-end">
          <div><h1 class="side-h1">Intervyu savollari</h1><p class="muted" style="margin:8px 0 0;font-size:17px">Savolni o'qing, javobni o'zingiz o'ylang, keyin tekshiring.</p></div>
          <div class="searchbar searchbar-sm" role="search" style="width:300px">
            <label class="sr-only" for="iv-q">Savol qidirish</label>
            <input id="iv-q" type="search" placeholder="Savol qidiring…" value="${esc(ivUI.q)}" autocomplete="off">
          </div>
        </div>
        <div id="iv-list" aria-live="polite">${interviewList()}</div>
      </div>
    </div></div>`,
    mount() {
      const input = app.querySelector('#iv-q');
      input.addEventListener('input', () => { ivUI.q = input.value; app.querySelector('#iv-list').innerHTML = interviewList(); });
    },
    actions: {
      ivfilter(el) {
        ivUI[el.dataset.field] = el.dataset.value;
        render();
        focusAfterRender(`[data-action="ivfilter"][data-field="${el.dataset.field}"][data-value="${el.dataset.value}"]`);
      },
    },
  };
}

/* ---------- auth ---------- */

function authErrorMessage(e) {
  const code = e?.code || '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return null;
  if (code === 'auth/popup-blocked') return "Brauzer kirish oynasini blokladi. Popup'ga ruxsat bering va qayta urinib ko'ring.";
  if (code === 'auth/unauthorized-domain') return "Bu domen Firebase'da ruxsat etilmagan: Authentication → Settings → Authorized domains.";
  if (code === 'auth/operation-not-allowed') return "Firebase'da Google kirish usuli yoqilmagan: Authentication → Sign-in method → Google.";
  if (code === 'auth/network-request-failed') return "Internet aloqasini tekshiring va qayta urinib ko'ring.";
  if (code === 'app/not-configured') return "Firebase hali yuklanmadi yoki ulanib bo'lmadi. Sahifani yangilab ko'ring.";
  return "Kirishda xatolik yuz berdi. Qayta urinib ko'ring.";
}

const CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

function viewLogin(ctx) {
  if (store.getUser()) {
    return { title: 'Kirish', html: '', mount() { location.replace('#/profile'); } };
  }
  const configured = store.isConfigured();
  return {
    title: 'Kirish',
    html: `<div class="auth-page">
      <div class="auth-side">
        <a class="brand" href="#/"><span class="brand-mark" aria-hidden="true">S</span><span>Stack<span class="accent">Map</span></span></a>
        <div>
          <h1>Texnologiyalarni bir joyda o'rganing</h1>
          <p>Darslar, intervyu savollari va testlar. Google bilan kirsangiz, progressingiz har bir qurilmada saqlanadi.</p>
          <img src="assets/hero.webp" width="1152" height="768" alt="">
        </div>
        <div class="muted small">&copy; 2026 Stack Map</div>
      </div>
      <div class="auth-main">
        <div class="auth-top">
          <a class="link small" href="#/">← Bosh sahifa</a>
          <button class="icon-btn" type="button" data-action="theme" aria-label="${getTheme() === 'dark' ? "Yorug' mavzuga o'tish" : "Qorong'i mavzuga o'tish"}">${getTheme() === 'dark' ? ICONS.sun : ICONS.moon}</button>
        </div>
        <div class="card auth-box">
          <h2>Kirish</h2>
          <p class="muted" style="margin:6px 0 0">Google hisobingiz bilan bir bosishda kiring.</p>
          <button class="btn btn-google btn-block" type="button" style="margin-top:28px" data-action="signin"${configured ? '' : ' disabled'}>${ICONS.google} Google bilan kirish</button>
          ${configured ? '' : `<div class="alert"><strong>Firebase hali sozlanmagan.</strong> <code class="ic">js/firebase-config.js</code> faylini to'ldiring. Shungacha sayt mehmon rejimida ishlaydi.</div>`}
          <div class="divider">yoki</div>
          <a class="btn btn-outline btn-block" href="#/stacks">Mehmon sifatida davom etish</a>
          <p class="muted small" style="margin:18px 0 0;line-height:1.6">Mehmon rejimida progress shu brauzerda saqlanadi. Keyin kirsangiz, u hisobingizga ko'chiriladi.</p>
        </div>
      </div>
    </div>`,
    actions: {
      async signin(el) {
        el.disabled = true;
        try {
          await store.signIn();
          const next = ctx.query.get('next');
          location.hash = next && next.startsWith('/') ? '#' + next : '#/profile';
        } catch (e) {
          console.error(e);
          const msg = authErrorMessage(e);
          if (msg) toast(msg);
          el.disabled = false;
        }
      },
    },
  };
}

function viewProfile() {
  const u = store.getUser();
  const d = store.getData();
  const mistakes = store.mistakeIds();
  const doneCount = Object.values(d.progress).filter((p) => p.status === 'done').length;
  const best = bestScore(d.attempts);
  const withTopics = STACKS.filter((s) => s.topics.length);
  const syncErr = store.getSyncError();

  const head = u
    ? `<div class="profile-head">
        <span class="avatar avatar-lg">${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : esc(initials(u))}</span>
        <div style="flex:1;min-width:200px"><h1>${esc(u.displayName || 'Foydalanuvchi')}</h1><div class="muted">${esc(u.email || '')}</div></div>
        <button class="btn btn-outline" type="button" data-action="signout">Chiqish</button>
      </div>`
    : `<div class="profile-head">
        <span class="avatar avatar-lg" aria-hidden="true">?</span>
        <div style="flex:1;min-width:200px"><h1>Mehmon</h1><div class="muted">Progress shu brauzerda saqlanadi.</div></div>
        <a class="btn btn-primary" href="#/login">Google bilan kirish</a>
      </div>`;

  return {
    title: 'Profil',
    html: `<div class="container page-body" style="padding-top:48px">
      <div class="stack-gap">
        <div class="card">${head}
          ${syncErr ? `<div class="alert"><strong>Ma'lumotlarni Firebase'dan o'qib bo'lmadi.</strong> Firestore yoqilganini va <code class="ic">firestore.rules</code> o'rnatilganini tekshiring.</div>` : ''}
        </div>
        <div class="tiles">
          <div class="tile"><small>Tugatilgan mavzular</small><strong>${doneCount}</strong></div>
          <div class="tile"><small>Urinishlar</small><strong>${d.attempts.length}</strong></div>
          <div class="tile"><small>Eng yaxshi natija</small><strong>${best === null ? '—' : best + '%'}</strong></div>
          <div class="tile"><small>Xatolar</small><strong${mistakes.size ? ' class="danger"' : ''}>${mistakes.size}</strong></div>
        </div>
        <div class="card"><h2>Stacklar bo'yicha progress</h2>
          <div style="margin-top:8px">${withTopics.map((s) => {
            const sp = stackProgress(s);
            return `<div class="list-row"><a href="#/stacks/${s.id}" style="font-weight:700;min-width:120px">${esc(s.name)}</a>
              <div style="flex:1;max-width:420px">${progressBar(sp.pct, `${s.name} progressi`)}</div>
              <span class="mono muted small">${sp.done} / ${sp.total}</span></div>`;
          }).join('')}</div>
        </div>
        <div class="card"><h2>Oxirgi urinishlar</h2>${attemptsList(d.attempts)}</div>
      </div>
    </div>`,
    actions: {
      async signout() {
        try {
          await store.signOutUser();
          toast('Hisobdan chiqdingiz');
          location.hash = '#/';
        } catch (e) { console.error(e); toast("Chiqishda xatolik. Qayta urinib ko'ring."); }
      },
    },
  };
}

function viewNotFound() {
  return {
    title: 'Topilmadi',
    html: `<div class="container page-body" style="padding-top:64px">
      <div class="card empty"><h3>Sahifa topilmadi</h3><p>Bu manzilda sahifa yo'q yoki mavzu hali tayyor emas.</p>
      <a class="btn btn-primary" style="margin-top:12px" href="#/stacks">Stacklarga qaytish</a></div>
    </div>`,
  };
}

/* ---------- router ---------- */

const ROUTES = [
  [/^\/$/, viewHome],
  [/^\/stacks$/, viewStacks],
  [/^\/stacks\/([\w-]+)$/, viewStack],
  [/^\/stacks\/([\w-]+)\/([\w-]+)$/, viewTopic],
  [/^\/quiz\/mistakes$/, (ctx) => viewQuiz(ctx, 'mistakes')],
  [/^\/quiz\/custom$/, (ctx) => viewQuiz(ctx, 'custom')],
  [/^\/quiz\/([\w-]+)\/([\w-]+)$/, (ctx, a, b) => viewQuiz(ctx, `${a}/${b}`)],
  [/^\/tests$/, viewTests],
  [/^\/interview$/, viewInterview],
  [/^\/login$/, viewLogin],
  [/^\/profile$/, viewProfile],
];

function render({ nav = false } = {}) {
  const { path, query } = parseHash();
  const ctx = { nav, query, path };
  let view = null;
  for (const [re, fn] of ROUTES) {
    const m = path.match(re);
    if (m) { view = fn(ctx, ...m.slice(1)); break; }
  }
  stopRoadmap();
  currentView = view || viewNotFound();
  document.body.classList.toggle('is-auth', path === '/login');
  app.innerHTML = currentView.html;
  document.title = currentView.title ? `${currentView.title} · Stack Map` : 'Stack Map — texnologiyalar xaritasi';
  renderHeader();
  currentView.mount?.();
  if (nav) {
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }
}

let pending = false;
function scheduleRender() {
  if (pending) return;
  pending = true;
  queueMicrotask(() => { pending = false; render(); });
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'theme') { setTheme(getTheme() === 'dark' ? 'light' : 'dark'); return; }
  if (action === 'skip') { e.preventDefault(); app.focus(); return; }
  const fn = currentView?.actions?.[action];
  if (!fn) return;
  e.preventDefault();
  if (el.getAttribute('aria-disabled') === 'true' || el.disabled) return;
  fn(el, e);
});
document.addEventListener('keydown', (e) => currentView?.keydown?.(e));
window.addEventListener('hashchange', () => render({ nav: true }));
store.subscribe(scheduleRender);

render();
store.init();
