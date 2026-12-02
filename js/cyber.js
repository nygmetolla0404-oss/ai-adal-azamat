// AI & ADAL AZAMAT — «цифрлық» стиль: микросхема-жер, код-ағаштар, ЭКСПО шары (портал), голо-терминалдар,
// жауап шарлары (3D ойын-есеп), VR-да қолмен ұстайтын заттар (чиптер, аналық тақта, үлкен түйме).
import * as THREE from 'three';
import * as AC from './actors.js';

const MONO = '"JetBrains Mono", Menlo, Consolas, monospace';
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .35, metalness: .12, ...o });
const glow = (c, i = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i, toneMapped: false });
const holo = (c, o = .3) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
function mk(geo, m, cast = true) { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; return o; }
function ctex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
const hex = (c) => '#' + new THREE.Color(c).getHexString();
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const label = (lines, o = {}) => AC.textSprite(lines, { size: 40, scale: 1, bg: 'rgba(30,27,84,.94)', color: '#ffffff', stroke: '#a78bfa', font: MONO, ...o });

// ---------- жер: микросхема (PCB) ----------
export function pcbTexture(accent, seed = 1) {
  const A = hex(accent); const R = rng(seed * 977 + 13); const BG = ['#3fbf5a', '#2fb89c', '#6cc43e', '#3fb0c8'][seed % 4];
  return ctex(1024, 1024, (c, W, H) => {
    c.fillStyle = BG; c.fillRect(0, 0, W, H); for (let n = 0; n < 60; n++) { c.fillStyle = n % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,60,40,.06)'; c.beginPath(); c.arc(R() * W, R() * H, 30 + R() * 70, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 1; for (let i = 0; i <= W; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, H); c.moveTo(0, i); c.lineTo(W, i); c.stroke(); }
    const G = 32; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let n = 0; n < 46; n++) {
      let x = Math.floor(R() * 32) * G, y = Math.floor(R() * 32) * G; const gold = R() < .22; c.strokeStyle = gold ? '#ffe45c' : (n % 3 ? '#ffffff' : A); c.globalAlpha = .9; c.lineWidth = R() < .3 ? 7 : 4;
      c.beginPath(); c.moveTo(x, y); let dir = Math.floor(R() * 4);
      for (let s = 0; s < 5; s++) { const len = (1 + Math.floor(R() * 5)) * G; const d = [[1, 0], [0, 1], [-1, 0], [0, -1]][dir]; x += d[0] * len; y += d[1] * len; c.lineTo(x, y); if (R() < .5) { const k = (R() < .5 ? 1 : -1); x += G * k; y += G; c.lineTo(x, y); } dir = (dir + (R() < .5 ? 1 : 3)) % 4; }
      c.stroke(); c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.fillStyle = BG; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    for (let n = 0; n < 7; n++) { const x = Math.floor(R() * 28) * G + 16, y = Math.floor(R() * 28) * G + 16, w = (2 + Math.floor(R() * 2)) * G, h = (1 + Math.floor(R() * 2)) * G; c.fillStyle = ['#7c5cff', '#ff7ab8', '#ffb347', '#38bdf8'][n % 4]; c.beginPath(); c.roundRect(x, y, w, h, 8); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#ffffff'; c.font = `700 15px ${MONO}`; c.fillText(['CPU', 'RAM', 'GPU', 'AI', 'KZ', 'ROM', 'I/O'][n], x + 8, y + 22); }
  }, [13, 13]);
}
export function ground(accent, seed) {
  const t = pcbTexture(accent, seed);
  const m = new THREE.MeshPhysicalMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .1, roughness: .85, metalness: 0, clearcoat: 0, envMapIntensity: .25 });
  const g = new THREE.Mesh(new THREE.CircleGeometry(260, 72), m); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; return g;
}
/** алаң — процессор кристалы */
export function plazaTexture(w, accent) {
  const A = hex(accent);
  return ctex(2048, 2048, (g, W) => {
    g.fillStyle = '#fdfaff'; g.fillRect(0, 0, W, W); g.scale(2, 2); g.translate(512, 512);
    g.strokeStyle = 'rgba(109,40,217,.1)'; g.lineWidth = 2; for (let r = 60; r < 520; r += 46) { g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
    g.strokeStyle = A; g.lineWidth = 5; for (const r of [500, 430]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 170, 0, 7); g.fill(); g.strokeStyle = '#ff9f1c'; g.lineWidth = 7; g.stroke();
    g.lineWidth = 4; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; g.strokeStyle = ['#ff9f1c', A, '#7c5cff', '#38bdf8'][i % 4]; g.globalAlpha = .9; g.lineWidth = 6; g.beginPath(); g.moveTo(Math.cos(a) * 180, Math.sin(a) * 180); const r1 = 300 + (i % 3) * 40; g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a + .05) * 425, Math.sin(a + .05) * 425); g.stroke(); g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(Math.cos(a + .05) * 425, Math.sin(a + .05) * 425, 6, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = 'rgba(49,46,129,.75)'; g.font = `700 20px ${MONO}`; g.textAlign = 'center';
    const bits = '01000001 01001001 00100000 01000001 01000100 01000001 01001100 '; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; g.save(); g.rotate(a); g.fillText(bits[i % bits.length], 0, -462); g.restore(); }
    g.textBaseline = 'middle'; g.fillStyle = '#6d28d9'; g.font = `800 58px ${MONO}`; g.fillText(String(w.year), 0, -34); g.fillStyle = '#1e1b4b'; g.font = `800 30px ${MONO}`; g.fillText(String(w.short).toUpperCase().slice(0, 26), 0, 34);
  });
}
export function plaza(w, accent) {
  const g = new THREE.Group(); const t = plazaTexture(w, accent);
  const p = new THREE.Mesh(new THREE.CircleGeometry(21, 72), new THREE.MeshPhysicalMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .05, roughness: .5, metalness: 0, clearcoat: .2, clearcoatRoughness: .5, envMapIntensity: .3 })); p.rotation.x = -Math.PI / 2; p.position.y = .03; p.receiveShadow = true; g.add(p);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(21, .14, 8, 120), glow(accent, 1.6)); rim.rotation.x = Math.PI / 2; rim.position.y = .08; g.add(rim);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const pin = mk(new THREE.BoxGeometry(.5, .3, 1.6), std(0xd9b24a, { metalness: 1, roughness: .25 })); pin.position.set(Math.cos(a) * 22, .15, Math.sin(a) * 22); pin.rotation.y = -a + Math.PI / 2; g.add(pin); }
  return g;
}
/** көкжиек: дерек-мұнаралар қаласы */
export function skyline(accent, seed = 3) {
  const R = rng(seed * 31 + 7); const A = hex(accent);
  const t = ctex(128, 512, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); for (let y = 10; y < h; y += 22) for (let x = 10; x < w - 14; x += 22) { const r = Math.random(); c.fillStyle = r < .6 ? '#3b9bff' : r < .85 ? '#8fd3ff' : '#ffe27a'; c.beginPath(); c.roundRect(x, y, 13, 14, 3); c.fill(); } });
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: .55, metalness: 0, envMapIntensity: .4, fog: true }); const PAL = ['#ff9ec4', '#ffd166', '#8ecbff', '#9be7c4', '#c4a7ff', '#ffb38a', '#fff1a8', '#7fe0d8'];
  const N = 110; const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, N); const d = new THREE.Object3D();
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2 + R() * .05, r = 128 + R() * 70; const h = 10 + R() * R() * 60, w = 5 + R() * 9; d.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); d.rotation.y = R() * 3; d.scale.set(w, h, w); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, new THREE.Color(PAL[Math.floor(R() * PAL.length)])); }
  const g = new THREE.Group(); g.add(im);
  for (let i = 0; i < 0; i++) { const a = i / 9 * Math.PI * 2 + .3; const b = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 160, 6, 1, true), holo(i % 3 ? accent : 0xa78bfa, .14)); b.position.set(Math.cos(a) * 118, 80, Math.sin(a) * 118); g.add(b); }
  return g;
}
/** ауада қалқып тұрған код жолдары */
export function codeRain(accent, words) {
  const g = new THREE.Group(); const W = words?.length ? words : ['if', 'for', 'def', '0101', 'print()', 'while', 'AI', 'return'];
  const R = rng(W.join('').length + 5); g.userData.items = [];
  for (let i = 0; i < 26; i++) { const s = AC.textSprite(W[i % W.length], { size: 44, scale: 1.5 + R() * 1.2, bg: 'rgba(0,0,0,0)', stroke: 'rgba(0,0,0,0)', color: i % 4 ? '#4338ca' : '#c026d3', font: MONO }); s.material.opacity = .8; s.material.depthWrite = false;
    const a = R() * 6.283, r = 44 + R() * 50; s.position.set(Math.cos(a) * r, 8 + R() * 34, Math.sin(a) * r); s.userData = { v: 1 + R() * 2.5, top: 44 }; g.add(s); g.userData.items.push(s); }
  g.userData.update = (dt) => { for (const s of g.userData.items) { s.position.y -= s.userData.v * dt; if (s.position.y < 3) s.position.y = s.userData.top; } };
  return g;
}

// ---------- код-ағаш (есеп станциясы) ----------
export function codeTree(num, subject, accent = 0x19e3d0) {
  const g = new THREE.Group(); const R = rng(num * 101 + 9); const dark = std(0x6d5cff, { metalness: .2, roughness: .3 });
  const base = mk(new THREE.CylinderGeometry(2.4, 2.8, .5, 6), dark); base.position.y = .25; g.add(base);
  const ring = mk(new THREE.TorusGeometry(2.25, .07, 8, 6), glow(accent, 2), false); ring.rotation.x = Math.PI / 2; ring.position.y = .53; g.add(ring);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; const pin = mk(new THREE.BoxGeometry(.3, .16, 1), std(0xd9b24a, { metalness: 1, roughness: .25 })); pin.position.set(Math.cos(a) * 2.75, .1, Math.sin(a) * 2.75); pin.rotation.y = -a + Math.PI / 2; g.add(pin); }
  const trunk = mk(new THREE.CylinderGeometry(.3, .5, 3.2, 6), dark); trunk.position.y = 2.1; g.add(trunk);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const s = mk(new THREE.BoxGeometry(.06, 3.1, .06), glow(accent, 2.2), false); s.position.set(Math.cos(a) * .42, 2.1, Math.sin(a) * .42); s.rotation.z = -Math.cos(a) * .06; s.rotation.x = Math.sin(a) * .06; g.add(s); }
  const leafMat = glow(accent, 1.1); const brMat = std(0x8a5a3c, { metalness: 0, roughness: .6 }); const nodeMat = glow(0xffd257, 1.8);
  const leaves = [], fruits = []; const leafGeo = new THREE.BoxGeometry(.4, .4, .4), fruitGeo = new THREE.SphereGeometry(.26, 14, 10); const fruitMat = glow(0xffc83d, 2.4);
  const grow = (parent, len, rad, depth) => {
    const b = mk(new THREE.CylinderGeometry(rad * .7, rad, len, 5), brMat); b.position.y = len / 2; parent.add(b);
    const tip = new THREE.Group(); tip.position.y = len; parent.add(tip); const nd = mk(new THREE.SphereGeometry(rad * 1.5, 10, 8), nodeMat, false); tip.add(nd);
    if (depth === 0) { const lf = mk(leafGeo, leafMat, false); lf.position.y = .34; lf.rotation.set(R() * 3, R() * 3, R() * 3); lf.userData.ph = R() * 6; tip.add(lf); leaves.push(lf); if (R() < .55) { const fr = mk(fruitGeo, fruitMat, false); fr.position.set((R() - .5) * .5, -.4, (R() - .5) * .5); fr.scale.setScalar(.001); tip.add(fr); fruits.push(fr); } return; }
    for (const s of [-1, 1]) { const j = new THREE.Group(); j.rotation.y = R() * 6.283; const k = new THREE.Group(); k.rotation.z = s * (.5 + R() * .25); j.add(k); tip.add(j); grow(k, len * .72, rad * .7, depth - 1); }
  };
  const crown = new THREE.Group(); crown.position.y = 3.6; g.add(crown); grow(crown, 1.25, .16, 4);
  const halo = mk(new THREE.TorusGeometry(2.9, .035, 6, 64), glow(0x6dff8a, 2), false); halo.rotation.x = Math.PI / 2; halo.position.y = 6.2; halo.name = 'spinc'; halo.visible = false; g.add(halo);
  const sp = label([`def есеп_${num}():`, `  # ${subject}`], { size: 38, scale: 1.05, stroke: hex(accent) }); sp.position.y = 9.4; g.add(sp);
  const c0 = new THREE.Color(accent), c1 = new THREE.Color(0x4dff7a);
  const setOpen = (k) => { leafMat.emissive.copy(c0).lerp(c1, k); leafMat.emissiveIntensity = 1.1 + k * 1.5; for (const f of fruits) f.scale.setScalar(Math.max(.001, k)); halo.visible = k > .05; halo.scale.setScalar(.4 + k * .6); };
  g.userData.leaves = leaves; setOpen(0);
  return { g, setOpen, h: 9.4, own: true };
}
export function animateTree(g, t) { for (const l of g.userData.leaves || []) { l.rotation.y = t * .6 + l.userData.ph; l.position.y = .34 + Math.sin(t * 1.4 + l.userData.ph) * .05; } }

// ---------- ЭКСПО шары — портал ----------
export function nurSphere(col, s = 1) {
  const g = new THREE.Group(); const C = new THREE.Color(col);
  const base = mk(new THREE.CylinderGeometry(1.3, 1.7, .5, 32), std(0x6d5cff, { metalness: .2, roughness: .25 })); base.position.y = .25; g.add(base);
  const br = mk(new THREE.TorusGeometry(1.45, .07, 8, 64), std(0xd9b24a, { metalness: 1, roughness: .2 })); br.rotation.x = Math.PI / 2; br.position.y = .52; g.add(br);
  const core = new THREE.Mesh(new THREE.SphereGeometry(1.45, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { t: { value: 0 }, c: { value: C } },
    vertexShader: 'varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float t; uniform vec3 c; varying vec3 vP; varying vec3 vN; void main(){ float a = atan(vP.z, vP.x); float band = sin(vP.y*9. + a*3. - t*2.2)*.5+.5; float net = smoothstep(.92,1.,sin(a*14. + t*.6)*.5+.5) + smoothstep(.92,1.,sin(vP.y*16.)*.5+.5); float fr = pow(1.-abs(vN.z), 2.); vec3 col = mix(c*.9, vec3(1.,.92,.7)*1.5, band*.45) + net*c*1.3 + fr*c*1.6; gl_FragColor = vec4(col, .5 + band*.2 + fr*.3); }' }));
  core.position.y = 2.25; g.add(core); g.userData.disk = core;
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.62, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0xbfefff, metalness: .2, roughness: .03, transparent: true, opacity: .16, clearcoat: 1, envMapIntensity: 2 })); shell.position.y = 2.25; g.add(shell);
  const lat = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.64, 2)), new THREE.LineBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: .55, toneMapped: false })); lat.position.y = 2.25; lat.name = 'lattice'; g.add(lat);
  const eq = mk(new THREE.TorusGeometry(1.9, .04, 8, 80), glow(col, 2.2), false); eq.rotation.x = Math.PI / 2; eq.position.y = 2.25; g.add(eq);
  g.userData.spin = (t) => { lat.rotation.y = t * .25; eq.rotation.z = t * .7; eq.rotation.x = Math.PI / 2 + Math.sin(t * .8) * .25; core.material.uniforms.t.value = t; };
  g.scale.setScalar(s); return g;
}

// ---------- голо-терминал (аудиогид / симулятор / зертхана станциясы) ----------
export function terminal(title, sub, color, icon = '>_') {
  const g = new THREE.Group(); const C = hex(color); const dark = std(0x6d5cff, { metalness: .2, roughness: .3 });
  const base = mk(new THREE.CylinderGeometry(1.1, 1.4, .4, 6), dark); base.position.y = .2; g.add(base);
  const col = mk(new THREE.BoxGeometry(.5, 1.5, .4), dark); col.position.y = 1.1; g.add(col);
  const t = ctex(512, 320, (c, w, h) => { c.fillStyle = '#04121a'; c.fillRect(0, 0, w, h); c.strokeStyle = C; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = C; c.font = `800 120px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(icon, w / 2, 128); c.font = `700 30px ${MONO}`; c.fillStyle = '#eafffb'; c.fillText('>>> ' + title.toLowerCase().replace(/\s+/g, '_').slice(0, 20) + '()', w / 2, 250); });
  const scr = mk(new THREE.BoxGeometry(2.4, 1.5, .1), [dark, dark, dark, dark, new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), dark], false); scr.position.set(0, 2.5, 0); scr.rotation.x = -.18; g.add(scr);
  const ringA = mk(new THREE.TorusGeometry(1.25, .04, 6, 6), glow(color, 2), false); ringA.rotation.x = Math.PI / 2; ringA.position.y = .43; g.add(ringA);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 3.6, 6, 1, true), holo(color, .09)); beam.position.y = 2.2; g.add(beam);
  const gem = mk(new THREE.OctahedronGeometry(.32, 0), glow(color, 2.4), false); gem.position.y = 4; g.add(gem);
  const sp = label([title, sub], { stroke: C }); sp.position.y = 5.2; g.add(sp);
  g.userData.update = (tt) => { gem.rotation.y = tt * 1.4; gem.position.y = 4 + Math.sin(tt * 2) * .12; ringA.rotation.z = tt * .5; };
  return g;
}

// ---------- 3D ойын-есеп: жауап шарлары ----------
export function answerOrb(text, col = 0x19e3d0) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color: col, metalness: .1, roughness: .05, transparent: true, opacity: .85, clearcoat: 1, emissive: col, emissiveIntensity: .25 });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1.15, 32, 24), mat); g.add(s);
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.17, 1)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .35, toneMapped: false })); g.add(wire);
  const ring = mk(new THREE.TorusGeometry(1.45, .035, 6, 48), glow(col, 2.2), false); ring.rotation.x = Math.PI / 2; g.add(ring);
  const sp = AC.textSprite(text, { size: 64, scale: 1.02, bg: 'rgba(30,27,84,.94)', color: '#ffffff', stroke: hex(col), font: MONO, depthTest: false }); sp.renderOrder = 5; g.add(sp);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1, 5), holo(col, .5)); g.add(stem);
  g.userData = { mat, wire, ring, stem, state: 'idle', k: 0 };
  return g;
}
export function burst(col = 0x4dff7a, n = 90) {
  const geo = new THREE.BufferGeometry(); const p = new Float32Array(n * 3), v = []; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), s = 3 + Math.random() * 7; v.push(new THREE.Vector3(Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s + 3, Math.sin(b) * Math.sin(a) * s)); }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size: .32, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  pts.userData = { life: 0, update: (dt) => { pts.userData.life += dt; for (let i = 0; i < n; i++) { v[i].y -= 9 * dt; p[i * 3] += v[i].x * dt; p[i * 3 + 1] += v[i].y * dt; p[i * 3 + 2] += v[i].z * dt; } geo.attributes.position.needsUpdate = true; pts.material.opacity = Math.max(0, 1 - pts.userData.life / 1.6); return pts.userData.life < 1.6; } };
  return pts;
}

// ---------- VR шеберханасы: қолмен ұстайтын чиптер, аналық тақта, үлкен түйме ----------
export const PARTS = [['cpu', 'CPU', 'процессор', 0x19e3d0], ['ram', 'RAM', 'жедел жады', 0x4dff7a], ['ssd', 'SSD', 'тұрақты жады', 0xffc83d]];
function partTex(txt, col) { const C = hex(col); return ctex(256, 256, (c, w, h) => { c.fillStyle = '#081620'; c.fillRect(0, 0, w, h); c.strokeStyle = C; c.lineWidth = 4; for (let i = 0; i < 11; i++) { const p = 28 + i * 20; c.beginPath(); c.moveTo(p, 0); c.lineTo(p, 30); c.moveTo(p, h); c.lineTo(p, h - 30); c.moveTo(0, p); c.lineTo(30, p); c.moveTo(w, p); c.lineTo(w - 30, p); c.stroke(); } c.fillStyle = '#0e2632'; c.fillRect(36, 36, w - 72, h - 72); c.strokeRect(36, 36, w - 72, h - 72); c.fillStyle = C; c.font = `800 74px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2); }); }
export function part(kind) {
  const P = PARTS.find(p => p[0] === kind); const t = partTex(P[1], P[3]); const top = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.1, metalness: .4, roughness: .3 }); const side = std(0x16303c);
  const g = new THREE.Group(); const m = mk(new THREE.BoxGeometry(1.1, .22, 1.1), [side, side, top, side, side, side]); g.add(m); g.userData.kind = kind; return g;
}
export function partStand(kind) {
  const P = PARTS.find(p => p[0] === kind); const g = new THREE.Group();
  const ped = mk(new THREE.CylinderGeometry(.7, .9, 1.9, 6), std(0x6d5cff, { metalness: .2, roughness: .3 })); ped.position.y = .95; g.add(ped);
  const r = mk(new THREE.TorusGeometry(.72, .04, 6, 6), glow(P[3], 2), false); r.rotation.x = Math.PI / 2; r.position.y = 1.92; g.add(r);
  const sp = label([P[1], P[2]], { size: 34, scale: .8, stroke: hex(P[3]) }); sp.position.y = 4.2; g.add(sp);
  return g;
}
export function motherboard() {
  const g = new THREE.Group(); const dark = std(0x6d5cff, { metalness: .2, roughness: .3 });
  for (const [x, z] of [[-2.1, -1.1], [2.1, -1.1], [-2.1, 1.1], [2.1, 1.1]]) { const l = mk(new THREE.CylinderGeometry(.1, .1, 1.9, 8), dark); l.position.set(x, .95, z); g.add(l); }
  const t = ctex(1024, 512, (c, w, h) => { c.fillStyle = '#063a2a'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,255,190,.5)'; c.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = Math.random() * w, y = Math.random() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Math.random() - .5) * 240, y); c.lineTo(x + (Math.random() - .5) * 240, y + (Math.random() - .5) * 160); c.stroke(); }
    PARTS.forEach((p, i) => { const x = 110 + i * 300, y = 130; c.fillStyle = '#04241b'; c.fillRect(x, y, 220, 220); c.strokeStyle = hex(p[3]); c.lineWidth = 8; c.setLineDash([18, 10]); c.strokeRect(x, y, 220, 220); c.setLineDash([]); c.fillStyle = hex(p[3]); c.font = `800 44px ${MONO}`; c.textAlign = 'center'; c.fillText(p[1] + ' ұясы', x + 110, y + 280); }); c.fillStyle = '#eafffb'; c.font = `800 46px ${MONO}`; c.textAlign = 'center'; c.fillText('АНАЛЫҚ ТАҚТА · бөлшектерді орнына қой', w / 2, 70); });
  const top = mk(new THREE.BoxGeometry(5, .16, 2.5), [dark, dark, new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .22, roughness: .7, envMapIntensity: .2 }), dark, dark, dark]); top.position.y = 1.98; g.add(top);
  g.userData.slots = PARTS.map((p, i) => ({ kind: p[0], pos: new THREE.Vector3(-1.465 + i * 1.465, 2.18, .05), filled: false }));
  const sp = label(['VR шеберхана', 'компьютерді қолмен жина'], { stroke: '#4dff7a' }); sp.position.y = 5.4; g.add(sp);
  return g;
}
export function bigButton(text = 'ҚОСУ') {
  const g = new THREE.Group(); const dark = std(0x6d5cff, { metalness: .2, roughness: .3 });
  const ped = mk(new THREE.CylinderGeometry(.8, 1.1, 2, 8), dark); ped.position.y = 1; g.add(ped);
  const top = mk(new THREE.CylinderGeometry(.95, .95, .14, 32), std(0xd9b24a, { metalness: 1, roughness: .25 })); top.position.y = 2.07; g.add(top);
  const cap = mk(new THREE.CylinderGeometry(.6, .66, .36, 32), new THREE.MeshStandardMaterial({ color: 0x400808, emissive: 0xff3b4a, emissiveIntensity: 1.5, roughness: .3, toneMapped: false }), false); cap.position.y = 2.3; g.add(cap);
  const sp = label([text, 'қолмен бас'], { stroke: '#ff5a6a' }); sp.position.y = 4.6; g.add(sp);
  g.userData = { cap, k: 0, on: false, press() { g.userData.k = 1; g.userData.on = !g.userData.on; cap.material.emissive.set(g.userData.on ? 0x4dff7a : 0xff3b4a); cap.material.color.set(g.userData.on ? 0x083a14 : 0x400808); }, update(dt) { g.userData.k = Math.max(0, g.userData.k - dt * 2.5); cap.position.y = 2.3 - Math.sin(g.userData.k * Math.PI) * .2; } };
  return g;
}

/** бағыттаушы: жердегі көрсеткілер + мақсат үстіндегі сақина мен сәуле */
export function guideMarks() {
  const g = new THREE.Group(); const sh = new THREE.Shape(); [[0, .9], [.8, 0], [.8, -.4], [0, .5], [-.8, -.4], [-.8, 0]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath();
  const geo = new THREE.ShapeGeometry(sh); geo.rotateX(Math.PI / 2); const chev = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x4f46e5, transparent: true, opacity: .95, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); m.scale.setScalar(1.5); g.add(m); chev.push(m); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, .14, 8, 64), glow(0x7c3aed, 1.1)); ring.rotation.x = Math.PI / 2; g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.18, .5, 16, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide })); g.add(beam);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.7, 1.4, 4), glow(0xff3d8b, 1.1)); tip.rotation.x = Math.PI; g.add(tip);
  g.userData = { chev, ring, beam, tip }; return g;
}

/** мультфильм табиғаты: дөңес төбелер, «кәмпит» ағаштар, үлпілдек бұлттар, кемпірқосақ */
export function scenery(seed = 1) {
  const g = new THREE.Group(); const R = rng(seed * 53 + 3); const toon = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, metalness: 0, envMapIntensity: .3 });
  const HILL = ['#57c765', '#45bfa6', '#7bcf52', '#3fb7c9', '#9bd96a'];
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + R() * .2, r = 104 + R() * 22, s = 24 + R() * 22; const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), toon(HILL[i % HILL.length])); h.scale.set(s, s * (.32 + R() * .2), s); h.position.set(Math.cos(a) * r, -1.5, Math.sin(a) * r); h.receiveShadow = true; g.add(h); }
  const CROWN = ['#ff7ab8', '#ffb347', '#57c765', '#38bdf8', '#a78bfa', '#ffd84d']; const trunkM = toon('#8a5a3c'); const trunkG = new THREE.CylinderGeometry(.22, .3, 1.6, 8), crownG = new THREE.SphereGeometry(1, 16, 12);
  for (let i = 0; i < 46; i++) { const a = R() * 6.283, r = 52 + R() * 46, k = 1.4 + R() * 1.8; const t = new THREE.Group(); const tr = new THREE.Mesh(trunkG, trunkM); tr.position.y = .8; tr.castShadow = true; t.add(tr);
    const cm = toon(CROWN[Math.floor(R() * CROWN.length)]); const c1 = new THREE.Mesh(crownG, cm); c1.position.y = 2.3; c1.castShadow = true; t.add(c1); if (R() < .6) { const c2 = new THREE.Mesh(crownG, cm); c2.scale.setScalar(.65); c2.position.set(.7, 3, .2); t.add(c2); }
    t.scale.setScalar(k); t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.add(t); }
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), shade = new THREE.MeshBasicMaterial({ color: 0xd6ecff, fog: false }); const puff = new THREE.SphereGeometry(1, 16, 12); const clouds = new THREE.Group(); g.add(clouds);
  for (let i = 0; i < 14; i++) { const c = new THREE.Group(); const n = 4 + Math.floor(R() * 3); for (let k = 0; k < n; k++) { const s = 4 + R() * 4; const b = new THREE.Mesh(puff, shade); b.scale.set(s * 1.05, s * .7, s); b.position.set((k - n / 2) * 5, -1.2, R() * 2); c.add(b); const p = new THREE.Mesh(puff, white); p.scale.set(s, s * .8, s); p.position.set((k - n / 2) * 5, R() * 1.5, R() * 2); c.add(p); }
    const a = i / 14 * Math.PI * 2 + R(), r = 70 + R() * 90; c.position.set(Math.cos(a) * r, 42 + R() * 30, Math.sin(a) * r); c.rotation.y = -a + Math.PI / 2; c.scale.setScalar(.8 + R() * .9); clouds.add(c); }
  const RB = ['#ff5a6a', '#ffb347', '#ffe45c', '#57c765', '#38bdf8', '#7c5cff']; RB.forEach((c, i) => { const arc = new THREE.Mesh(new THREE.TorusGeometry(70 - i * 2.2, 1.1, 8, 64, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .75, fog: false })); arc.position.set(0, -2, -150); g.add(arc); });
  g.userData.update = (dt) => { clouds.rotation.y += dt * .01; };
  return g;
}
