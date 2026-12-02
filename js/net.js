// AI & ADAL AZAMAT — онлайн қатысу: кім сайтта отыр, кім қайда саяхаттап жүр, ұпайлары.
// 1) Бір браузердегі беттер бір-бірін localStorage арқылы көреді.
// 2) Кірген оқушылар мен мұғалім мектептің Firebase дерекқоры (presence жинағы) арқылы әртүрлі құрылғылардан көрінеді.
//    Тегін тарифтің шегінен шықпау үшін белгі сирек жазылады: орны/ұпайы өзгергенде немесе минутына бір рет.
//    Мұғалім тізімді нақты уақытта тыңдайды, оқушы — тек «Онлайн сынып» терезесі ашық кезде 30 секунд сайын сұрайды.
import * as CL from './cloud.js';
const PRE = 'aia-on:';
let me = null;
export const myId = () => (me ||= (() => { let g = null; try { g = sessionStorage.getItem('aia-gid'); if (!g) { g = 'g' + Math.random().toString(36).slice(2, 8); sessionStorage.setItem('aia-gid', g); } } catch (e) { g = 'g' + Math.random().toString(36).slice(2, 8); } return g; })());
const tab = Math.random().toString(36).slice(2, 7);
export const status = () => { try { localStorage.setItem('aia-ping', '1'); return true; } catch (e) { return false; } };

let cloudPeers = [], lastW = 0, lastKey = '', lastFetch = 0, unsub = null;
const STALE = 150000;
/** өз белгімді жаңарту (3 секунд сайын шақырылады) */
export function presence(id, data, cloud) {
  try { localStorage.setItem(PRE + id + '~' + tab, JSON.stringify({ ...data, id, t: Date.now() })); } catch (e) {}
  if (!cloud || !CL.uid()) return; const now = Date.now(); const key = [data.w, data.pts, data.n, data.cls].join('|');
  if (now - lastW > 10000 && (key !== lastKey || now - lastW > 60000)) { lastW = now; lastKey = key; CL.setPresence({ ...data, id, t: now }).catch(() => {}); }
}
export function bye(id) { try { localStorage.removeItem(PRE + id + '~' + tab); } catch (e) {} if (CL.uid()) CL.delPresence().catch(() => {}); lastKey = ''; }
/** дерекқордағы тізімді жаңарту: мұғалім — тұрақты тыңдау, оқушы — терезе ашық болса ғана */
export function cloudPoll(isTeacher, roomOpen) {
  if (!CL.uid()) { if (unsub) { unsub(); unsub = null; } cloudPeers = []; return; }
  if (isTeacher) { unsub ||= CL.watchPresence((list) => { cloudPeers = list; }); return; }
  if (unsub) { unsub(); unsub = null; }
  if (roomOpen && Date.now() - lastFetch > 30000) { lastFetch = Date.now(); CL.listPresence().then(l => { cloudPeers = l; }).catch(() => {}); }
}
/** менен басқа белсенді қатысушылар (жергілікті беттер + дерекқор) */
export function peers(selfId) {
  const out = new Map(), now = Date.now();
  try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (!k || !k.startsWith(PRE)) continue; let o = null; try { o = JSON.parse(localStorage.getItem(k)); } catch (e) {} if (!o || now - o.t > 10000) { localStorage.removeItem(k); continue; } if (k === PRE + selfId + '~' + tab) continue; const prev = out.get(o.id); if (!prev || prev.t < o.t) out.set(o.id, o); } } catch (e) {}
  for (const o of cloudPeers) { if (!o?.id || now - (o.t || 0) > STALE) continue; const prev = out.get(o.id); if (!prev || prev.t < o.t) out.set(o.id, o); }
  out.delete(selfId); return [...out.values()];
}
