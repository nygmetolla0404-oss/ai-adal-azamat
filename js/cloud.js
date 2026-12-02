// AI & ADAL AZAMAT — мектептің Firebase дерекқоры: Authentication (логин/құпиясөз) + Cloud Firestore (нәтижелер, онлайн сынып).
// SDK тек біреу кірген кезде ғана жүктеледі; интернет болмаса, сайт бұрынғыдай құрылғының жадымен жұмыс істейді.
// Бұл баптау құпия емес — деректерді Firestore ережелері қорғайды (firestore.rules файлын қараңыз).
const CFG = {
  apiKey: 'AIzaSyDiMxYQodBHJDCLAXwM_6-YrGBfOn8wK8s', authDomain: 'zhoba-c04e4.firebaseapp.com', projectId: 'zhoba-c04e4',
  storageBucket: 'zhoba-c04e4.firebasestorage.app', messagingSenderId: '89407593650', appId: '1:89407593650:web:1b70722f12174cecbcfdab',
};
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
export const DOMAIN = 'zhoba-c04e4.firebaseapp.com';
export const TEACHER_LOGIN = 'gulshat';
export const emailOf = (l) => `${l}@${DOMAIN}`;

let ready = null, A = null, F = null, auth = null, auth2 = null, db = null;
const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('timeout'), { code: 'network-timeout' })), ms));
export function init() {
  return ready ||= Promise.race([(async () => {
    const [ap, au, fs] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
    A = au; F = fs; const app = ap.initializeApp(CFG); auth = au.getAuth(app);
    db = fs.initializeFirestore(app, { ignoreUndefinedProperties: true });
    // мұғалім оқушы қосқанда өз сессиясынан шықпауы үшін — екінші (жадтағы) қосымша
    auth2 = au.initializeAuth(ap.initializeApp(CFG, 'aia-admin'), { persistence: au.inMemoryPersistence });
    if (auth.authStateReady) await auth.authStateReady();
    return true;
  })(), timeout(15000)]).catch(e => { ready = null; throw e; });
}
export const loaded = () => !!auth;
export const uid = () => auth?.currentUser?.uid || null;
export const isTeacherUser = () => auth?.currentUser?.email === emailOf(TEACHER_LOGIN);

export async function signIn(l, p) { await init(); return (await A.signInWithEmailAndPassword(auth, emailOf(l), p)).user; }
/** аккаунт ашып, then(uid) орындау; then сәтсіз болса — ашылған аккаунт кері жойылады (логин «бос емес» болып қалмауы үшін) */
export async function createSelf(l, p, then) { await init(); const u = (await A.createUserWithEmailAndPassword(auth, emailOf(l), p)).user; if (then) { try { await then(u.uid); } catch (e) { await A.deleteUser(u).catch(() => {}); throw e; } } return u; }
export async function createOther(l, p, then) { await init(); const u = (await A.createUserWithEmailAndPassword(auth2, emailOf(l), p)).user; const id = u.uid; try { if (then) await then(id); } catch (e) { await A.deleteUser(u).catch(() => {}); await A.signOut(auth2).catch(() => {}); throw e; } await A.signOut(auth2); return id; }
export async function signOut() { if (auth) await A.signOut(auth); }
export async function changePassword(p) { await init(); if (!auth.currentUser) throw new Error('Алдымен кабинетке кіріңіз'); await A.updatePassword(auth.currentUser, p); }

const uref = (id) => F.doc(db, 'users', id), pref = (id) => F.doc(db, 'presence', id);
export async function getUser(id) { await init(); const s = await F.getDoc(uref(id)); return s.exists() ? s.data() : null; }
export async function setUser(id, d) { await init(); return F.setDoc(uref(id), d); }
export async function tombstone(items) { await init(); for (let i = 0; i < items.length; i += 400) { const b = F.writeBatch(db); for (const it of items.slice(i, i + 400)) b.set(uref(it.id), { deleted: true, login: it.login || '', moved: it.moved || '', t: Date.now() }); await b.commit(); } }
export function watchUsers(cb, err) { return F.onSnapshot(F.collection(db, 'users'), (q) => cb(q.docs.map(d => ({ ...d.data(), id: d.id }))), err); }

export async function setPresence(d) { if (uid()) return F.setDoc(pref(uid()), d); }
export async function delPresence() { if (uid()) return F.deleteDoc(pref(uid())); }
export async function listPresence() { const q = await F.getDocs(F.collection(db, 'presence')); return q.docs.map(d => d.data()); }
export function watchPresence(cb) { return F.onSnapshot(F.collection(db, 'presence'), (q) => cb(q.docs.map(d => d.data())), () => {}); }

const code = (e) => String(e?.code || '') + ' ' + String(e?.message || '');
export const isNet = (e) => /network|unavailable|timeout|Failed to fetch|dynamically imported|Importing a module/i.test(code(e));
export const isBadCred = (e) => /invalid-credential|wrong-password|user-not-found|invalid-login-credentials/.test(code(e));
export const isTaken = (e) => /email-already-in-use/.test(code(e));
export function errMsg(e) {
  const c = code(e);
  if (isBadCred(e)) return 'Логин немесе құпиясөз қате';
  if (isTaken(e)) return 'Бұл логин бос емес — басқасын таңдаңыз';
  if (/weak-password/.test(c)) return 'Құпиясөз кемінде 6 таңба болуы керек';
  if (/too-many-requests/.test(c)) return 'Тым көп әрекет. Бірнеше минуттан кейін қайталаңыз';
  if (/operation-not-allowed/.test(c)) return 'Firebase-те «Электронная почта/пароль» кіру тәсілі әлі қосылмаған (Authentication → Способ входа)';
  if (/permission-denied|insufficient permissions/i.test(c)) return 'Дерекқор рұқсат бермеді: Firestore → Правила бөліміне firestore.rules ережелерін қойыңыз';
  if (/requires-recent-login/.test(c)) return 'Қауіпсіздік үшін кабинеттен шығып, қайта кіріңіз, содан кейін құпиясөзді өзгертіңіз';
  if (isNet(e)) return 'Интернетке қосылу мүмкін болмады';
  return 'Дерекқор қатесі: ' + (e?.code || e?.message || e);
}
/** тек тексеру үшін: ағымдағы (сынақ) аккаунтты толық жою */
export async function deleteSelf() { if (auth?.currentUser) await A.deleteUser(auth.currentUser); }
