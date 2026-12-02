// AI & ADAL AZAMAT — оқушы және мұғалім аккаунттары.
// Негізгі сақтау орны — мектептің Firebase дерекқоры (js/cloud.js): кез келген құрылғыдан кіруге болады, мұғалім бәрін көреді.
// Құрылғының жады (localStorage) — көшірме: интернет болмаса, сайт сонымен жұмыс істей береді.
import * as CL from './cloud.js';

const KEY = 'aia-accounts-v1';
// Әдепкі мұғалім: логин «gulshat», құпиясөз «Aktau2026» (алғашқы кіруден кейін «Баптаулар» бөлімінде өзгертіңіз)
const DEFAULT_TEACHER = { login: 'gulshat', hash: '4d4af7085ab0270c3c15926ab64eeccef52b42c49312473d258cbbd029f6e883', name: 'Хожамбергенова Г. Б.' };

export function emptyProgress() { return { solved: {}, adal: {}, sims: {}, labs: {}, robo: {}, visited: {}, tries: {}, time: {}, log: [], mount: 'horse', interests: [], goal: '' }; }
let DB = null;
function load() {
  if (DB) return DB;
  try { DB = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { DB = null; }
  if (!DB || typeof DB !== 'object') DB = {};
  DB.teacher ||= { ...DEFAULT_TEACHER }; DB.students ||= []; DB.session ||= null;
  return DB;
}
function persistLocal() { try { localStorage.setItem(KEY, JSON.stringify(DB)); return true; } catch (e) { return false; } }
export function persist() { const ok = persistLocal(); scheduleSync(); return ok; }

// ---------- дерекқормен үндестіру ----------
const listeners = new Set();
export const onChange = (f) => listeners.add(f);
const emit = (k) => listeners.forEach(f => { try { f(k); } catch (e) {} });
const synced = {}; let syncT = null, unsubUsers = null;
export let lastSyncErr = '';
export const cloudOn = () => !!(DB?.session?.cloud && CL.uid());
const docOf = (s) => ({ login: s.login, name: s.name || '', surname: s.surname || '', cls: s.cls || '', role: 's', by: s.by || '', uid: s.uid || null, created: s.created || Date.now(), lastSeen: s.lastSeen || 0, progress: s.progress || emptyProgress() });
async function cloudReady() { try { await CL.init(); return true; } catch (e) { return false; } }
function scheduleSync() { if (!cloudOn() || syncT) return; syncT = setTimeout(() => { syncT = null; syncNow(); }, DB.session.role === 'teacher' ? 1500 : 30000); }
/** өзгерген деректерді дерекқорға жазу (оқушы — тек өзінікін, мұғалім — өзгерткен оқушыларын) */
export async function syncNow() {
  if (!cloudOn()) return; clearTimeout(syncT); syncT = null; const S = DB.session;
  const list = S.role === 'teacher' ? DB.students : [studentById(S.id)].filter(Boolean);
  for (const st of list) { const id = st.uid || st.id; const d = docOf(st); const j = JSON.stringify(d); if (synced[id] === j) continue; synced[id] = j; try { await CL.setUser(id, d); } catch (e) { delete synced[id]; console.warn('sync', CL.errMsg(e)); lastSyncErr = CL.errMsg(e); } }
}
function fromDoc(d) { return { ...d, id: d.id, uid: d.uid || d.id, progress: Object.assign(emptyProgress(), d.progress || {}) }; }
function startTeacherWatch() {
  if (unsubUsers) return;
  unsubUsers = CL.watchUsers((docs) => { const keep = new Map(DB.students.map(x => [x.id, x.hash])); DB.students = docs.filter(d => !d.deleted && d.role === 's').map(fromDoc); for (const st of DB.students) { if (keep.get(st.id)) st.hash = keep.get(st.id); synced[st.id] = JSON.stringify(docOf(st)); } persistLocal(); emit('list'); }, (e) => { console.warn('users', CL.errMsg(e)); emit('error:' + CL.errMsg(e)); });
}
function stopTeacherWatch() { if (unsubUsers) { unsubUsers(); unsubUsers = null; } }
/** бет ашылғанда: бұрын дерекқор арқылы кірген болса — сессияны қалпына келтіру */
export async function restore() {
  load(); if (!DB.session?.cloud) return; if (!(await cloudReady())) return; // интернет жоқ — жергілікті көшірмемен жалғастырамыз
  if (!CL.uid()) { DB.session = null; persistLocal(); emit('me'); return; }
  if (DB.session.role === 'teacher') { if (CL.isTeacherUser()) startTeacherWatch(); else { DB.session = null; persistLocal(); emit('me'); } return; }
  const st = studentById(DB.session.id); if (!st || st.uid !== CL.uid()) { DB.session = null; persistLocal(); emit('me'); return; }
  try { const d = await CL.getUser(st.uid); if (d?.deleted) { await logout(); emit('me'); return; } if (d) { st.progress = mergeProgress(Object.assign(emptyProgress(), d.progress || {}), st.progress || {}); persistLocal(); emit('me'); } scheduleSync(); } catch (e) { console.warn('restore', CL.errMsg(e)); }
}
export const db = () => load();

async function sha256(text) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h1 = 0x811c9dc5, h2 = 0x1234567; for (const c of new TextEncoder().encode(text)) { h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 ^ c, 2246822519) >>> 0; } return 'f' + h1.toString(16) + h2.toString(16); }
}
export const passHash = (login, pass) => sha256(`aia:${String(login).trim().toLowerCase()}:${pass}`);
export const normLogin = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, '.');

const TR = { а: 'a', ә: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'i', к: 'k', қ: 'q', л: 'l', м: 'm', н: 'n', ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ұ: 'u', ү: 'u', ф: 'f', х: 'h', һ: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'y', і: 'i', ь: '', э: 'e', ю: 'iu', я: 'ia' };
export const translit = (s) => String(s || '').toLowerCase().split('').map(c => TR[c] ?? (/[a-z0-9]/.test(c) ? c : '')).join('');
export function suggestLogin(name, surname) {
  const base = [translit(name), translit(surname)].filter(Boolean).join('.') || 'oqushy'; let l = base, n = 2;
  while (findStudent(l)) l = base + n++; return l;
}
export function genPassword() { const A = 'abcdefghjkmnpqrstuvwxyz', D = '23456789'; let p = ''; for (let i = 0; i < 4; i++) p += A[Math.floor(Math.random() * A.length)]; for (let i = 0; i < 4; i++) p += D[Math.floor(Math.random() * D.length)]; return p; }

export const findStudent = (login) => load().students.find(s => s.login === normLogin(login));
export const studentById = (id) => load().students.find(s => s.id === id);
export async function addStudent({ name, surname, cls, login, pass, by = 'teacher', interests = [], goal = '' }) {
  load(); login = normLogin(login) || suggestLogin(name, surname);
  if (!/^[a-z0-9._-]{3,30}$/.test(login)) throw new Error('Логин тек латын әріптері, сан, нүкте: 3–30 таңба');
  if (login === DB.teacher.login || login === CL.TEACHER_LOGIN) throw new Error('Бұл логин бос емес');
  const s = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), login, name: String(name || '').trim(), surname: String(surname || '').trim(), cls: String(cls || '').trim(), hash: '', by, created: Date.now(), lastSeen: 0, progress: Object.assign(emptyProgress(), { interests, goal }) };
  const viaCloud = by === 'self' ? await cloudReady() : cloudOn();
  if (viaCloud) {
    if (!pass || pass.length < 6) throw new Error('Құпиясөз кемінде 6 таңба болуы керек');
    try { const write = async (id) => { s.uid = s.id = id; await CL.setUser(id, docOf(s)); synced[id] = JSON.stringify(docOf(s)); }; if (by === 'self') await CL.createSelf(login, pass, write); else await CL.createOther(login, pass, write); }
    catch (e) { if (by === 'self' && CL.isNet(e)) return addLocal(s, pass); throw new Error(CL.errMsg(e)); }
    s.hash = await passHash(login, pass); DB.students = DB.students.filter(x => x.login !== login); DB.students.push(s); persistLocal(); return s;
  }
  if (findStudent(login)) throw new Error('Бұл логин бос емес');
  return addLocal(s, pass);
}
async function addLocal(s, pass) { if (!pass || pass.length < 4) throw new Error('Құпиясөз кемінде 4 таңба болуы керек'); if (findStudent(s.login)) throw new Error('Бұл логин бос емес'); s.hash = await passHash(s.login, pass); DB.students.push(s); persist(); return s; }
export function removeStudent(id) { load(); const st = studentById(id); if (st && cloudOn()) CL.tombstone([{ id: st.uid || st.id, login: st.login }]).catch(e => alert(CL.errMsg(e))); DB.students = DB.students.filter(s => s.id !== id); if (DB.session?.id === id) DB.session = null; persistLocal(); }
/** құпиясөзді жаңарту. Дерекқор режимінде басқа адамның құпиясөзін сайттан өзгерту мүмкін емес,
 *  сондықтан оқушыға жаңа логин беріледі, ал барлық нәтижесі жаңа аккаунтқа көшеді. Қайтарады: жаңартылған оқушы */
export async function resetPassword(id, pass) {
  const s = studentById(id); if (!s) return null;
  if (!cloudOn()) { s.hash = await passHash(s.login, pass); persist(); return s; }
  const base = s.login.replace(/\d+$/, ''); let n = 2, nl = '', nid = '';
  for (; n < 60; n++) { nl = base + n; if (nl === s.login || findStudent(nl)) continue; try { nid = await CL.createOther(nl, pass, async (id) => { const ns0 = { ...s, id, uid: id, login: nl }; await CL.setUser(id, docOf(ns0)); }); break; } catch (e) { if (!CL.isTaken(e)) throw new Error(CL.errMsg(e)); } }
  if (!nid) throw new Error('Жаңа логин табылмады');
  const ns = { ...s, id: nid, uid: nid, login: nl, hash: await passHash(nl, pass) };
  try { synced[nid] = JSON.stringify(docOf(ns)); await CL.tombstone([{ id: s.uid || s.id, login: s.login, moved: nl }]); } catch (e) { throw new Error(CL.errMsg(e)); }
  DB.students = DB.students.filter(x => x.id !== s.id); DB.students.push(ns); persistLocal(); return ns;
}
export async function login(loginStr, pass) {
  load(); const l = normLogin(loginStr); const h = await passHash(l, pass);
  if (await cloudReady()) {
    let u = null;
    try { u = await CL.signIn(l, pass); }
    catch (e) {
      if (CL.isNet(e)) u = null; // интернет үзілді — төмендегі жергілікті кіру
      else if (l === CL.TEACHER_LOGIN && h === DEFAULT_TEACHER.hash && CL.isBadCred(e)) { try { u = await CL.createSelf(l, pass); } catch (e2) { throw new Error(CL.errMsg(CL.isTaken(e2) ? e : e2)); } } // мұғалімнің алғашқы кіруі
      else throw new Error(CL.errMsg(e));
    }
    if (u) {
      if (l === CL.TEACHER_LOGIN) { DB.teacher.hash = h; DB.session = { role: 'teacher', cloud: true }; persistLocal(); startTeacherWatch(); return { role: 'teacher' }; }
      let d = null; try { d = await CL.getUser(u.uid); } catch (e) { await CL.signOut(); throw new Error(CL.errMsg(e)); }
      if (d?.deleted) { await CL.signOut(); throw new Error(d.moved ? `Сенің логиның ауысты: ${d.moved}. Жаңа құпиясөзді мұғалімнен ал` : 'Бұл аккаунт мұғалім тарапынан жойылған'); }
      const old = findStudent(l); const base = d ? fromDoc({ ...d, id: u.uid }) : { id: u.uid, login: l, name: old?.name || l, surname: old?.surname || '', cls: old?.cls || '', by: old?.by || 'self', created: Date.now(), lastSeen: 0, progress: emptyProgress() };
      base.id = base.uid = u.uid; base.hash = h; if (old) base.progress = mergeProgress(base.progress, old.progress || {});
      base.lastSeen = Date.now(); DB.students = DB.students.filter(x => x.login !== l); DB.students.push(base);
      DB.session = { role: 'student', id: base.id, cloud: true }; persistLocal(); scheduleSync(); return { role: 'student', student: base };
    }
  }
  if (l === DB.teacher.login && h === DB.teacher.hash) { DB.session = { role: 'teacher' }; persist(); return { role: 'teacher' }; }
  const s = findStudent(l); if (s && s.hash === h) { DB.session = { role: 'student', id: s.id }; s.lastSeen = Date.now(); persist(); return { role: 'student', student: s }; }
  throw new Error('Логин немесе құпиясөз қате');
}
export async function logout() { load(); const wasCloud = cloudOn(); if (wasCloud) { try { await syncNow(); await CL.delPresence(); } catch (e) {} } stopTeacherWatch(); if (wasCloud && DB.session?.role === 'teacher') DB.students = []; DB.session = null; persistLocal(); if (wasCloud) await CL.signOut().catch(() => {}); }
export const session = () => load().session;
export const currentStudent = () => { const s = load().session; return s?.role === 'student' ? studentById(s.id) : null; };
export const isTeacher = () => load().session?.role === 'teacher';
export async function setTeacher(loginStr, pass, name) { load(); const l = normLogin(loginStr); if (cloudOn()) { if (l !== CL.TEACHER_LOGIN) throw new Error('Дерекқор режимінде мұғалім логині өзгермейді (gulshat) — тек құпиясөзді өзгертуге болады'); if (!pass || pass.length < 6) throw new Error('Құпиясөз кемінде 6 таңба'); try { await CL.changePassword(pass); } catch (e) { throw new Error(CL.errMsg(e)); } DB.teacher.hash = await passHash(l, pass); persistLocal(); return; } if (!/^[a-z0-9._-]{3,30}$/.test(l)) throw new Error('Логин тек латын әріптері мен сандар'); if (findStudent(l)) throw new Error('Бұл логин оқушыда бар'); if (!pass || pass.length < 6) throw new Error('Құпиясөз кемінде 6 таңба'); DB.teacher = { login: l, hash: await passHash(l, pass), name: name || DB.teacher.name }; persist(); }
export const teacherIsDefault = () => load().teacher.hash === DEFAULT_TEACHER.hash;

// ---------- нәтиже коды (оқушы → мұғалім) ----------
const b64u = { enc: (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), dec: (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0)) };
async function zip(str) { const u8 = new TextEncoder().encode(str); if (!window.CompressionStream) return 'J' + b64u.enc(u8); const cs = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw')); return 'Z' + b64u.enc(new Uint8Array(await new Response(cs).arrayBuffer())); }
async function unzip(code) { const t = code.trim().replace(/\s/g, ''); const kind = t[0], body = t.slice(1); const u8 = b64u.dec(body); if (kind === 'J') return new TextDecoder().decode(u8); const ds = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return new TextDecoder().decode(await new Response(ds).arrayBuffer()); }
export async function exportCode(s) { const p = { ...s.progress, log: (s.progress.log || []).slice(-60) }; return 'AIA1' + await zip(JSON.stringify({ login: s.login, name: s.name, surname: s.surname, cls: s.cls, t: Date.now(), p })); }
function mergeProgress(a, b) {
  const m = { ...emptyProgress(), ...a };
  for (const [w, arr] of Object.entries(b.solved || {})) m.solved[w] = [...new Set([...(m.solved[w] || []), ...arr])].sort();
  if (b.interests?.length) m.interests = b.interests; if (b.goal) m.goal = b.goal; if (b.mount) m.mount = b.mount;
  for (const k of ['adal', 'sims', 'visited', 'labs', 'robo']) m[k] = { ...(m[k] || {}), ...(b[k] || {}) };
  for (const [k, v] of Object.entries(b.tries || {})) m.tries[k] = Math.max(m.tries[k] || 0, v);
  for (const [k, v] of Object.entries(b.time || {})) m.time[k] = Math.max(m.time[k] || 0, v);
  const seen = new Set((m.log || []).map(e => e.t + e.k)); m.log = [...(m.log || []), ...(b.log || []).filter(e => !seen.has(e.t + e.k))].sort((x, y) => x.t - y.t).slice(-300);
  return m;
}
export async function importCode(code) {
  load(); const t = code.trim(); if (!t.startsWith('AIA1')) throw new Error('Код танылмады'); const o = JSON.parse(await unzip(t.slice(4)));
  let s = findStudent(o.login);
  if (!s) { s = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), login: normLogin(o.login), name: o.name, surname: o.surname, cls: o.cls, hash: '', by: 'code', created: Date.now(), lastSeen: o.t, progress: emptyProgress() }; DB.students.push(s); }
  s.progress = mergeProgress(s.progress, o.p); s.lastSeen = Math.max(s.lastSeen || 0, o.t); persist(); return s;
}
export function exportAll() { load(); return JSON.stringify({ v: 1, exported: Date.now(), students: DB.students }, null, 1); }
export function importAll(json) { load(); const o = JSON.parse(json); if (!Array.isArray(o.students)) throw new Error('Файл форматы қате'); let n = 0; for (const st of o.students) { const s = findStudent(st.login); if (s) s.progress = mergeProgress(s.progress, st.progress || {}); else { DB.students.push(st); } n++; } persist(); return n; }

// ---------- статистика ----------
export function stats(p, worlds) {
  const stars = Object.values(p.solved || {}).reduce((a, s) => a + s.length, 0);
  const medals = Object.values(p.adal || {}).filter(Boolean).length; const sims = Object.keys(p.sims || {}).length;
  const done = worlds.filter(w => (p.solved?.[w.id] || []).length === 3 && p.adal?.[w.id]).length;
  const visited = Object.keys(p.visited || {}).filter(k => k !== 'map').length;
  const wrong = Object.values(p.tries || {}).reduce((a, v) => a + v, 0);
  const minutes = Math.round(Object.values(p.time || {}).reduce((a, v) => a + v, 0) / 60);
  const labs = Object.keys(p.labs || {}).length, robo = Object.keys(p.robo || {}).length;
  const points = stars * 10 + medals * 5 + sims * 3 + labs * 8 + robo * 8;
  return { stars, medals, sims, labs, robo, done, visited, wrong, minutes, points };
}

export async function removeAll() { load(); if (cloudOn()) { try { await CL.tombstone(DB.students.map(s => ({ id: s.uid || s.id, login: s.login }))); } catch (e) { throw new Error(CL.errMsg(e)); } } DB.students = []; if (DB.session?.role === 'student') DB.session = null; persistLocal(); }
