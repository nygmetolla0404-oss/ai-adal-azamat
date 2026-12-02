// AI & ADAL AZAMAT — информатика нысандарының 3D модельдері: суперкомпьютер, майнинг фермасы, телемұнара,
// ғарыш айлағы мен спутник, ЖИ ядросы, компьютер музейі, мектеп, киберқамал, эко-станция, робот шеберханасы, VR қолдары.
import * as THREE from 'three';
import * as MD from './models.js';
import * as MD2 from './models2.js';
import * as MD3 from './models3.js';
import * as AC from './actors.js';
import * as V from './vehicles.js';

const st = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, metalness: .05, ...o });
const ph = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .25, clearcoat: 1, clearcoatRoughness: .15, ...o });
const metal = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .2, metalness: 1, clearcoat: .6, ...o });
export const glow = (c, i = 2.2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i, toneMapped: false });
const holo = (c, o = .35) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
function mk(geo, m, cast = true) { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; return o; }
function ctex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = mk(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
const cyl = (r0, r1, h, m, x = 0, y = 0, z = 0, seg = 24) => { const o = mk(new THREE.CylinderGeometry(r0, r1, h, seg), m); o.position.set(x, y, z); return o; };
const sign = (lines, y, scale = 1.5, stroke = '#14a3a6') => { const s = AC.textSprite(lines, { size: 46, scale, stroke }); s.position.y = y; return s; };

// ---------- сервер тірегі: жыпылықтаған шамдары бар ----------
let _rack = null;
function rackMat(col = '#3fe08a') {
  const t = ctex(128, 256, (c, w, h) => { c.fillStyle = '#0b1020'; c.fillRect(0, 0, w, h); for (let y = 8; y < h - 8; y += 14) { c.fillStyle = '#18223d'; c.fillRect(8, y, w - 16, 10); for (let x = 14; x < w - 20; x += 9) { const r = Math.random(); c.fillStyle = r < .5 ? col : r < .7 ? '#5fe3ff' : r < .78 ? '#ffc83d' : '#0b1020'; c.fillRect(x, y + 3, 4, 4); } } });
  return new THREE.MeshStandardMaterial({ color: 0x222a44, map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.6, roughness: .35, metalness: .6 });
}
export function serverRack(h = 4, col) {
  const g = new THREE.Group(); const body = metal(0x0f1630, { roughness: .35 }); const front = col ? rackMat(col) : (_rack ||= rackMat());
  const b = mk(new THREE.BoxGeometry(1.4, h, 1.6), [body, body, body, body, front, front]); b.position.y = h / 2 + .1; g.add(b);
  g.add(box(1.5, .1, 1.7, glow(0x5fe3ff, 1.4), 0, h + .15, 0)); return g;
}
function orbitRings(r, col = 0x5fe3ff, n = 3) { const g = new THREE.Group(); g.name = 'spin'; for (let i = 0; i < n; i++) { const o = mk(new THREE.TorusGeometry(r, r * .025, 8, 80), glow(col, 1.8), false); o.rotation.set(i * 1.05, i * .7, 0); g.add(o); } return g; }
function chipTex(txt, col = '#76b900') { return ctex(256, 256, (c, w, h) => { c.fillStyle = '#0a0f1c'; c.fillRect(0, 0, w, h); c.strokeStyle = col; c.lineWidth = 3; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(20 + i * 20, 0); c.lineTo(20 + i * 20, 40); c.moveTo(20 + i * 20, h); c.lineTo(20 + i * 20, h - 40); c.moveTo(0, 20 + i * 20); c.lineTo(40, 20 + i * 20); c.moveTo(w, 20 + i * 20); c.lineTo(w - 40, 20 + i * 20); c.stroke(); } c.fillStyle = '#111a30'; c.fillRect(44, 44, w - 88, h - 88); c.strokeRect(44, 44, w - 88, h - 88); c.fillStyle = col; c.font = '900 54px Montserrat, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2); }); }
export function gpuChip(txt = 'GPU', col = '#76b900') { const t = chipTex(txt, col); const m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.2, metalness: .5, roughness: .3 }); const side = metal(0x1a2238); return mk(new THREE.BoxGeometry(3, .35, 3), [side, side, m, m, side, side]); }

/** Суперкомпьютер залы (Астана) */
export function supercomputer() {
  const g = new THREE.Group();
  g.add(cyl(13, 13.6, .5, ph(0x101a38, { metalness: .5 }), 0, .25, 0, 64));
  const ringT = mk(new THREE.TorusGeometry(13.2, .12, 8, 120), glow(0x76b900, 2), false); ringT.rotation.x = Math.PI / 2; ringT.position.y = .55; g.add(ringT);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const a = (i - 3) * .36 + (r ? Math.PI : 0); const k = serverRack(5 + (i % 2) * .6, i % 3 ? '#3fe08a' : '#76b900'); k.position.set(Math.sin(a) * 9.5, .5, Math.cos(a) * 9.5 * (r ? 1 : 1)); k.rotation.y = a + Math.PI; g.add(k); }
  const core = new THREE.Group(); core.position.y = 6.5; const chip = gpuChip('GPU'); chip.rotation.x = .5; chip.name = 'spin'; core.add(chip); core.add(orbitRings(3.4, 0x76b900)); g.add(core);
  g.add(cyl(1.2, 1.6, 2.4, MD.MAT.marble(), 0, 1.7, 0)); g.add(cyl(.9, .9, 3.4, holo(0x76b900, .18), 0, 4.6, 0, 32));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const arc = mk(new THREE.TorusGeometry(13, .14, 6, 40, Math.PI / 2), MD.MAT.white()); arc.rotation.y = a; arc.scale.y = .8; arc.position.y = .5; g.add(arc); }
  for (const x of [-6, 6]) { const p = cyl(.25, .25, 12, glow(0x5fe3ff, 1.2), x, 1.2, -4, 12); p.rotation.z = Math.PI / 2; p.name = 'blink'; g.add(p); }
  g.add(sign(['СУПЕРКОМПЬЮТЕР', 'alem.cloud · Астана · 2025'], 12.5, 1.7, '#76b900'));
  return g;
}

/** Майнинг фермасы + электр станциясы (Екібастұз) */
export function miningFarm() {
  const g = new THREE.Group(); g.add(box(30, .3, 22, st(0x4a4f5a, { roughness: .9 }), 0, .15, 0));
  for (let i = 0; i < 6; i++) { const c = new THREE.Group(); const x = (i % 3 - 1) * 8.5, z = i < 3 ? 4 : -2.5;
    const side = rackMat('#ffc83d'); const m = [metal(0x24304f), metal(0x24304f), ph(0xe8edf5), st(0x333), side, side]; c.add(box(7, 2.8, 2.6, m, 0, 1.7, 0));
    for (let k = 0; k < 3; k++) { const f = new THREE.Group(); f.position.set(-2.2 + k * 2.2, 3.2, 0); f.add(cyl(.8, .8, .2, metal(0x8a93a8), 0, 0, 0, 20)); const bl = new THREE.Group(); bl.name = 'fan'; for (let b = 0; b < 4; b++) { const blade = box(.7, .04, .22, st(0x111), .35, .13, 0); const h = new THREE.Group(); h.rotation.y = b * Math.PI / 2; h.add(blade); bl.add(h); } f.add(bl); c.add(f); }
    c.position.set(x, .3, z); g.add(c); }
  for (const [x, h] of [[-9, 15], [-5.5, 13]]) { const ch = cyl(.7, 1.1, h, st(0xd8d8d8), x, h / 2, -9, 16); g.add(ch); g.add(cyl(.72, .72, 1.2, st(0xd8302b), x, h - 2, -9, 16)); const sm = mk(new THREE.SphereGeometry(1.4, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .55, roughness: 1 }), false); sm.position.set(x + .8, h + 1.6, -9); sm.name = 'smoke'; g.add(sm); }
  const ct = mk(new THREE.LatheGeometry([[2.6, 0], [2, 2.5], [1.7, 4.5], [1.9, 6.4]].map(([x, y]) => new THREE.Vector2(x, y)), 32), st(0xcfd3da, { side: THREE.DoubleSide })); ct.position.set(4, .3, -9); g.add(ct);
  g.add(box(6, 4, 4, st(0xb9c2d0), 10.5, 2.3, -8.5));
  const wire = new THREE.LineBasicMaterial({ color: 0x222222 });
  for (let i = 0; i < 4; i++) { const x = -12 + i * 8; const p = new THREE.Group(); p.position.set(x, .3, 9); p.add(cyl(.12, .2, 7, metal(0x9aa3b5), 0, 3.5, 0, 8)); p.add(box(3, .15, .15, metal(0x9aa3b5), 0, 6.4, 0)); p.add(box(2, .12, .12, metal(0x9aa3b5), 0, 5.4, 0)); g.add(p);
    if (i < 3) for (const dx of [-1.4, 1.4]) { const pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new THREE.Vector3(x + dx + t * 8, 6.7 - Math.sin(t * Math.PI) * .9, 9)); } g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire)); } }
  const coin = cyl(1.6, 1.6, .25, metal(0xffc83d, { emissive: 0x7a4a00, emissiveIntensity: .6 }), 0, 8.5, 2, 48); coin.rotation.x = Math.PI / 2; const cg = new THREE.Group(); cg.name = 'spin'; cg.add(coin); const bt = AC.textSprite('₿', { size: 90, scale: 1.1, bg: 'rgba(0,0,0,0)', stroke: 'rgba(0,0,0,0)', color: '#5a3500' }); bt.position.set(0, 8.5, 2.2); cg.add(bt); g.add(cg);
  g.add(sign(['МАЙНИНГ ФЕРМАСЫ', 'Екібастұз · энергия → есептеу'], 12, 1.6, '#c8963e'));
  return g;
}

export function satDish(s = 1) {
  const g = new THREE.Group(); g.add(cyl(.5, .7, 1.6, MD.MAT.white(), 0, .8, 0, 12));
  const head = new THREE.Group(); head.position.y = 2; head.rotation.x = -.7; const d = mk(new THREE.LatheGeometry([[0, 0], [.8, .1], [1.5, .38], [2.1, .85]].map(([x, y]) => new THREE.Vector2(x, y)), 40), ph(0xf2f5fa, { side: THREE.DoubleSide })); head.add(d);
  head.add(cyl(.04, .04, 1.9, metal(0x9aa3b5), 0, .95, 0, 6)); const f = mk(new THREE.SphereGeometry(.16, 12, 8), glow(0xff5a5a, 2)); f.position.y = 1.9; f.name = 'blink'; head.add(f);
  const beam = mk(new THREE.CylinderGeometry(1.6, .1, 9, 20, 1, true), holo(0x5fe3ff, .12), false); beam.position.y = 6.4; head.add(beam); g.add(head); g.scale.setScalar(s); return g;
}
export function satellite(s = 1) {
  const g = new THREE.Group(); const foilT = ctex(64, 64, (c) => { for (let i = 0; i < 64; i += 8) for (let j = 0; j < 64; j += 8) { c.fillStyle = `hsl(${42 + Math.random() * 8},90%,${48 + Math.random() * 22}%)`; c.fillRect(i, j, 8, 8); } });
  g.add(box(1, 1.2, 1, new THREE.MeshPhysicalMaterial({ map: foilT, metalness: 1, roughness: .3, emissive: 0x5a3a00, emissiveIntensity: .4 })));
  const pt = ctex(128, 64, (c, w, h) => { c.fillStyle = '#0b2a7a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7fb6ff'; for (let x = 0; x < w; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } });
  for (const sx of [-1, 1]) { g.add(box(2.6, .05, 1, new THREE.MeshPhysicalMaterial({ map: pt, metalness: .6, roughness: .2, emissive: 0x0a2a8a, emissiveIntensity: .6 }), sx * 1.9, 0, 0)); }
  const d = mk(new THREE.LatheGeometry([[0, 0], [.3, .05], [.55, .2]].map(([x, y]) => new THREE.Vector2(x, y)), 24), ph(0xffffff, { side: THREE.DoubleSide })); d.rotation.x = Math.PI; d.position.y = -.65; g.add(d);
  const l = mk(new THREE.SphereGeometry(.09, 8, 6), glow(0xff3030, 3)); l.position.y = .7; l.name = 'blink'; g.add(l); g.scale.setScalar(s); return g;
}
export function cellTower(h = 6) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xe8edf5, wireframe: true });
  for (let i = 0; i < 4; i++) { const r0 = .5 - i * .1, r1 = .5 - (i + 1) * .1; const s = mk(new THREE.CylinderGeometry(r1, r0, h / 4, 4, 2, true), m); s.position.y = (i + .5) * h / 4; g.add(s); }
  for (let i = 0; i < 3; i++) { const p = box(.12, .7, .28, st(0xffffff), 0, h * .86, .22); const hd = new THREE.Group(); hd.rotation.y = i * 2.094; hd.add(p); g.add(hd); }
  const l = mk(new THREE.SphereGeometry(.14, 8, 6), glow(0xff3030, 3)); l.position.y = h + .15; l.name = 'blink'; g.add(l); return g;
}
function waves(y, col = 0x5fe3ff, n = 3) { const g = new THREE.Group(); g.position.y = y; g.name = 'waves'; for (let i = 0; i < n; i++) { const r = mk(new THREE.TorusGeometry(1, .03, 6, 64), holo(col, .8), false); r.rotation.x = Math.PI / 2; r.userData.ph = i / n; g.add(r); } return g; }

/** Көктөбе телемұнарасы (Алматы, 1983, 371,5 м) */
export function tvTower() {
  const g = new THREE.Group();
  const hill = mk(new THREE.SphereGeometry(11, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), st(0x3f7f3a, { roughness: .95 })); hill.scale.y = .22; g.add(hill);
  const y0 = 2.2, H = 26; const body = mk(new THREE.LatheGeometry([[1.5, 0], [1.05, 4], [.85, 9], [.7, 15], [.55, 17.5]].map(([x, y]) => new THREE.Vector2(x, y)), 24), metal(0xcfd6e2, { roughness: .35 })); body.position.y = y0; g.add(body);
  for (const [y, r, hh] of [[11, 1.9, 1.5], [13.2, 1.55, 1.1]]) { g.add(cyl(r, r * .8, hh, ph(0xdfe6f2), 0, y0 + y, 0, 28)); const w = cyl(r + .02, r + .02, hh * .35, glow(0xffe9a8, 1.2), 0, y0 + y, 0, 28); g.add(w); }
  for (let i = 0; i < 8; i++) { const s = cyl(.28 - i * .028, .31 - i * .028, 1.1, st(i % 2 ? 0xffffff : 0xd8302b), 0, y0 + 18 + i * 1.1, 0, 10); g.add(s); }
  const l = mk(new THREE.SphereGeometry(.22, 10, 8), glow(0xff3030, 3)); l.position.y = y0 + H + .9; l.name = 'blink'; g.add(l);
  g.add(waves(y0 + 21, 0x5fe3ff, 4));
  for (const [x, z] of [[-7, 4], [7, 5]]) { const t = cellTower(5); t.position.set(x, 1.4, z); g.add(t); }
  const d = satDish(.8); d.position.set(5, 1.9, -3); d.rotation.y = -1; g.add(d);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 5 + (i * 37 % 50) / 10; const p = MD.pine(1.2 + (i % 3) * .3); p.position.set(Math.cos(a) * r, 2.2 - r * .12, Math.sin(a) * r); g.add(p); }
  return g;
}

/** Байқоңыр: зымыран + байланыс антенналары + орбитадағы спутник */
export function spaceport() {
  const g = new THREE.Group(); const r = MD.rocket(); g.add(r);
  const bb = new THREE.Box3().setFromObject(r); const H = bb.max.y, R = Math.max(bb.max.x, 4);
  for (const [x, z, ry] of [[-R - 5, 3, .6], [R + 5, 2, -.6], [R + 3, -6, -1.2]]) { const d = satDish(1.3); d.position.set(x, 0, z); d.rotation.y = ry; g.add(d); }
  const orb = new THREE.Group(); orb.name = 'spin'; orb.position.y = H + 4; const s = satellite(1.1); s.position.x = R + 6; orb.add(s); const s2 = satellite(.8); s2.position.set(-R - 4, 2, 0); orb.add(s2);
  const ring = mk(new THREE.TorusGeometry(R + 6, .04, 6, 100), holo(0xffd36b, .7), false); ring.rotation.x = Math.PI / 2; orb.add(ring); g.add(orb); return g;
}

/** Жасанды интеллект ядросы: нейрондық желі голограммасы + Абай ескерткіші (тіл моделі) */
export function aiCore() {
  const g = new THREE.Group(); g.add(cyl(12, 12.6, .5, ph(0x14103a, { metalness: .5 }), 0, .25, 0, 64));
  const net = new THREE.Group(); net.position.y = 7; const L = [4, 6, 6, 3]; const nodes = []; const lm = new THREE.LineBasicMaterial({ color: 0xb38cff, transparent: true, opacity: .45, toneMapped: false });
  L.forEach((n, li) => { nodes.push([]); for (let i = 0; i < n; i++) { const p = new THREE.Vector3((li - 1.5) * 3.4, (i - (n - 1) / 2) * 1.5, 0); const s = mk(new THREE.SphereGeometry(.38, 20, 14), glow([0x5fe3ff, 0xb38cff, 0xb38cff, 0xffc83d][li], 2.2), false); s.position.copy(p); s.name = 'blink'; s.userData.ph = li + i * .7; net.add(s); nodes[li].push(p); } });
  const pts = []; for (let li = 0; li < L.length - 1; li++) for (const a of nodes[li]) for (const b of nodes[li + 1]) pts.push(a, b); net.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lm));
  g.add(net); const ring = orbitRings(8.2, 0xb38cff, 2); ring.position.y = 7; g.add(ring);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.add(cyl(.22, .26, 4.5, MD.MAT.marble(), Math.cos(a) * 11, 2.7, Math.sin(a) * 11, 12)); }
  const top = mk(new THREE.TorusGeometry(11, .28, 8, 80), MD2.GOLD()); top.rotation.x = Math.PI / 2; top.position.y = 5.1; g.add(top);
  const ab = MD.abaiMonument(); const b = new THREE.Box3().setFromObject(ab); ab.scale.setScalar(6.5 / (b.max.y - b.min.y)); ab.position.set(-7.5, .5, 6); ab.rotation.y = .6; g.add(ab);
  const bk = new THREE.Group(); bk.position.set(7.5, .5, 6); bk.add(cyl(.9, 1.1, 1.6, MD.MAT.marble(), 0, .8, 0)); for (const sx of [-1, 1]) { const p = box(1.3, .08, 1.7, ph(0xfffaf0), sx * .66, 1.75, 0); p.rotation.z = sx * .18; bk.add(p); } bk.add(sign(['45 қара сөз', 'токен → ықтималдық'], 3.6, .9, '#7c5cff')); g.add(bk);
  g.add(sign(['ТІЛ МОДЕЛІ · LLM', 'KazLLM · 2024'], 13.5, 1.7, '#7c5cff')); return g;
}

/** Компьютер тарихы музейі: абакустан ЖИ-ге дейін */
export function museum() {
  const g = new THREE.Group(); g.add(cyl(14, 14.6, .5, ph(0x1a2a52, { metalness: .4 }), 0, .25, 0, 64)); const mr = mk(new THREE.TorusGeometry(14.2, .14, 8, 120), MD2.GOLD(), false); mr.rotation.x = Math.PI / 2; mr.position.y = .55; g.add(mr);
  for (let i = 0; i < 13; i++) { const a = Math.PI + (i / 12) * Math.PI; const x = Math.cos(a) * 12.6, z = Math.sin(a) * 12.6 * .75 - 1; g.add(cyl(.4, .46, 7, MD.MAT.marble(), x, 4, z, 16)); g.add(box(1.1, .3, 1.1, MD2.GOLD(), x, 7.6, z)); }
  const arch = mk(new THREE.TorusGeometry(12.6, .45, 8, 60, Math.PI), MD.MAT.blueDome()); arch.rotation.x = -Math.PI / 2; arch.scale.y = .75; arch.position.set(0, 7.95, -1); g.add(arch);
  const ped = (x, z, year, name) => { const p = new THREE.Group(); p.position.set(x, .5, z); p.add(cyl(1, 1.15, 1.2, ph(0x16306e), 0, .6, 0, 8)); p.add(cyl(1.08, 1.08, .1, MD2.GOLD(), 0, 1.25, 0, 8)); const s = AC.textSprite([year, name], { size: 38, scale: .72, stroke: '#c8963e' }); s.position.y = 4.1; p.add(s); g.add(p); return p; };
  { const p = ped(-9, 2, '≈ б.з.д. 500', 'Абак'); const fr = new THREE.Group(); fr.position.y = 2.2; fr.add(box(1.7, .1, .2, MD.MAT.wood(), 0, .7, 0), box(1.7, .1, .2, MD.MAT.wood(), 0, -.7, 0), box(.1, 1.5, .2, MD.MAT.wood(), -.85, 0, 0), box(.1, 1.5, .2, MD.MAT.wood(), .85, 0, 0)); for (let i = 0; i < 5; i++) { fr.add(cyl(.02, .02, 1.6, metal(0x999), 0, -.5 + i * .25, 0, 6).rotateZ(Math.PI / 2)); for (let k = 0; k < 4; k++) { const bd = mk(new THREE.SphereGeometry(.1, 10, 8), ph([0xe5484d, 0xffc83d, 0x14a3a6][i % 3])); bd.scale.x = .7; bd.position.set(-.7 + k * .2 + (i % 2) * .5, -.5 + i * .25, 0); fr.add(bd); } } p.add(fr); }
  { const p = ped(-5.5, -4.5, '820 ж.', 'Әл-Хорезми · алгоритм'); const bk = box(1.3, .25, 1, ph(0x7a1e2c), 0, 1.5, 0); bk.rotation.y = .4; p.add(bk); p.add(box(1.2, .18, .9, ph(0xfffaf0), 0, 1.7, 0).rotateY(.4)); const sy = AC.textSprite('الخوارزمي', { size: 40, scale: .6, bg: 'rgba(255,250,240,.9)' }); sy.position.y = 2.6; p.add(sy); }
  { const p = ped(0, -7, '1642 · 1843', 'Паскаль · Ада Лавлейс'); p.add(box(1.5, .5, .8, MD2.BRONZE(), 0, 1.6, 0)); for (let i = 0; i < 5; i++) { const d = cyl(.12, .12, .06, MD2.GOLD(), -.56 + i * .28, 1.88, 0, 16); d.name = 'spin'; p.add(d); } }
  { const p = ped(5.5, -4.5, '1946 ж.', 'ENIAC · 27 тонна'); for (let i = 0; i < 3; i++) { const r = serverRack(2.2, '#ffb347'); r.scale.set(.42, .7, .42); r.position.set(-.65 + i * .65, 1.3, 0); p.add(r); } }
  { const p = ped(9, 2, '1971 · 1989', 'Микропроцессор · WWW'); p.add(box(1.2, .9, .12, ph(0x222a44), 0, 2.1, 0)); p.add(box(1.05, .75, .02, glow(0x5fe3ff, 1.3), 0, 2.1, .07)); p.add(box(.3, .35, .2, st(0xd8d8d8), 0, 1.5, 0)); p.add(box(1.2, .06, .5, st(0xe8e8e8), 0, 1.33, .5)); }
  { const p = ped(0, 4, '2022–2026', 'Жасанды интеллект'); const c = gpuChip('AI', '#b38cff'); c.scale.setScalar(.5); c.position.y = 2.3; c.rotation.x = .5; c.name = 'spin'; p.add(c); const r = orbitRings(1.3, 0xb38cff, 2); r.position.y = 2.3; p.add(r); }
  g.add(sign(['УАҚЫТ МУЗЕЙІ', 'абакустан жасанды интеллектке дейін'], 11.5, 1.7, '#c8963e')); return g;
}

/** №11 мектеп (Ақтау, Мұнайлы ауданы) + Каспий + талшықты-оптикалық кабель */
export function school() {
  const g = new THREE.Group(); g.add(box(30, .3, 20, st(0xc9bea6, { roughness: .9 }), 0, .15, 2));
  const wt = ctex(512, 256, (c, w, h) => { c.fillStyle = '#f2ead8'; c.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) { c.fillStyle = Math.random() < .3 ? '#ffe9a8' : '#7fb6e8'; c.fillRect(14 + i * 42, 22 + r * 80, 28, 46); c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(14 + i * 42, 22 + r * 80, 28, 46); } c.fillStyle = '#14a3a6'; c.fillRect(0, h - 10, w, 10); });
  const wm = st(0xffffff, { map: wt, roughness: .7 }); const pl = st(0xf2ead8);
  for (const [x, w] of [[0, 14], [-10.5, 7], [10.5, 7]]) g.add(mk(new THREE.BoxGeometry(w, 7.5, 6), [pl, pl, st(0x8a93a8), pl, wm, wm]).translateX(x).translateY(4.05).translateZ(x ? 1.2 : 0));
  g.add(box(5, 4.6, 1.6, ph(0x14a3a6), 0, 2.6, 3.6)); g.add(box(2.2, 2.8, .1, glow(0xffe9a8, .9), 0, 1.7, 4.42)); g.add(box(6, .4, 2.4, MD2.GOLD(), 0, 5.1, 3.6));
  const sg = AC.textSprite(['№11 ЖББМ', 'Мұнайлы ауданы · Ақтау'], { size: 42, scale: 1.1, stroke: '#14a3a6' }); sg.position.set(0, 9.6, 0); g.add(sg);
  const d = satDish(.7); d.position.set(-9.5, 7.8, 1); g.add(d); const t = cellTower(4); t.position.set(10, 7.8, 1); g.add(t);
  const pole = cyl(.07, .09, 9, metal(0xc9d3e0), -5, 4.8, 6.5, 8); g.add(pole); const flag = mk(new THREE.PlaneGeometry(3, 1.7, 12, 1), st(0x00afca, { side: THREE.DoubleSide })); flag.position.set(-3.45, 8.4, 6.5); flag.name = 'flag'; g.add(flag);
  const sea = mk(new THREE.CircleGeometry(9, 40, 0, Math.PI), MD.MAT.water(), false); sea.rotation.x = -Math.PI / 2; sea.position.set(0, .34, -8); sea.rotation.z = Math.PI; g.add(sea);
  const pts = [new THREE.Vector3(6, .5, 5), new THREE.Vector3(12, .5, 0), new THREE.Vector3(8, .45, -8), new THREE.Vector3(0, .42, -15)]; const cab = mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .14, 8), glow(0x5fe3ff, 1.6), false); cab.name = 'blink'; g.add(cab);
  for (let i = 0; i < 5; i++) { const p = MD.pine(1.6); p.position.set(-13 + i * 1.6, .3, 8.5); g.add(p); }
  return g;
}

/** Киберқамал (Ұлытау): хан ордасы + қорғаныс қалқаны */
export function cyberFort() {
  const g = new THREE.Group(); const o = MD2.orda(); g.add(o);
  const sh = mk(new THREE.SphereGeometry(13.5, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5fe3ff, wireframe: true, transparent: true, opacity: .22, toneMapped: false }), false); sh.name = 'spin'; g.add(sh);
  const sh2 = mk(new THREE.SphereGeometry(13.3, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), holo(0x2a7fff, .07), false); g.add(sh2);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .5; const k = new THREE.Group(); k.position.set(Math.cos(a) * 13.5, 0, Math.sin(a) * 13.5); k.rotation.y = -a + Math.PI / 2; k.add(box(2.4, 3, .5, ph(0x16306e, { metalness: .6 }), 0, 1.5, 0)); k.add(box(1.4, 1.4, .1, glow(i % 2 ? 0x3fe08a : 0x5fe3ff, 1.6), 0, 1.7, .3)); g.add(k); }
  const lock = new THREE.Group(); lock.position.y = 12.5; lock.name = 'spin'; lock.add(box(2.2, 1.8, .7, MD2.GOLD(), 0, 0, 0)); const arc = mk(new THREE.TorusGeometry(.7, .16, 10, 30, Math.PI), metal(0xd8dee8)); arc.position.y = .9; lock.add(arc); lock.add(cyl(.2, .2, .75, st(0x2a1700), 0, .1, 0, 16).rotateX(Math.PI / 2)); g.add(lock);
  return g;
}

/** Бурабай эко-станциясы: Оқжетпес + IoT сенсорлар */
export function ecoStation() {
  const g = new THREE.Group(); const o = MD.okzhetpes(); g.add(o); const bb = new THREE.Box3().setFromObject(o); const R = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * .5 + 2;
  for (let i = 0; i < 5; i++) { const a = .4 + i * 1.25; const s = new THREE.Group(); s.position.set(Math.cos(a) * R, 0, Math.sin(a) * R + 1); s.add(cyl(.07, .09, 3, metal(0xc9d3e0), 0, 1.5, 0, 8)); const pn = box(1.1, .05, .7, ph(0x0b2a7a, { metalness: .6 }), 0, 3.1, 0); pn.rotation.x = -.5; s.add(pn); s.add(box(.4, .5, .3, ph(0xffffff), 0, 2.2, 0)); const l = mk(new THREE.SphereGeometry(.09, 8, 6), glow(0x3fe08a, 3)); l.position.set(0, 2.5, .17); l.name = 'blink'; l.userData.ph = i; s.add(l); const w = waves(2.6, 0x3fe08a, 2); w.scale.setScalar(.5); s.add(w); g.add(s); }
  const dr = V.drone(); dr.position.set(R * .5, bb.max.y * .7, R * .6); dr.name = 'hover'; g.add(dr); return g;
}

/** Робототехника шеберханасы (Қарағанды) */
export function roboLab() {
  const g = new THREE.Group(); g.add(cyl(12, 12.6, .5, ph(0x1a2a4a, { metalness: .4 }), 0, .25, 0, 64));
  const grid = ctex(256, 256, (c, w, h) => { c.fillStyle = '#16264a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5fe3ff'; c.lineWidth = 2; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, h); c.moveTo(0, i * 32); c.lineTo(w, i * 32); c.stroke(); } });
  const fl = mk(new THREE.CircleGeometry(11.6, 64), new THREE.MeshStandardMaterial({ map: grid, emissive: 0x5fe3ff, emissiveMap: grid, emissiveIntensity: .35, roughness: .4 })); fl.rotation.x = -Math.PI / 2; fl.position.y = .52; g.add(fl);
  const arm = new THREE.Group(); arm.position.set(0, .5, -3); arm.add(cyl(1.3, 1.6, .8, metal(0x2a3350), 0, .4, 0)); const j1 = new THREE.Group(); j1.position.y = .8; j1.name = 'spin'; arm.add(j1);
  j1.add(cyl(.5, .6, 3.4, ph(0xff8a1f), 0, 1.7, 0, 16)); const j2 = new THREE.Group(); j2.position.y = 3.4; j2.name = 'beam'; j1.add(j2); j2.add(mk(new THREE.SphereGeometry(.62, 20, 14), metal(0x2a3350)));
  j2.add(cyl(.36, .42, 3.6, ph(0xff8a1f), 1.6, 0, 0, 16).rotateZ(-Math.PI / 2)); const hand = new THREE.Group(); hand.position.x = 3.5; j2.add(hand); hand.add(mk(new THREE.SphereGeometry(.42, 16, 12), metal(0x2a3350))); for (const s of [-1, 1]) hand.add(box(.9, .14, .14, metal(0xd8dee8), .5, 0, s * .28)); hand.add(mk(new THREE.SphereGeometry(.2, 10, 8), glow(0x5fe3ff, 2.4), false).translateX(.95));
  g.add(arm);
  for (const [x, z, c] of [[-7, 3, 0x2a7fff], [7, 3, 0xe5484d], [-4.5, 7, 0x3fbf6a], [4.5, 7, 0xffc83d]]) { const r = V.travelerRobot(c); r.scale.setScalar(1.5); r.position.set(x, .5, z); r.rotation.y = Math.atan2(-x, 12 - z); g.add(r); }
  const gear = (r, x, y, z, col) => { const gg = new THREE.Group(); gg.position.set(x, y, z); const w = new THREE.Group(); w.name = 'spinz'; w.add(cyl(r, r, .3, metal(col), 0, 0, 0, 24).rotateX(Math.PI / 2)); for (let i = 0; i < 10; i++) { const t = box(r * .3, r * .3, .3, metal(col), Math.cos(i * .628) * r, Math.sin(i * .628) * r, 0); t.rotation.z = i * .628; w.add(t); } gg.add(w); return gg; };
  g.add(gear(1.6, -3, 9.5, -6, 0xffc83d), gear(1.1, -.4, 9.9, -6, 0xc9d3e0), gear(1.4, 2.1, 9.3, -6, 0x5fe3ff));
  g.add(box(9, .3, .5, metal(0x2a3350), 0, 7.4, -6)); for (const x of [-4.3, 4.3]) g.add(cyl(.2, .25, 7, metal(0x2a3350), x, 3.9, -6, 10));
  g.add(sign(['РОБОТОТЕХНИКА ШЕБЕРХАНАСЫ', 'алгоритм · сенсор · қозғалыс'], 12.8, 1.6, '#e0752d')); return g;
}

/** Цифрлық зертхана күмбезі — sims.labHall орнына жазуы жаңартылған */
export function buildSite4(key) {
  switch (key) {
    case 'super': return supercomputer(); case 'mining': return miningFarm(); case 'tower': return tvTower(); case 'spaceport': return spaceport();
    case 'aicore': return aiCore(); case 'museum': return museum(); case 'school': return school(); case 'cyber': return cyberFort();
    case 'eco': return ecoStation(); case 'robolab': return roboLab(); default: return null;
  }
}
/** нысан анимациялары: blink, fan, waves, smoke, hover (engine әр кадрда шақырады) */
export function animateSite(root, t, dt) {
  root.traverse(o => {
    const n = o.name; if (!n) return;
    if (n === 'blink') { const m = o.material; if (m?.emissive) m.emissiveIntensity = 1.2 + Math.sin(t * 4 + (o.userData.ph || 0) * 2) * 1.1; }
    else if (n === 'fan') o.rotation.y += dt * 14;
    else if (n === 'waves') for (const r of o.children) { const k = (t * .35 + r.userData.ph) % 1; r.scale.setScalar(.5 + k * 9); r.material.opacity = (1 - k) * .8; }
    else if (n === 'smoke') { const k = (t * .25 + o.position.x) % 1; o.scale.setScalar(.6 + k * 1.6); o.material.opacity = (1 - k) * .5; }
    else if (n === 'hover') { o.position.y += Math.sin(t * 1.5) * dt * .6; o.rotation.y += dt * .5; V.animateDrone(o, t, 40, 0); }
  });
}

/** VR режиміндегі қол (сол/оң): алақан + 5 саусақ, жарқыраған буындар */
export function vrHand(side = 1) {
  const g = new THREE.Group(); const skin = ph(0xeef3ff, { roughness: .3, metalness: .2 }); const joint = glow(side > 0 ? 0xffc83d : 0x5fe3ff, 1.8);
  const palm = mk(new THREE.BoxGeometry(.085, .028, .1), skin); palm.geometry.translate(0, 0, -.05); g.add(palm);
  const cuff = cyl(.036, .04, .09, ph(0x16306e, { metalness: .6 }), 0, 0, .05, 20); cuff.rotation.x = Math.PI / 2; cuff.scale.z = .55; g.add(cuff); const band = mk(new THREE.TorusGeometry(.04, .005, 6, 30), joint, false); band.position.z = .006; band.scale.y = .55; g.add(band);
  g.userData.fingers = [];
  for (let i = 0; i < 5; i++) { const thumb = i === 0; const f = new THREE.Group(); f.position.set(thumb ? side * .05 : side * (-.033 + (i - 1) * .022), 0, thumb ? -.03 : -.1); if (thumb) f.rotation.y = side * .9;
    const L = thumb ? .035 : [.04, .046, .042, .034][i - 1]; const a = mk(new THREE.CapsuleGeometry(.0095, L, 4, 8), skin); a.rotation.x = Math.PI / 2; a.position.z = -L / 2 - .008; f.add(a);
    const k = new THREE.Group(); k.position.z = -L - .016; const b = mk(new THREE.CapsuleGeometry(.0085, L * .7, 4, 8), skin); b.rotation.x = Math.PI / 2; b.position.z = -L * .35 - .006; k.add(b); const jt = mk(new THREE.SphereGeometry(.0105, 10, 8), joint, false); k.add(jt); f.add(k);
    g.add(f); g.userData.fingers.push({ f, k, thumb }); }
  g.userData.setGrip = (v) => { for (const { f, k, thumb } of g.userData.fingers) { f.rotation.x = -(thumb ? .3 : 1.1) * v; k.rotation.x = -(thumb ? .5 : 1.3) * v; } };
  return g;
}
