// AI & ADAL AZAMAT — сызықтық белгішелер. Беттегі барлық эмодзи автоматты түрде осы SVG белгішелерге ауысады.
const P = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
  vr: 'M3 8h18v9h-6l-3-3-3 3H3zM7.5 12.5h.01M16.5 12.5h.01',
  rocket: 'M12 3c4 3 5 8 3 13H9C7 11 8 6 12 3zM9 16l-3 4M15 16l3 4M12 9h.01',
  compass: 'M12 3a9 9 0 100 18 9 9 0 000-18zM15.5 8.5l-2 5-5 2 2-5z',
  laptop: 'M5 5h14v10H5zM2 19h20',
  robot: 'M7 8h10v10H7zM12 8V4M10 12h.01M14 12h.01M9 15h6M4 12v3M20 12v3',
  book: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 5v16M9 7h6',
  medal: 'M12 10a5 5 0 110 10 5 5 0 010-10zM9 3l3 7 3-7',
  cap: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0012 3z',
  user: 'M12 4a4 4 0 110 8 4 4 0 010-8zM4 21c0-4 4-6 8-6s8 2 8 6',
  users: 'M9 5a3.5 3.5 0 110 7 3.5 3.5 0 010-7zM2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 5a3 3 0 010 6M22 20c0-3-2-5-5-5.5',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2',
  speaker: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11',
  trophy: 'M8 4h8v6a4 4 0 01-8 0zM8 6H4c0 3 2 5 4 5M16 6h4c0 3-2 5-4 5M12 14v4M8 21h8',
  target: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7a5 5 0 100 10 5 5 0 000-10zM12 11a1 1 0 100 2 1 1 0 000-2z',
  flask: 'M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M7.5 15h9',
  ruler: 'M4 20L20 4v16zM10 20v-3M14 20v-5',
  chart: 'M4 20h16M7 20v-7M12 20V6M17 20v-10',
  cpu: 'M7 7h10v10H7zM10 10h4v4h-4zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4',
  bolt: 'M13 2L5 14h6l-1 8 8-12h-6z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  clipboard: 'M8 5h8v3H8zM8 6H5v15h14V6h-3M9 12h6M9 16h6',
  gamepad: 'M6 8h12a4 4 0 014 4v2a3 3 0 01-5.5 1.5L15 14H9l-1.5 1.5A3 3 0 012 14v-2a4 4 0 014-4zM7 11v2M6 12h2M16 11h.01M18 13h.01',
  hand: 'M8 13V6a1.5 1.5 0 013 0v5V4.5a1.5 1.5 0 013 0V11V6a1.5 1.5 0 013 0v8c0 4-3 7-6 7s-5-2-7-6l-1-2a1.5 1.5 0 012.5-1.5z',
  wrench: 'M14.5 5.5a4 4 0 005 5L10 20a2.1 2.1 0 01-3-3l9.5-9.5a4 4 0 01-2-2z',
  monitor: 'M3 5h18v11H3zM8 20h8M12 16v4',
  plus: 'M12 5v14M5 12h14',
  scale: 'M12 4v16M6 20h12M5 7h14M5 7l-3 6a3 3 0 006 0zM19 7l-3 6a3 3 0 006 0z',
  hash: 'M5 9h14M5 15h14M9 4L7 20M17 4l-2 16',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  upload: 'M12 16V5M7 9l5-5 5 5M5 20h14',
  power: 'M12 3v8M7 6a8 8 0 1010 0',
  key: 'M15 5a4 4 0 100 8 4 4 0 000-8zM12 12l-8 8M7 17l2 2',
  building: 'M3 9l9-5 9 5M5 9v9M9 9v9M15 9v9M19 9v9M3 20h18',
  leaf: 'M5 19c0-9 6-14 15-14 0 9-5 15-14 14zM5 19l8-8',
  signal: 'M5 19a14 14 0 0114-14M5 19a8 8 0 018-8M5 19h.01M10 14l5-5',
  car: 'M4 15l2-6h12l2 6M3 15h18v3H3zM7 18v2M17 18v2',
  nav: 'M12 3l8 18-8-4-8 4z',
  feather: 'M20 4c-8 0-13 5-13 12v4M7 16h6l5-5M7 20l9-9',
  drone: 'M4 6h5M15 6h5M4 18h5M15 18h5M6.5 6v3l3 2h5l3-2V6M6.5 18v-3l3-2h5l3 2v3',
  printer: 'M7 8V4h10v4M5 8h14v8H5zM8 14h8v6H8z',
  warn: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  info: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.5h.01',
  save: 'M5 4h12l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
  doc: 'M6 4h12v16H6zM9 8h6M9 12h6M9 16h4',
  chat: 'M4 5h16v11H9l-5 4z',
  link: 'M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1',
  gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1',
  pen: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
  pin: 'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 8a2 2 0 100 4 2 2 0 000-4z',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
  mail: 'M3 6h18v12H3zM3 6l9 7 9-7',
  plug: 'M9 3v5M15 3v5M7 8h10v3a5 5 0 01-10 0zM12 16v5',
  repeat: 'M4 8h13l-3-3M20 16H7l3 3',
  db: 'M5 6c0-4 14-4 14 0v12c0 4-14 4-14 0zM5 6c0 4 14 4 14 0M5 12c0 4 14 4 14 0',
  stop: 'M12 3a9 9 0 100 18 9 9 0 000-18zM9 9h6v6H9z',
  wave: 'M3 9c3-3 6 3 9 0s6-3 9 0M3 15c3-3 6 3 9 0s6-3 9 0',
  spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  dice: 'M5 5h14v14H5zM9 9h.01M15 15h.01M12 12h.01M15 9h.01M9 15h.01',
  next: 'M6 5l9 7-9 7zM18 5v14', prev: 'M18 5l-9 7 9 7zM6 5v14', pause: 'M8 5v14M16 5v14', fwd: 'M4 5l8 7-8 7zM12 5l8 7-8 7z',
  plane: 'M3 13l18-8-6 16-3-7zM12 14l9-9',
  up: 'M12 19V5M6 11l6-6 6 6', portal: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7a5 5 0 000 10M12 7a5 5 0 010 10',
};
const E = {
  '🏠': 'home', '⌂': 'home', '🗺': 'map', '🌐': 'globe', '🌍': 'globe', '⧗': 'clock', '⏳': 'clock', '🕑': 'clock', '🥽': 'vr', '🛸': 'rocket', '🚀': 'rocket', '🧭': 'compass', '💻': 'laptop', '⌨': 'laptop', '🤖': 'robot',
  '📚': 'book', '📖': 'book', '🏅': 'medal', '🎓': 'cap', '🔐': 'lock', '🔒': 'lock', '💡': 'bulb', '👩‍🏫': 'user', '👤': 'user', '👋': 'user', '👥': 'users', '🤝': 'users', '📱': 'qr', '🔊': 'speaker', '🏆': 'trophy', '🎯': 'target', '🏹': 'target',
  '🧪': 'flask', '📐': 'ruler', '📏': 'ruler', '📊': 'chart', '🧠': 'cpu', '⚡': 'bolt', '⛏': 'bolt', '🗑': 'trash', '📋': 'clipboard', '🎮': 'gamepad', '✋': 'hand', '🔧': 'wrench', '🛠': 'wrench', '🖥': 'monitor', '➕': 'plus', '⚖': 'scale', '🔢': 'hash',
  '⬇': 'download', '📥': 'download', '⬆': 'upload', '📤': 'upload', '⏻': 'power', '🔑': 'key', '🏛': 'building', '🏫': 'building', '🌿': 'leaf', '🌲': 'leaf', '🌳': 'leaf', '📡': 'signal', '🛰': 'signal', '📶': 'signal', '🚙': 'car', '🐎': 'nav', '🦅': 'feather',
  '🖨': 'printer', '⚠': 'warn', '❓': 'info', 'ℹ': 'info', '💾': 'save', '📜': 'doc', '💬': 'chat', '🔗': 'link', '⚙': 'gear', '✍': 'pen', '✏': 'pen', '🎨': 'pen', '🛡': 'shield', '📍': 'pin', '🖼': 'image', '✉': 'mail', '🔌': 'plug', '🔀': 'repeat', '🔁': 'repeat',
  '🗄': 'db', '🛑': 'stop', '🌊': 'wave', '✨': 'spark', '🎉': 'spark', '🎲': 'dice', '🦴': 'dice', '⏭': 'next', '⏮': 'prev', '⏸': 'pause', '⏩': 'fwd', '✈': 'plane', '🌀': 'portal', '🖱': 'hand', '🎠': 'nav', '🪨': 'dice', '🧊': 'dice', '🥧': 'chart',
};
const DOT = { '🟢': '#22c55e', '🟡': '#f59e0b', '🔵': '#3b82f6' };
const NS = 'http://www.w3.org/2000/svg';
export function icon(name, cls = '') { return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[name] || P.spark}"/></svg>`; }
function node(name) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'ic'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(NS, 'path'); p.setAttribute('d', P[name]); s.appendChild(p); return s; }
const RE = /[\u{1F000}-\u{1FAFF}]️?(?:‍[\u{1F000}-\u{1FAFF}]️?)*|[☀-☄☇-☯☱-⛿✀-✒✔-✖✘-➿⏩-⏺⬆⬇⌨ℹ❓⧗⌂]️?/gu;
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'TITLE', 'PRE']);
function fix(t) {
  const par = t.parentNode; if (!par || SKIP.has(par.nodeName) || par.namespaceURI === NS) return; const s = t.nodeValue; RE.lastIndex = 0; if (!RE.test(s)) return;
  if (par.nodeName === 'OPTION') { t.nodeValue = s.replace(RE, '').replace(/^\s+/, ''); return; }
  const f = document.createDocumentFragment(); let last = 0; RE.lastIndex = 0; let m;
  while ((m = RE.exec(s))) { if (m.index > last) f.appendChild(document.createTextNode(s.slice(last, m.index))); const k = m[0].replace(/️/g, ''); const nm = E[k] || E[[...k][0]];
    if (DOT[k]) { const d = document.createElement('i'); d.className = 'dot'; d.style.background = DOT[k]; f.appendChild(d); } else if (nm) f.appendChild(node(nm)); last = m.index + m[0].length; }
  if (last < s.length) f.appendChild(document.createTextNode(s.slice(last))); par.replaceChild(f, t);
}
function walk(root) { if (root.nodeType === 3) { fix(root); return; } if (root.nodeType !== 1 || SKIP.has(root.nodeName) || root.namespaceURI === NS) return; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const arr = []; while (w.nextNode()) arr.push(w.currentNode); arr.forEach(fix); }
export function startIcons() {
  walk(document.body);
  new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(walk); } }).observe(document.body, { childList: true, subtree: true, characterData: true });
}
