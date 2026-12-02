// AI & ADAL AZAMAT — информатика зертханасы: желі құрастыру, компьютер жинау, екілік шамдар, нейронды үйрету.
// Әр станция информатиканы басқа пәнмен байланыстырады (математика, физика, биология).
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const LAB_TABS = [['net', '🌐 Желі құрастыру'], ['pc', '🖥 Компьютер жинау'], ['bin', '🔢 Екілік шамдар'], ['ai', '🧠 Нейронды үйрету']];
/** api: { done(id), say(key), sfx(kind), isDone(id) } */
export function renderLab(el, tab, api) { el.innerHTML = ''; ({ net: netLab, pc: pcLab, bin: binLab, ai: aiLab }[tab] || netLab)(el, api); }
const fb = (el, cls, html) => { const f = el.querySelector('.lab-fb'); f.className = 'fb lab-fb ' + cls; f.innerHTML = html; f.hidden = false; };

// ================= 1. ЖЕЛІ =================
const DEV = { pc: ['💻', 'Компьютер'], sw: ['🔀', 'Коммутатор'], rt: ['📶', 'Роутер'], srv: ['🗄', 'Сервер'] };
const NET_M = [
  { t: '«Жұлдыз» топологиясы', d: 'Бір коммутаторға кемінде 3 компьютерді кабельмен қос. Математика: n компьютерге n кабель керек.', ok: (N) => N.devs.some(s => s.k === 'sw' && N.nb(s).filter(d => d.k === 'pc').length >= 3) },
  { t: 'Интернетке шығу', d: 'Компьютер → коммутатор → роутер → сервер тізбегін құр да, компьютерден серверге хабарлама жібер.', ok: (N) => { const p = N.devs.find(d => d.k === 'pc'), s = N.devs.find(d => d.k === 'srv'); if (!p || !s) return false; for (const pc of N.devs.filter(d => d.k === 'pc')) for (const sv of N.devs.filter(d => d.k === 'srv')) { const path = N.path(pc, sv); if (path && path.some(d => d.k === 'rt') && path.some(d => d.k === 'sw')) return true; } return false; } },
  { t: 'Толық байланысты желі', d: '4 компьютердің әрқайсысын қалған үшеуімен тікелей қос. Неше кабель керек? Формула: n · (n − 1) : 2.', ok: (N) => { const p = N.devs.filter(d => d.k === 'pc'); return p.length >= 4 && p.filter(a => N.nb(a).filter(b => b.k === 'pc').length >= 3).length >= 4; } },
];
function netLab(el, api) {
  const N = { devs: [], links: [], nb(d) { return this.links.filter(l => l.a === d || l.b === d).map(l => l.a === d ? l.b : l.a); },
    path(a, b) { const q = [[a]], seen = new Set([a]); while (q.length) { const p = q.shift(); const last = p[p.length - 1]; if (last === b) return p; for (const n of this.nb(last)) if (!seen.has(n)) { seen.add(n); q.push([...p, n]); } } return null; } };
  let mi = 0, sel = null, drag = null, cnt = { pc: 0, sw: 0, rt: 0, srv: 0 };
  el.innerHTML = `<div class="lab-grid"><div class="lab-side"><h4>Миссия <span id="nM"></span></h4><p id="nD" class="lab-d"></p>
    <div class="lab-pal">${Object.entries(DEV).map(([k, [ic, n]]) => `<button class="btn ghost sm" data-add="${k}">${ic} ${n}</button>`).join('')}</div>
    <p class="note">Құрылғыны қосу үшін батырманы бас. Екі құрылғыны кезекпен шертсең — арасына кабель тартылады. Құрылғыны жылжытуға болады.</p>
    <div class="row2"><label>Қайдан<select id="nA"></select></label><label>Қайда<select id="nB"></select></label></div>
    <div class="lab-acts"><button class="btn gold sm" id="nPing">✉️ Хабарлама жіберу</button><button class="btn ghost sm" id="nCheck">✓ Тексеру</button><button class="btn ghost sm" id="nClr">🗑 Тазалау</button></div>
    <div class="fb lab-fb" hidden></div><p class="formula" id="nStat"></p></div>
    <div class="lab-stage"><svg id="nSvg" viewBox="0 0 720 420"><defs><pattern id="gr" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="rgba(95,227,255,.12)"/></pattern></defs><rect width="720" height="420" fill="url(#gr)"/><g id="nL"></g><g id="nD2"></g><circle id="nP" r="9" fill="#ffd36b" visibility="hidden"/></svg></div></div>`;
  const svg = el.querySelector('#nSvg'), gL = el.querySelector('#nL'), gD = el.querySelector('#nD2'), pk = el.querySelector('#nP');
  const mission = () => { el.querySelector('#nM').textContent = `${mi + 1} / ${NET_M.length}: ${NET_M[mi].t}`; el.querySelector('#nD').textContent = NET_M[mi].d; };
  const draw = () => {
    gL.innerHTML = N.links.map(l => `<line x1="${l.a.x}" y1="${l.a.y}" x2="${l.b.x}" y2="${l.b.y}" stroke="#5fe3ff" stroke-width="4" stroke-linecap="round" opacity=".8"/>`).join('');
    gD.innerHTML = N.devs.map((d, i) => `<g class="ndev ${sel === d ? 'sel' : ''}" data-i="${i}" transform="translate(${d.x},${d.y})"><circle r="30" fill="rgba(16,30,70,.95)" stroke="${sel === d ? '#ffd36b' : '#5fe3ff'}" stroke-width="${sel === d ? 4 : 2}"/><text text-anchor="middle" y="9" font-size="28">${DEV[d.k][0]}</text><text text-anchor="middle" y="47" font-size="11" fill="#eef3ff" font-weight="700">${esc(d.name)}</text><text text-anchor="middle" y="60" font-size="9.5" fill="#8ff6ff">${d.ip}</text></g>`).join('');
    const opt = N.devs.map((d, i) => `<option value="${i}">${DEV[d.k][0]} ${esc(d.name)}</option>`).join(''); for (const id of ['#nA', '#nB']) { const s = el.querySelector(id), v = s.value; s.innerHTML = opt; if (v && +v < N.devs.length) s.value = v; } if (N.devs.length > 1 && el.querySelector('#nB').value === el.querySelector('#nA').value) el.querySelector('#nB').value = N.devs.length - 1;
    const n = N.devs.filter(d => d.k === 'pc').length; el.querySelector('#nStat').textContent = `Құрылғы: ${N.devs.length} · кабель: ${N.links.length} · толық желіге n(n−1):2 = ${n * (n - 1) / 2} кабель керек (n = ${n} компьютер)`;
  };
  const pt = (e) => { const r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 720, y: (e.clientY - r.top) / r.height * 420 }; };
  el.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { const k = b.dataset.add; if (N.devs.length >= 12) return; cnt[k]++; const i = N.devs.length; N.devs.push({ k, name: DEV[k][1] + '-' + cnt[k], ip: k === 'srv' ? `10.0.0.${cnt[k]}` : k === 'rt' ? '192.168.1.1' : k === 'sw' ? 'MAC кестесі' : `192.168.1.${10 + cnt[k]}`, x: 110 + (i % 5) * 125, y: 90 + Math.floor(i / 5) * 130 + (i % 2) * 30 }); api.sfx('click'); draw(); });
  svg.addEventListener('pointerdown', (e) => { const g = e.target.closest('.ndev'); if (!g) { sel = null; draw(); return; } const d = N.devs[+g.dataset.i]; drag = { d, moved: false, p: pt(e) }; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', (e) => { if (!drag) return; const p = pt(e); if (Math.hypot(p.x - drag.p.x, p.y - drag.p.y) > 6) drag.moved = true; if (drag.moved) { drag.d.x = Math.max(34, Math.min(686, p.x)); drag.d.y = Math.max(34, Math.min(356, p.y)); draw(); } });
  svg.addEventListener('pointerup', () => { if (!drag) return; const d = drag.d; if (!drag.moved) { if (sel && sel !== d) { const ex = N.links.findIndex(l => (l.a === sel && l.b === d) || (l.a === d && l.b === sel)); if (ex >= 0) N.links.splice(ex, 1); else N.links.push({ a: sel, b: d }); sel = null; api.sfx('click'); } else sel = sel === d ? null : d; } drag = null; draw(); });
  el.querySelector('#nPing').onclick = () => { const a = N.devs[+el.querySelector('#nA').value], b = N.devs[+el.querySelector('#nB').value]; if (!a || !b || a === b) { fb(el, 'hint', 'Алдымен екі түрлі құрылғыны таңда.'); return; } const path = N.path(a, b); if (!path) { api.sfx('bad'); fb(el, 'bad', `✗ ${esc(a.name)} → ${esc(b.name)}: жол жоқ. Кабельдерді тексер!`); return; }
    pk.setAttribute('visibility', 'visible'); let seg = 0, t = 0; const step = () => { t += .05; if (t >= 1) { t = 0; seg++; } if (seg >= path.length - 1) { pk.setAttribute('visibility', 'hidden'); api.sfx('ok'); const hops = path.length - 1; fb(el, 'ok', `✓ Хабарлама жетті! Жол: ${path.map(d => DEV[d.k][0]).join(' → ')}<br>Секіріс саны: <b>${hops}</b>. Физика: әр кабель 100 м болса, сигнал (v ≈ 200 000 км/с) ${hops * 100} м жолды <b>${(hops * 100 / 200000000 * 1e6).toFixed(1)} микросекундта</b> өтеді (t = s : v).`); return; } const A = path[seg], B = path[seg + 1]; pk.setAttribute('cx', A.x + (B.x - A.x) * t); pk.setAttribute('cy', A.y + (B.y - A.y) * t); requestAnimationFrame(step); }; step(); };
  el.querySelector('#nCheck').onclick = () => { if (NET_M[mi].ok(N)) { api.sfx('ok'); if (mi < NET_M.length - 1) { fb(el, 'ok', `✓ «${NET_M[mi].t}» орындалды! Келесі миссия ашылды.`); mi++; mission(); } else { fb(el, 'ok', '🏆 Желі зертханасының барлық миссиясы орындалды! +8 ұпай'); api.done('net'); api.say('labOk'); } } else { api.sfx('bad'); fb(el, 'bad', '✗ Әзірге шарт орындалмады. Миссия сипаттамасын қайта оқып, кабельдерді тексер.'); } };
  el.querySelector('#nClr').onclick = () => { N.devs = []; N.links = []; sel = null; cnt = { pc: 0, sw: 0, rt: 0, srv: 0 }; draw(); };
  mission(); draw(); api.say('labNet');
}

// ================= 2. КОМПЬЮТЕР ЖИНАУ (информатика + биология) =================
const PARTS = [
  { id: 'cpu', ic: '🧠', n: 'Процессор (CPU)', q: 'Компьютердің «миы»: барлық есептеуді орындайды', bio: 'ми' },
  { id: 'ram', ic: '⚡', n: 'Жедел жад (RAM)', q: 'Қысқа мерзімді ес: қазір ашық тұрған бағдарламаларды сақтайды, тоқ өшсе — тазарады', bio: 'қысқа мерзімді ес' },
  { id: 'ssd', ic: '💾', n: 'Диск (SSD)', q: 'Ұзақ мерзімді ес: файлдар тоқ өшсе де сақталады', bio: 'ұзақ мерзімді ес' },
  { id: 'gpu', ic: '🎮', n: 'Бейнекарта (GPU)', q: 'Суретті экранға шығарады, жасанды интеллектті оқытады', bio: 'көру орталығы' },
  { id: 'psu', ic: '🔌', n: 'Қорек блогы', q: '«Жүрек»: барлық бөлшекке электр энергиясын таратады', bio: 'жүрек' },
  { id: 'fan', ic: '🌀', n: 'Салқындатқыш', q: '«Өкпе мен тер бездері»: процессорды қызып кетуден сақтайды', bio: 'тыныс алу, терлеу' },
];
function pcLab(el, api) {
  const order = [...PARTS].sort(() => Math.random() - .5); const placed = {}; let pick = null, wrong = 0;
  el.innerHTML = `<div class="lab-grid"><div class="lab-side"><h4>Бөлшектер</h4><p class="lab-d">Бөлшекті таңда да, оң жақтағы сипаттамасы сәйкес келетін ұяшыққа орналастыр. Информатика + биология: компьютер мен адам ағзасын салыстыр.</p><div class="pc-parts" id="pcP"></div><div class="fb lab-fb" hidden></div></div>
    <div class="lab-stage pc-board" id="pcB"></div></div>`;
  const draw = () => {
    el.querySelector('#pcP').innerHTML = order.filter(p => !placed[p.id]).map(p => `<button class="pc-part ${pick === p.id ? 'on' : ''}" data-p="${p.id}"><span>${p.ic}</span>${esc(p.n)}</button>`).join('') || '<p>✓ Барлық бөлшек орнында!</p>';
    el.querySelector('#pcB').innerHTML = PARTS.map(p => `<button class="pc-slot ${placed[p.id] ? 'done' : ''}" data-s="${p.id}"><b>${placed[p.id] ? p.ic + ' ' + esc(p.n) : '❓'}</b><small>${esc(p.q)}</small>${placed[p.id] ? `<em>адам ағзасында: ${esc(p.bio)}</em>` : ''}</button>`).join('');
    el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { pick = b.dataset.p; api.sfx('click'); draw(); });
    el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { if (!pick) { fb(el, 'hint', 'Алдымен сол жақтан бөлшекті таңда.'); return; } if (pick === b.dataset.s) { placed[pick] = 1; pick = null; api.sfx('ok'); if (Object.keys(placed).length === PARTS.length) { fb(el, 'ok', `🏆 Компьютер жиналды${wrong ? ` (${wrong} қате әрекет)` : ' — бірде-бір қатесіз'}! +8 ұпай`); api.done('pc'); api.say('labOk'); } else fb(el, 'ok', '✓ Дұрыс орын!'); } else { wrong++; api.sfx('bad'); fb(el, 'bad', '✗ Бұл ұяшық басқа бөлшекке арналған. Сипаттаманы мұқият оқы.'); } draw(); });
  };
  draw(); api.say('labPc');
}

// ================= 3. ЕКІЛІК ШАМДАР (информатика + математика) =================
function binLab(el, api) {
  let bits = [0, 0, 0, 0, 0, 0, 0, 0], round = 0, target = 0; const R = 4; const pool = [5, 12, 19, 42, 77, 100, 129, 200, 255];
  const next = () => { target = round === 0 ? 5 : pool[1 + Math.floor(Math.random() * (pool.length - 1))]; bits = bits.map(() => 0); draw(); };
  el.innerHTML = `<div class="bin"><p class="lab-d">Сегіз шам — сегіз бит (1 байт). Жанған шам — 1, сөнген шам — 0. Шамдарды жағып, берілген ондық санды екілік кодпен жаз. Әр шамның «салмағы» — екінің дәрежесі.</p>
    <div class="bin-t">Мақсат: <b id="bT"></b> <span>(${R} раундтың <i id="bR"></i>-і)</span></div><div class="bin-row" id="bL"></div><p class="formula" id="bS"></p><div class="lab-acts"><button class="btn gold" id="bC">✓ Тексеру</button><button class="btn ghost sm" id="bH">💡 Кеңес</button></div><div class="fb lab-fb" hidden></div></div>`;
  const val = () => bits.reduce((a, b, i) => a + b * (1 << (7 - i)), 0);
  const draw = () => { el.querySelector('#bT').textContent = target; el.querySelector('#bR').textContent = round + 1; el.querySelector('#bL').innerHTML = bits.map((b, i) => `<button class="lamp ${b ? 'on' : ''}" data-i="${i}"><span>💡</span><b>${b}</b><small>2<sup>${7 - i}</sup> = ${1 << (7 - i)}</small></button>`).join('');
    const parts = bits.map((b, i) => b ? (1 << (7 - i)) : 0).filter(Boolean); el.querySelector('#bS').textContent = `${bits.join('')}₂ = ${parts.length ? parts.join(' + ') : '0'} = ${val()}`;
    el.querySelectorAll('.lamp').forEach(b => b.onclick = () => { bits[+b.dataset.i] ^= 1; api.sfx('click'); draw(); }); };
  el.querySelector('#bC').onclick = () => { if (val() === target) { api.sfx('ok'); round++; if (round >= R) { fb(el, 'ok', '🏆 Екілік кодты меңгердің! +8 ұпай'); api.done('bin'); api.say('labOk'); round = 0; } else fb(el, 'ok', `✓ Дұрыс! ${target} = ${bits.join('')}₂`); next(); } else { api.sfx('bad'); fb(el, 'bad', `✗ Қазір ${val()} шықты, ал керегі ${target}. ${val() > target ? 'Артық шамды сөндір.' : 'Тағы шам жақ.'}`); } };
  el.querySelector('#bH').onclick = () => { let r = target; const need = []; for (let i = 7; i >= 0; i--) if (r >= (1 << i)) { need.push(1 << i); r -= 1 << i; } fb(el, 'hint', `💡 ${target}-ге сыятын ең үлкен дәрежеден баста: ${need[0]}. Қалдығы: ${target - need[0]}…`); };
  next(); api.say('labBin');
}

// ================= 4. НЕЙРОНДЫ ҮЙРЕТУ (информатика + математика + биология) =================
function aiLab(el, api) {
  const W = 520, H = 380; let pts = [], w = [0, 0, 0], epoch = 0, timer = null, cls = 1;
  const gen = () => { pts = []; const a = .6 + Math.random() * .8, b = -.2 + Math.random() * .3; while (pts.length < 26) { const x = Math.random() * 2 - 1, y = Math.random() * 2 - 1; const d = y - (a * x + b) * .6; if (Math.abs(d) < .16) continue; pts.push({ x, y, c: d > 0 ? 1 : -1 }); } w = [Math.random() - .5, Math.random() - .5, 0]; epoch = 0; };
  el.innerHTML = `<div class="lab-grid"><div class="lab-side"><h4>Жасанды нейрон</h4><p class="lab-d">🔵 көк нүктелер — «суық күн», 🟡 сары нүктелер — «жылы күн» (көлденең ось — температура, тік ось — күн сәулесі). Нейрон екі топты бөлетін түзуді өзі табуы керек. Әр қатеден кейін ол салмақтарын сәл түзетеді — үйрену деген осы.</p>
    <p class="formula" id="aF"></p><div class="scards"><div><b id="aE">0</b><span>дәуір (қайталау)</span></div><div><b id="aA">0%</b><span>дәлдік</span></div></div>
    <div class="lab-acts"><button class="btn gold sm" id="aS">▶ Бір қадам</button><button class="btn gold sm" id="aR">⏩ Автоматты үйрету</button><button class="btn ghost sm" id="aN">🎲 Жаңа деректер</button></div>
    <p class="note">Алаңды шертіп, өз нүктеңді қос: <button class="btn ghost sm" id="aC">🟡 жылы</button></p><div class="fb lab-fb" hidden></div></div>
    <div class="lab-stage"><canvas id="aCv" width="${W}" height="${H}"></canvas></div></div>`;
  const cv = el.querySelector('#aCv'), g = cv.getContext('2d'); const X = (x) => (x + 1) / 2 * W, Y = (y) => (1 - (y + 1) / 2) * H;
  const out = (p) => (w[0] * p.x + w[1] * p.y + w[2]) >= 0 ? 1 : -1; const acc = () => pts.length ? pts.filter(p => out(p) === p.c).length / pts.length : 0;
  const draw = () => { g.clearRect(0, 0, W, H); const img = g.createImageData(W / 10, H / 10); for (let j = 0; j < H / 10; j++) for (let i = 0; i < W / 10; i++) { const x = (i + .5) / (W / 10) * 2 - 1, y = 1 - (j + .5) / (H / 10) * 2; const o = (j * (W / 10) + i) * 4; const c = out({ x, y }) > 0 ? [255, 200, 61] : [60, 140, 255]; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 38; }
    const t = document.createElement('canvas'); t.width = W / 10; t.height = H / 10; t.getContext('2d').putImageData(img, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
    if (Math.abs(w[1]) > 1e-6) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(-1), Y((w[0] - w[2]) / w[1])); g.lineTo(X(1), Y((-w[0] - w[2]) / w[1])); g.stroke(); }
    for (const p of pts) { const good = out(p) === p.c; g.beginPath(); g.arc(X(p.x), Y(p.y), 8, 0, 7); g.fillStyle = p.c > 0 ? '#ffc83d' : '#3c8cff'; g.fill(); g.lineWidth = 3; g.strokeStyle = good ? '#3fe08a' : '#ff5a6a'; g.stroke(); }
    el.querySelector('#aF').textContent = `y = ${w[0].toFixed(2)}·x₁ + ${w[1].toFixed(2)}·x₂ + ${w[2].toFixed(2)}`; el.querySelector('#aE').textContent = epoch; el.querySelector('#aA').textContent = Math.round(acc() * 100) + '%'; };
  const step = () => { let err = 0; for (const p of pts) if (out(p) !== p.c) { w[0] += .12 * p.c * p.x; w[1] += .12 * p.c * p.y; w[2] += .12 * p.c; err++; } epoch++; draw(); if (!err) { stop(); api.sfx('ok'); fb(el, 'ok', `🏆 Нейрон ${epoch} дәуірде үйренді: дәлдік 100%! Ақ түзу екі топты бөліп тұр. +8 ұпай`); api.done('ai'); api.say('labOk'); } else if (epoch >= 200) { stop(); fb(el, 'hint', 'Бұл деректерді бір түзумен бөлу мүмкін емес сияқты. Нағыз нейрондық желіде мұндай жағдайда нейрондар қабаты көбейтіледі. «Жаңа деректер» батырмасын бас.'); } return err; };
  const stop = () => { clearInterval(timer); timer = null; el.querySelector('#aR').textContent = '⏩ Автоматты үйрету'; };
  el.querySelector('#aS').onclick = () => step(); el.querySelector('#aR').onclick = () => { if (timer) { stop(); return; } el.querySelector('#aR').textContent = '⏸ Тоқтату'; timer = setInterval(() => { if (!el.isConnected) { stop(); return; } step(); }, 260); };
  el.querySelector('#aN').onclick = () => { stop(); gen(); draw(); el.querySelector('.lab-fb').hidden = true; };
  el.querySelector('#aC').onclick = (e) => { cls = -cls; e.target.textContent = cls > 0 ? '🟡 жылы' : '🔵 суық'; };
  cv.onclick = (e) => { const r = cv.getBoundingClientRect(); pts.push({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2, c: cls }); draw(); };
  gen(); draw(); api.say('labAi');
}
