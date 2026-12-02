// AI & ADAL AZAMAT — титул беті: «тірі код». Код жаңбыры, нүктелерден құралған Қазақстан картасы,
// әлем-чиптер мен олардың арасындағы жолдар (дерек пакеттері), Python-терминал; басқанда — цифрлық көпір.
import { GEO } from './geo.js';

const MONO = '"JetBrains Mono", Menlo, Consolas, monospace';
function pip(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
const GLYPH = '01{}[]()<>=+*/#:;ӘҒҚҢӨҰҮІ01ifdefforin';

export function initHero(cv, worlds, colors, onPick) {
  const g = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, R = null, hot = null, cols = [], T0 = performance.now();
  const LON0 = 46, LON1 = 88, LAT0 = 40.3, LAT1 = 55.7, KA = Math.cos(48 * Math.PI / 180);
  const dots = []; for (let la = LAT0 + .3; la < LAT1; la += .62) for (let lo = LON0 + .3; lo < LON1; lo += .62 / KA) if (pip([lo, la], GEO.border)) dots.push([lo, la, Math.random()]);
  const nodes = worlds.map((w, i) => ({ w, i, lon: w.lon, lat: w.lat, c: colors[w.era] || '#19e3d0', name: String(w.short).split(' · ')[0], ph: Math.random() * 6 }));
  // жақын орналасқан чиптер бір-бірін жаппауы үшін сәл ажыратамыз
  for (let k = 0; k < 30; k++) for (const a of nodes) for (const b of nodes) { if (a === b) continue; const dx = (a.lon - b.lon) * KA, dy = a.lat - b.lat, d = Math.hypot(dx, dy); if (d < 2.6) { const f = (2.6 - d) / 2 / (d || 1); a.lon += (dx || .1) * f / KA * .5; a.lat += (dy || .1) * f * .5; } }
  const links = []; const seen = new Set();
  for (const a of nodes) { const near = nodes.filter(b => b !== a).sort((p, q) => Math.hypot((p.lon - a.lon) * KA, p.lat - a.lat) - Math.hypot((q.lon - a.lon) * KA, q.lat - a.lat)).slice(0, 2); for (const b of near) { const key = [a.w.id, b.w.id].sort().join('|'); if (!seen.has(key)) { seen.add(key); links.push({ a, b, ph: Math.random(), sp: .12 + Math.random() * .12 }); } } }
  const P = (lo, la) => [R.x + (lo - LON0) / (LON1 - LON0) * R.w, R.y + (LAT1 - la) / (LAT1 - LAT0) * R.h];
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return; cv.width = W * dpr; cv.height = H * dpr;
    const wide = W > 940; const ax = wide ? Math.max(W * .56, 672) : 20, aw = (wide ? W - 30 : W - 20) - ax, ay = wide ? 76 : 80, ah = wide ? H * .56 : H * .5; const asp = (LON1 - LON0) * KA / (LAT1 - LAT0);
    let w = aw, h = w / asp; if (h > ah) { h = ah; w = h * asp; } R = { x: ax + (aw - w) / 2, y: ay + (ah - h) / 2, w, h, wide };
    cols = Array.from({ length: Math.ceil(W / 22) }, () => ({ y: Math.random() * H, v: 30 + Math.random() * 70, n: 6 + Math.floor(Math.random() * 14), s: Math.floor(Math.random() * 99) }));
  }
  const route = (A, B) => { const mx = A[0] + (B[0] - A[0]) * .5; return [A, [mx, A[1]], [mx, B[1]], B]; };
  const along = (pts, t) => { const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])); let d = t * L.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const k = L[i] ? d / L[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= L[i]; } return pts[0]; };
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); if (!cv.offsetParent) { last = now; return; } if (cv.clientWidth !== W || cv.clientHeight !== H) resize(); if (!R) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; const t = (now - T0) / 1000;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    // код жаңбыры
    g.font = `600 14px ${MONO}`; g.textAlign = 'center';
    for (let i = 0; i < cols.length; i++) { const c = cols[i]; c.y += c.v * dt; if (c.y - c.n * 18 > H) { c.y = -20; c.s = Math.floor(Math.random() * 99); } for (let k = 0; k < c.n; k++) { const y = c.y - k * 18; if (y < 0 || y > H) continue; g.fillStyle = k === 0 ? 'rgba(109,40,217,.4)' : `rgba(79,70,229,${(.15 * (1 - k / c.n)).toFixed(3)})`; g.fillText(GLYPH[(c.s + k * 7 + Math.floor(t * 3 + i)) % GLYPH.length], i * 22 + 11, y); } }
    // Қазақстан: нүктелер + шекара
    const pulse = (t * .35) % 1.4;
    for (const [lo, la, r] of dots) { const [x, y] = P(lo, la); const wv = Math.max(0, 1 - Math.abs((lo - LON0) / (LON1 - LON0) - pulse) * 9); g.fillStyle = `rgba(79,70,229,${(.28 + r * .16 + wv * .55).toFixed(3)})`; const s = 1.6 + wv * 1.6; g.fillRect(x - s / 2, y - s / 2, s, s); }
    g.beginPath(); GEO.border.forEach((pt, i) => { const [x, y] = P(pt[0], pt[1]); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.strokeStyle = '#6d28d9'; g.lineWidth = 2; g.shadowColor = 'rgba(109,40,217,.45)'; g.shadowBlur = 16; g.stroke(); g.shadowBlur = 0;
    // жолдар мен пакеттер
    for (const l of links) { const pts = route(P(l.a.lon, l.a.lat), P(l.b.lon, l.b.lat)); const on = hot && (hot === l.a || hot === l.b); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = on ? '#2563eb' : 'rgba(37,99,235,.32)'; g.lineWidth = on ? 2 : 1.2; g.stroke();
      l.ph = (l.ph + dt * l.sp) % 1; const [px, py] = along(pts, l.ph); g.fillStyle = '#6d28d9'; g.shadowColor = '#818cf8'; g.shadowBlur = 8; g.fillRect(px - 2.5, py - 2.5, 5, 5); g.shadowBlur = 0; }
    // әлем-чиптер
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const n of nodes) { const [x, y] = P(n.lon, n.lat); n.x = x; n.y = y; const on = hot === n; const s = on ? 15 : 10; const pr = (t * .8 + n.ph) % 1;
      g.strokeStyle = n.c; g.globalAlpha = (1 - pr) * .8; g.lineWidth = 1.5; g.strokeRect(x - s - pr * 16, y - s - pr * 16, (s + pr * 16) * 2, (s + pr * 16) * 2); g.globalAlpha = 1;
      g.lineWidth = 2; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(x + k * s * .55, y - s - 4); g.lineTo(x + k * s * .55, y - s); g.moveTo(x + k * s * .55, y + s); g.lineTo(x + k * s * .55, y + s + 4); g.moveTo(x - s - 4, y + k * s * .55); g.lineTo(x - s, y + k * s * .55); g.moveTo(x + s, y + k * s * .55); g.lineTo(x + s + 4, y + k * s * .55); g.stroke(); }
      g.fillStyle = '#ffffff'; g.shadowColor = n.c; g.shadowBlur = on ? 26 : 12; g.fillRect(x - s, y - s, s * 2, s * 2); g.shadowBlur = 0; g.strokeRect(x - s, y - s, s * 2, s * 2);
      g.font = `800 ${on ? 13 : 9.5}px ${MONO}`; g.fillStyle = '#1e1b4b'; g.fillText(String(n.i + 1).padStart(2, '0'), x, y + 1);
      g.font = `${on ? 800 : 600} ${on ? 13 : 10.5}px ${MONO}`; const tw = g.measureText(n.name).width + 10; g.fillStyle = on ? '#4f46e5' : 'rgba(255,255,255,.94)'; g.fillRect(x - tw / 2, y + s + 7, tw, on ? 20 : 16); g.fillStyle = on ? '#ffffff' : '#1e1b4b'; g.fillText(n.name, x, y + s + (on ? 17.5 : 15.5)); }
    if (R.wide) { g.textAlign = 'left'; g.font = `600 11px ${MONO}`; g.fillStyle = '#6d28d9'; g.fillText('Қазақстан картасы · 12 әлем · чипті басыңыз', R.x, R.y - 14); }
  }
  const at = (e) => { const r = cv.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top; let best = null; for (const n of nodes) { const d = Math.hypot(n.x - x, n.y - y); if (d < 26 && (!best || d < best.d)) best = { d, n }; } return best?.n || null; };
  const api = { onHover: null, highlight(id) { hot = nodes.find(n => n.w.id === id) || null; } };
  cv.addEventListener('pointermove', (e) => { const n = at(e); if (n !== hot) { hot = n; cv.style.cursor = n ? 'pointer' : ''; api.onHover?.(n?.w.id || null); } });
  cv.addEventListener('click', (e) => { const n = at(e); if (n) onPick(n.w); });
  resize(); requestAnimationFrame(frame);
  return api;
}

/** «цифрлық көпір» анимациясы: тақтайлары код жолдарынан тұратын аспалы көпір шарға (порталға) апарады */
export function bridgeFrame(g, W, H, t, now, color = '#19e3d0') {
  const cx = W / 2, vy = H * .5; g.fillStyle = 'rgba(21,18,56,.34)'; g.fillRect(0, 0, W, H);
  const hw = Math.min(W * .42, 560); const built = Math.min(1, t * 1.9); const sp = now / 1000 * (0.25 + Math.sin(Math.min(1, t) * Math.PI) * 1.1);
  const py = (z) => vy + (H - vy) * Math.pow(z, 2.1), px = (z) => hw * Math.pow(z, 2.1);
  g.font = `700 13px ${MONO}`; g.textAlign = 'center';
  for (let i = 0; i < 46; i++) { const a = (i * 2.399) % 6.283; const r = ((i * 53 + now * .5 * (1 + (i % 5) * .3)) % (Math.max(W, H) * .8)); const x = cx + Math.cos(a) * r * 1.4, y = vy + Math.sin(a) * r * .8 - 40; if (Math.abs(x - cx) < px(Math.max(0, (y - vy) / (H - vy))) + 20 && y > vy) continue; g.fillStyle = i % 4 ? `rgba(129,140,248,${Math.min(.8, r / 300).toFixed(2)})` : `rgba(125,211,252,${Math.min(.8, r / 300).toFixed(2)})`; g.fillText(GLYPH[(i * 5 + Math.floor(now / 90)) % GLYPH.length], x, y); }
  const N = 26; for (let i = 0; i < N; i++) { const z = ((i / N + sp) % 1); if (1 - z > built) continue; const y = py(z), w = px(z); g.strokeStyle = i % 5 === 0 ? 'rgba(125,211,252,.95)' : color; g.globalAlpha = .25 + z * .75; g.lineWidth = 1 + z * 5; g.beginPath(); g.moveTo(cx - w, y); g.lineTo(cx + w, y); g.stroke(); }
  g.globalAlpha = 1; const z0 = 1 - built;
  for (const s of [-1, 1]) { g.strokeStyle = '#eafffb'; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k <= 30; k++) { const z = z0 + (1 - z0) * k / 30; const x = cx + s * px(z), y = py(z); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    g.strokeStyle = 'rgba(125,211,252,.8)'; g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k <= 30; k++) { const z = z0 + (1 - z0) * k / 30; const x = cx + s * px(z), y = py(z) - (60 + Math.pow(Math.sin(z * Math.PI * 3), 2) * 120) * Math.pow(z, 1.6); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    for (let k = 0; k < 14; k++) { const z = ((k / 14 + sp) % 1); if (z < z0) continue; const x = cx + s * px(z), y = py(z); g.strokeStyle = 'rgba(125,211,252,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - (60 + Math.pow(Math.sin(z * Math.PI * 3), 2) * 120) * Math.pow(z, 1.6)); g.stroke(); } }
  // шар-портал
  const e = t < .72 ? 0 : (t - .72) / .28; const r = 26 + t * 34 + Math.pow(e, 3) * Math.max(W, H);
  const gr = g.createRadialGradient(cx, vy, r * .1, cx, vy, r); gr.addColorStop(0, 'rgba(255,255,255,.98)'); gr.addColorStop(.45, color); gr.addColorStop(1, 'rgba(21,18,56,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, vy, r, 0, 7); g.fill();
  g.strokeStyle = 'rgba(224,231,255,.85)'; g.lineWidth = 1.2; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(cx, vy, r * .62 * Math.abs(Math.cos(k * .52 + now / 900)), r * .62, 0, 0, 7); g.stroke(); } g.beginPath(); g.arc(cx, vy, r * .62, 0, 7); g.stroke();
}
