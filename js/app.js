// AI & ADAL AZAMAT — интерфейс: терезелер, жеке траектория, зертханалар, онлайн сынып, кабинеттер, VR, аудиогид.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Engine, MOUNTS, proj, unproj, haversine } from './engine.js';
import { WORLDS, VALUES, SCIENTISTS, PHRASES, ERA_COLORS, SUBJECTS, INTERESTS, ROBO_SAY } from './content.js';
import * as NET from './net.js';
import * as TR from './traj.js';
import { LAB_TABS, renderLab } from './labs.js';
import { RoboLab, ClassRoom, MISSIONS } from './robo.js';
import { GEO } from './geo.js';
import { BookViewer } from './book.js';
import * as VO from './voice.js';
import * as ACC from './accounts.js';
import { SIM_INFO } from './sims.js';
import { initHero, bridgeFrame } from './hero.js';
import { startIcons } from './icons.js';
import * as CLOUD from './cloud.js';
const CLOUD_TEST_DELETE = () => CLOUD.deleteSelf();

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (v, d = 0) => Number(v).toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: d });
const VAL = Object.fromEntries(VALUES.map(v => [v.id, v]));
const W_BY = Object.fromEntries(WORLDS.map(w => [w.id, w]));
for (const w of WORLDS) w.valueName = VAL[w.value].name;
const PH = (k) => window.PHOTOS?.[k];

// ---------- прогресс ----------
const KEY = 'aia-progress-v1';
const PAGES_URL = /^https?:/.test(location.protocol) ? location.origin + location.pathname : 'https://nygmetolla0404-oss.github.io/ai-adal-azamat/';
let GUEST = ACC.emptyProgress();
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) GUEST = Object.assign(GUEST, s); } catch (e) {}
let P = GUEST;
function bindProgress() { const st = ACC.currentStudent(); if (st) { st.progress = Object.assign(ACC.emptyProgress(), st.progress); P = st.progress; } else P = GUEST; }
bindProgress();
const save = () => { const st = ACC.currentStudent(); if (st && st.progress === P) { st.lastSeen = Date.now(); ACC.persist(); } else { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} } };
function logEv(k, w, extra = {}) { P.log ||= []; P.log.push({ t: Date.now(), k, w, ...extra }); if (P.log.length > 300) P.log.splice(0, P.log.length - 300); }
const solved = (id) => P.solved[id] || [];
const stars = () => Object.values(P.solved).reduce((a, s) => a + s.length, 0);
const medals = () => Object.values(P.adal).filter(Boolean).length;
const worldDone = (id) => solved(id).length === 3 && P.adal[id];

let engine, bookViewer, curWorld = null, tourIdx = -1, tourOn = false, curTask = null, preview = null;

// ======================= ІСКЕ ҚОСУ =======================
function boot() {
  boot.tk = 0;
  const dbg = (m) => { if (/debug/.test(location.search)) { const d = $('#err'); d.hidden = false; d.textContent += m + '\n'; } };
  window.addEventListener('error', (e) => dbg((e.message || e) + ' @' + (e.lineno || '')));
  window.addEventListener('unhandledrejection', (e) => dbg('promise: ' + (e.reason?.stack || e.reason)));
  engine = new Engine($('#gl'), WORLDS, {
    onReady: () => { $('#loader').classList.add('done'); setTimeout(() => { $('#loader').hidden = true; }, /test/.test(location.search) ? 0 : 900); engine.setMount(P.mount); refreshMountBtns(); engine.markDone(new Set(WORLDS.filter(w => worldDone(w.id)).map(w => w.id))); runTest(); },
    onHud, onPlaceClick: openCard, onBlocked, onAction, onWorldPrompt, onWorldPick: (p) => interact(p), onXR: (on) => { if (!on) $('#wVR')?.classList.toggle('on', engine.fp); },
  });
  initUI(); route(); addEventListener('hashchange', route);
  setInterval(() => { $('#starCount').textContent = stars(); $('#medalCount').textContent = medals(); if (curWorld && !document.hidden) { P.time ||= {}; P.time[curWorld.id] = (P.time[curWorld.id] || 0) + 1; if (++boot.tk % 15 === 0) save(); } }, 1000);
  refreshUser(); initNet();
  ACC.onChange((k) => {
    if (k === 'me') { afterLogin(); if (!$('.win[data-win="me"]').hidden) renderMe(); }
    else if (k === 'list') { const w = $('.win[data-win="teacher"]'); if (!w.hidden && ['list', 'stats', 'interests', 'online'].includes(tTab)) renderTeacher(); }
    else if (String(k).startsWith('error:')) toast(String(k).slice(6), 8000);
  });
  ACC.restore();
  if (/test=cloud/.test(location.search)) runTest();
}

// ======================= МАРШРУТТАР / ТЕРЕЗЕЛЕР =======================
const WINS = ['vrpick', 'itlab', 'robo', 'online', 'traj', 'auth', 'me', 'teacher', 'qr', 'machine', 'worlds', 'scientists', 'library', 'adal', 'vehicles', 'idea', 'author', 'card', 'book', 'dilemma', 'facts'];
function route() {
  const r = (location.hash || '#home').slice(1);
  if (r === 'home' || r === '') { closeWins(); setView('home'); return; }
  if (r === 'map') { closeWins(); setView('map'); return; }
  if (r === 'cabinet') { history.replaceState(null, '', '#' + (document.body.dataset.view || 'home')); openCabinet(); return; }
  if (r === 'lab') { openWin('itlab'); return; }
  if (r === 'vr') { history.replaceState(null, '', '#' + (document.body.dataset.view === 'world' ? 'map' : document.body.dataset.view || 'home')); toggleVR(); return; }
  if (WINS.includes(r)) openWin(r);
}
function setView(v) {
  if (v !== 'world' && curWorld) exitWorld(true);
  document.body.dataset.view = v; engine.setMode(v); engine.pause(false);
  $$('.mainnav a').forEach(a => a.classList.toggle('on', a.dataset.nav === v));
  if (v === 'map' && !P.visited.map) { P.visited.map = 1; save(); VO.say(PHRASES.mapHelp); }
}
function openWin(id, data) {
  $$('.win').forEach(w => { if (w.dataset.win !== id) w.hidden = true; });
  const w = $(`.win[data-win="${id}"]`); if (!w) return; w.hidden = false; document.body.classList.add('win-open');
  $$('.mainnav a').forEach(a => a.classList.toggle('on', a.dataset.nav === (id === 'itlab' ? 'lab' : id)));
  if (id !== 'robo') robo?.stop(); if (id !== 'online') room?.stop();
  ({ itlab: renderItlab, robo: renderRobo, online: renderOnline, traj: renderTraj, auth: renderAuth, me: renderMe, teacher: renderTeacher, qr: renderQR, machine: renderMachine, worlds: renderWorlds, scientists: renderScientists, library: renderLibrary, adal: renderAdal, vehicles: renderVehicles, idea: renderIdea, author: renderAuthor, facts: renderFacts }[id])?.(data);
  if (id !== 'book' && id !== 'dilemma') engine.pause(true);
  w.querySelector('.win-body')?.scrollTo(0, 0);
}
function closeWins() {
  $$('.win').forEach(w => w.hidden = true); document.body.classList.remove('win-open'); engine?.pause(false); bookViewer?.hide(); preview?.stop(); robo?.stop(); room?.stop();
  if (curWorld) $$('.mainnav a').forEach(a => a.classList.remove('on'));
}
function closeWin(w) {
  w.hidden = true; if (w.dataset.win === 'book') bookViewer?.hide(); if (w.dataset.win === 'vehicles') preview?.stop(); if (w.dataset.win === 'robo') robo?.stop(); if (w.dataset.win === 'online') room?.stop();
  if (!$$('.win').some(x => !x.hidden)) { document.body.classList.remove('win-open'); engine.pause(false); }
  const v = document.body.dataset.view; if (location.hash !== '#' + v && !curWorld) history.replaceState(null, '', '#' + (v || 'home'));
  $$('.mainnav a').forEach(a => a.classList.toggle('on', a.dataset.nav === v));
}
function toast(msg, ms = 2800) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, ms); }

function initUI() {
  $$('.win').forEach(w => { w.querySelector('.win-x')?.addEventListener('click', () => closeWin(w)); w.addEventListener('pointerdown', (e) => { if (e.target === w) closeWin(w); }); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { const open = $$('.win').filter(w => !w.hidden).pop(); if (open) closeWin(open); } });
  $('#btnStart').addEventListener('click', () => { VO.say(PHRASES.welcome); location.hash = 'traj'; });
  $('#wVR').addEventListener('click', toggleVR); $('#btnOnline')?.addEventListener('click', () => location.hash = 'online');
  $('#btnMap').addEventListener('click', () => location.hash = 'map');
  $('#btnIdea').addEventListener('click', () => location.hash = 'idea');
  $('#muteBtn').addEventListener('click', () => { VO.setMuted(!VO.isMuted()); $('#muteBtn').classList.toggle('off', VO.isMuted()); if (VO.isMuted()) VO.stop(); });
  $('#qualBtn').addEventListener('click', () => { const q = engine.quality === 'high' ? 'low' : 'high'; engine.setQuality(q); $('#qualBtn').textContent = q === 'high' ? 'HD' : 'SD'; toast(q === 'high' ? '✨ Жоғары сапа: жарқырау мен көлеңкелер қосулы' : '⚡ Жылдам режим (әлсіз құрылғыларға)'); });
  $('#subSkip').addEventListener('click', () => { if (tourOn) nextStep(); else VO.stop(); });
  $$('[data-mount]').forEach(b => b.addEventListener('click', () => chooseMount(b.dataset.mount)));
  $('#orbitBtn').addEventListener('click', () => { engine.setOrbit(!engine.orbit); $('#orbitBtn').classList.toggle('on', engine.orbit); });
  // әлем HUD
  $('#wTour').addEventListener('click', () => tourOn ? stopTour() : startTour());
  $('#wTools').addEventListener('click', () => { engine.showAllTools(); toast('📐 Барлық құралдар мен тақталар көрсетілді'); });
  $('#wFacts').addEventListener('click', () => openWin('facts', curWorld));
  $('#wExit').addEventListener('click', () => backToPresent());
  $('#tPrev').addEventListener('click', () => { if (tourIdx > 0) playStep(tourIdx - 1); });
  $('#tNext').addEventListener('click', () => nextStep());
  $('#tStop').addEventListener('click', () => stopTour());
  $('#promptBtn').addEventListener('click', () => onAction());
  $('#simClose').addEventListener('click', closeSim);
  $('#userChip').addEventListener('click', openCabinet);
  $('#btnQR').addEventListener('click', () => openWin('qr'));
  $('#statWorlds').textContent = WORLDS.length; $('#statBooks').textContent = WORLDS.length * 3; $('#statSims').textContent = new Set(WORLDS.flatMap(w => w.sims || [])).size + LAB_TABS.length + MISSIONS.length;
  // кітап
  $('#bkCheck').addEventListener('click', checkAnswer); $('#bkAns').addEventListener('keydown', (e) => { if (e.key === 'Enter') checkAnswer(); });
  $('#bkHint').addEventListener('click', () => { if (curTask) { $('#bkFb').className = 'fb hint'; $('#bkFb').innerHTML = '💡 ' + esc(curTask.t.h); $('#bkFb').hidden = false; } });
  $('#bkListen').addEventListener('click', () => curTask && VO.say(curTask.t.t));
  initShell();
  bookViewer = new BookViewer($('#bookCanvas'));
  addEventListener('resize', () => bookViewer?.resize());
  $('#vYear').textContent = '2026';
}

// ======================= HUD (карта) =======================
const dirName = (b) => ['С', 'СШ', 'Ш', 'ОШ', 'О', 'ОБ', 'Б', 'СБ'][Math.round(b / 45) % 8];
function onHud(s) {
  $('#hSpeed').textContent = nf(s.speed); $('#hAlt').textContent = nf(s.alt); $('#hKm').textContent = nf(s.km, 1);
  const hh = Math.floor(s.hours), mm = Math.round((s.hours - hh) * 60); $('#hTime').textContent = `${hh} сағ ${String(mm).padStart(2, '0')} мин`;
  $('#hHead').textContent = `${Math.round(s.head)}° ${dirName(s.head)}`; $('#hCoord').textContent = `${nf(s.lat, 2)}° с.е. · ${nf(s.lon, 2)}° ш.б.`;
  const n = s.nearest; $('#hNear').innerHTML = `<b>${esc(n.w.short)}</b> · ${nf(n.d)} км · ${Math.round(n.bearing)}° ${dirName(n.bearing)}`;
  if (s.speed > 0.5) $('#hEta').textContent = `≈ ${nf(n.d / s.speed, 1)} сағ (t = s : v)`; else $('#hEta').textContent = 't = s : v';
  const near = n.d < 60; $('#prompt').hidden = !near; if (near) { $('#promptTxt').innerHTML = `⧗ <b>${esc(n.w.short)}</b> порталы · <kbd>E</kbd>`; engine._nearW = n.w; } else engine._nearW = null;
  drawMinimap(s);
}
function drawMinimap(s) {
  const cv = $('#minimap'); if (!cv) return; const g = cv.getContext('2d'); const W = cv.width, H = cv.height;
  const X = (lon) => (lon - 46) / 42 * W, Y = (lat) => (55.7 - lat) / 15.4 * H;
  if (!drawMinimap.bg) { const c = document.createElement('canvas'); c.width = W; c.height = H; const b = c.getContext('2d'); b.fillStyle = 'rgba(255,200,60,.16)'; b.strokeStyle = '#ffd36b'; b.lineWidth = 1.5; b.beginPath(); GEO.border.forEach(([lo, la], i) => i ? b.lineTo(X(lo), Y(la)) : b.moveTo(X(lo), Y(la))); b.closePath(); b.fill(); b.stroke(); drawMinimap.bg = c; }
  g.clearRect(0, 0, W, H); g.drawImage(drawMinimap.bg, 0, 0);
  for (const w of WORLDS) { g.fillStyle = worldDone(w.id) ? '#3fe08a' : (ERA_COLORS[w.era] || '#fff'); g.beginPath(); g.arc(X(w.lon), Y(w.lat), 3.2, 0, 7); g.fill(); }
  const x = X(s.lon), y = Y(s.lat); const a = s.head * Math.PI / 180; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#5fe3ff'; g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(-5, 5); g.closePath(); g.fill(); g.restore();
}
function onBlocked(kind) { if (Date.now() - (onBlocked.t || 0) < 3000) return; onBlocked.t = Date.now(); toast(kind === 'lake' ? '🌊 Жер үсті көлігі суда жүре алмайды — бүркітке не дронға ауыс!' : '🛑 Мемлекеттік шекара. Әуе көлігімен ұшып көр!'); }
function chooseMount(m) { P.mount = m; save(); engine.setMount(m); refreshMountBtns(); VO.say(PHRASES['mount_' + m]); }
function refreshMountBtns() { $$('[data-mount]').forEach(b => b.classList.toggle('on', b.dataset.mount === P.mount)); $('#flyKeys').hidden = !MOUNTS[P.mount].fly; }

function onAction() {
  engine.grab?.();
  if (document.body.classList.contains('win-open') || !$('#warp').hidden) return;
  if (curWorld) { if (engine.prompt) interact(engine.prompt); return; }
  if (document.body.dataset.view === 'map' && engine._nearW) timeTravel(engine._nearW);
}

// ======================= ПОРТАЛ КАРТОЧКАСЫ =======================
function openCard(w) {
  const el = $('.win[data-win="card"] .win-body'); const ph = PH(w.photo);
  el.innerHTML = `<div class="card-head" style="--ec:${ERA_COLORS[w.era]}">
    ${ph ? `<img src="${esc(ph.src)}" alt="${esc(w.name)}" loading="lazy">` : `<div class="noimg">${w.ic}</div>`}
    <div><span class="era-chip">${esc(w.era)} · ${esc(w.year)}</span><h3>${esc(w.name)}</h3><p>${esc(w.info)}</p>
    <div class="chips">${w.subjects.map(s => `<span>${esc(s)}</span>`).join('')}<span class="val">${VAL[w.value].icon} ${esc(VAL[w.value].name)}</span></div></div></div>
    <details open><summary>Пәнаралық паспорт</summary><table class="facts">${w.facts.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table><p class="formula">${esc(w.math.formula)}</p></details>
    <div class="card-acts"><button class="btn gold" data-go="travel">⧗ Уақыт машинасымен бару</button><button class="btn ghost" data-go="fly">✈ Картада ұшып бару</button></div>`;
  el.querySelector('[data-go="travel"]').onclick = () => timeTravel(w);
  el.querySelector('[data-go="fly"]').onclick = () => { engine.teleportTo(w); location.hash = 'map'; closeWins(); setView('map'); toast(`📍 ${w.short} жанындасың. Порталға жақында да, E пернесін бас`); };
  openWin('card');
}

// ======================= УАҚЫТ МАШИНАСЫ =======================
function renderMachine() {
  const el = $('#machineList'); const min = 800, max = 2050;
  const pos = (y) => ((y - min) / (max - min) * 100).toFixed(2);
  $('#tlTrack').innerHTML = `<div class="tl-line"></div>` + WORLDS.map(w => `<button class="tl-dot ${worldDone(w.id) ? 'done' : ''}" style="left:${pos(w.yearN)}%;--ec:${ERA_COLORS[w.era]}" data-w="${w.id}" title="${esc(w.short)} · ${esc(w.year)}"></button>`).join('') + `<div class="tl-now" style="left:${pos(2026)}%"><span>2026</span></div>`;
  $$('#tlTrack .tl-dot').forEach(b => b.onclick = () => pickEra(W_BY[b.dataset.w]));
  el.innerHTML = WORLDS.map((w, i) => { const ph = PH(w.photo); const n = solved(w.id).length; return `<article class="era-card ${worldDone(w.id) ? 'done' : ''}" style="--ec:${ERA_COLORS[w.era]}" data-w="${w.id}">
    <div class="ec-img">${ph ? `<img src="${esc(ph.src)}" alt="" loading="lazy">` : `<div class="noimg">${w.ic}</div>`}<span class="ec-year">${esc(w.year)}</span></div>
    <div class="ec-body"><small>${String(i + 1).padStart(2, '0')} · ${esc(w.era)}</small><h4>${esc(w.short)}</h4><p>${esc(w.math.shape)}</p>${w.sims ? `<p class="ec-sim">🧪 ${w.sims.map(k => SIM_INFO[k].t).join(', ')}</p>` : ''}
    <div class="ec-prog"><span>${'★'.repeat(n)}${'☆'.repeat(3 - n)}</span><span>${P.adal[w.id] ? '🏅' : '○'}</span></div></div></article>`; }).join('');
  $$('#machineList .era-card').forEach(c => c.onclick = () => pickEra(W_BY[c.dataset.w]));
  pickEra(W_BY[machineSel] || WORLDS[1], true);
}
let machineSel = 'museum';
function pickEra(w, quiet) {
  machineSel = w.id; $$('#machineList .era-card').forEach(c => c.classList.toggle('sel', c.dataset.w === w.id)); $$('#tlTrack .tl-dot').forEach(c => c.classList.toggle('sel', c.dataset.w === w.id));
  const d = 2026 - w.yearN; const yLab = w.yearN < 0 ? `б.з.д. ${-w.yearN}` : String(w.yearN);
  $('#mSel').innerHTML = `<div class="m-dial" style="--ec:${ERA_COLORS[w.era]}"><span>${esc(yLab)}</span><small>${esc(w.era)}</small></div>
    <div class="m-info"><h3>${esc(w.name)}</h3><p class="m-math">Уақыт айырмасы: <b>Δt = 2026 − (${w.yearN}) = ${nf(d)}</b> жыл${d < 0 ? ' (болашаққа!)' : ''}${w.yearN < 0 ? '<br><i>Ескерту: тарихта «0 жыл» болмаған, сондықтан нақты айырма бір жылға аз.</i>' : ''}</p>
    <p>${esc(w.info)}</p><button class="btn gold big" id="mGo">⧗ Саяхатты бастау</button></div>`;
  $('#mGo').onclick = () => timeTravel(w);
}
function timeTravel(w) {
  closeWins(); VO.stop(); VO.sfx('warp'); VO.say(PHRASES.timeTravel, null, { silentSub: true });
  const ov = $('#warp'); ov.hidden = false; const yEl = $('#warpYear'); const cv = $('#warpCv'); const g = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
  $('#warpName').textContent = w.name; const from = 2026, to = w.yearN; const T0 = performance.now(), DUR = 2800;
  const loop = (now) => {
    const t = Math.max(0, Math.min(1, (now - T0) / DUR)); const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; const y = Math.round(from + (to - from) * e);
    yEl.textContent = y < 0 ? `б.з.д. ${-y}` : y;
    bridgeFrame(g, cv.width, cv.height, t, now, '#a78bfa');
    if (t < 1) requestAnimationFrame(loop); else { enterWorld(w); setTimeout(() => { ov.classList.add('fade'); setTimeout(() => { ov.hidden = true; ov.classList.remove('fade'); }, 600); }, 200); }
  };
  requestAnimationFrame(loop);
}

// ======================= ӘЛЕМ =======================
function enterWorld(w) {
  curWorld = w; history.replaceState(null, '', '#map'); document.body.dataset.view = 'world'; P.visited ||= {}; P.visited[w.id] = Date.now(); logEv('visit', w.id); save();
  engine.enterWorld(w, { solved: solved(w.id), adal: !!P.adal[w.id], pc: !!P.vr?.[w.id] }); engine.pause(false);
  $('#wTitle').textContent = w.name; $('#wYear').textContent = `${w.era} · ${w.year}`; $('#wHud').style.setProperty('--ec', ERA_COLORS[w.era]); renderWorldStars();
  $('#vYear').textContent = w.yearN < 0 ? `б.з.д. ${-w.yearN}` : w.yearN;
  $$('.mainnav a').forEach(a => a.classList.remove('on'));
  if (vrPending) { const m = vrPending; vrPending = false; startVR(m); } else setTimeout(() => !engine.fp && curWorld === w && startTour(), 900);
}
function renderWorldStars() { const n = solved(curWorld.id); $('#wStars').innerHTML = [0, 1, 2].map(i => `<span class="${n.includes(i) ? 'on' : ''}">★</span>`).join('') + `<span class="medal ${P.adal[curWorld.id] ? 'on' : ''}">🏅</span>`; }
function exitWorld(silent) { closeQuiz(); closeSim(); stopTour(true); stopVR(); $('#wVR').classList.remove('on'); curWorld = null; engine.leaveWorld(); $('#vYear').textContent = '2026'; $('#tourBar').hidden = true; $('#wPrompt').hidden = true; engine.markDone(new Set(WORLDS.filter(w => worldDone(w.id)).map(w => w.id))); if (!silent) VO.say(PHRASES.back); }
function backToPresent() { const w = curWorld; exitWorld(); document.body.dataset.view = 'map'; engine.setMode('map'); if (w) engine.teleportTo(w); location.hash = 'map'; }
function onWorldPrompt(pr) {
  const el = $('#wPrompt'); if (!pr || tourOn || simH || (quiz && pr.type === 'book')) { el.hidden = true; return; } el.hidden = false;
  const t = pr.type === 'book' ? `🌳 ${pr.i + 1}-код-ағаш: «${esc(curWorld.tasks[pr.i].n)}» ойын-есебі` : pr.type === 'part' ? `✋ ${pr.k.toUpperCase()} чипін қолыңа ал` : pr.type === 'slot' ? '🔧 Аналық тақта: чипті ұясына қой' : pr.type === 'button' ? '⏻ Үлкен түйме: қолыңмен бас' : pr.type === 'tour' ? '🔊 Аудиогид САНА' : pr.type === 'sim' ? '🧪 3D симулятор: ' + esc(curWorld.sims.map(k => SIM_INFO[k].t).join(', ')) : pr.type === 'adal' ? '🏅 «Адал азамат» таңдауы' : pr.type === 'robo' ? '🤖 Робот зертханасы: Зерекке алгоритм жаз' : pr.type === 'itlab' ? '💻 Информатика зертханасы' : '🌐 ЭКСПО шары · картаға қайту';
  $('#wPromptTxt').innerHTML = `${t} · <kbd>E</kbd>`; $('#wPromptBtn').onclick = () => interact(pr);
}
function interact(pr) {
  if (!curWorld || !pr) return;
  if (pr.type === 'book') openTask(pr.i); else if (pr.type === 'ans') answerPick(pr.k); else if (pr.type === 'part' || pr.type === 'slot' || pr.type === 'button') wsDo(pr); else if (pr.type === 'sim') openSim(); else if (pr.type === 'tour') startTour(); else if (pr.type === 'adal') openDilemma(); else if (pr.type === 'exit') backToPresent(); else if (pr.type === 'robo') openWin('robo'); else if (pr.type === 'itlab') openWin('itlab');
}
// ---------- аудиогид ----------
function startTour() { if (!curWorld) return; closeQuiz(); if (simH) closeSim(); tourOn = true; $('#tourBar').hidden = false; $('#wPrompt').hidden = true; $('#wTour').classList.add('on'); $('#wTour').innerHTML = '■ Гидті тоқтату'; renderTourChips(); playStep(0); }
function renderTourChips() { const ic = { intro: '🏛', ruler: '📏', protractor: '📐', dim: '↔', compass: '🧭', holo: '◈', formula: 'ƒ', timeline: '⏳', photo: '🖼' }; const B = curWorld.boards || {}; for (const k in B) ic[k] = '💡'; const nm = { ...Object.fromEntries(Object.entries(B).map(([k, v]) => [k, v[0]])), intro: 'Танысу', ruler: 'Сызғыш', protractor: 'Транспортир', dim: 'Өлшем', compass: 'Циркуль', holo: 'Голограмма', formula: 'Формула', timeline: 'Уақыт сызығы', photo: 'Фото' };
  $('#tourChips').innerHTML = curWorld.tour.map((s, i) => `<button data-i="${i}" title="${nm[s.tool]}">${ic[s.tool] || '•'} <span>${nm[s.tool]}</span></button>`).join(''); $$('#tourChips button').forEach(b => b.onclick = () => playStep(+b.dataset.i)); }
function playStep(i) {
  const steps = curWorld.tour; if (i >= steps.length) { stopTour(); toast('🔊 Аудиогид аяқталды. Енді код-ағаштарға барып, 3D ойын-есептерді шеш!', 4200); return; }
  tourIdx = i; const s = steps[i]; engine.showTool(s.tool); engine.talking = true;
  $$('#tourChips button').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('seen', k < i); });
  $('#tourStep').textContent = `${i + 1} / ${steps.length}`;
  VO.say(s.t, () => { if (tourOn && tourIdx === i) setTimeout(() => tourOn && tourIdx === i && playStep(i + 1), 500); });
}
function nextStep() { if (tourOn) playStep(tourIdx + 1); }
function stopTour(silent) { tourOn = false; tourIdx = -1; engine.endTour?.(); engine.talking = false; $('#tourBar').hidden = true; $('#wTour').classList.remove('on'); $('#wTour').innerHTML = '▶ Аудиогид'; if (!silent) VO.stop(); if (engine.prompt) onWorldPrompt(engine.prompt); }

// ---------- 3D симулятор ----------
let simH = null, simType = null;
function openSim(type) {
  const w = curWorld; if (!w?.sims?.length) return; stopTour(true); type = type || (simType && w.sims.includes(simType) ? simType : w.sims[0]); simType = type;
  const I = SIM_INFO[type]; const el = $('#simPanel'); el.hidden = false; $('#wPrompt').hidden = true;
  $('#simTabs').innerHTML = w.sims.length > 1 ? w.sims.map(k => `<button class="${k === type ? 'on' : ''}" data-k="${k}">${SIM_INFO[k].ic} ${esc(SIM_INFO[k].t)}</button>`).join('') : '';
  $$('#simTabs button').forEach(b => b.onclick = () => openSim(b.dataset.k));
  $('#simTitle').textContent = `${I.ic} ${I.t}`; $('#simGoal').textContent = I.goal; $('#simOut').innerHTML = ''; $('#simLive').textContent = '';
  $('#simParams').innerHTML = I.params.map(p => `<label class="sp"><span>${esc(p.l)}: <b id="sv_${p.id}">${String(p.v).replace('.', ',')}</b> ${esc(p.u)}</span><input type="range" id="si_${p.id}" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.v}"></label>`).join('');
  $('#simRun').textContent = '▶ ' + I.btn;
  simH = engine.simStart(type);
  const vals = () => Object.fromEntries(I.params.map(p => [p.id, +$('#si_' + p.id).value]));
  I.params.forEach(p => $('#si_' + p.id).addEventListener('input', () => { $('#sv_' + p.id).textContent = String($('#si_' + p.id).value).replace('.', ','); simH?.set?.(vals()); }));
  simH?.set?.(vals());
  $('#simRun').onclick = () => {
    VO.sfx('click'); $('#simOut').innerHTML = '<i>⏳ Тәжірибе жүріп жатыр…</i>';
    simH?.run(vals(), (u) => { $('#simLive').textContent = u.t != null ? `t = ${nf(u.t, 1)}${type === 'race' ? ' мин' : ' с'}` + (u.v != null ? ` · v = ${nf(u.v, 1)} м/с` : '') + (u.x != null ? ` · x = ${nf(u.x, 1)} м · y = ${nf(u.y, 1)} м` : '') : ''; },
      (r) => { $('#simOut').innerHTML = `<div class="fb ${r.ok ? 'ok' : 'hint'}">${r.lines.map(l => esc(l)).join('<br>')}</div>`; if (r.ok) { VO.sfx('ok'); P.sims = P.sims || {}; P.sims[w.id + ':' + type] = 1; logEv('sim', w.id, { s: type }); save(); } });
  };
}
function closeSim() { const el = $('#simPanel'); if (el) el.hidden = true; engine?.simEnd?.(); simH = null; if (curWorld && engine.prompt) onWorldPrompt(engine.prompt); }

// ---------- 3D формула кітабы ----------
function openBook(i, w = curWorld) {
   const t = w.tasks[i]; curTask = { w, i, t }; const done = solved(w.id).includes(i);
  $('#bkTitle').textContent = `${i + 1}-кітап · ${t.n}`; $('#bkMeta').innerHTML = `<span>${esc(t.s)}</span><span>${t.g}-сынып</span><span class="f">${esc(t.f)}</span>`;
  $('#bkTask').textContent = t.t; $('#bkUnit').textContent = t.u || ''; $('#bkAns').value = ''; $('#bkFb').hidden = true;
  $('#bkForm').hidden = done; if (done) showSolution(true);
  openWin('book');
  bookViewer.show({ n: t.n, f: t.f, pop: t.pop, e: '' }, { place: w.name, subject: t.s, grade: t.g, task: t.t, hint: t.h, solution: done ? t.e : '', answer: done ? `${fmt(t.a)} ${t.u}` : '', no: `${w.short} · ${i + 1}-кітап`, cover: [0x16306e, 0x7a1e2c, 0x0f5f4c][i] });
  setTimeout(() => $('#bkAns').focus(), 300);
}
const fmt = (a) => String(a).replace('.', ',');
function checkAnswer() {
  if (!curTask) return; const raw = $('#bkAns').value.trim().replace(/\s/g, '').replace(',', '.'); if (!raw) return;
  const v = parseFloat(raw); const { w, i, t } = curTask; const ok = isFinite(v) && Math.abs(v - t.a) <= (t.tol || 0) + 1e-9;
  if (ok) {
    if (quiz) closeQuiz(); VO.sfx('ok'); const s = new Set(solved(w.id)); s.add(i); P.solved[w.id] = [...s].sort(); logEv('task', w.id, { i, ok: 1 }); save(); renderWorldStars(); engine.openGate(i); showSolution();
    bookViewer.show({ n: t.n, f: t.f, pop: t.pop, e: '' }, { place: w.name, subject: t.s, grade: t.g, task: t.t, solution: t.e, answer: `${fmt(t.a)} ${t.u}`, no: `${w.short} · ${i + 1}-кітап`, cover: [0x16306e, 0x7a1e2c, 0x0f5f4c][i] });
    VO.say(PHRASES.correct); checkWorldDone();
  } else { P.tries ||= {}; P.tries[w.id + ':' + i] = (P.tries[w.id + ':' + i] || 0) + 1; logEv('task', w.id, { i, ok: 0, a: raw }); save(); VO.sfx('bad'); $('#bkFb').className = 'fb bad'; $('#bkFb').innerHTML = `✗ Әзірге дұрыс емес. 💡 Кеңес: ${esc(t.h)}`; $('#bkFb').hidden = false; VO.say(PHRASES.wrong, null, { silentSub: true }); }
}
function showSolution(quiet) { const t = curTask.t; $('#bkForm').hidden = true; const f = $('#bkFb'); f.className = 'fb ok'; f.innerHTML = `✓ <b>Дұрыс!</b> Жауабы: <b>${esc(fmt(t.a))} ${esc(t.u)}</b><br><span class="sol">${esc(t.e)}</span><br><small>Кітап «3D кітапханаға» қосылды 📚</small>`; f.hidden = false; }
function checkWorldDone() { const w = curWorld; if (w && worldDone(w.id)) { setTimeout(() => { VO.say(PHRASES.worldDone); toast(`🏆 «${w.short}» әлемі толық ашылды!`, 4000); }, 2600); } }


// ---------- 3D ойын-есеп: жауап шарлары ----------
let quiz = null;
function quizOptions(t) {
  const a = t.a; const dec = (String(a).split('.')[1] || '').length; const rd = (v) => +v.toFixed(dec); const tol = t.tol || 0;
  const step = Math.abs(a) >= 1000 ? 100 : Math.abs(a) >= 100 ? 10 : Math.abs(a) >= 20 ? 5 : dec ? 5 * Math.pow(10, -dec) : 1;
  const cand = [a * 2, a / 2, a + step, a - step, a * 10, a / 10, a + 2 * step, a * 1.5, a - 2 * step, a + 3 * step, a + 5 * step].map(rd).filter(v => isFinite(v) && (a < 0 || v > 0) && Math.abs(v - a) > tol + 1e-9 && (dec || Number.isInteger(v)));
  let h = 7; for (const c of t.t) h = (h * 31 + c.charCodeAt(0)) >>> 0; const rnd = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
  const pool = [...new Set(cand)]; const pick = []; while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  const right = Math.floor(rnd() * (pick.length + 1)); pick.splice(right, 0, a); const u = t.u && t.u.length <= 4 ? ' ' + t.u : '';
  return { right, labels: pick.map(v => fmt(v) + u) };
}
function openTask(i) {
  const w = curWorld; if (!w) return; const t = w.tasks[i]; if (solved(w.id).includes(i)) { openBook(i); return; }
  stopTour(true); if (simH) closeSim(); const Q = quizOptions(t); quiz = { w, i, t, ...Q }; curTask = { w, i, t };
  $('#qzMeta').innerHTML = `def есеп_${i + 1}(): <b>${esc(t.s)} · ${t.g}-сынып</b>`; $('#qzTask').textContent = t.t + (t.u ? ` Өлшем бірлігі: ${t.u}.` : ''); $('#qzFb').hidden = true; $('#quizBar').hidden = false; $('#wPrompt').hidden = true;
  engine.startQuiz(i, Q.labels); VO.say(t.t);
}
function closeQuiz() { if (!quiz) { $('#quizBar').hidden = true; return; } quiz = null; $('#quizBar').hidden = true; engine?.endQuiz(); if (curWorld && engine.prompt) onWorldPrompt(engine.prompt); }
function answerPick(k) {
  if (!quiz) return; const { w, i, t } = quiz;
  if (k === quiz.right) { engine.quizMark(k, true); quiz = null; $('#quizBar').hidden = true; VO.sfx('ok'); const s = new Set(solved(w.id)); s.add(i); P.solved[w.id] = [...s].sort(); logEv('task', w.id, { i, ok: 1 }); save(); renderWorldStars(); engine.openGate(i); VO.say(PHRASES.correct); toast(`✓ Дұрыс! Жауабы: ${fmt(t.a)} ${t.u || ''}. Код-ағаш гүлдеді 🌳 (шешуі — 3D кітапта)`, 5200); checkWorldDone(); }
  else { engine.quizMark(k, false); P.tries ||= {}; P.tries[w.id + ':' + i] = (P.tries[w.id + ':' + i] || 0) + 1; logEv('task', w.id, { i, ok: 0, a: quiz.labels[k] }); save(); VO.sfx('bad'); const f = $('#qzFb'); f.className = 'fb bad'; f.innerHTML = `✗ «${esc(quiz.labels[k])}» — дұрыс емес. 💡 ${esc(t.h)}`; f.hidden = false; VO.say(PHRASES.wrong, null, { silentSub: true }); }
}
// ---------- VR шеберханасы: чиптер, аналық тақта, үлкен түйме ----------
function wsDo(pr) {
  const w = curWorld; const r = engine.wsAction(pr); if (!r) return; const nm = { cpu: 'Процессор (CPU)', ram: 'Жедел жады (RAM)', ssd: 'Тұрақты жады (SSD)' };
  if (r === 'take') { VO.sfx('click'); toast(`✋ ${nm[pr.k]} қолыңда. Енді оны аналық тақтаға апарып қой`, 3800); }
  else if (r === 'placed') { VO.sfx('ok'); toast('🔧 Бөлшек ұясына орнатылды. Келесі чипті әкел', 3200); }
  else if (r === 'empty') toast('✋ Алдымен тұғырдағы чипті қолыңа ал: CPU, RAM немесе SSD', 3600);
  else if (r === 'done') { P.vr ||= {}; if (!P.vr[w.id]) { P.vr[w.id] = 1; logEv('vr', w.id); save(); VO.sfx('coin'); VO.say(PHRASES.pcDone); } toast('🖥 Компьютер жиналды! CPU — есептейді, RAM — уақытша есте сақтайды, SSD — тұрақты сақтайды', 6000); }
  else if (r === 'on') { btnDone[w.id] = 1; VO.sfx('coin'); toast('⚡ Қуат қосылды — нысан іске қосылды!', 3200); } else if (r === 'off') { VO.sfx('click'); toast('⏻ Қуат өшірілді'); }
}
// ---------- титул: тірі код терминалы + бүйір мәзір ----------
let hero = null;
function renderTerm() {
  const el = $('#termBody'); if (!el) return; let n = 1; const no = () => String(n++).padStart(2, '0');
  const ln = (html, i) => `<div class="cl" style="--i:${i}"><i>${no()}</i><span>${html}</span></div>`;
  let h = ln('<span class="k">from</span> qazaqstan <span class="k">import</span> әлемдер, көпір', 0) + ln('оқушы = <span class="f">Саяхатшы</span>(пән=<span class="s">"информатика"</span>)', 1) + ln(`<span class="k">for</span> әлем <span class="k">in</span> әлемдер:  <span class="cm"># ${WORLDS.length} пәнаралық әлем</span>`, 2);
  WORLDS.forEach((w, k) => { h += `<button class="cl ${worldDone(w.id) ? 'done' : ''}" data-w="${w.id}" style="--i:${k + 3}"><i>${no()}</i><span>&nbsp;&nbsp;көпір.<span class="f">ашу</span>(<span class="s">"${esc(String(w.short).split(' · ')[0])}"</span>)</span><span class="cm"># ${esc((w.subjects || []).slice(0, 3).join(' + '))}</span></button>`; });
  h += ln('<span class="f">print</span>(оқушы.траектория())  <span class="cm"># жеке білім жолы</span>', WORLDS.length + 3);
  el.innerHTML = h;
  const mark = (id) => $$('#termBody button.cl').forEach(b => b.classList.toggle('hot', b.dataset.w === id));
  $$('#termBody button.cl').forEach(b => { b.onclick = () => timeTravel(W_BY[b.dataset.w]); b.onmouseenter = () => { renderTerm.hover = true; mark(b.dataset.w); hero?.highlight(b.dataset.w); }; b.onmouseleave = () => { renderTerm.hover = false; }; });
  if (hero) hero.onHover = (id) => { renderTerm.hover = !!id; mark(id); };
  clearInterval(renderTerm.iv); let k = 0; renderTerm.iv = setInterval(() => { if (renderTerm.hover || document.body.dataset.view !== 'home') return; const w = WORLDS[k++ % WORLDS.length]; mark(w.id); hero?.highlight(w.id); }, 2200);
}
function initShell() {
  startIcons(); setInterval(tickGoal, 250); $('#vrGlasses').onclick = () => startVR('glasses'); $('#vrHands').onclick = () => startVR('hands');
  const B = document.body; try { if (localStorage.getItem('aia-sb') === '1') B.classList.add('sb-min'); } catch (e) {}
  $('#sideTg').onclick = () => { B.classList.toggle('sb-min'); try { localStorage.setItem('aia-sb', B.classList.contains('sb-min') ? '1' : '0'); } catch (e) {} };
  $('#burger').onclick = () => B.classList.toggle('sb-open'); $('#sideShade').onclick = () => B.classList.remove('sb-open'); $$('.mainnav a').forEach(a => a.addEventListener('click', () => B.classList.remove('sb-open')));
  hero = initHero($('#heroCv'), WORLDS, ERA_COLORS, (w) => timeTravel(w)); renderTerm();
  $('#qzClose').onclick = closeQuiz; $('#qzHint').onclick = () => { if (!quiz) return; const f = $('#qzFb'); f.className = 'fb hint'; f.innerHTML = '💡 ' + esc(quiz.t.h); f.hidden = false; };
  $('#qzListen').onclick = () => quiz && VO.say(quiz.t.t); $('#qzBook').onclick = () => { if (quiz) { const i = quiz.i; openBook(i); } };
}

// ---------- «Адал азамат» дилеммасы ----------
function openDilemma(w = curWorld) {
  const v = VAL[w.value]; const A = w.adal; const el = $('.win[data-win="dilemma"] .win-body');
  el.innerHTML = `<div class="dl-head" style="--vc:${v.c}"><span class="dl-ic">${v.icon}</span><div><small>«Адал азамат» құндылығы</small><h3>${esc(v.name)}</h3></div></div>
    <p class="dl-q">${esc(A.q)}</p><div class="dl-opts">${A.opts.map((o, k) => `<button class="dl-opt" data-k="${k}"><b>${'АӘБ'[k]}</b> ${esc(o)}</button>`).join('')}</div><div class="fb" id="dlFb" hidden></div>
    <button class="btn ghost" id="dlListen">🔊 Тыңдау</button>`;
  $('#dlListen').onclick = () => VO.say(A.q);
  $$('.dl-opt', el).forEach(b => b.onclick = () => {
    const k = +b.dataset.k; const f = $('#dlFb'); $$('.dl-opt', el).forEach(x => x.classList.remove('ok', 'bad'));
    if (k === A.right) { b.classList.add('ok'); f.className = 'fb ok'; f.innerHTML = `🏅 <b>Медаль алдың!</b> ${esc(A.why)}`; P.adal[w.id] = true; logEv('adal', w.id, { ok: 1 }); save(); VO.sfx('coin'); VO.say(PHRASES.adalRight); if (curWorld) { engine.setAdalDone(); renderWorldStars(); checkWorldDone(); } }
    else { logEv('adal', w.id, { ok: 0 }); save(); b.classList.add('bad'); f.className = 'fb bad'; f.innerHTML = `Ойланып көр: бұл таңдаудың салдары қандай болмақ? Адал азамат басқаша шешім қабылдар еді.`; VO.sfx('bad'); VO.say(PHRASES.adalWrong, null, { silentSub: true }); }
    f.hidden = false;
  });
  openWin('dilemma');
}
function renderFacts(w) {
  w = w || curWorld; if (!w) return; const el = $('.win[data-win="facts"] .win-body'); const ph = PH(w.photo);
  el.innerHTML = `<h3>${esc(w.name)}</h3><p class="lead">${esc(w.info)}</p>${ph ? `<figure><img src="${esc(ph.src)}" alt="${esc(w.name)}"><figcaption>${esc(w.photoCap || '')} · Фото: ${esc(ph.author)}, ${esc(ph.license)}, Wikimedia Commons</figcaption></figure>` : ''}
    <details open><summary>📊 Пәнаралық паспорт</summary><table class="facts">${w.facts.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table><p class="formula">${esc(w.math.formula)}</p></details>
    <details><summary>🤖 Аудиогид мәтіні (${w.tour.length} қадам)</summary><ol class="tour-text">${w.tour.map(s => `<li>${esc(s.t)}</li>`).join('')}</ol></details>
    <details><summary>📚 Есептер</summary><ol class="tour-text">${w.tasks.map((t, i) => `<li><b>${esc(t.n)}</b> (${esc(t.s)}, ${t.g}-сынып): ${esc(t.t)} ${solved(w.id).includes(i) ? `<br><i>✓ ${esc(t.e)}</i>` : ''}</li>`).join('')}</ol></details>
    <details><summary>🔗 Пәнаралық байланыс</summary><p>${w.subjects.map(s => `<span class="chip">${esc(s)}</span>`).join(' ')}</p></details>`;
}

// ======================= ТЕРЕЗЕЛЕР =======================
function renderWorlds() {
  const el = $('#worldGrid'); const total = WORLDS.length * 3;
  $('#worldSum').innerHTML = `<div><b>${stars()}</b> / ${total} ★ жұлдыз</div><div><b>${medals()}</b> / ${WORLDS.length} 🏅 медаль</div><div><b>${WORLDS.filter(w => worldDone(w.id)).length}</b> / ${WORLDS.length} әлем толық ашылды</div>`;
  el.innerHTML = WORLDS.map(w => { const ph = PH(w.photo); const n = solved(w.id).length; return `<details class="wcard" style="--ec:${ERA_COLORS[w.era]}"><summary>${ph ? `<img src="${esc(ph.src)}" alt="" loading="lazy">` : `<div class="noimg sm">${w.ic}</div>`}<div><small>${esc(w.era)}</small><b>${esc(w.short)}</b><span>${'★'.repeat(n)}${'☆'.repeat(3 - n)} ${P.adal[w.id] ? '🏅' : ''}</span></div></summary>
    <div class="wc-body"><p>${esc(w.info)}</p><p class="formula">${esc(w.math.formula)}</p><p class="chips">${w.subjects.map(s => `<span>${esc(s)}</span>`).join('')}</p><div class="card-acts"><button class="btn gold" data-t="${w.id}">⧗ Порталға кіру</button><button class="btn ghost" data-a="${w.id}">🏅 «Адал азамат»</button></div></div></details>`; }).join('');
  $$('[data-t]', el).forEach(b => b.onclick = () => timeTravel(W_BY[b.dataset.t])); $$('[data-a]', el).forEach(b => b.onclick = () => openDilemma(W_BY[b.dataset.a]));
}
function renderScientists() {
  $('#sciList').innerHTML = SCIENTISTS.map(s => { const ph = s.photo && PH(s.photo); const w = W_BY[s.world]; return `<article class="sci-card"><div class="sci-img">${ph ? `<img src="${esc(ph.src)}" alt="${esc(s.name)}" loading="lazy">` : `<div class="noimg">${esc(s.name.split(' ').map(x => x[0]).join('').slice(0, 2))}</div>`}</div>
    <div class="sci-body"><small>${esc(s.years)}</small><h3>${esc(s.name)}</h3><p class="role">${esc(s.role)}</p>
    <details><summary>Өмірі мен еңбегі</summary><ul>${s.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul></details><p class="sci-math">💻 Информатикамен байланысы: <b>${esc(s.math)}</b></p>
    <button class="btn gold" data-w="${w.id}">⧗ «${esc(w.short)}» порталы</button></div></article>`; }).join('');
  $$('#sciList [data-w]').forEach(b => b.onclick = () => timeTravel(W_BY[b.dataset.w]));
}
function renderLibrary() {
  const items = []; for (const w of WORLDS) w.tasks.forEach((t, i) => items.push({ w, t, i, got: solved(w.id).includes(i) }));
  const got = items.filter(x => x.got).length;
  $('#libSum').innerHTML = `Жиналған 3D формула кітаптары: <b>${got}</b> / ${items.length}. Кітапты ашу үшін әлемдегі жарқыраған кітапқа жақындап, есебін шеш.`;
  $('#libGrid').innerHTML = items.map(x => `<button class="lib-book ${x.got ? 'got' : ''}" style="--bc:${['#16306e', '#7a1e2c', '#0f5f4c'][x.i]}" data-w="${x.w.id}" data-i="${x.i}"><span class="lb-f">${esc(x.t.f)}</span><b>${esc(x.t.n)}</b><small>${esc(x.w.short)}</small>${x.got ? '<em>✓</em>' : '<em>🔒</em>'}</button>`).join('');
  $$('#libGrid .lib-book').forEach(b => b.onclick = () => { const w = W_BY[b.dataset.w], i = +b.dataset.i; if (!b.classList.contains('got')) { toast(`🔒 Бұл кітап «${w.short}» әлемінде. Порталға барып, есепті шеш!`); return; } openBook(i, w); });
}
function renderAdal() {
  $('#adalGrid').innerHTML = VALUES.map(v => { const ws = WORLDS.filter(w => w.value === v.id); const n = ws.filter(w => P.adal[w.id]).length; return `<details class="val-card" style="--vc:${v.c}"><summary><span class="vi">${v.icon}</span><div><b>${esc(v.name)}</b><small>${n} / ${ws.length} медаль</small></div></summary>
    <div class="vc-body"><p>${esc(v.d)}</p><ul>${ws.map(w => `<li><button class="link" data-d="${w.id}">${P.adal[w.id] ? '🏅' : '○'} ${esc(w.short)}: ${esc(w.adal.q.slice(0, 80))}…</button></li>`).join('')}</ul></div></details>`; }).join('');
  $$('#adalGrid [data-d]').forEach(b => b.onclick = () => openDilemma(W_BY[b.dataset.d]));
}

// ---------- көлік таңдау (3D алдын ала көру) ----------
class Preview {
  constructor(cv) { this.cv = cv; this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.outputColorSpace = THREE.SRGBColorSpace; this.r.toneMapping = THREE.ACESFilmicToneMapping;
    this.s = new THREE.Scene(); this.s.environment = new THREE.PMREMGenerator(this.r).fromScene(new RoomEnvironment(), .04).texture; this.s.add(new THREE.HemisphereLight(0xffffff, 0x334466, 1)); const d = new THREE.DirectionalLight(0xfff0d8, 2.4); d.position.set(3, 6, 4); this.s.add(d);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.9, .12, 64), new THREE.MeshPhysicalMaterial({ color: 0x14203f, metalness: .6, roughness: .2, clearcoat: 1 })); disc.position.y = -.06; this.s.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.85, .025, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffd36b })); ring.rotation.x = Math.PI / 2; this.s.add(ring);
    this.cam = new THREE.PerspectiveCamera(35, 1, .1, 50); this.cam.position.set(2.6, 1.9, 3.4); this.ctl = new OrbitControls(this.cam, cv); this.ctl.target.set(0, .7, 0); this.ctl.enablePan = false; this.ctl.autoRotate = true; this.ctl.autoRotateSpeed = 2.2; this.clock = new THREE.Clock(); }
  show(kind) { if (this.m) this.s.remove(this.m.g); this.m = engine.buildMount(kind); this.m.g.scale.setScalar(kind === 'car' ? 1.6 : kind === 'robot' ? 1.3 : 1.5); this.m.g.position.y = MOUNTS[kind].fly ? .5 : 0; this.s.add(this.m.g); this.kind = kind; this.resize(); this.r.setAnimationLoop(() => this.frame()); }
  resize() { const w = this.cv.clientWidth || 400, h = this.cv.clientHeight || 300; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  frame() { const dt = this.clock.getDelta(), t = this.clock.elapsedTime; const mx = this.m?.g.userData.mixer; if (mx) { mx.update(dt); } this.m?.update(dt, t, this.kind === 'car' ? 40 : 30, 0, .9); this.ctl.update(); this.r.render(this.s, this.cam); }
  stop() { this.r.setAnimationLoop(null); }
}
const MOUNT_INFO = {
  horse: { ic: '🐎', t: 'Тұлпар', d: 'Ұлы даланың қанатты аты. Жер үстімен шабады.', m: 'v = 45 км/сағ, Shift — 65 км/сағ' },
  robot: { ic: '🤖', t: 'Робот-саяхатшы', d: 'Сен — ақылды робот! Кеудеңдегі экранда Σ белгісі.', m: 'v = 25 км/сағ, Shift — 40 км/сағ' },
  car: { ic: '🚙', t: 'Электрокар', d: 'Экологиялық таза көлік, алтын ою-өрнегі бар.', m: 'v = 90 км/сағ, Shift — 130 км/сағ' },
  eagle: { ic: '🦅', t: 'Бүркіт', d: 'Аспан патшасы. Space — жоғары, C — төмен.', m: 'v = 110 км/сағ, Shift — 160 км/сағ' },
  drone: { ic: '🛸', t: 'Дрон', d: 'Төрт ротор, жарықдиодты шамдар, камера.', m: 'v = 70 км/сағ, Shift — 100 км/сағ' },
};
function renderVehicles() {
  $('#vehList').innerHTML = Object.entries(MOUNT_INFO).map(([k, v]) => `<button class="veh ${P.mount === k ? 'on' : ''}" data-k="${k}"><span class="vic">${v.ic}</span><b>${v.t}</b><small>${v.d}</small><em>${v.m}</em></button>`).join('');
  preview ||= new Preview($('#vehCanvas')); preview.show(P.mount); $('#vehCalc').innerHTML = vehCalc(P.mount);
  $$('#vehList .veh').forEach(b => b.onclick = () => { $$('#vehList .veh').forEach(x => x.classList.toggle('on', x === b)); preview.show(b.dataset.k); $('#vehCalc').innerHTML = vehCalc(b.dataset.k); chooseMount(b.dataset.k); });
}
function vehCalc(k) { const v = MOUNTS[k].v; const d = Math.round(haversine(71.45, 51.17, 51.2, 43.65)); return `📐 <b>Есептеп көр:</b> Астана → Ақтау ≈ ${d} км (түзу сызықпен). ${MOUNT_INFO[k].t}: t = s : v = ${d} : ${v} ≈ <b>${nf(d / v, 1)} сағ</b>`; }

// ---------- педагогикалық идея ----------
function renderIdea() {}
function renderAuthor() {}


// ======================= АККАУНТТАР: КІРУ, ТІРКЕЛУ, МҰҒАЛІМ КАБИНЕТІ, QR =======================
function refreshUser() {
  const st = ACC.currentStudent(), t = ACC.isTeacher(); const c = $('#userChip');
  c.innerHTML = t ? '👩‍🏫 <b>Мұғалім</b>' : st ? `👤 <b>${esc(st.name || st.login)}</b>` : '👤 <b>Кіру</b>';
  c.classList.toggle('on', !!(st || t));
}
function openCabinet() { openWin(ACC.isTeacher() ? 'teacher' : ACC.currentStudent() ? 'me' : 'auth'); }
function afterLogin() { bindProgress(); refreshUser(); engine.markDone(new Set(WORLDS.filter(w => worldDone(w.id)).map(w => w.id))); engine.setMount(P.mount || 'horse'); refreshMountBtns(); }
let authTab = 'login', regInt = [];
function renderAuth() {
  const el = $('.win[data-win="auth"] .win-body');
  el.innerHTML = `<div class="tabs2"><button data-t="login" class="${authTab === 'login' ? 'on' : ''}">🔑 Кіру</button><button data-t="reg" class="${authTab === 'reg' ? 'on' : ''}">✍️ Тіркелу</button></div>
  ${authTab === 'login' ? `<form class="form" id="fLogin"><label>Логин<input id="lgL" autocomplete="username" required></label><label>Құпиясөз<input id="lgP" type="password" autocomplete="current-password" required></label><button class="btn gold big">Кіру</button><p class="note">Мұғалім де осы жерден кіреді. Логин мен құпиясөзді мұғалімнен ала аласың немесе өзің тіркеле аласың.</p></form>`
  : `<form class="form" id="fReg"><div class="row2"><label>Аты<input id="rgN" required></label><label>Тегі<input id="rgS" required></label></div><div class="row2"><label>Сынып<input id="rgC" placeholder="мысалы 6 «Ә»" required></label><label>Логин (латынша)<input id="rgL" placeholder="ali.serik" required></label></div><label>Құпиясөз (кемінде 6 таңба)<input id="rgP" type="password" autocomplete="new-password" required></label><label>Саған не қызық? (бірнешеуін таңда — САНА жеке маршрут құрады)</label>${TR.interestChips(regInt)}<label>Мақсатың / арманың<input id="rgG" maxlength="120" placeholder="мысалы: робот жасағым келеді"></label><button class="btn gold big">Тіркелу</button></form>`}
  <div class="fb bad" id="authErr" hidden></div><p class="note">ℹ️ Тіркелсең, нәтижең мектептің онлайн дерекқорында сақталады: кез келген телефоннан немесе компьютерден логиніңмен кіре аласың, мұғалім жетістігіңді көреді. Интернет болмаса, нәтиже уақытша осы құрылғыда сақталады.</p>`;
  $$('.tabs2 button', el).forEach(b => b.onclick = () => { authTab = b.dataset.t; renderAuth(); });
  $$('.int', el).forEach(b => b.onclick = () => { const k = b.dataset.int; regInt = regInt.includes(k) ? regInt.filter(x => x !== k) : [...regInt, k]; b.classList.toggle('on'); });
  const err = (m) => { const e = $('#authErr'); e.textContent = m; e.hidden = false; $$('form button', el).forEach(b => { b.disabled = false; }); };
  const busy = (f) => { $('#authErr').hidden = true; $$('button', f).forEach(b => { b.disabled = true; }); };
  $('#fLogin')?.addEventListener('submit', async (e) => { e.preventDefault(); busy(e.target); try { const r = await ACC.login($('#lgL').value, $('#lgP').value); afterLogin(); closeWins(); toast(r.role === 'teacher' ? '👩‍🏫 Мұғалім кабинетіне қош келдіңіз!' : `👋 Сәлем, ${r.student.name}!`); if (r.role === 'teacher') openWin('teacher'); } catch (x) { err(x.message); } });
  $('#rgN')?.addEventListener('input', () => { if (!$('#rgL').dataset.touched) $('#rgL').value = ACC.suggestLogin($('#rgN').value, $('#rgS').value); });
  $('#rgS')?.addEventListener('input', () => { if (!$('#rgL').dataset.touched) $('#rgL').value = ACC.suggestLogin($('#rgN').value, $('#rgS').value); });
  $('#rgL')?.addEventListener('input', () => { $('#rgL').dataset.touched = 1; });
  $('#fReg')?.addEventListener('submit', async (e) => { e.preventDefault(); busy(e.target); try { const hadGuest = stars() + medals() > 0; const st = await ACC.addStudent({ name: $('#rgN').value, surname: $('#rgS').value, cls: $('#rgC').value, login: $('#rgL').value, pass: $('#rgP').value, by: 'self', interests: regInt, goal: $('#rgG').value.trim() }); if (hadGuest) st.progress = Object.assign(ACC.emptyProgress(), JSON.parse(JSON.stringify(GUEST)), { interests: regInt, goal: $('#rgG').value.trim() }); await ACC.login(st.login, $('#rgP').value); afterLogin(); save(); regInt = []; toast(`🎉 Тіркелдің! Логин: ${st.login}`, 4000); VO.say(PHRASES.trajReady); openWin('traj'); } catch (x) { err(x.message); } });
}
function statCards(p) { const S = ACC.stats(p, WORLDS); return `<div class="scards"><div><b>${S.points}</b><span>ұпай</span></div><div><b>${S.stars}/${WORLDS.length * 3}</b><span>★ есеп</span></div><div><b>${S.medals}/${WORLDS.length}</b><span>🏅 медаль</span></div><div><b>${S.sims}</b><span>🧪 тәжірибе</span></div><div><b>${S.labs}/${LAB_TABS.length}</b><span>💻 зертхана</span></div><div><b>${S.robo}/${MISSIONS.length}</b><span>🤖 робот миссиясы</span></div><div><b>${S.done}</b><span>толық ашылған әлем</span></div><div><b>${S.minutes}</b><span>минут</span></div></div>`; }
function worldTable(p) {
  return `<table class="facts wt"><tr><th>Әлем</th><td><b>Есептер</b></td><td><b>Медаль</b></td><td><b>Қате</b></td><td><b>Уақыт</b></td></tr>${WORLDS.map(w => { const n = (p.solved?.[w.id] || []).length; const wr = [0, 1, 2].reduce((a, i) => a + (p.tries?.[w.id + ':' + i] || 0), 0); const tm = Math.round((p.time?.[w.id] || 0) / 60); if (!n && !p.visited?.[w.id] && !p.adal?.[w.id]) return ''; return `<tr><th>${esc(w.short)}</th><td>${'★'.repeat(n)}${'☆'.repeat(3 - n)}</td><td>${p.adal?.[w.id] ? '🏅' : '—'}</td><td>${wr}</td><td>${tm} мин</td></tr>`; }).join('') || '<tr><td colspan="5">Әзірге әлемге кірмеген</td></tr>'}</table>`;
}
async function renderMe() {
  const st = ACC.currentStudent(); const el = $('.win[data-win="me"] .win-body'); if (!st) { openWin('auth'); return; }
  el.innerHTML = `<div class="me-head"><div class="ava">${esc((st.name || '?')[0])}</div><div><h3>${esc(st.name)} ${esc(st.surname)}</h3><p>${esc(st.cls)} · логин: <b>${esc(st.login)}</b></p></div><button class="btn ghost sm" id="meOut">Шығу</button></div>
  ${statCards(P)}<div class="card-acts"><button class="btn gold" onclick="location.hash='traj'">🧭 Менің жеке траекториям</button><button class="btn ghost" onclick="location.hash='online'">🟢 Онлайн сынып</button></div><details open><summary>🌍 Әлемдер бойынша нәтиже</summary>${worldTable(P)}</details>
  ${ACC.cloudOn() ? '<p class="fb ok">✓ Нәтижең онлайн дерекқорда сақталып тұр — мұғалім оны автоматты түрде көреді.</p>' : ''}<details><summary>📤 Нәтиже коды (интернетсіз ойнағанда)</summary><p class="note">Интернетсіз ойнасаң, осы кодты көшіріп, мұғаліміңе жібер (WhatsApp, e-mail). Мұғалім оны кабинетте қосады.</p><textarea id="meCode" readonly rows="4"></textarea><button class="btn gold sm" id="meCopy">📋 Кодты көшіру</button></details>`;
  $('#meOut').onclick = async () => { await ACC.logout(); afterLogin(); closeWins(); toast('Сен жүйеден шықтың'); };
  $('#meCode').value = await ACC.exportCode(st);
  $('#meCopy').onclick = () => { $('#meCode').select(); try { navigator.clipboard.writeText($('#meCode').value); } catch (e) { document.execCommand('copy'); } toast('📋 Код көшірілді'); };
}
let tTab = 'list', tSel = null, tCls = '';
const ago = (t) => { if (!t) return '—'; const s = (Date.now() - t) / 1000; if (s < 60) return 'жаңа ғана'; if (s < 3600) return Math.round(s / 60) + ' мин бұрын'; if (s < 86400) return Math.round(s / 3600) + ' сағ бұрын'; return Math.round(s / 86400) + ' күн бұрын'; };
function renderTeacher() {
  if (!ACC.isTeacher()) { openWin('auth'); return; }
  const D = ACC.db(); const el = $('.win[data-win="teacher"] .win-body'); const classes = [...new Set(D.students.map(s => s.cls).filter(Boolean))].sort();
  const list = D.students.filter(s => !tCls || s.cls === tCls).map(s => ({ s, S: ACC.stats(s.progress || {}, WORLDS) })).sort((a, b) => b.S.points - a.S.points);
  const tabs = [['list', '👥 Оқушылар'], ['online', `🟢 Онлайн (${peersNow().filter(p => p.role !== 't').length})`], ['add', '➕ Оқушы қосу'], ['stats', '📊 Статистика'], ['interests', '🎯 Қызығушылықтар'], ['import', '📥 Нәтиже қабылдау'], ['set', '⚙️ Баптаулар']];
  let body = '';
  if (tTab === 'list') {
    body = `${ACC.cloudOn() ? '<div class="fb ok">● Онлайн дерекқор қосулы: оқушылардың нәтижелері нақты уақытта жаңарады, олар кез келген құрылғыдан кіре алады.</div>' : '<div class="fb hint">Қазір құрылғы режимі: тек осы компьютердегі деректер көрсетілген. Интернетке қосылып, кабинетке қайта кіріңіз — сонда барлық оқушы көрінеді.</div>'}<div class="trow"><label>Сынып: <select id="tCls"><option value="">Барлығы</option>${classes.map(c => `<option ${c === tCls ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label><span class="note">Барлығы: ${list.length} оқушы</span><button class="btn ghost sm" id="tCsv">⬇️ Excel (CSV)</button></div>
    <div class="tscroll"><table class="ttable"><thead><tr><th>#</th><th>Оқушы</th><th>Сынып</th><th>Логин</th><th>Ұпай</th><th>★</th><th>🏅</th><th>🧪</th><th>Қате</th><th>Уақыт</th><th>Соңғы кіру</th><th></th></tr></thead><tbody>
    ${list.map(({ s, S }, i) => `<tr data-id="${s.id}" class="${tSel === s.id ? 'sel' : ''}"><td>${i + 1}</td><td><b>${esc(s.name)} ${esc(s.surname)}</b>${s.by === 'self' ? ' <small>өзі тіркелген</small>' : s.by === 'code' ? ' <small>код арқылы</small>' : ''}</td><td>${esc(s.cls)}</td><td><code>${esc(s.login)}</code></td><td><b>${S.points}</b></td><td>${S.stars}</td><td>${S.medals}</td><td>${S.sims + S.labs + S.robo}</td><td>${S.wrong}</td><td>${S.minutes} мин</td><td>${ago(s.lastSeen)}</td><td class="acts"><button data-pw="${s.id}" title="${ACC.cloudOn() ? 'Жаңа логин мен құпиясөз беру' : 'Құпиясөзді жаңарту'}">🔑</button><button data-del="${s.id}" title="Жою">🗑</button></td></tr>`).join('') || '<tr><td colspan="12">Әзірге оқушы жоқ. «Оқушы қосу» бөлімінен қосыңыз немесе оқушылар өздері тіркеледі.</td></tr>'}</tbody></table></div><div id="tDetail"></div>`;
  } else if (tTab === 'online') {
    const ps = peersNow().filter(p => p.role !== 't').sort((a, b) => (b.pts || 0) - (a.pts || 0));
    body = `<p class="note">Қазір сайтта отырған оқушылар, олардың қай жерде жүргені мен ұпайлары нақты уақытта көрсетіледі (3 секунд сайын жаңарады).</p>
    <div class="tscroll"><table class="ttable"><thead><tr><th>#</th><th>Оқушы</th><th>Сынып</th><th>Қазір қайда</th><th>Ұпай</th><th>Мәртебесі</th></tr></thead><tbody>${ps.map((p, i) => `<tr><td>${i + 1}</td><td><b style="color:${esc(p.c)}">●</b> <b>${esc(p.n)}</b></td><td>${esc(p.cls || '—')}</td><td>${esc(whereName(p.w))}</td><td><b>${p.pts || 0}</b></td><td>${p.role === 's' ? 'тіркелген' : 'қонақ'}</td></tr>`).join('') || '<tr><td colspan="6">Қазір желіде оқушы жоқ.</td></tr>'}</tbody></table></div>
    <div class="card-acts"><button class="btn gold sm" onclick="location.hash='online'">🏫 3D онлайн сыныпты ашу</button></div>`;
  } else if (tTab === 'interests') {
    const cnt = Object.fromEntries(INTERESTS.map(i => [i.id, 0])); for (const st of D.students) for (const k of st.progress?.interests || []) if (k in cnt) cnt[k]++; const mx = Math.max(1, ...Object.values(cnt));
    body = `<p class="note">Оқушылар тіркелген кезде және «Жеке траектория» бөлімінде өз қызығушылықтары мен мақсатын белгілейді. Бұл деректер сабақты жекелендіруге, топқа бөлуге және жоба тақырыбын таңдауға көмектеседі.</p>
    <table class="ttable"><thead><tr><th>Қызығушылық</th><th>Оқушы саны</th><th>Үлесі</th></tr></thead><tbody>${INTERESTS.map(i => `<tr><td>${i.ic} ${esc(i.t)}</td><td>${cnt[i.id]}</td><td><div class="bar"><i style="width:${Math.round(cnt[i.id] / mx * 100)}%"></i></div></td></tr>`).join('')}</tbody></table>
    <details open><summary>🎯 Әр оқушының қызығушылығы, мақсаты және САНА ұсынған келесі қадамы</summary><div class="tscroll"><table class="ttable"><thead><tr><th>Оқушы</th><th>Сынып</th><th>Қызығушылықтары</th><th>Мақсаты</th><th>Деңгейі</th><th>Ұсынылған қадам</th></tr></thead><tbody>${D.students.map(st => { const pp = Object.assign(ACC.emptyProgress(), st.progress); const r = TR.route(pp)[0]; return `<tr><td><b>${esc(st.name)} ${esc(st.surname)}</b></td><td>${esc(st.cls)}</td><td>${(pp.interests || []).map(k => INTERESTS.find(i => i.id === k)?.ic || '').join(' ') || '—'}</td><td>${esc(pp.goal || '—')}</td><td>${TR.level(pp).lvl}</td><td>${r ? r.ic + ' ' + esc(r.title) : '🏆'}</td></tr>`; }).join('') || '<tr><td colspan="6">Оқушы жоқ</td></tr>'}</tbody></table></div></details>`;
  } else if (tTab === 'add') {
    body = `<form class="form" id="tAdd"><div class="row2"><label>Аты<input id="taN" required></label><label>Тегі<input id="taS" required></label></div><div class="row2"><label>Сынып<input id="taC" placeholder="6 «Ә»" required></label><label>Логин (бос қалдырсаңыз — автоматты)<input id="taL"></label></div><label>Құпиясөз (бос қалдырсаңыз — автоматты)<input id="taP"></label><button class="btn gold">➕ Қосу</button></form>
    <details><summary>📋 Тізіммен қосу (бір жолға бір оқушы: Аты Тегі, Сынып)</summary><textarea id="taBulk" rows="6" placeholder="Әли Серік, 6Ә&#10;Аружан Нұрлан, 6Ә"></textarea><button class="btn ghost sm" id="taBulkBtn">Барлығын қосу</button></details><div id="taOut"></div>`;
  } else if (tTab === 'stats') {
    const n = D.students.length || 1; const rows = WORLDS.map(w => { const c = D.students.filter(s => (s.progress?.solved?.[w.id] || []).length === 3).length; const v = D.students.filter(s => s.progress?.visited?.[w.id]).length; const wr = D.students.reduce((a, s) => a + [0, 1, 2].reduce((b, i) => b + (s.progress?.tries?.[w.id + ':' + i] || 0), 0), 0); return { w, c, v, wr }; });
    const hard = []; for (const w of WORLDS) w.tasks.forEach((t, i) => { const k = w.id + ':' + i; const wr = D.students.reduce((a, s) => a + (s.progress?.tries?.[k] || 0), 0); if (wr) hard.push({ w, t, wr }); }); hard.sort((a, b) => b.wr - a.wr);
    const avg = D.students.length ? Math.round(D.students.reduce((a, s) => a + ACC.stats(s.progress || {}, WORLDS).points, 0) / D.students.length) : 0;
    body = `<div class="scards"><div><b>${D.students.length}</b><span>оқушы</span></div><div><b>${avg}</b><span>орташа ұпай</span></div><div><b>${D.students.reduce((a, s) => a + ACC.stats(s.progress || {}, WORLDS).stars, 0)}</b><span>шешілген есеп</span></div><div><b>${D.students.reduce((a, s) => a + ACC.stats(s.progress || {}, WORLDS).medals, 0)}</b><span>медаль</span></div></div>
    <details open><summary>🌍 Әлемдер бойынша</summary><table class="ttable"><thead><tr><th>Әлем</th><th>Кірген</th><th>3 есепті шешкен</th><th>Қате жауаптар</th><th>Үлгерім</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.w.short)}</td><td>${r.v}</td><td>${r.c}</td><td>${r.wr}</td><td><div class="bar"><i style="width:${Math.round(r.c / n * 100)}%"></i></div></td></tr>`).join('')}</tbody></table></details>
    <details><summary>⚠️ Ең қиын есептер (қате жауаптар саны)</summary><ol>${hard.slice(0, 10).map(h => `<li><b>${esc(h.w.short)}</b> · ${esc(h.t.n)} — ${h.wr} қате</li>`).join('') || '<li>Әзірге қате жоқ</li>'}</ol></details>`;
  } else if (tTab === 'import') {
    body = `<p class="note">Оқушы басқа құрылғыда ойнаса, «Менің нәтижем → Нәтижені мұғалімге жіберу» бөліміндегі кодты сізге жібереді. Кодты осында қойыңыз — нәтиже оқушы тізіміне қосылады.</p><textarea id="tiCode" rows="5" placeholder="DTT1..."></textarea><button class="btn gold" id="tiBtn">📥 Қабылдау</button><div id="tiOut"></div>
    <details><summary>💾 Барлық деректердің сақтық көшірмесі</summary><p class="note">Барлық оқушылар мен нәтижелерді файлға сақтап, басқа компьютерде ашуға болады.</p><button class="btn ghost sm" id="tExp">⬇️ JSON файлға сақтау</button> <label class="btn ghost sm">⬆️ Файлдан жүктеу<input type="file" id="tImp" accept=".json" hidden></label></details>`;
  } else if (tTab === 'set') {
    body = `${ACC.teacherIsDefault() ? '<div class="fb hint">⚠️ Сіз әдепкі құпиясөзді қолданып отырсыз. Қауіпсіздік үшін оны өзгертіңіз.</div>' : ''}<form class="form" id="tSet"><label>Логин<input id="tsL" value="${esc(ACC.cloudOn() ? 'gulshat' : D.teacher.login)}" ${ACC.cloudOn() ? 'readonly' : ''} required></label><label>Жаңа құпиясөз (кемінде 6 таңба)<input id="tsP" type="password" autocomplete="new-password" required></label><button class="btn gold">Сақтау</button></form><div id="tsOut"></div><hr><details><summary>🗑 Барлық оқушы деректерін жою</summary><p class="note">Барлық оқушы аккаунттары мен нәтижелері жойылады. Бұл әрекетті кері қайтару мүмкін емес — алдымен «Нәтиже қабылдау» бөлімінен сақтық көшірме жасап алыңыз.</p><button class="btn ghost sm" id="tWipe" style="border-color:var(--red)">🗑 Барлығын жою</button></details><button class="btn ghost sm" id="tOut">Кабинеттен шығу</button>`;
  }
  el.innerHTML = `<div class="tabs2">${tabs.map(([k, l]) => `<button data-t="${k}" class="${tTab === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}`;
  $$('.tabs2 button', el).forEach(b => b.onclick = () => { tTab = b.dataset.t; renderTeacher(); });
  $('#tCls')?.addEventListener('change', (e) => { tCls = e.target.value; renderTeacher(); });
  $$('.ttable tr[data-id]', el).forEach(tr => tr.onclick = (e) => { if (e.target.closest('button')) return; tSel = tr.dataset.id; renderTeacher(); });
  $$('[data-del]', el).forEach(b => b.onclick = () => { const s = ACC.studentById(b.dataset.del); if (s && confirm(`${s.name} ${s.surname} оқушысын және оның барлық нәтижесін жою керек пе?`)) { ACC.removeStudent(s.id); if (tSel === s.id) tSel = null; renderTeacher(); toast('🗑 Оқушы жойылды'); } });
  $$('[data-pw]', el).forEach(b => b.onclick = async () => { const s = ACC.studentById(b.dataset.pw); if (ACC.cloudOn() && !confirm(`${s.name} ${s.surname}: құпиясөзді ұмытса, оқушыға ЖАҢА логин мен құпиясөз беріледі, барлық нәтижесі сақталады. Жалғастыру керек пе?`)) return; const np = ACC.genPassword(); try { const r = await ACC.resetPassword(s.id, np); if (tSel === s.id) tSel = r.id; renderTeacher(); alert(`${r.name} ${r.surname}\nЛогин: ${r.login}\nЖаңа құпиясөз: ${np}`); } catch (x) { alert(x.message); } });
  $('#tCsv')?.addEventListener('click', () => { const rows = [['Оқушы', 'Сынып', 'Логин', 'Ұпай', 'Есеп', 'Медаль', 'Тәжірибе', 'Қате', 'Минут', 'Соңғы кіру', ...WORLDS.map(w => w.short)]]; for (const { s, S } of list) rows.push([`${s.name} ${s.surname}`, s.cls, s.login, S.points, S.stars, S.medals, S.sims, S.wrong, S.minutes, s.lastSeen ? new Date(s.lastSeen).toLocaleString('ru-RU') : '', ...WORLDS.map(w => (s.progress?.solved?.[w.id] || []).length + (s.progress?.adal?.[w.id] ? '+🏅' : ''))]); download('nategeler.csv', '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n'), 'text/csv'); });
  if (tTab === 'list' && tSel) { const s = ACC.studentById(tSel); if (s) { const p = Object.assign(ACC.emptyProgress(), s.progress); const name = (k) => ({ task: 'Есеп', adal: '«Адал азамат»', sim: 'Симулятор', visit: 'Әлемге кірді', lab: 'Зертхана', robo: 'Робот миссиясы' }[k] || k);
    $('#tDetail').innerHTML = `<div class="tdet"><h3>${esc(s.name)} ${esc(s.surname)} <small>${esc(s.cls)} · ${esc(s.login)}</small></h3>${statCards(p)}<div class="tr-head"><div class="tr-radar sm">${TR.radarSVG(TR.skills(p), 240)}</div><div class="tr-info"><p><b>Қызығушылықтары:</b> ${(p.interests || []).map(k => { const i = INTERESTS.find(x => x.id === k); return i ? i.ic + ' ' + esc(i.t) : ''; }).filter(Boolean).join(', ') || '—'}</p><p><b>Мақсаты:</b> ${esc(p.goal || '—')}</p><p><b>Деңгейі:</b> ${TR.level(p).lvl} · ${esc(TR.level(p).name)} · дәлдік ${TR.level(p).acc}%</p><p><b>САНА ұсынған қадамдар:</b> ${TR.route(p).slice(0, 3).map(r => r.ic + ' ' + esc(r.title)).join(' → ') || '🏆'}</p></div></div>${worldTable(p)}<details><summary>🕑 Соңғы әрекеттер</summary><ol class="tlog">${(p.log || []).slice(-40).reverse().map(e => { const w = W_BY[e.w]; return `<li><span>${new Date(e.t).toLocaleString('ru-RU')}</span> · ${name(e.k)} · ${esc(w?.short || e.w)}${e.i != null ? ` · ${e.i + 1}-есеп` : ''}${e.s ? ' · ' + esc(SIM_INFO[e.s]?.t || e.s) : ''}${e.ok === 1 ? ' ✓' : e.ok === 0 ? ` ✗${e.a ? ' (' + esc(e.a) + ')' : ''}` : ''}</li>`; }).join('') || '<li>Әрекет жоқ</li>'}</ol></details></div>`; } }
  $('#tAdd')?.addEventListener('submit', async (e) => { e.preventDefault(); try { const pass = $('#taP').value.trim() || ACC.genPassword(); const s = await ACC.addStudent({ name: $('#taN').value, surname: $('#taS').value, cls: $('#taC').value, login: $('#taL').value || ACC.suggestLogin($('#taN').value, $('#taS').value), pass }); $('#taOut').innerHTML = loginCards([{ s, pass }]); $('#tAdd').reset(); } catch (x) { $('#taOut').innerHTML = `<div class="fb bad">${esc(x.message)}</div>`; } });
  $('#taBulkBtn')?.addEventListener('click', async () => { const out = []; const errs = []; for (const line of $('#taBulk').value.split('\n').map(l => l.trim()).filter(Boolean)) { const [nm, cls] = line.split(',').map(x => (x || '').trim()); const [name, ...rest] = nm.split(/\s+/); try { const pass = ACC.genPassword(); const s = await ACC.addStudent({ name, surname: rest.join(' '), cls, login: ACC.suggestLogin(name, rest.join(' ')), pass }); out.push({ s, pass }); } catch (x) { errs.push(line + ': ' + x.message); } } $('#taOut').innerHTML = loginCards(out) + (errs.length ? `<div class="fb bad">${errs.map(esc).join('<br>')}</div>` : ''); });
  $('#tiBtn')?.addEventListener('click', async () => { try { const s = await ACC.importCode($('#tiCode').value); $('#tiOut').innerHTML = `<div class="fb ok">✓ ${esc(s.name)} ${esc(s.surname)} (${esc(s.login)}) нәтижесі қосылды. Ұпай: ${ACC.stats(s.progress, WORLDS).points}</div>`; $('#tiCode').value = ''; } catch (x) { $('#tiOut').innerHTML = `<div class="fb bad">${esc(x.message)}</div>`; } });
  $('#tExp')?.addEventListener('click', () => download('ai-adal-azamat-oqushylar.json', ACC.exportAll(), 'application/json'));
  $('#tImp')?.addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; try { const n = ACC.importAll(await f.text()); toast(`✓ ${n} оқушы жүктелді`); renderTeacher(); } catch (x) { alert(x.message); } });
  $('#tSet')?.addEventListener('submit', async (e) => { e.preventDefault(); try { await ACC.setTeacher($('#tsL').value, $('#tsP').value); $('#tsOut').innerHTML = '<div class="fb ok">✓ Сақталды. Келесі жолы жаңа логин мен құпиясөзбен кіріңіз.</div>'; } catch (x) { $('#tsOut').innerHTML = `<div class="fb bad">${esc(x.message)}</div>`; } });
  $('#tWipe')?.addEventListener('click', async () => { if (!confirm('Барлық оқушы аккаунттары мен нәтижелерін жою керек пе? Бұл әрекетті кері қайтару мүмкін емес.')) return; try { await ACC.removeAll(); } catch (x) { alert(x.message); return; } tSel = null; tTab = 'list'; renderTeacher(); toast('🗑 Барлық оқушы деректері жойылды'); });
  $('#tOut')?.addEventListener('click', async () => { await ACC.logout(); afterLogin(); closeWins(); toast('Кабинеттен шықтыңыз'); });
}
function loginCards(arr) { if (!arr.length) return ''; return `<div class="fb ok">✓ Қосылды: ${arr.length} оқушы. Логин-құпиясөз карточкаларын басып шығарып, оқушыларға таратыңыз.</div><div class="lcards">${arr.map(({ s, pass }) => `<div class="lcard"><b>${esc(s.name)} ${esc(s.surname)}</b><small>${esc(s.cls)}</small><span>Логин: <code>${esc(s.login)}</code></span><span>Құпиясөз: <code>${esc(pass)}</code></span><em>${esc(PAGES_URL)}</em></div>`).join('')}</div><button class="btn ghost sm" onclick="window.print()">🖨 Басып шығару</button>`; }
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
function renderQR() {
  const box = $('#qrBox'); box.innerHTML = ''; $('#qrUrl').textContent = PAGES_URL; $('#qrUrl').href = PAGES_URL;
  if (window.QRCode) { new window.QRCode(box, { text: PAGES_URL, width: 300, height: 300, colorDark: '#0a1430', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M }); }
  else box.innerHTML = `<img src="assets/img/qr.png" alt="QR" width="300" height="300">`;
  $('#qrDl').onclick = () => { const c = box.querySelector('canvas'); const a = document.createElement('a'); a.download = 'ai-adal-azamat-qr.png'; a.href = c ? c.toDataURL('image/png') : 'assets/img/qr.png'; a.click(); };
  $('#qrCopy').onclick = () => { try { navigator.clipboard.writeText(PAGES_URL); toast('📋 Сілтеме көшірілді'); } catch (e) {} };
}


// ======================= ЖЕКЕ ТРАЕКТОРИЯ =======================
function renderTraj() {
  const el = $('.win[data-win="traj"] .win-body'); const st = ACC.currentStudent();
  el.innerHTML = (st ? '' : '<div class="fb hint">👤 Қазір қонақ ретінде отырсың. <button class="link" onclick="location.hash=\'cabinet\'">Тіркелсең</button>, траекторияң сақталады, мұғалімің жетістігіңді көреді.</div>') + TR.trajHTML(P, st ? `${st.name} ${st.surname}` : 'Қонақ саяхатшы');
  $$('.int', el).forEach(b => b.onclick = () => { const k = b.dataset.int; P.interests ||= []; P.interests = P.interests.includes(k) ? P.interests.filter(x => x !== k) : [...P.interests, k]; save(); renderTraj(); });
  $('#trGoal')?.addEventListener('change', (e) => { P.goal = e.target.value.trim(); save(); });
  $$('[data-go]', el).forEach(b => b.onclick = () => { const [kind, id] = b.dataset.go.split(':'); if (kind === 'world') timeTravel(W_BY[id]); else if (kind === 'lab') { labTab = id; openWin('itlab'); } else { roboStart = MISSIONS.findIndex(m => m.id === id); openWin('robo'); } });
}

// ======================= ИНФОРМАТИКА ЗЕРТХАНАСЫ / РОБОТ / VR =======================
let labTab = 'net', robo = null, roboStart = -1, room = null, vrPending = false, fakePeers = null;
const labApi = { done: (id) => { P.labs ||= {}; if (!P.labs[id]) { P.labs[id] = Date.now(); logEv('lab', id); save(); } drawLabTabs(); }, isDone: (id) => !!P.labs?.[id], say: (k, cb) => VO.say(PHRASES[k], cb), sfx: (k) => VO.sfx(k) };
function drawLabTabs() { $('#labTabs').innerHTML = LAB_TABS.map(([k, l]) => `<button data-t="${k}" class="${k === labTab ? 'on' : ''}">${labApi.isDone(k) ? '✓ ' : ''}${l}</button>`).join(''); $$('#labTabs button').forEach(b => b.onclick = () => { labTab = b.dataset.t; renderItlab(); }); }
function renderItlab() { drawLabTabs(); renderLab($('#labBody'), labTab, labApi); }
function renderRobo() {
  const api = { done: (id) => { P.robo ||= {}; if (!P.robo[id]) { P.robo[id] = Date.now(); logEv('robo', id); save(); } }, isDone: (id) => !!P.robo?.[id], say: (k, cb) => VO.say(PHRASES[k], cb), sfx: (k) => VO.sfx(k), sayList: ROBO_SAY };
  if (!robo) robo = new RoboLab($('#roboBody'), api); else robo.start(); if (roboStart >= 0) { robo.setMission(roboStart); roboStart = -1; }
}
function toggleVR() { if (engine.fp) { stopVR(); return; } openWin('vrpick'); }
function stopVR() { engine.setFP(false); engine.setGoal(null); document.body.classList.remove('stereo'); $('#wVR').classList.remove('on'); $('#goalBar').hidden = true; if (document.fullscreenElement) document.exitFullscreen?.(); }
async function startVR(mode) {
  closeWins();
  if (!curWorld) { toast('VR режимі 3D әлем ішінде қосылады — сені Уақыт музейіне апарамын', 3600); vrPending = mode; timeTravel(W_BY.museum); return; }
  stopTour(true); let xr = false;
  if (mode === 'glasses') { try { xr = await engine.enterXR(); } catch (e) { xr = false; }
    if (!xr) { engine.setStereo(true); document.body.classList.add('stereo'); document.documentElement.requestFullscreen?.().catch(() => {}); toast('VR көзілдірік режимі: экран екі көзге бөлінді. Ортадағы ақ нүктемен затқа қарап, экранды түртіңіз — қол жұмылып, затты ұстайды немесе басады. Шығу үшін «VR режимі» түймесін басыңыз', 9000); } }
  else toast('Қол режимі: тышқанмен жан-жағыңа қара, W A S D — жүру, E немесе шерту — ұстау. Жердегі көрсеткілер келесі қадамға апарады', 6500);
  engine.setFP(true); $('#wVR').classList.add('on'); VO.say(PHRASES.vrOn); tickGoal();
}
// ---------- бағыттаушы: келесі қадам ----------
const btnDone = {};
function nextGoal() {
  const w = curWorld, E = engine; if (!w || !E.ws) return null;
  if (quiz && E.quiz?.orbs?.length) { const o = E.quiz.orbs; return { x: o.reduce((a, b) => a + b.position.x, 0) / o.length, z: o.reduce((a, b) => a + b.position.z, 0) / o.length, t: 'Дұрыс жауабы бар шарды қолыңмен түрт' }; }
  if (!P.vr?.[w.id]) { if (E.ws.held) return { x: 13, z: 31, t: `${E.ws.held.kind.toUpperCase()} чипін аналық тақтаға апарып қой` }; const p = E.ws.parts.find(x => x.state === 'home'); if (p) return { x: p.home.x, z: p.home.z, t: `${p.kind.toUpperCase()} чипін қолыңа ал` }; }
  if (!btnDone[w.id]) return { x: -13, z: 31, t: 'Үлкен түймені қолыңмен бас' };
  const s = solved(w.id); const i = [0, 1, 2].find(k => !s.includes(k)); if (i != null && E.gates[i]) return { x: E.gates[i].x, z: E.gates[i].z, t: `${i + 1}-код-ағашқа барып, ойын-есепті шеш` };
  if (!P.adal[w.id]) return { x: 19, z: 9, t: '«Адал азамат» таңдауын жаса' };
  return { x: 0, z: 30, t: 'Барлығы орындалды! ЭКСПО шарына барып, картаға қайт' };
}
function tickGoal() {
  const el = $('#goalBar'); if (!el) return; if (!curWorld || !engine.fp) { if (!el.hidden) { el.hidden = true; engine.setGoal(null); } return; }
  const g = nextGoal(); engine.setGoal(g); if (!g) { el.hidden = true; return; } el.hidden = false; const W = engine.wp; const dx = g.x - W.x, dz = g.z - W.z, d = Math.hypot(dx, dz);
  if ($('#goalTxt').textContent !== g.t) $('#goalTxt').textContent = g.t; $('#goalDist').textContent = d < 4.5 ? 'осы жерде — E' : `${Math.round(d)} м`;
  $('#goalArr').style.transform = `rotate(${(-(Math.atan2(dx, dz) - W.h) * 180 / Math.PI).toFixed(0)}deg)`;
}

// ======================= ОНЛАЙН: КІМ ЖЕЛІДЕ, КІМ ҚАЙДА =======================
const pointsOf = () => ACC.stats(P, WORLDS).points;
const colorOf = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360; const d = document.createElement('canvas').getContext('2d'); d.fillStyle = `hsl(${h},85%,62%)`; return d.fillStyle; };
function myInfo() { const st = ACC.currentStudent(), t = ACC.isTeacher(); const id = t ? 'teacher' : st ? st.login : NET.myId(); return { id, n: t ? 'Мұғалім' : st ? `${st.name} ${(st.surname || '')[0] || ''}.`.trim() : 'Қонақ-' + id.slice(1, 4), cls: st?.cls || '', role: t ? 't' : st ? 's' : 'g' }; }
const whereName = (w) => w === 'map' ? '3D картада' : w === 'lab' ? 'Информатика зертханасында' : w === 'robo' ? 'Робот зертханасында' : w === 'home' ? 'Басты бетте' : W_BY[w] ? `«${W_BY[w].short}» әлемінде` : 'сайтта';
function myWhere() { const open = $$('.win').find(w => !w.hidden)?.dataset.win; if (open === 'itlab') return 'lab'; if (open === 'robo') return 'robo'; if (document.body.dataset.view === 'home') return 'home'; return null; }
function peersNow() { return fakePeers || NET.peers(myInfo().id); }
function tickNet() {
  const me = myInfo(); const pr = engine.getPresence(); const wh = myWhere(); if (wh) pr.w = wh;
  NET.presence(me.id, { n: me.n, cls: me.cls, role: me.role, pts: me.role === 't' ? 0 : pointsOf(), c: colorOf(me.id), ...pr }, ACC.cloudOn());
  NET.cloudPoll(ACC.isTeacher() && ACC.cloudOn(), !$('.win[data-win="online"]').hidden);
  const ps = peersNow(); engine.setPeers(ps.filter(p => p.role !== 't')); $('#onCount').textContent = ps.length + 1;
  if (!$('.win[data-win="online"]').hidden) renderOnline(true);
  if (!$('.win[data-win="teacher"]').hidden && tTab === 'online') renderTeacher();
}
function renderOnline(soft) {
  const me = myInfo(); const pr = engine.getPresence(); const mine = { id: me.id, n: me.n + ' (сен)', cls: me.cls, role: me.role, pts: me.role === 't' ? 0 : pointsOf(), c: colorOf(me.id), w: myWhere() || pr.w, me: true };
  const all = [mine, ...peersNow()].sort((a, b) => (b.pts || 0) - (a.pts || 0));
  $('#onList').innerHTML = all.map((p, i) => `<li class="${p.me ? 'me' : ''}"><span class="on-r">${p.role === 't' ? '👩‍🏫' : i + 1}</span><i style="background:${esc(p.c)}"></i><div><b>${esc(p.n)}</b><small>${esc(p.cls ? p.cls + ' · ' : '')}${esc(whereName(p.w))}</small></div><em>${p.role === 't' ? '' : (p.pts || 0) + ' ұпай'}</em></li>`).join('');
  room ||= new ClassRoom($('#onCanvas')); if (!soft) room.start(); room.show(all.map(p => ({ id: p.id, n: p.n, pts: p.pts || 0, c: p.c, w: p.w, where: whereName(p.w).replace(/«|»/g, ''), role: p.role })));
}
function initNet() { setInterval(tickNet, 3000); setTimeout(tickNet, 600); addEventListener('pagehide', () => { ACC.syncNow(); NET.bye(myInfo().id); }); document.addEventListener('visibilitychange', () => { if (document.hidden) ACC.syncNow(); }); }

// ======================= ТЕСТ РЕЖИМІ (?test=...) =======================
function runTest() {
  const q = new URLSearchParams(location.search); const t = q.get('test'); if (!t) return; VO.setMuted(true);
  const [kind, id] = t.split(':'); if (q.get('int')) { P.interests = q.get('int').split(','); P.solved = { aktau: [0, 1, 2], astana: [0, 1], baikonur: [0] }; P.adal = { aktau: true }; P.labs = { net: 1 }; }
  if (kind === 'world') { const w = W_BY[id]; curWorld = w; document.body.dataset.view = 'world'; engine.enterWorld(w, { solved: [], adal: false }); $('#wTitle').textContent = w.name; $('#wYear').textContent = w.year; renderWorldStars(); const tool = q.get('tool'); if (tool) { tourOn = true; tourIdx = 0; $('#tourBar').hidden = false; renderTourChips(); engine.showTool(tool, true); if (tool === 'all') engine.showAllTools(); } const sim = q.get('sim'); if (sim) { openSim(sim); engine.camera.position.copy(engine.tour.view); engine._look = engine.tour.focus.clone(); engine.camera.lookAt(engine._look); if (q.get('run')) setTimeout(() => { $('#simRun').click(); if (q.get('ff')) for (let i = 0; i < 600; i++) simH?.update(.05); }, 200); } }
  else if (kind === 'quiz') { const w = W_BY[id]; curWorld = w; document.body.dataset.view = 'world'; engine.enterWorld(w, { solved: [1], adal: false }); $('#wTitle').textContent = w.name; $('#wYear').textContent = w.year; renderWorldStars(); openTask(0); if (q.get('fp')) { engine.setFP(true); const o = engine.quiz.orbs[1].position; engine.wp.x = o.x; engine.wp.z = o.z + 7; engine.wp.h = Math.PI; } if (q.get('wrong')) answerPick((quiz.right + 1) % 4); }
  else if (kind === 'ws') { const w = W_BY[id]; curWorld = w; document.body.dataset.view = 'world'; engine.enterWorld(w, { solved: [], adal: false }); $('#wTitle').textContent = w.name; renderWorldStars(); engine.wp.x = 16; engine.wp.z = 24; engine.wp.h = .35; if (q.get('fp')) engine.setFP(true); if (q.get('stereo')) { engine.setFP(true); engine.setStereo(true); document.body.classList.add('stereo'); } if (!q.get('nohold')) wsDo({ type: 'part', k: 'cpu' }); if (q.get('place')) { wsDo({ type: 'slot' }); wsDo({ type: 'part', k: 'ram' }); } if (q.get('btn')) wsDo({ type: 'button' }); }
  else if (kind === 'cloud') { if (runTest.cl) return; runTest.cl = 1; (async () => { const out = (m) => { const d = $('#err'); d.hidden = false; d.textContent += m + '\n'; }; const L = 'sinaq.' + Math.random().toString(36).slice(2, 7), PW = 'Sinaq' + Math.random().toString(36).slice(2, 8);
    try { const st = await ACC.addStudent({ name: 'Сынақ', surname: 'Тест', cls: '0', login: L, pass: PW, by: 'self' }); out('REG ok uid=' + (st.uid || 'LOCAL')); } catch (x) { out('REG fail: ' + x.message); try { await CLOUD_TEST_DELETE(); out('DELETE ok'); } catch (e) { out('DELETE skip'); } return; }
    try { const r = await ACC.login(L, PW); out('LOGIN ok cloud=' + ACC.cloudOn()); afterLogin(); P.solved.aktau = [0, 2]; save(); await ACC.syncNow(); out('SYNC done err=' + (ACC.lastSyncErr || 'none')); const d = await CLOUD.getUser(CLOUD.uid()); out('READBACK solved.aktau=' + JSON.stringify(d?.progress?.solved?.aktau)); await CLOUD.setPresence({ id: L, n: 'Сынақ', w: 'map', pts: 10, t: Date.now() }); const pl = await CLOUD.listPresence(); out('PRESENCE ok count=' + pl.length); try { await CLOUD.getUser('X5A4XtbdcoToMMqHMl3FnNavYyn1'); out('PRIVACY FAIL: read other'); } catch (e) { out('PRIVACY ok: ' + (e.code || e.message)); } try { await CLOUD.setUser('X5A4XtbdcoToMMqHMl3FnNavYyn1', { role: 's', login: 'x' }); out('PRIVACY FAIL: wrote other'); } catch (e) { out('PRIVACY write ok: ' + (e.code || e.message)); } await CLOUD.delPresence(); } catch (x) { out('LOGIN fail: ' + x.message); }
    try { await CLOUD_TEST_DELETE(); out('DELETE ok'); } catch (x) { out('DELETE fail: ' + (x.code || x.message)); } })(); }
  else if (kind === 'map') { location.hash = 'map'; engine.setMount(id || 'horse'); }
  else if (kind === 'win') { if (id === 'book') { openBook(0, WORLDS[4]); } else if (id === 'dilemma') openDilemma(WORLDS[4]); else location.hash = id; }
  else if (kind === 'warp') timeTravel(W_BY[id || 'museum']);
  else if (kind === 'fp') { const w = W_BY[id]; curWorld = w; document.body.dataset.view = 'world'; engine.enterWorld(w, { solved: [], adal: false }); $('#wTitle').textContent = w.name; renderWorldStars(); engine.setFP(true); engine.wp.z = 8; if (q.get('grab')) engine.grab(); }
  else if (kind === 'lab') { labTab = id; openWin('itlab'); }
  else if (kind === 'peers') { fakePeers = [['Айша Н.', 120, '#ff6a9d', 'map', 3, 2], ['Нұрлан Б.', 85, '#3fe08a', 'map', -3, 1], ['Дана С.', 240, '#ffc83d', 'astana', 0, 0], ['Әли К.', 60, '#5fe3ff', 'lab', 0, 0]].map(([n, pts, c, w, dx, dz], i) => ({ id: 'f' + i, n, pts, c, w, cls: '7 «А»', role: 's', x: engine.player.x + dx, z: engine.player.z + dz, h: i })); if (id === 'room') openWin('online'); else location.hash = 'map'; }
}

boot();
