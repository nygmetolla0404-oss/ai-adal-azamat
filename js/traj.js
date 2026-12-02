// AI & ADAL AZAMAT — жеке білім траекториясы: оқушының қызығушылығы, деңгейі мен қателері бойынша ұсыныс жүйесі.
// Бұл — түсіндірілетін (ашық ережелі) ЖИ-тьютор алгоритмі: әр ұсыныстың себебі оқушыға көрсетіледі.
import { WORLDS, SUBJECTS, INTERESTS } from './content.js';

export const LABS = [
  { id: 'net', t: 'Желі құрастыру', ic: '🌐', s: ['inf', 'math'] }, { id: 'pc', t: 'Компьютер жинау', ic: '🖥', s: ['inf', 'bio'] },
  { id: 'bin', t: 'Екілік шамдар', ic: '🔢', s: ['inf', 'math'] }, { id: 'ai', t: 'Нейронды үйрету', ic: '🧠', s: ['inf', 'math'] },
];
export const ROBO_M = [
  { id: 'r1', t: 'Жұлдызға жет', s: ['robo', 'inf'] }, { id: 'r2', t: 'Шаршы сыз', s: ['robo', 'math'] }, { id: 'r3', t: 'Кедергіні айналып өт', s: ['robo', 'phys'] },
  { id: 'r4', t: 'Азимут бойынша жүр', s: ['robo', 'geo'] }, { id: 'r5', t: 'Адал азамат роботы', s: ['robo', 'adal'] },
];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** пәндер бойынша дағды (0–100) */
export function skills(p) {
  const got = {}, max = {}; const add = (s, g, m) => { got[s] = (got[s] || 0) + g; max[s] = (max[s] || 0) + m; };
  for (const w of WORLDS) { const n = (p.solved?.[w.id] || []).length; add(w.link[0], n * 2, 6); add(w.link[1], n, 3); add('adal', p.adal?.[w.id] ? 2 : 0, 2); if (!w.link.includes('inf')) add('inf', n * .5, 1.5); }
  for (const l of LABS) for (const s of l.s) add(s, p.labs?.[l.id] ? 3 : 0, 3);
  for (const r of ROBO_M) for (const s of r.s) add(s, p.robo?.[r.id] ? 3 : 0, 3);
  return Object.fromEntries(SUBJECTS.map(s => [s.id, max[s.id] ? Math.round((got[s.id] || 0) / max[s.id] * 100) : 0]));
}
export function level(p) {
  const done = WORLDS.filter(w => (p.solved?.[w.id] || []).length === 3).length; const stars = Object.values(p.solved || {}).reduce((a, s) => a + s.length, 0);
  const wrong = Object.values(p.tries || {}).reduce((a, v) => a + v, 0); const acc = stars + wrong ? stars / (stars + wrong) : 1;
  let lvl = 1 + Math.floor(done / 3); if (acc < .5 && lvl > 1) lvl--; lvl = Math.min(3, lvl);
  return { lvl, acc: Math.round(acc * 100), done, name: ['', 'Бастаушы зерттеуші', 'Тәжірибелі зерттеуші', 'Жас сарапшы'][lvl] };
}
/** ұсынылатын маршрут: [{kind:'world'|'lab'|'robo', id, title, ic, score, why[]}] */
export function route(p) {
  const sk = skills(p), L = level(p); const liked = new Set(); for (const id of p.interests || []) for (const s of INTERESTS.find(i => i.id === id)?.s || []) liked.add(s);
  const weak = SUBJECTS.filter(s => s.id !== 'adal').map(s => [s.id, sk[s.id]]).sort((a, b) => a[1] - b[1]).slice(0, 2).map(x => x[0]);
  const sname = (id) => SUBJECTS.find(s => s.id === id)?.name || id; const items = [];
  const rate = (subs, lvl) => { let sc = 0; const why = []; const m = subs.filter(s => liked.has(s)); if (m.length) { sc += 3 * m.length; why.push(`қызығушылығыңа сай: ${m.map(sname).join(', ')}`); }
    const wk = subs.filter(s => weak.includes(s)); if (wk.length && Object.values(sk).some(v => v > 0)) { sc += 1.5; why.push(`дамытатын дағды: ${wk.map(sname).join(', ')}`); }
    if (lvl != null) { const d = lvl - L.lvl; if (d <= 0) { sc += 2; if (d === 0) why.push('деңгейіңе дәл келеді'); } else { sc -= d * 2; } } return { sc, why }; };
  for (const w of WORLDS) { const n = (p.solved?.[w.id] || []).length; if (n === 3 && p.adal?.[w.id]) continue; const r = rate(w.link, w.lvl); if (n > 0 || p.visited?.[w.id]) { r.sc += 2.5; r.why.unshift('басталған әлем — аяқта'); } if (w.id === 'aktau' && !p.visited?.aktau) { r.sc += 6; r.why.unshift('саяхат туған өлкеден басталады'); } items.push({ kind: 'world', id: w.id, title: w.short, ic: w.ic, score: r.sc, why: r.why, lvl: w.lvl }); }
  for (const l of LABS) { if (p.labs?.[l.id]) continue; const r = rate(l.s, 1); items.push({ kind: 'lab', id: l.id, title: 'Зертхана: ' + l.t, ic: l.ic, score: r.sc - .5, why: r.why }); }
  for (const m of ROBO_M) { if (p.robo?.[m.id]) continue; const r = rate(m.s, null); items.push({ kind: 'robo', id: m.id, title: 'Робот: ' + m.t, ic: '🤖', score: r.sc - .5 - ROBO_M.indexOf(m) * .4, why: r.why }); }
  items.sort((a, b) => b.score - a.score); for (const it of items) if (!it.why.length) it.why.push('жаңа тақырыпты ашу'); return items;
}
/** қызығушылық профилі: таңдалған қызығушылықтардың пәндер бойынша үлесі (%, қосындысы 100) */
export function interestProfile(p) {
  const hits = {}; let sum = 0; for (const id of p.interests || []) for (const s of INTERESTS.find(i => i.id === id)?.s || []) { hits[s] = (hits[s] || 0) + 1; sum++; }
  return Object.fromEntries(SUBJECTS.map(s => [s.id, sum ? Math.round((hits[s.id] || 0) / sum * 100) : 0]));
}
/** жалпы өтілгені (%): есептер, медальдар, зертханалар, робот миссиялары */
export function progress(p) {
  const got = Object.values(p.solved || {}).reduce((a, x) => a + x.length, 0) + Object.values(p.adal || {}).filter(Boolean).length + LABS.filter(l => p.labs?.[l.id]).length + ROBO_M.filter(r => p.robo?.[r.id]).length;
  const all = WORLDS.length * 4 + LABS.length + ROBO_M.length; return { got, all, pct: Math.round(got / all * 100) };
}
const SHORT = { inf: 'Информатика', math: 'Математика', phys: 'Физика', geo: 'География', hist: 'Тарих', lang: 'Тіл', bio: 'Биология', robo: 'Робот', adal: 'Адал азамат' };
/** ромб-диаграмма: күлгін — қызығушылық (таңдауға қарай өзгереді), көк — меңгерілгені */
export function radarSVG(sk, size = 300, int = null) {
  const n = SUBJECTS.length, c = size / 2, R = size * .3; const pt = (i, k) => { const a = -Math.PI / 2 + i / n * Math.PI * 2; return [c + Math.cos(a) * R * k, c + Math.sin(a) * R * k]; };
  const poly = (f) => SUBJECTS.map((s, i) => pt(i, f(s)).map(v => v.toFixed(1)).join(',')).join(' ');
  let g = ''; for (const k of [.25, .5, .75, 1]) g += `<polygon points="${poly(() => k)}" fill="none" stroke="rgba(255,255,255,.16)"/>`;
  const imax = int ? Math.max(1, ...Object.values(int)) : 1;
  SUBJECTS.forEach((s, i) => { const [x, y] = pt(i, 1), [lx, ly] = pt(i, 1.3); const top = int && int[s.id] === imax && imax > 1;
    g += `<line x1="${c}" y1="${c}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,.14)"/><text x="${lx.toFixed(1)}" y="${(ly - 3).toFixed(1)}" text-anchor="middle" font-size="${size > 260 ? 10.5 : 9}" font-weight="${top ? 800 : 600}" fill="${top ? '#ffffff' : '#c7d2fe'}">${SHORT[s.id] || s.name}</text><text x="${lx.toFixed(1)}" y="${(ly + 9).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700">${int ? `<tspan fill="#c4b5fd">${int[s.id]}%</tspan><tspan fill="#64748b"> · </tspan>` : ''}<tspan fill="#7dd3fc">${sk[s.id]}%</tspan></text>`; });
  if (int) { g += `<polygon points="${poly(s => Math.max(.05, int[s.id] / imax))}" fill="rgba(167,139,250,.3)" stroke="#a78bfa" stroke-width="2" stroke-linejoin="round" class="rd-int"/>`; SUBJECTS.forEach((s, i) => { if (!int[s.id]) return; const [x, y] = pt(i, int[s.id] / imax); g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#c4b5fd"/>`; }); }
  g += `<polygon points="${poly(s => Math.max(.03, sk[s.id] / 100))}" fill="rgba(56,189,248,.35)" stroke="#38bdf8" stroke-width="2" stroke-linejoin="round"/>`;
  SUBJECTS.forEach((s, i) => { if (!sk[s.id]) return; const [x, y] = pt(i, sk[s.id] / 100); g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#e0f2fe"/>`; });
  return `<svg viewBox="0 0 ${size} ${size}" class="radar" role="img" aria-label="Қызығушылық пен меңгеру диаграммасы">${g}</svg>`;
}
export function interestChips(sel = []) { return `<div class="int-chips">${INTERESTS.map(i => `<button type="button" class="int ${sel.includes(i.id) ? 'on' : ''}" data-int="${i.id}">${i.ic} ${esc(i.t)}</button>`).join('')}</div>`; }
export function trajHTML(p, name) {
  const sk = skills(p), L = level(p), R = route(p); const top = R.slice(0, 3), rest = R.slice(3, 12);
  const card = (it, i) => `<article class="tr-step ${i < 3 ? 'top' : ''}"><span class="tr-n">${i + 1}</span><span class="tr-ic">${it.ic}</span><div><b>${esc(it.title)}</b><small>🤖 ${it.why.map(esc).join(' · ')}</small></div><button class="btn ${i < 3 ? 'gold' : 'ghost'} sm" data-go="${it.kind}:${it.id}">Бару →</button></article>`;
  const IP = interestProfile(p), PR = progress(p); const order = SUBJECTS.slice().sort((x, y) => (IP[y.id] - IP[x.id]) || (sk[y.id] - sk[x.id]));
  return `<div class="tr-head"><div class="tr-radar">${radarSVG(sk, 320, IP)}<p class="rd-leg"><span><i style="background:#a78bfa"></i>қызығушылығым</span><span><i style="background:#38bdf8"></i>меңгергенім</span></p></div><div class="tr-info"><small>Жеке білім траекториясы</small><h3>${esc(name || 'Қонақ')}</h3>
    <div class="tr-lvl"><b>${L.lvl}</b><span>деңгей · ${esc(L.name)}<br><i>дәлдік ${L.acc}% · ${L.done} әлем толық ашылды</i></span></div>
    <div class="tr-total"><span>Жалпы өтілгені: <b>${PR.pct}%</b> (${PR.got} / ${PR.all} тапсырма)</span><div class="bar"><i style="width:${PR.pct}%"></i></div></div>
    <div class="tr-bars">${order.map(s => `<div class="tb-row"><span>${esc(s.name)}</span><div class="bar v"><i style="width:${IP[s.id]}%"></i></div><b class="v">${IP[s.id]}%</b><div class="bar"><i style="width:${sk[s.id]}%"></i></div><b>${sk[s.id]}%</b></div>`).join('')}</div>
    <p class="note">${(p.interests || []).length ? 'Күлгін бұрыш — таңдаған қызығушылықтарыңның пәндерге бөлінуі, көк бұрыш — сол бағытта нақты меңгергенің. Қызығушылықты өзгертсең, диаграмма бірден өзгереді.' : 'Төменнен қызығушылықтарыңды таңда — диаграмманың күлгін бұрыштары сол бағытқа қарай өседі.'}</p></div></div>
    <details open><summary>🎯 Менің қызығушылықтарым (өзгертсең — маршрут қайта құрылады)</summary>${interestChips(p.interests || [])}<label class="goal">Менің мақсатым / арманым<input id="trGoal" maxlength="120" placeholder="мысалы: ойын жасаушы болғым келеді" value="${esc(p.goal || '')}"></label></details>
    <h4>🤖 САНА ұсынатын келесі 3 қадам</h4><div class="tr-list">${top.map(card).join('') || '<p>🏆 Барлық тапсырма орындалды!</p>'}</div>
    ${rest.length ? `<details><summary>🗺 Маршруттың жалғасы (${R.length - 3} қадам)</summary><div class="tr-list">${rest.map((it, i) => card(it, i + 3)).join('')}</div></details>` : ''}
    <details><summary>ℹ️ Маршрут қалай құрылады? (ашық алгоритм)</summary><ol><li><b>Қызығушылық:</b> таңдаған тақырыптарыңа сәйкес пәндер +3 ұпай алады.</li><li><b>Деңгей:</b> аяқталған әлемдер саны мен жауап дәлдігіне қарай 1–3 деңгей; тым қиын тапсырма кейінге қалдырылады.</li><li><b>Әлсіз дағды:</b> диаграммадағы ең төмен екі бағытқа қосымша ұпай беріледі.</li><li><b>Басталған іс:</b> жартылай орындалған әлем алға шығады.</li></ol><p class="note">Жүйе ұсынады, ал шешімді өзің қабылдайсың — бұл да «Адал азамат» жауапкершілігі.</p></details>`;
}
