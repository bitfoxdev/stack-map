// Auth (Google) va ma'lumotlar (Firestore) qatlami.
// Firebase sozlanmagan yoki foydalanuvchi kirmagan bo'lsa: ma'lumot localStorage'da (mehmon rejimi).
// Kirganda mehmon ma'lumotlari Firestore'ga ko'chiriladi.

import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const LS_KEY = 'sm-guest-v1';
const MAX_ATTEMPTS = 50;

let fb = null;          // { auth, db, a: authModule, f: firestoreModule }
let user = null;
let authReady = false;
let syncError = null;
let data = { progress: {}, attempts: [] };
const listeners = new Set();

export const isConfigured = () => Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
export const getUser = () => user;
export const isAuthReady = () => authReady;
export const getData = () => data;
export const getSyncError = () => syncError;
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit() { listeners.forEach((fn) => fn()); }

function emptyData() { return { progress: {}, attempts: [] }; }
function readLocal() {
  try {
    const d = JSON.parse(localStorage.getItem(LS_KEY));
    if (d && typeof d === 'object') {
      return {
        progress: d.progress && typeof d.progress === 'object' ? d.progress : {},
        attempts: Array.isArray(d.attempts) ? d.attempts : [],
      };
    }
  } catch (e) { /* bo'sh */ }
  return emptyData();
}
function writeLocal() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(data)); } catch (e) { /* storage yopiq */ }
}
function clearLocal() {
  try { localStorage.removeItem(LS_KEY); } catch (e) { /* storage yopiq */ }
}
// Firestore hujjat ID'sida "/" bo'lmaydi.
const docId = (key) => key.replace(/\//g, '__');

export async function init() {
  data = readLocal();
  if (!isConfigured()) { authReady = true; emit(); return; }
  try {
    const [appM, authM, fsM] = await Promise.all([
      import(SDK + 'firebase-app.js'),
      import(SDK + 'firebase-auth.js'),
      import(SDK + 'firebase-firestore.js'),
    ]);
    const app = appM.initializeApp(firebaseConfig);
    fb = { auth: authM.getAuth(app), db: fsM.getFirestore(app), a: authM, f: fsM };
    initAnalytics(app);
    authM.onAuthStateChanged(fb.auth, async (u) => {
      user = u;
      syncError = null;
      if (u) {
        try { await loadRemote(); }
        catch (err) {
          console.error('Firestore xatosi', err);
          syncError = err;
          data = emptyData();
        }
      } else {
        data = readLocal();
      }
      authReady = true;
      emit();
    });
  } catch (err) {
    console.error('Firebase yuklanmadi', err);
    fb = null;
    authReady = true;
    emit();
  }
}

// Tashriflar statistikasi (Firebase Analytics). Ishlamasa, saytga ta'sir qilmaydi.
async function initAnalytics(app) {
  if (!firebaseConfig.measurementId) return;
  try {
    const an = await import(SDK + 'firebase-analytics.js');
    if (await an.isSupported()) an.getAnalytics(app);
  } catch (err) {
    console.warn('Analytics yuklanmadi', err);
  }
}

async function loadRemote() {
  const { f, db } = fb;
  const uid = user.uid;
  const userRef = f.doc(db, 'users', uid);
  const snap = await f.getDoc(userRef);
  const profile = {
    name: user.displayName || '',
    email: user.email || '',
    photoURL: user.photoURL || '',
    lastLoginAt: f.serverTimestamp(),
  };
  if (!snap.exists()) profile.createdAt = f.serverTimestamp();
  await f.setDoc(userRef, profile, { merge: true });

  const [pSnap, aSnap] = await Promise.all([
    f.getDocs(f.collection(db, 'users', uid, 'progress')),
    f.getDocs(f.query(f.collection(db, 'users', uid, 'attempts'), f.orderBy('finishedAt', 'desc'), f.limit(MAX_ATTEMPTS))),
  ]);
  const progress = {};
  pSnap.forEach((d) => {
    const v = d.data();
    progress[v.topicKey || d.id] = { stackId: v.stackId, status: v.status, updatedAt: v.updatedAt || 0 };
  });
  const attempts = [];
  aSnap.forEach((d) => attempts.push({ id: d.id, ...d.data() }));

  // Mehmon ma'lumotlarini hisobga ko'chirish
  const guest = readLocal();
  const writes = [];
  for (const [key, p] of Object.entries(guest.progress)) {
    const cur = progress[key];
    if (!cur || (p.status === 'done' && cur.status !== 'done')) {
      progress[key] = p;
      writes.push(f.setDoc(f.doc(db, 'users', uid, 'progress', docId(key)), { topicKey: key, ...p }));
    }
  }
  for (const att of guest.attempts) {
    const { id, ...rest } = att;
    writes.push(f.addDoc(f.collection(db, 'users', uid, 'attempts'), rest).then((ref) => attempts.push({ id: ref.id, ...rest })));
  }
  await Promise.all(writes);
  if (writes.length) clearLocal();

  attempts.sort((x, y) => (y.finishedAt || 0) - (x.finishedAt || 0));
  data = { progress, attempts: attempts.slice(0, MAX_ATTEMPTS) };
}

export async function setTopicStatus(key, stackId, status) {
  const entry = { stackId, status, updatedAt: Date.now() };
  data = { ...data, progress: { ...data.progress, [key]: entry } };
  emit();
  if (user && fb) {
    await fb.f.setDoc(fb.f.doc(fb.db, 'users', user.uid, 'progress', docId(key)), { topicKey: key, ...entry });
  } else {
    writeLocal();
  }
}

export async function addAttempt(attempt) {
  const local = { id: 'local-' + attempt.finishedAt, ...attempt };
  data = { ...data, attempts: [local, ...data.attempts].slice(0, MAX_ATTEMPTS) };
  emit();
  if (user && fb) {
    await fb.f.addDoc(fb.f.collection(fb.db, 'users', user.uid, 'attempts'), attempt);
  } else {
    writeLocal();
  }
}

export async function signIn() {
  if (!fb) throw Object.assign(new Error('Firebase sozlanmagan'), { code: 'app/not-configured' });
  const provider = new fb.a.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await fb.a.signInWithPopup(fb.auth, provider);
}

export async function signOutUser() {
  if (fb) await fb.a.signOut(fb.auth);
}

// Har bir savolning oxirgi javobi xato bo'lganlari
export function mistakeIds() {
  const wrong = new Set();
  const ordered = [...data.attempts].sort((x, y) => (x.finishedAt || 0) - (y.finishedAt || 0));
  for (const a of ordered) {
    const wrongSet = new Set(a.wrongQuestionIds || []);
    for (const id of a.questionIds || []) {
      if (wrongSet.has(id)) wrong.add(id); else wrong.delete(id);
    }
  }
  return wrong;
}
