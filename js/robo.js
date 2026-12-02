// AI & ADAL AZAMAT — робототехника зертханасы (робот Зерек) және онлайн сыныптың 3D көрінісі.
// Оқушы командалар тізбегін құрастырады: алға, солға, оңға, айт, қалам. Әр миссия информатиканы басқа пәнмен байланыстырады.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as V from './vehicles.js';
import * as AC from './actors.js';
import * as MD4 from './models4.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const N = 7, CELL = 30; // тор 7×7, бір тор = 30 см
export const MISSIONS = [
  { id: 'r1', t: 'Жұлдызға жет', subj: 'Информатика · сызықтық алгоритм', d: 'Роботты жұлдыз тұрған торға жеткіз. Командалар кезекпен орындалады — бұл сызықтық алгоритм.', start: [1, 1, 0], goal: [4, 4] },
  { id: 'r2', t: 'Шаршы сыз', subj: 'Математика · периметр, 90° бұрыш', d: 'Қаламды қосып, қабырғасы 2 тор (60 см) шаршы сыз да, бастапқы орныңа қайт. Кеңес: «2 рет алға, оңға бұрыл» командаларын 4 рет қайтала. Периметр: P = 4 · 60 = 240 см.', start: [2, 2, 0], square: true, pen: true },
  { id: 'r3', t: 'Кедергіні айналып өт', subj: 'Физика · жол, жылдамдық, уақыт', d: 'Қабырғаны айналып өтіп, жұлдызға жет. Ең қысқа жолды тап: робот жылдамдығы 15 см/с, уақыт t = s : v.', start: [0, 3, 1], goal: [6, 3], walls: [[3, 2], [3, 3], [3, 4]] },
  { id: 'r4', t: 'Азимут бойынша жүр', subj: 'География · көкжиек тұстары, азимут', d: 'Роботты 3 тор солтүстікке (С), содан кейін 2 тор шығысқа (Ш) апар. Мақсатқа жеткенде «🧭 Азимут» сөзін айтқыз.', start: [2, 1, 1], goal: [4, 4], say: ['say_geo'] },
  { id: 'r5', t: 'Адал азамат роботы', subj: 'Адал азамат · құндылықтар', d: 'Үш алтын медальді («Отан», «Еңбек», «Әділдік») жина және роботқа «🏅 Адал еңбек» немесе «🇰🇿 Отан» мақалын айтқыз.', start: [3, 1, 0], coins: [[1, 4], [3, 5], [5, 4]], say: ['say_adal', 'say_otan'] },
];
const CMD = { F: ['⬆', 'Алға'], L: ['↩', 'Солға 90°'], R: ['↪', 'Оңға 90°'], P: ['✏', 'Қалам'] };
const DX = [0, 1, 0, -1], DY = [1, 0, -1, 0];

function stage(cv) {
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true;
  const s = new THREE.Scene(); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; s.add(new THREE.HemisphereLight(0xffffff, 0x334466, .9));
  const d = new THREE.DirectionalLight(0xfff0d8, 2.2); d.position.set(4, 9, 5); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); s.add(d);
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 100); const ctl = new OrbitControls(cam, cv); ctl.enablePan = false; ctl.maxPolarAngle = 1.45;
  const resize = () => { const w = cv.clientWidth || 600, h = cv.clientHeight || 420; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  return { r, s, cam, ctl, resize, clock: new THREE.Clock() };
}

export class RoboLab {
  /** api: { done(id), isDone(id), say(key, cb), sfx(kind), sayList:[[key,label]] } */
  constructor(el, api) { this.el = el; this.api = api; this.mi = 0; this.prog = []; this.rep = 1; this.running = false; this.build(); }
  build() {
    const el = this.el;
    el.innerHTML = `<div class="lab-grid robo"><div class="lab-stage"><canvas id="rbCv"></canvas><div class="rb-read" id="rbRead"></div><span class="book-tip">🖱 Алаңды айналдыруға болады · С — солтүстік</span></div>
      <div class="lab-side"><div class="chips2" id="rbM"></div><h4 id="rbT"></h4><small class="rb-subj" id="rbS"></small><p class="lab-d" id="rbD"></p>
      <div class="lab-pal" id="rbPal">${Object.entries(CMD).map(([k, [ic, n]]) => `<button class="btn ghost sm" data-c="${k}">${ic} ${n}</button>`).join('')}<select id="rbSay">${this.api.sayList.map(([k, l]) => `<option value="${k}">💬 Айт: ${esc(l)}</option>`).join('')}</select><button class="btn ghost sm" data-c="S">➕ «Айт» қосу</button></div>
      <div class="rb-prog" id="rbProg"></div>
      <div class="lab-acts"><label class="rb-rep">🔁 Қайтала: <input type="number" id="rbRep" min="1" max="6" value="1"> рет</label><button class="btn gold" id="rbRun">▶ Іске қосу</button><button class="btn ghost sm" id="rbClr">🗑 Тазалау</button></div>
      <div class="fb lab-fb" hidden></div></div></div>`;
    this.st = stage(el.querySelector('#rbCv')); this.st.cam.position.set(0, 8.5, 7.5); this.st.ctl.target.set(0, 0, 0);
    el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { if (this.running) return; if (this.prog.length >= 24) { this.fb('hint', 'Бағдарлама тым ұзын (24 командаға дейін). «Қайтала» өрісін қолдан — бұл цикл!'); return; } const c = b.dataset.c; this.prog.push(c === 'S' ? 'S:' + el.querySelector('#rbSay').value : c); this.api.sfx('click'); this.drawProg(); });
    el.querySelector('#rbRep').oninput = (e) => { this.rep = Math.max(1, Math.min(6, +e.target.value || 1)); };
    el.querySelector('#rbRun').onclick = () => this.run(); el.querySelector('#rbClr').onclick = () => { if (!this.running) { this.prog = []; this.drawProg(); this.reset(); } };
    this.setMission(Math.max(0, MISSIONS.findIndex(m => !this.api.isDone(m.id))));
    this.st.resize(); this.st.r.setAnimationLoop(() => this.frame()); this.api.say('roboHi');
  }
  fb(cls, html) { const f = this.el.querySelector('.lab-fb'); f.className = 'fb lab-fb ' + cls; f.innerHTML = html; f.hidden = false; }
  setMission(i) {
    this.mi = i; const m = this.M = MISSIONS[i]; const el = this.el; this.prog = []; this.rep = 1; el.querySelector('#rbRep').value = 1; el.querySelector('.lab-fb').hidden = true;
    el.querySelector('#rbM').innerHTML = MISSIONS.map((x, k) => `<button class="${k === i ? 'on' : ''} ${this.api.isDone(x.id) ? 'seen' : ''}" data-k="${k}">${this.api.isDone(x.id) ? '✓' : k + 1} <span>${esc(x.t)}</span></button>`).join('');
    el.querySelectorAll('#rbM button').forEach(b => b.onclick = () => { if (!this.running) this.setMission(+b.dataset.k); });
    el.querySelector('#rbT').textContent = `${i + 1}-миссия: ${m.t}`; el.querySelector('#rbS').textContent = m.subj; el.querySelector('#rbD').textContent = m.d; this.drawProg(); this.buildField();
  }
  drawProg() {
    const p = this.el.querySelector('#rbProg'); p.innerHTML = this.prog.map((c, i) => { const say = c.startsWith('S:'); const lab = say ? '💬 ' + (this.api.sayList.find(x => x[0] === c.slice(2))?.[1] || '') : CMD[c][0] + ' ' + CMD[c][1]; return `<button class="rb-cmd ${say ? 'say' : ''}" data-i="${i}" title="Жою">${i + 1}. ${esc(lab)} ×</button>`; }).join('') || '<i>Бағдарлама бос. Жоғарыдағы командаларды бас.</i>';
    p.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { if (!this.running) { this.prog.splice(+b.dataset.i, 1); this.drawProg(); } });
  }
  pos(cx, cy) { return new THREE.Vector3(cx - 3, 0, -(cy - 3)); }
  buildField() {
    const S = this.st.s; if (this.field) S.remove(this.field); const g = this.field = new THREE.Group(); S.add(g); const m = this.M;
    const base = new THREE.Mesh(new THREE.BoxGeometry(N + .6, .3, N + .6), new THREE.MeshPhysicalMaterial({ color: 0x14203f, metalness: .5, roughness: .3, clearcoat: 1 })); base.position.y = -.16; base.receiveShadow = true; g.add(base);
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) { const t = new THREE.Mesh(new THREE.BoxGeometry(.94, .04, .94), new THREE.MeshStandardMaterial({ color: (x + y) % 2 ? 0x1d2f5e : 0x24397a, roughness: .5 })); t.position.copy(this.pos(x, y)); t.receiveShadow = true; g.add(t); }
    const rim = new THREE.Mesh(new THREE.TorusGeometry(N * .73, .05, 6, 4), MD4.glow(0x5fe3ff, 1.6)); rim.rotation.set(Math.PI / 2, 0, Math.PI / 4); g.add(rim);
    for (const [t, x, z] of [['С', 0, -4.1], ['О', 0, 4.1], ['Ш', 4.1, 0], ['Б', -4.1, 0]]) { const s = AC.textSprite(t, { size: 44, scale: .55, stroke: '#14a3a6' }); s.position.set(x, .5, z); g.add(s); }
    for (const [x, y] of m.walls || []) { const w = new THREE.Mesh(new THREE.BoxGeometry(.9, .9, .9), new THREE.MeshPhysicalMaterial({ color: 0xe5484d, roughness: .3, clearcoat: 1 })); w.position.copy(this.pos(x, y)).setY(.47); w.castShadow = true; g.add(w); }
    this.star = null; if (m.goal) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(.3, 0), MD4.glow(0xffd36b, 2.4)); s.position.copy(this.pos(...m.goal)).setY(.75); g.add(s); this.star = s; const ring = new THREE.Mesh(new THREE.RingGeometry(.3, .42, 32), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: .8, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.copy(this.pos(...m.goal)).setY(.05); g.add(ring); }
    this.coins = (m.coins || []).map(([x, y]) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .06, 32), new THREE.MeshPhysicalMaterial({ color: 0xffc83d, metalness: 1, roughness: .15, emissive: 0x7a4a00, emissiveIntensity: .6 })); c.rotation.x = Math.PI / 2; c.position.copy(this.pos(x, y)).setY(.6); g.add(c); return { x, y, c, got: false }; });
    this.trail = new THREE.Group(); g.add(this.trail);
    this.bot = V.travelerRobot(0xff8a1f); this.bot.scale.setScalar(.62); this.bot.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.add(this.bot); this.reset();
  }
  reset() {
    const [x, y, d] = this.M.start; this.rs = { x, y, d, pen: !!this.M.pen, fwd: 0, turns: 0, said: [], path: [[x, y]] }; this.anim = null; this.queue = []; this.running = false;
    this.bot.position.copy(this.pos(x, y)); this.bot.rotation.y = Math.PI - d * Math.PI / 2; this.trail.clear(); for (const c of this.coins) { c.got = false; c.c.visible = true; } this.read();
  }
  read() { const s = this.rs.fwd * CELL; this.el.querySelector('#rbRead').innerHTML = `s = <b>${s} см</b> · v = 15 см/с · t = s : v = <b>${(s / 15).toFixed(0)} с</b> · бұрылыс: <b>${this.rs.turns}</b> · қалам: <b>${this.rs.pen ? 'қосулы' : 'өшірулі'}</b>`; }
  run() {
    if (this.running) return; if (!this.prog.length) { this.fb('hint', 'Алдымен командалар тізбегін құрастыр.'); return; }
    this.reset(); this.running = true; this.el.querySelector('.lab-fb').hidden = true; this.queue = []; for (let k = 0; k < this.rep; k++) this.queue.push(...this.prog); this.next();
  }
  next() {
    const R = this.rs; if (!this.queue.length) { this.finish(); return; } const c = this.queue.shift();
    if (c === 'F') { const nx = R.x + DX[R.d], ny = R.y + DY[R.d]; if (nx < 0 || ny < 0 || nx >= N || ny >= N || (this.M.walls || []).some(([x, y]) => x === nx && y === ny)) { this.api.sfx('bad'); this.running = false; this.api.say('roboWall'); this.fb('bad', '✗ Робот кедергіге тірелді! Алгоритмді түзетіп, қайта іске қос.'); return; }
      this.anim = { t: 0, from: this.pos(R.x, R.y), to: this.pos(nx, ny), move: true, pen: R.pen }; R.x = nx; R.y = ny; R.fwd++; R.path.push([nx, ny]); }
    else if (c === 'L' || c === 'R') { const nd = (R.d + (c === 'R' ? 1 : 3)) % 4; this.anim = { t: 0, r0: this.bot.rotation.y, r1: this.bot.rotation.y + (c === 'R' ? -1 : 1) * Math.PI / 2 }; R.d = nd; R.turns++; }
    else if (c === 'P') { R.pen = !R.pen; this.anim = { t: .7 }; }
    else if (c.startsWith('S:')) { R.said.push(c.slice(2)); this.anim = { t: 0, wait: true }; this.api.say(c.slice(2), () => { if (this.anim?.wait) this.anim.t = 1; }); setTimeout(() => { if (this.anim?.wait) this.anim.t = 1; }, 6000); }
    this.read();
  }
  finish() {
    this.running = false; const R = this.rs, m = this.M; let ok = true; const miss = [];
    if (m.goal && !(R.x === m.goal[0] && R.y === m.goal[1])) { ok = false; miss.push('робот жұлдызға жетпеді'); }
    if (m.coins && this.coins.some(c => !c.got)) { ok = false; miss.push('барлық медаль жиналмады'); }
    if (m.say && !m.say.some(k => R.said.includes(k))) { ok = false; miss.push('қажетті сөз айтылмады'); }
    if (m.square) { const [sx, sy] = m.start; const has = (x, y) => R.path.some(p => p[0] === x && p[1] === y); const sq = R.x === sx && R.y === sy && R.fwd === 8 && has(sx, sy + 2) && (has(sx + 2, sy + 2) && has(sx + 2, sy) || has(sx - 2, sy + 2) && has(sx - 2, sy)) && this.trail.children.length >= 8; if (!sq) { ok = false; miss.push('қабырғасы 2 тор шаршы сызылмады (қалам қосулы болуы керек)'); } }
    const s = R.fwd * CELL;
    if (ok) { this.api.sfx('ok'); this.api.done(m.id); this.api.say('roboDone'); this.fb('ok', `🏆 Миссия орындалды! Жол s = ${s} см, уақыт t = ${s} : 15 = ${(s / 15).toFixed(0)} с, команда саны: ${this.prog.length}${this.rep > 1 ? ` × ${this.rep} қайталау (цикл)` : ''}. +8 ұпай`); this.el.querySelectorAll('#rbM button')[this.mi]?.classList.add('seen'); }
    else { this.api.sfx('bad'); this.api.say('roboFail'); this.fb('bad', `✗ Әзірге орындалмады: ${miss.join('; ')}.`); }
  }
  frame() {
    const dt = Math.min(.05, this.st.clock.getDelta()), t = this.st.clock.elapsedTime; const a = this.anim; let moving = 0;
    if (a) { if (!a.wait) a.t += dt * 2.6; const k = Math.min(1, a.t); const e = k * k * (3 - 2 * k);
      if (a.move) { this.bot.position.lerpVectors(a.from, a.to, e); moving = 1; } else if (a.r1 != null) this.bot.rotation.y = a.r0 + (a.r1 - a.r0) * e;
      if (a.t >= 1) { if (a.move && a.pen) { const seg = new THREE.Mesh(new THREE.BoxGeometry(.1, .03, 1.08), MD4.glow(0x3fe08a, 2)); seg.position.copy(a.from).add(a.to).multiplyScalar(.5).setY(.06); seg.lookAt(a.to.x, .06, a.to.z); this.trail.add(seg); }
        for (const c of this.coins) if (!c.got && c.x === this.rs.x && c.y === this.rs.y) { c.got = true; c.c.visible = false; this.api.sfx('coin'); }
        this.anim = null; if (this.running) this.next(); } }
    V.animateTraveler(this.bot, t, moving); if (this.star) { this.star.rotation.y = t * 2; this.star.position.y = .75 + Math.sin(t * 3) * .08; } for (const c of this.coins) c.c.rotation.z = t * 2;
    this.st.ctl.update(); this.st.r.render(this.st.s, this.st.cam);
  }
  resize() { this.st.resize(); }
  stop() { this.st.r.setAnimationLoop(null); this.running = false; this.anim = null; }
  start() { this.st.resize(); this.st.r.setAnimationLoop(() => this.frame()); }
}

/** Онлайн сынып: желідегі оқушылар парта басында отырған кейіпкерлер ретінде көрінеді */
export class ClassRoom {
  constructor(cv) {
    this.st = stage(cv); const S = this.st.s; this.st.cam.position.set(0, 6.5, 10.5); this.st.ctl.target.set(0, 1, -1); this.st.ctl.autoRotate = true; this.st.ctl.autoRotateSpeed = .5;
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.3, .3, 64), new THREE.MeshStandardMaterial({ color: 0x1a2a52, metalness: .1, roughness: .85 })); floor.position.y = -.15; floor.receiveShadow = true; S.add(floor);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(9.1, .05, 8, 96), MD4.glow(0xffd36b, 1.6)); ring.rotation.x = Math.PI / 2; S.add(ring);
    const board = new THREE.Mesh(new THREE.BoxGeometry(7, 2.6, .15), new THREE.MeshPhysicalMaterial({ color: 0x0b1020, roughness: .2, clearcoat: 1 })); board.position.set(0, 2.6, -6.2); S.add(board);
    const glowB = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.8, .1), MD4.glow(0x5fe3ff, .9)); glowB.position.set(0, 2.6, -6.28); S.add(glowB);
    this.guide = V.guideRobot(); this.guide.scale.setScalar(.9); this.guide.position.set(-4.4, 1.6, -5); S.add(this.guide);
    this.seats = new THREE.Group(); S.add(this.seats); this.key = ''; this.title = null; this.mascots = [];
  }
  show(list) {
    const key = list.map(p => p.id + p.pts + p.w).join('|'); if (key === this.key) return; this.key = key; this.seats.clear(); this.mascots = [];
    if (this.title) this.st.s.remove(this.title); this.title = AC.textSprite(['ОНЛАЙН СЫНЫП', list.length ? `желіде: ${list.length} саяхатшы` : 'әзірге желіде ешкім жоқ'], { size: 46, scale: 1.25, bg: 'rgba(11,16,32,.0)', stroke: 'rgba(0,0,0,0)', color: '#8ff6ff' }); this.title.position.set(0, 2.6, -6); this.st.s.add(this.title);
    const wood = new THREE.MeshPhysicalMaterial({ color: 0xf2e3c4, roughness: .4, clearcoat: .6 }), leg = new THREE.MeshStandardMaterial({ color: 0x2a3350, metalness: .8, roughness: .3 });
    list.slice(0, 20).forEach((p, i) => { const col = i % 5, row = Math.floor(i / 5); const g = new THREE.Group(); g.position.set((col - 2) * 2.5, 0, -2.6 + row * 2.3);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, .08, .8), wood); top.position.set(0, .8, 0); top.castShadow = true; g.add(top); for (const x of [-.75, .75]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.06, .8, .6), leg); l.position.set(x, .4, 0); g.add(l); }
      const lap = new THREE.Mesh(new THREE.BoxGeometry(.5, .32, .03), MD4.glow(new THREE.Color(p.c || '#5fe3ff').getHex(), 1.3)); lap.position.set(0, 1.02, -.12); lap.rotation.x = -.25; g.add(lap);
      const ch = p.role === 't' ? V.guideRobot() : AC.mascot(AC.CHARACTERS[i % AC.CHARACTERS.length].id, p.c || AC.CHARACTERS[i % AC.CHARACTERS.length].c); ch.scale.setScalar(p.role === 't' ? .5 : .62); ch.position.set(0, p.role === 't' ? 1.3 : .55, .65); ch.rotation.y = Math.PI; g.add(ch); this.mascots.push({ ch, t: p.role === 't', ph: i });
      const lab = AC.textSprite([(p.role === 't' ? '👩‍🏫 ' : '') + p.n, `${p.pts} ұпай · ${p.where}`], { size: 30, scale: .55, stroke: p.c || '#14a3a6' }); lab.position.set(0, 2.25, .5); g.add(lab); this.seats.add(g); });
  }
  frame() { const t = this.st.clock.getElapsedTime(); V.animateGuide(this.guide, t, false); for (const m of this.mascots) { if (m.t) V.animateGuide(m.ch, t + m.ph, false); else AC.animateMascot(m.ch, t + m.ph, 0, true); } this.st.ctl.update(); this.st.r.render(this.st.s, this.st.cam); }
  start() { this.st.resize(); this.st.r.setAnimationLoop(() => this.frame()); }
  stop() { this.st.r.setAnimationLoop(null); }
}
